import type { Property } from "@/lib/accounts";
import { unico } from "@/lib/site";
import { createSession, expireSession, getSession, payMode, type StripeSession } from "@/lib/stripe";

// Registro dei pagamenti (migrazione 0015). Fase 1: l'anticipo di chi vende, con carta o con bonifico.
// Il piano si sblocca solo quando Stripe dice "pagato" (webhook o controllo al ritorno) o quando l'admin segna il bonifico.

export type PaymentStatus = "in_attesa" | "pagato" | "scaduto" | "annullato" | "rimborsato";
export type Payment = {
  id: string;
  created_at: string;
  property_id: string | null;
  account_id: string | null;
  kind: "anticipo" | "quota";
  method: "stripe" | "bonifico";
  amount_cents: number;
  status: PaymentStatus;
  live: boolean;
  stripe_session_id: string | null;
  stripe_payment_intent: string | null;
  paid_at: string | null;
  refunded_at: string | null;
  recorded_by: string | null;
};
type House = Property & { account_id: string };

const UUID = /^[0-9a-f-]{36}$/;
const now = () => new Date().toISOString();

// null = il database non ha risposto o ha rifiutato (lo stato dice perché).
async function rest<T>(path: string, method = "GET", body?: unknown): Promise<{ status: number; rows: T[] | null }> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { status: 0, rows: null };
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      method,
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    if (!res.ok) {
      if (res.status !== 409) console.error("Pagamenti:", method, path.split("?")[0], res.status, await res.text().catch(() => ""));
      return { status: res.status, rows: null };
    }
    return { status: res.status, rows: (await res.json()) as T[] };
  } catch (err) {
    console.error("Pagamenti, database non raggiungibile:", err instanceof Error ? err.message : err);
    return { status: 0, rows: null };
  }
}

const patchPayment = (filter: string, fields: Partial<Payment>) =>
  rest<Payment>(`payments?${filter}`, "PATCH", { ...fields, updated_at: now() });

// Quanto deve: il prezzo concordato quando ha attivato il piano, altrimenti quello di oggi.
const priceOf = (p: Property) => (p.package && p.package_price ? p.package_price : unico.price);

async function houseById(id: string): Promise<House | null | undefined> {
  if (!UUID.test(id)) return null;
  const { rows } = await rest<House>(`properties?select=*&id=eq.${id}`);
  return rows ? (rows[0] ?? null) : undefined;
}

// Segna la casa come pagata e sblocca il piano. Si può ripetere senza danni. false = riprovare.
async function settle(pay: Payment): Promise<boolean> {
  if (!pay.property_id || pay.kind !== "anticipo") return true; // casa cancellata: il pagamento resta in admin
  const p = await houseById(pay.property_id);
  if (p === undefined) return false;
  if (!p || p.paid_at) return true;
  const { rows } = await rest(`properties?id=eq.${p.id}&paid_at=is.null`, "PATCH", {
    paid_at: pay.paid_at ?? now(),
    updated_at: now(),
    ...(p.package ? {} : { package: "base", package_at: now(), package_price: Math.round(pay.amount_cents / 100) }),
  });
  return rows !== null;
}

export type Applied = "pagato" | "non_pagato" | "ignorato" | "errore";

// Registra quello che dice Stripe. La chiamano il webhook e la pagina di ritorno, anche insieme e più volte.
export async function applySession(s: StripeSession): Promise<{ result: Applied; payment: Payment | null }> {
  const id = s.metadata?.payment_id ?? "";
  if (!UUID.test(id)) return { result: "ignorato", payment: null };
  const found = await rest<Payment>(`payments?select=*&id=eq.${id}`);
  if (!found.rows) return { result: "errore", payment: null };
  const pay = found.rows[0];
  if (!pay) return { result: "ignorato", payment: null };
  if (s.payment_status !== "paid") return { result: "non_pagato", payment: pay };
  if (s.currency !== "eur" || s.amount_total !== pay.amount_cents || s.livemode !== pay.live) {
    console.error("Pagamento che non torna con il registro:", pay.id);
    return { result: "ignorato", payment: pay };
  }
  if (pay.status === "rimborsato") return { result: "pagato", payment: pay };
  let paid = pay;
  if (pay.status !== "pagato") {
    const done = await patchPayment(`id=eq.${pay.id}&status=in.(in_attesa,scaduto,annullato)`, {
      status: "pagato",
      paid_at: now(),
      stripe_session_id: s.id,
      stripe_payment_intent: s.payment_intent,
    });
    if (!done.rows) return { result: "errore", payment: pay };
    paid = done.rows[0] ?? pay; // vuoto: l'ha già segnato l'altra chiamata
  }
  return { result: (await settle(paid)) ? "pagato" : "errore", payment: paid };
}

