import { NextResponse } from "next/server";
import { createProperty, getAccount, upsertAccount } from "@/lib/accounts";
import { cleanAnswers } from "@/lib/consulenza";
import { normalizeItalianMobile } from "@/lib/otp";
import { SESSION_COOKIE, cookieOptions, createSessionValue } from "@/lib/session";

// Richiesta di consulenza gratuita (home B). Niente codice SMS:
// - salva sempre il contatto con le risposte;
// - se il numero è nuovo, crea l'account e la casa e apre la sessione: si entra subito nell'area riservata;
// - se il numero ha già un account, NON apre la sessione (chiunque potrebbe scrivere il numero di un altro):
//   per entrare serve il codice SMS, come prima.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function saveLead(row: Record<string, unknown>): Promise<boolean> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const post = (body: Record<string, unknown>) =>
    fetch(`${url}/rest/v1/leads`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(body),
    }).catch(() => null);
  let res = await post(row);
  // Migrazione 0010 non ancora applicata: si salva senza le risposte.
  if (!res?.ok && "survey" in row) {
    const { survey: _drop, ...rest } = row; // eslint-disable-line @typescript-eslint/no-unused-vars
    res = await post(rest);
  }
  if (!res?.ok) console.error("consulenza: contatto non salvato", res?.status, await res?.text().catch(() => ""));
  return Boolean(res?.ok);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    address?: unknown;
    city?: unknown;
    answers?: unknown;
    name?: unknown;
    phone?: unknown;
    email?: unknown;
    privacyConsent?: unknown;
    marketingConsent?: unknown;
  } | null;
  if (!body) return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = str(body.name, 120);
  const address = str(body.address, 160);
  const city = str(body.city, 80) || "Milano";
  const email = str(body.email, 200);
  const phone = normalizeItalianMobile(str(body.phone, 30));
  const answers = cleanAnswers(body.answers);

  if (name.length < 2) return NextResponse.json({ error: "Scrivi il tuo nome." }, { status: 400 });
  if (!phone) return NextResponse.json({ error: "Scrivi un numero di cellulare italiano." }, { status: 400 });
  if (email && !EMAIL.test(email)) return NextResponse.json({ error: "L'email non sembra giusta." }, { status: 400 });
  if (body.privacyConsent !== true) return NextResponse.json({ error: "Serve il consenso privacy." }, { status: 400 });
  if (address.length < 4) return NextResponse.json({ error: "Manca l'indirizzo della casa." }, { status: 400 });

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Il modulo non è ancora collegato: riprova tra qualche giorno." }, { status: 503 });
  }

  const existing = await getAccount(phone);
  const account = existing ?? (await upsertAccount(phone, name));
  const fullAddress = `${address}, ${city}`;
  const propertyId =
    account && !existing
      ? await createProperty(account.id, { address: fullAddress, city, survey: answers, email: email || null }, null, "consulenza")
      : null;

  const saved = await saveLead({
    name,
    phone,
    email: email || null,
    phone_verified: false,
    zone: city,
    need: "Consulenza gratuita",
    survey: { address: fullAddress, ...answers },
    privacy_consent: true,
    marketing_consent: body.marketingConsent === true,
    source_page: "consulenza",
    account_id: account?.id ?? null,
  });

  if (existing) {
    return saved
      ? NextResponse.json({ ok: true, exists: true })
      : NextResponse.json({ error: "Non riusciamo a salvare la richiesta. Riprova tra poco." }, { status: 502 });
  }
  if (!account || !propertyId) {
    return NextResponse.json({ error: "Non riusciamo a creare la tua area. Riprova tra poco." }, { status: 502 });
  }
  const out = NextResponse.json({ ok: true, saved });
  const session = createSessionValue(phone);
  if (session) out.cookies.set(SESSION_COOKIE, session, cookieOptions);
  return out;
}
