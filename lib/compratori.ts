import type { Account, Property } from "@/lib/accounts";
import { isPremium } from "@/lib/area";
import { avvisaProprietario } from "@/lib/avvisi";
import type { Answers } from "@/lib/consulenza";
import { DOC_KINDS, listDocs, type DocKindId, type HouseDoc } from "@/lib/documents";
import { listIdentita } from "@/lib/identita";
import type { CallInput } from "@/lib/segretaria";
import { luce, semaforo, type Luce } from "@/lib/semaforo";
import { BUDGET, MUTUO, TEMPI, SELLER_STATUS, labelOf, pick, type BuyerInput, type SellerStatus } from "@/lib/compratori-opzioni";

export { BUDGET, MUTUO, TEMPI, SELLER_STATUS, labelOf, pick };
export type { SellerStatus };

// Fase 2, chi compra (migrazione 0012): il profilo di chi cerca casa, le case aperte con il codice
// e le richieste di visita, che il venditore vede tra i "visitatori" con stato, voto e note.
// Solo il server legge e scrive. Se la migrazione non c'è ancora, le liste restano vuote e le pagine non cadono.

function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return {
    url: `${url}/rest/v1`,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  };
}

const q = encodeURIComponent;
const UUID = /^[0-9a-f-]{36}$/;

async function dbFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, { cache: "no-store", ...init });
  } catch (err) {
    console.error("Supabase non raggiungibile:", err instanceof Error ? err.message : err);
    return new Response(null, { status: 503 });
  }
}

async function rows<T>(path: string): Promise<T[]> {
  const c = db();
  if (!c) return [];
  const res = await dbFetch(`${c.url}/${path}`, { headers: c.headers });
  return res.ok ? ((await res.json()) as T[]) : [];
}

// ---------- Il profilo di chi compra ----------

export type BuyerProfile = {
  account_id: string;
  created_at: string;
  updated_at: string;
  email: string | null;
  budget: string | null;
  mutuo: string | null;
  tempi: string | null;
  zona: string | null;
  note: string | null;
};
export type { BuyerInput } from "@/lib/compratori-opzioni";

export async function getBuyer(accountId: string): Promise<BuyerProfile | null> {
  if (!UUID.test(accountId)) return null;
  const [row] = await rows<BuyerProfile>(`buyer_profiles?select=*&account_id=eq.${q(accountId)}`);
  return row ?? null;
}