export async function sessionExpired(s: StripeSession): Promise<boolean> {
  const id = s.metadata?.payment_id ?? "";
  if (!UUID.test(id)) return true;
  return (await patchPayment(`id=eq.${id}&status=eq.in_attesa`, { status: "scaduto" })).rows !== null;
}

// Rimborso fatto dal pannello di Stripe: per ora lo registriamo e basta. Conta solo se è totale.
export async function chargeRefunded(paymentIntent: string): Promise<boolean> {
  const { rows } = await patchPayment(`stripe_payment_intent=eq.${encodeURIComponent(paymentIntent)}&status=eq.pagato`, {
    status: "rimborsato",
    refunded_at: now(),
  });
  return rows !== null;
}

const openFilter = (propertyId: string, live: boolean) =>
  `payments?select=*&property_id=eq.${propertyId}&kind=eq.anticipo&status=eq.in_attesa&live=eq.${live}`;

export type Start = { url: string } | { paid: true } | null;

// Apre la pagina di pagamento, o riprende quella già aperta. Il registro viene prima di Stripe:
// se il database non salva, non si può pagare qualcosa di cui non resta traccia.
export async function startAdvance(accountId: string, p: Property, origin: string): Promise<Start> {
  const live = payMode() === "vero";
  const open = await rest<Payment>(openFilter(p.id, live));
  if (!open.rows) return null;
  let row: Payment | undefined = open.rows[0];

  if (row?.stripe_session_id) {
    const s = await getSession(row.stripe_session_id);
    if (!s.data && s.status !== 404) return null;
    if (s.data?.payment_status === "paid") return (await applySession(s.data)).result === "pagato" ? { paid: true } : null;
    if (s.data?.status === "open" && s.data.url) return { url: s.data.url };
    if (s.data?.status === "complete") return null; // pagamento in verifica: non ne apriamo un altro
  }
  // Pagina scaduta, o riga rimasta senza pagina da troppo tempo per riprovare con la stessa chiave.
  if (row && (row.stripe_session_id || Date.now() - Date.parse(row.created_at) > 20 * 36e5)) {
    if (!(await patchPayment(`id=eq.${row.id}&status=eq.in_attesa`, { status: "scaduto" })).rows) return null;
    row = undefined;
  }
  if (!row) {
    const made = await rest<Payment>("payments", "POST", {
      property_id: p.id,
      account_id: accountId,
      kind: "anticipo",
      method: "stripe",
      amount_cents: Math.round(priceOf(p) * 100),
      live,
    });
    // 409: un altro tocco è arrivato prima, usiamo la sua riga.
    row = made.rows?.[0] ?? (made.status === 409 ? (await rest<Payment>(openFilter(p.id, live))).rows?.[0] : undefined);
    if (!row) return null;
  }

  // La chiave fa sì che due richieste insieme ricevano la stessa pagina di pagamento.
  const s = await createSession(
    {
      mode: "payment",
      locale: "it",
      "payment_method_types[0]": "card",
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "eur",
      "line_items[0][price_data][unit_amount]": String(row.amount_cents),
      "line_items[0][price_data][product_data][name]": `Ediligo, ${unico.name}`,
      "metadata[payment_id]": row.id,
      "payment_intent_data[metadata][payment_id]": row.id,
      success_url: `${origin}/api/pagamenti/ritorno?s={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/area/offerta?c=${p.id}&pagamento=annullato`,
    },
    `anticipo-${row.id}-${new URL(origin).host}`,
  );
  if (!s.data?.url) return null;
  // Se questo salvataggio non riesce va bene lo stesso: Stripe ci rimanda l'id del pagamento.
  await patchPayment(`id=eq.${row.id}`, { stripe_session_id: s.data.id });
  return { url: s.data.url };
}

// ---------- Admin ----------

