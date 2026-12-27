import { NextResponse } from "next/server";
import { getAccount, upsertAccount } from "@/lib/accounts";
import { BUDGET, MUTUO, TEMPI, normCodice, pick, saveBuyer } from "@/lib/compratori";
import { saveLead } from "@/lib/leads";
import { normalizeItalianMobile } from "@/lib/otp";
import { SESSION_COOKIE, cookieOptions, createSessionValue, sessionPhone } from "@/lib/session";

// Registrazione di chi compra (pagina "Trova casa") e aggiornamento del suo profilo (tab Cosa cerchi).
// Come la consulenza: niente codice SMS per un numero nuovo, si entra subito nell'app.
// Un numero che ha già un account ma non è dentro NON apre la sessione: deve entrare con il codice SMS.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    return NextResponse.json({ error: "Il modulo non è ancora collegato: riprova tra qualche giorno." }, { status: 503 });

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const email = str(body.email, 200);
  const profile = {
    email: email || null,
    budget: pick(BUDGET, body.budget),
    mutuo: pick(MUTUO, body.mutuo),
    tempi: pick(TEMPI, body.tempi),
    zona: str(body.zona, 120) || null,
    note: str(body.note, 500) || null,
  };
  const codice = normCodice(body.codice);
  const next = codice ? `/area/compra?codice=${codice}` : "/area/compra?benvenuto=1";

  if (!profile.budget) return NextResponse.json({ error: "Scegli il tuo budget." }, { status: 400 });
  if (!profile.mutuo) return NextResponse.json({ error: "Dicci se ti serve il mutuo." }, { status: 400 });
  if (!profile.tempi) return NextResponse.json({ error: "Dicci entro quando vuoi comprare." }, { status: 400 });
  if (email && !EMAIL.test(email)) return NextResponse.json({ error: "L'email non sembra giusta." }, { status: 400 });

  // Già dentro (da venditore o da compratore): aggiorniamo solo il profilo.
  const me = await sessionPhone();
  const mine = me ? await getAccount(me) : null;
  if (mine) {
    if (!(await saveBuyer(mine.id, profile)))
      return NextResponse.json({ error: "Non riusciamo a salvare il profilo. Riprova tra poco." }, { status: 502 });
    return NextResponse.json({ ok: true, next });
  }

  const name = str(body.name, 120);
  const phone = normalizeItalianMobile(str(body.phone, 30));
  if (name.length < 2) return NextResponse.json({ error: "Scrivi il tuo nome." }, { status: 400 });
  if (!phone) return NextResponse.json({ error: "Scrivi un numero di cellulare italiano." }, { status: 400 });
  if (!email) return NextResponse.json({ error: "Scrivi la tua email." }, { status: 400 });
  if (body.privacyConsent !== true) return NextResponse.json({ error: "Serve il consenso privacy." }, { status: 400 });

  const existing = await getAccount(phone);
  const account = existing ?? (await upsertAccount(phone, name));
  await saveLead({
    name,
    phone,
    email,
    phone_verified: false,
    zone: profile.zona,
    need: "Compra casa",
    survey: { ...profile, codice },
    privacy_consent: true,
    marketing_consent: body.marketingConsent === true,
    source_page: "compra-casa",
    account_id: account?.id ?? null,
  });
  if (existing) return NextResponse.json({ ok: true, exists: true, next });
  if (!account) return NextResponse.json({ error: "Non riusciamo a creare il tuo account. Riprova tra poco." }, { status: 502 });

  // Se la migrazione 0012 non c'è ancora il profilo non si salva, ma l'account sì: lo richiediamo nel tab Cosa cerchi.
  await saveBuyer(account.id, profile);
  const out = NextResponse.json({ ok: true, next });
  const session = createSessionValue(phone);
  if (session) out.cookies.set(SESSION_COOKIE, session, cookieOptions);
  return out;
}
