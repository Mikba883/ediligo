import { NextResponse } from "next/server";
import { createProperty, phoneHasAccount, upsertAccount } from "@/lib/accounts";
import { checkCode, normalizeItalianMobile } from "@/lib/otp";
import { createReportToken } from "@/lib/report-token";
import { SESSION_COOKIE, cookieOptions, createSessionValue } from "@/lib/session";

// Verifica il codice. Se è giusto:
// - crea l'account (o ritrova quello del numero) e apre la sessione: il cliente resta collegato e può tornare;
// - se arriva da una valutazione, salva la casa nell'account e il contatto.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    phone?: string;
    code?: string;
    name?: string;
    need?: string;
    zone?: string;
    payload?: unknown;
    house?: unknown;
    login?: boolean;
    privacyConsent?: boolean;
    marketingConsent?: boolean;
  };
  const phone = normalizeItalianMobile(body.phone ?? "");
  const code = (body.code ?? "").replace(/\D/g, "");
  if (!phone || code.length !== 6) {
    return NextResponse.json({ error: "Inserisci il codice di 6 cifre che ti abbiamo mandato." }, { status: 400 });
  }
  if (body.privacyConsent !== true) {
    return NextResponse.json({ error: "Serve il consenso privacy." }, { status: 400 });
  }
  if (!(await checkCode(phone, code))) {
    return NextResponse.json({ error: "Codice non valido o scaduto. Controlla l'SMS o richiedine uno nuovo." }, { status: 400 });
  }

  // Chi entra dal login con un numero mai visto non riceve un account vuoto: gli chiediamo se vende o compra.
  // Lo diciamo solo dopo il codice SMS, così nessuno può scoprire chi è registrato.
  if (body.login && (await phoneHasAccount(phone)) === false) return NextResponse.json({ ok: true, isNew: true });

  const account = await upsertAccount(phone, body.name);
  const house = body.house && typeof body.house === "object" ? (body.house as Record<string, unknown>) : null;
  const valuation = body.payload && typeof body.payload === "object" ? (body.payload as Record<string, unknown>) : null;
  const propertyId = account && house && !body.login ? await createProperty(account.id, house, valuation) : null;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let saved = false;
  if (url && key && !body.login) {
    const res = await fetch(`${url}/rest/v1/leads`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        name: (body.name ?? "").trim().slice(0, 120) || "Senza nome",
        phone,
        phone_verified: true,
        zone: body.zone?.slice(0, 80) ?? null,
        need: (body.need ?? "Valutazione").slice(0, 80),
        valuation: valuation,
        privacy_consent: true,
        marketing_consent: body.marketingConsent === true,
        source_page: "valuta",
        account_id: account?.id ?? null,
      }),
    }).catch(() => null);
    saved = Boolean(res?.ok);
  }

  // Permesso per chiedere il report con l'AI (valido 24 ore).
  const out = NextResponse.json({ ok: true, saved, account: Boolean(account), propertyId, reportToken: createReportToken(phone) });
  const session = account ? createSessionValue(phone, true) : null;
  if (session) out.cookies.set(SESSION_COOKIE, session, cookieOptions);
  return out;
}
