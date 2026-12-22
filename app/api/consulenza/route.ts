import { after, NextResponse } from "next/server";
import { createProperty, getAccount, getProperty, upsertAccount } from "@/lib/accounts";
import { cleanAnswers } from "@/lib/consulenza";
import { saveLead } from "@/lib/leads";
import { ensureMappa } from "@/lib/mappa-casa";
import { normalizeItalianMobile } from "@/lib/otp";
import { SESSION_COOKIE, cookieOptions, createSessionValue, sessionPhone } from "@/lib/session";
import { isComuneServito } from "@/lib/comuni-milano";

// Richiesta di consulenza gratuita (home B). Niente codice SMS:
// - salva sempre il contatto con le risposte;
// - se il numero è nuovo, crea l'account e la casa e apre la sessione: si entra subito nell'area riservata;
// - se il numero ha già un account, NON apre la sessione (chiunque potrebbe scrivere il numero di un altro):
//   la richiesta viene salvata e basta.
export const maxDuration = 45;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  // Milano e i comuni della Città metropolitana.
  const city = str(body.city, 60) || "Milano";
  const email = str(body.email, 200);
  const phone = normalizeItalianMobile(str(body.phone, 30));
  const answers = cleanAnswers(body.answers);

  if (name.length < 2) return NextResponse.json({ error: "Scrivi il tuo nome." }, { status: 400 });
  if (!phone) return NextResponse.json({ error: "Scrivi un numero di cellulare italiano." }, { status: 400 });
  if (!email || !EMAIL.test(email)) return NextResponse.json({ error: "L'email non sembra giusta." }, { status: 400 });
  if (body.privacyConsent !== true) return NextResponse.json({ error: "Serve il consenso privacy." }, { status: 400 });
  if (address.length < 4) return NextResponse.json({ error: "Manca l'indirizzo della casa." }, { status: 400 });
  if (!isComuneServito(city))
    return NextResponse.json({ error: "Per ora seguiamo le case nei comuni della Città metropolitana di Milano." }, { status: 400 });

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Il modulo non è ancora collegato: riprova tra qualche giorno." }, { status: 503 });
  }

  const existing = await getAccount(phone);
  const account = existing ?? (await upsertAccount(phone, name));
  const fullAddress = `${address}, ${city}`;
  // Chi è già dentro con lo stesso numero aggiunge un altro immobile; un numero già registrato ma non loggato no.
  const loggedIn = Boolean(existing && (await sessionPhone()) === phone);
  const propertyId =
    account && (!existing || loggedIn)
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

  if (existing && !loggedIn) {
    return saved
      ? NextResponse.json({ ok: true, exists: true })
      : NextResponse.json({ error: "Non riusciamo a salvare la richiesta. Riprova tra poco." }, { status: 502 });
  }
  if (!account || !propertyId) {
    return NextResponse.json({ error: "Non riusciamo a creare la tua area. Riprova tra poco." }, { status: 502 });
  }
  // La mappa della casa si prepara dopo la risposta: quando il venditore apre la scheda è già pronta.
  after(async () => {
    const p = await getProperty(account.id, propertyId);
    if (p) await ensureMappa(p, account.id);
  });
  const out = NextResponse.json({ ok: true, saved, propertyId });
  const session = createSessionValue(phone);
  if (session) out.cookies.set(SESSION_COOKIE, session, cookieOptions);
  return out;
}