export async function saveBuyer(accountId: string, input: BuyerInput): Promise<boolean> {
  const c = db();
  if (!c) return false;
  const res = await dbFetch(`${c.url}/buyer_profiles?on_conflict=account_id`, {
    method: "POST",
    headers: { ...c.headers, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ account_id: accountId, ...input, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) console.error("Profilo di chi compra non salvato:", res.status, await res.text().catch(() => ""));
  return res.ok;
}

// ---------- Le case in vendita, trovate con il codice ----------

export type Listing = Property & { account_id: string };

export const normCodice = (v: unknown) => {
  if (typeof v !== "string") return null;
  const s = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = s.startsWith("ED") ? s.slice(2) : s;
  return /^[A-Z0-9]{4}$/.test(body) ? `ED-${body}` : null;
};

// Si trova solo una casa Premium che ha il codice dell'annuncio: le altre non sono in vendita con noi.
const forSale = (p: Listing | undefined) => (p && isPremium(p) && typeof p.house?.codice === "string" ? p : null);

export async function findByCodice(code: string): Promise<Listing | null> {
  const [p] = await rows<Listing>(`properties?select=*&house->>codice=eq.${q(code)}&limit=1`);
  return forSale(p);
}

// Tutte le case in vendita, senza le parti pesanti di "house" (mappa, risposte). null = il database non risponde.
export async function listForSale(): Promise<Listing[] | null> {
  const c = db();
  if (!c) return null;
  const sel = "id,account_id,address,package,codice:house->>codice,city:house->>city,annuncio:house->annuncio";
  const res = await dbFetch(`${c.url}/properties?select=${sel}&package=in.(base,completo)&house->>codice=not.is.null&limit=1000`, {
    headers: c.headers,
  });
  if (!res.ok) return null;
  const all = (await res.json()) as (Listing & { codice: string; city: string | null; annuncio: unknown })[];
  return all.flatMap(({ codice, city, annuncio, ...p }) => forSale({ ...p, house: { codice, city, annuncio } }) ?? []);
}

export async function getListing(id: string): Promise<Listing | null> {
  if (!UUID.test(id)) return null;
  const [p] = await rows<Listing>(`properties?select=*&id=eq.${q(id)}`);
  return forSale(p);
}

// I documenti come li vede chi compra: lo stesso semaforo di chi vende e, per ogni documento, com'è andato il controllo.
// Mai i file, mai i dati dentro i documenti, mai il testo del problema: quello lo spiega il proprietario.
export type BuyerDocState = "in_regola" | "da_chiarire" | "problema" | "in_controllo" | "da_ricaricare" | "manca";
export type BuyerDoc = { id: DocKindId; name: string; required: boolean; state: BuyerDocState };
export type BuyerDocs = { luce: Luce; docs: BuyerDoc[]; altro: boolean };
export async function buyerDocs(p: Listing): Promise<BuyerDocs> {
  return statoPerChiCompra(await listDocs(p.account_id, p.id), (p.house?.survey ?? null) as Answers | null);
}
export function statoPerChiCompra(docs: HouseDoc[], survey: Answers | null): BuyerDocs {
  const s = semaforo(docs, { survey });
  const by = new Map(docs.map((d) => [d.kind, d.status]));
  const has = (k: DocKindId, light: string) => s.items.some((x) => x.kind === k && x.light === light);
  const state = (k: DocKindId): BuyerDocState => {
    const st = by.get(k);
    if (!st) return "manca";
    if (st === "illeggibile" || st === "errore") return "da_ricaricare";
    if (has(k, "rosso")) return "problema";
    if (st === "attenzione" || has(k, "giallo")) return "da_chiarire";
    return st === "ok" ? "in_regola" : "in_controllo";
  };
  const list = DOC_KINDS.map((k) => ({ id: k.id, name: k.name, required: k.required, state: state(k.id) }));
  return {
    luce: luce(s, docs),
    docs: list,
    // La luce è accesa ma nessun documento è segnato: eredità, donazione, risposte che non tornano.
    altro: s.items.some((x) => x.light !== "verde") && !list.some((x) => x.state === "problema" || x.state === "da_chiarire"),
  };
}

// ---------- Case viste e richieste di visita ----------

export type HouseView = {
  id: string;
  buyer_id: string;
  property_id: string;
  viewed_at: string;
  views: number;
  visit_requested_at: string | null;
  visit_message: string | null;
  seller_status: SellerStatus;
  seller_rating: number | null;
  seller_feedback: string | null;
  seller_updated_at: string | null;
};

async function getView(buyerId: string, propertyId: string): Promise<HouseView | null> {
  const [v] = await rows<HouseView>(`house_views?select=*&buyer_id=eq.${q(buyerId)}&property_id=eq.${q(propertyId)}`);
  return v ?? null;
}

// Chi compra apre una casa: la segniamo nella sua cronologia (e il venditore vede quante volte è stata aperta).
export async function recordView(buyerId: string, propertyId: string): Promise<HouseView | null> {
  const c = db();
  if (!c) return null;
  const now = new Date().toISOString();
  const old = await getView(buyerId, propertyId);
  if (old) {
    await dbFetch(`${c.url}/house_views?id=eq.${q(old.id)}`, {
      method: "PATCH",
      headers: { ...c.headers, Prefer: "return=minimal" },
      body: JSON.stringify({ viewed_at: now, views: (old.views ?? 1) + 1 }),
    });
    return { ...old, viewed_at: now, views: (old.views ?? 1) + 1 };
  }
  const res = await dbFetch(`${c.url}/house_views`, {
    method: "POST",
    headers: { ...c.headers, Prefer: "return=representation" },
    body: JSON.stringify({ buyer_id: buyerId, property_id: propertyId, viewed_at: now, views: 1 }),
  });
  if (!res.ok) return null;
  const [v] = (await res.json()) as HouseView[];
  return v ?? null;
}

// Una richiesta salvata: "nuova" se è la prima di questa persona, "aggiornata" se l'aveva già mandata.
export type Saved = "nuova" | "aggiornata";

// Il proprietario è già stato avvisato da poco? Al massimo un SMS ogni 10 minuti per casa. Va chiesto prima di salvare.
export async function justAsked(propertyId: string): Promise<boolean> {
  const since = q(new Date(Date.now() - 10 * 60_000).toISOString());
  const [a, b] = await Promise.all([
    rows<{ id: string }>(`house_views?select=id&property_id=eq.${q(propertyId)}&visit_requested_at=gte.${since}&limit=1`),
    rows<{ id: string }>(`phone_requests?select=id&property_id=eq.${q(propertyId)}&created_at=gte.${since}&limit=1`),
  ]);
  return a.length + b.length > 0;
}

// L'SMS al proprietario, con il link alla pagina delle richieste. Non blocca e non fa fallire la richiesta.
export async function avvisa(p: Listing, origin: string): Promise<void> {
  const [owner] = await rows<{ phone: string }>(`accounts?select=phone&id=eq.${q(p.account_id)}`);
  if (owner) await avvisaProprietario(owner.phone, p.address, `${origin}/area/casa/${p.id}/visitatori`);
}

export async function requestVisit(buyerId: string, propertyId: string, message: string): Promise<Saved | null> {
  const c = db();
  if (!c) return null;
  const v = (await getView(buyerId, propertyId)) ?? (await recordView(buyerId, propertyId));
  if (!v) return null;
  const res = await dbFetch(`${c.url}/house_views?id=eq.${q(v.id)}`, {
    method: "PATCH",
    headers: { ...c.headers, Prefer: "return=minimal" },
    body: JSON.stringify({ visit_requested_at: new Date().toISOString(), visit_message: message || null }),
  });
  if (!res.ok) console.error("Richiesta di visita non salvata:", res.status, await res.text().catch(() => ""));
  return !res.ok ? null : v.visit_requested_at ? "aggiornata" : "nuova";
}

// La cronologia di chi compra, con le case (solo quelle ancora in vendita).
export async function buyerHistory(buyerId: string): Promise<{ v: HouseView; p: Listing }[]> {
  if (!UUID.test(buyerId)) return [];
  const views = await rows<HouseView>(`house_views?select=*&buyer_id=eq.${q(buyerId)}&order=viewed_at.desc&limit=50`);
  if (!views.length) return [];
  const props = await rows<Listing>(`properties?select=*&id=in.(${views.map((v) => q(v.property_id)).join(",")})`);
  const by = new Map(props.map((p) => [p.id, p]));
  return views.flatMap((v) => {
    const p = forSale(by.get(v.property_id));
    return p ? [{ v, p }] : [];
  });
}

// ---------- I visitatori, per chi vende ----------

// Chi ha chiamato la segretaria virtuale (migrazione 0013): non ha un account e il numero non è verificato.
export type PhoneCall = CallInput & {
  id: string;
  created_at: string;
  property_id: string;
  seller_status: SellerStatus;
  seller_rating: number | null;
  seller_feedback: string | null;
  seller_updated_at: string | null;
};
export type Visitor = { v: HouseView; account: Account | null; profile: BuyerProfile | null; idOk: boolean; call?: PhoneCall };

const MAX_CALLS_DAY = 40;
export async function saveCall(propertyId: string, call: CallInput): Promise<Saved | null> {
  const c = db();
  if (!c) return null;
  // Un limite al giorno per casa, contro gli scherzi.
  const since = new Date(Date.now() - 864e5).toISOString();
  const today = await rows<{ conversation_id: string }>(`phone_requests?select=conversation_id&property_id=eq.${q(propertyId)}&created_at=gte.${q(since)}&limit=${MAX_CALLS_DAY}`);
  const old = today.some((x) => x.conversation_id === call.conversation_id);
  if (!old && today.length >= MAX_CALLS_DAY) return null;
  const res = await dbFetch(`${c.url}/phone_requests?on_conflict=conversation_id,property_id`, {
    method: "POST",
    headers: { ...c.headers, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ property_id: propertyId, ...call }),
  });
  if (!res.ok) console.error("Richiesta della segretaria non salvata:", res.status, await res.text().catch(() => ""));
  return !res.ok ? null : old ? "aggiornata" : "nuova";
}

// Una chiamata vista come un visitatore qualsiasi, così pagine e proposta non cambiano.
function callVisitor(x: PhoneCall): Visitor {
  return {
    v: {
      id: x.id,
      buyer_id: "",
      property_id: x.property_id,
      viewed_at: x.created_at,
      views: 0,
      visit_requested_at: x.created_at,
      visit_message: null,
      seller_status: x.seller_status,
      seller_rating: x.seller_rating,
      seller_feedback: x.seller_feedback,
      seller_updated_at: x.seller_updated_at,
    },
    account: { id: "", phone: x.phone, name: x.name, created_at: x.created_at },
    profile: { account_id: "", created_at: x.created_at, updated_at: x.created_at, email: null, budget: x.budget, mutuo: x.mutuo, tempi: x.tempi, zona: null, note: null },
    idOk: false,
    call: x,
  };
}

export async function listVisitors(propertyId: string): Promise<{ visitors: Visitor[]; opened: number; views: number }> {
  if (!UUID.test(propertyId)) return { visitors: [], opened: 0, views: 0 };
  const [all, calls] = await Promise.all([
    rows<HouseView>(`house_views?select=*&property_id=eq.${q(propertyId)}&order=viewed_at.desc`),
    rows<PhoneCall>(`phone_requests?select=*&property_id=eq.${q(propertyId)}&order=created_at.desc&limit=200`),
  ]);
  const called = calls.map(callVisitor);
  const asked = all
    .filter((v) => v.visit_requested_at)
    .sort((a, b) => (b.visit_requested_at ?? "").localeCompare(a.visit_requested_at ?? ""));
  const views = all.reduce((n, v) => n + (v.views ?? 1), 0);
  if (!asked.length) return { visitors: called, opened: all.length, views };
  const ids = asked.map((v) => q(v.buyer_id)).join(",");
  const [accounts, profiles] = await Promise.all([
    rows<Account>(`accounts?select=id,phone,name,created_at&id=in.(${ids})`),
    rows<BuyerProfile>(`buyer_profiles?select=*&account_id=in.(${ids})`),
  ]);
  const ids_ok = await Promise.all(asked.map(async (v) => (await listIdentita(v.buyer_id)).some((f) => f.kind === "documento")));
  const acc = new Map(accounts.map((a) => [a.id, a]));
  const pro = new Map(profiles.map((p) => [p.account_id, p]));
  const web: Visitor[] = asked.map((v, i) => ({ v, account: acc.get(v.buyer_id) ?? null, profile: pro.get(v.buyer_id) ?? null, idOk: ids_ok[i] }));
  return {
    visitors: [...web, ...called].sort((a, b) => (b.v.visit_requested_at ?? "").localeCompare(a.v.visit_requested_at ?? "")),
    opened: all.length,
    views,
  };
}

export async function updateVisitor(
  propertyId: string,
  viewId: string,
  patch: { seller_status?: SellerStatus; seller_rating?: number | null; seller_feedback?: string | null },
): Promise<boolean> {
  const c = db();
  if (!c || !UUID.test(propertyId) || !UUID.test(viewId)) return false;
  // La richiesta può venire dall'app o dalla segretaria virtuale.
  for (const table of ["house_views", "phone_requests"]) {
    const res = await dbFetch(`${c.url}/${table}?id=eq.${q(viewId)}&property_id=eq.${q(propertyId)}`, {
      method: "PATCH",
      headers: { ...c.headers, Prefer: "return=representation" },
      body: JSON.stringify({ ...patch, seller_updated_at: new Date().toISOString() }),
    });
    if (res.ok && ((await res.json()) as unknown[]).length > 0) return true;
  }
  return false;
}

// Quanti visitatori nuovi (da contattare): per il pallino sulla scheda della casa.
export async function newVisitors(propertyId: string): Promise<number> {
  if (!UUID.test(propertyId)) return 0;
  const r = await rows<{ id: string }>(
    `house_views?select=id&property_id=eq.${q(propertyId)}&visit_requested_at=not.is.null&seller_status=eq.nuovo`,
  );
  return r.length;
}

// Una richiesta di visita di questa casa (per la foto di chi l'ha fatta).
export async function getVisit(propertyId: string, viewId: string): Promise<HouseView | null> {
  if (!UUID.test(propertyId) || !UUID.test(viewId)) return null;
  const [v] = await rows<HouseView>(`house_views?select=*&id=eq.${q(viewId)}&property_id=eq.${q(propertyId)}`);
  return v?.visit_requested_at ? v : null;
}
