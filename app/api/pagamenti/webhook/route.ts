import { NextResponse } from "next/server";
import { applySession, chargeRefunded, sessionExpired } from "@/lib/payments";
import { payMode, validSignature, type StripeSession } from "@/lib/stripe";

// Stripe ci avvisa qui quando un pagamento va a buon fine, scade o viene rimborsato.
// Se qualcosa non si salva rispondiamo 500: Stripe riprova da solo.
type StripeEvent = { type: string; livemode: boolean; data: { object: unknown } };

export async function POST(req: Request) {
  const body = await req.text();
  if (!validSignature(body, req.headers.get("stripe-signature"))) return NextResponse.json({ error: "Firma non valida." }, { status: 400 });
  let e: StripeEvent;
  try {
    e = JSON.parse(body) as StripeEvent;
  } catch {
    return NextResponse.json({ error: "Messaggio non valido." }, { status: 400 });
  }
  if (e.livemode !== (payMode() === "vero")) return NextResponse.json({ ok: true, ignored: true });

  let ok = true;
  if (e.type === "checkout.session.completed" || e.type === "checkout.session.async_payment_succeeded") {
    ok = (await applySession(e.data.object as StripeSession)).result !== "errore";
  } else if (e.type === "checkout.session.expired") {
    ok = await sessionExpired(e.data.object as StripeSession);
  } else if (e.type === "charge.refunded") {
    const c = e.data.object as { refunded?: boolean; payment_intent?: string | null };
    if (c.refunded && c.payment_intent) ok = await chargeRefunded(c.payment_intent);
  }
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Non salvato." }, { status: 500 });
}