export async function paymentsOf(propertyId: string): Promise<Payment[]> {
  if (!UUID.test(propertyId)) return [];
  return (await rest<Payment>(`payments?select=*&property_id=eq.${propertyId}&order=created_at.desc`)).rows ?? [];
}

// Soldi incassati da guardare a mano: casa cancellata, oppure la stessa casa pagata due volte.
export async function paymentsToCheck(): Promise<{ payment: Payment; why: string }[]> {
  const rows = (await rest<Payment>("payments?select=*&status=eq.pagato&order=paid_at.asc&limit=5000")).rows ?? [];
  const seen = new Set<string>();
  return rows.flatMap((payment) => {
    if (!payment.property_id) return [{ payment, why: "La casa è stata cancellata" }];
    const key = `${payment.property_id}-${payment.kind}-${payment.live}`;
    if (seen.has(key)) return [{ payment, why: "Casa pagata due volte" }];
    seen.add(key);
    return [];
  });
}

export type AdminResult = { ok: true } | { error: string; status: number };
const RETRY = { error: "Non salvato. Riprova.", status: 502 };

export async function recordTransfer(propertyId: string, by: string): Promise<AdminResult> {
  const p = await houseById(propertyId);
  if (p === undefined) return RETRY;
  if (!p) return { error: "Casa non trovata.", status: 404 };
  if (p.paid_at) return { error: "Questa casa risulta già pagata.", status: 409 };

  // Se c'è una pagina di pagamento aperta la chiudiamo prima, così non paga due volte.
  const open = (await rest<Payment>(`payments?select=*&property_id=eq.${p.id}&kind=eq.anticipo&status=eq.in_attesa`)).rows;
  if (!open) return RETRY;
  for (const row of open) {
    if (row.stripe_session_id) {
      const closed = await expireSession(row.stripe_session_id);
      if (!closed.data) {
        const s = await getSession(row.stripe_session_id);
        if (s.data?.payment_status === "paid") {
          await applySession(s.data);
          return { error: "Ha già pagato con la carta: ricarica la pagina.", status: 409 };
        }
        if (s.data ? s.data.status !== "expired" : s.status !== 404)
          return { error: "C'è un pagamento con carta aperto e non riusciamo a chiuderlo. Riprova tra poco.", status: 502 };
      }
    }
    if (!(await patchPayment(`id=eq.${row.id}&status=eq.in_attesa`, { status: "scaduto" })).rows) return RETRY;
  }

  // Se un tentativo di prima si è fermato a metà, riprendiamo quella riga invece di farne un'altra.
  const before = (await rest<Payment>(`payments?select=*&property_id=eq.${p.id}&kind=eq.anticipo&status=eq.pagato`)).rows;
  if (!before) return RETRY;
  const pay =
    before[0] ??
    (
      await rest<Payment>("payments", "POST", {
        property_id: p.id,
        account_id: p.account_id,
        kind: "anticipo",
        method: "bonifico",
        amount_cents: Math.round(priceOf(p) * 100),
        status: "pagato",
        live: true,
        paid_at: now(),
        recorded_by: by,
      })
    ).rows?.[0];
  return pay && (await settle(pay)) ? { ok: true } : RETRY;
}

// Bonifico segnato per sbaglio. Il piano resta attivo e torna "da incassare".
export async function cancelTransfer(propertyId: string): Promise<AdminResult> {
  if (!UUID.test(propertyId)) return { error: "Casa non trovata.", status: 404 };
  const done = (
    await patchPayment(`property_id=eq.${propertyId}&kind=eq.anticipo&method=eq.bonifico&status=eq.pagato`, { status: "annullato" })
  ).rows;
  if (!done) return RETRY;
  // Con un pagamento con carta ancora valido la casa resta pagata.
  const left = (await rest<Payment>(`payments?select=*&property_id=eq.${propertyId}&kind=eq.anticipo&status=eq.pagato`)).rows;
  if (!left) return RETRY;
  if (left.length) return { ok: true };
  const cancelled = done.length || (await paymentsOf(propertyId)).some((x) => x.method === "bonifico" && x.status === "annullato");
  if (!cancelled) return { error: "Non c'è un bonifico da annullare.", status: 409 };
  return (await rest(`properties?id=eq.${propertyId}`, "PATCH", { paid_at: null, updated_at: now() })).rows ? { ok: true } : RETRY;
}
