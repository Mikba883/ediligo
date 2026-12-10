import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminCookieOptions, adminLoginMode, checkAdminPassword, createAdminValue, isAdminPhone } from "@/lib/admin";
import { DEMO_CODE, allowSend, checkCode, normalizeItalianMobile, sendCode } from "@/lib/otp";

// Login admin in due passi: 1) il cellulare (deve essere tra gli admin) 2) il codice SMS o la password.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { step?: string; phone?: string; code?: string; password?: string };
  const phone = normalizeItalianMobile(body.phone ?? "");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const mode = adminLoginMode();
  if (mode === "off") {
    return NextResponse.json({ error: "Accesso admin non configurato: serve Twilio oppure ADMIN_PASSWORD." }, { status: 503 });
  }
  if (!allowSend(`admin-ip:${ip}`, 20)) return NextResponse.json({ error: "Troppi tentativi. Riprova tra 10 minuti." }, { status: 429 });
  // Stesso messaggio per numero sbagliato e codice sbagliato: non diciamo quali numeri sono admin.
  const denied = () => NextResponse.json({ error: "Accesso non riuscito. Controlla numero e codice." }, { status: 403 });

  if (body.step === "start") {
    if (!phone) return NextResponse.json({ error: "Scrivi un cellulare italiano." }, { status: 400 });
    if (mode === "sms" && isAdminPhone(phone)) {
      if (!allowSend(`admin-p:${phone}`, 5)) return NextResponse.json({ error: "Troppi codici. Riprova tra 10 minuti." }, { status: 429 });
      const sent = await sendCode(phone);
      if (!sent.ok) return NextResponse.json({ error: sent.error }, { status: 503 });
    }
    return NextResponse.json({ ok: true, phone, mode });
  }

  if (!phone || !isAdminPhone(phone)) return denied();
  let ok = false;
  if (mode === "sms") ok = await checkCode(phone, (body.code ?? "").replace(/\D/g, ""));
  else if (mode === "password") ok = checkAdminPassword(body.password ?? "");
  else ok = (body.code ?? "").replace(/\D/g, "") === DEMO_CODE;
  if (!ok) return denied();

  const value = createAdminValue(phone);
  if (!value) return NextResponse.json({ error: "Manca la chiave segreta del server." }, { status: 503 });
  const out = NextResponse.json({ ok: true });
  out.cookies.set(ADMIN_COOKIE, value, adminCookieOptions);
  return out;
}
