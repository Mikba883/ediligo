import { NextResponse, after } from "next/server";
import { getAccount } from "@/lib/accounts";
import { avvisa, getBuyer, getListing, justAsked, requestVisit } from "@/lib/compratori";
import { sessionPhone } from "@/lib/session";

// Chi compra chiede di vedere la casa. Con il suo consenso, il venditore vede nome, cellulare, email e profilo.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const phone = await sessionPhone();
  const me = phone ? await getAccount(phone) : null;
  if (!me) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  const p = await getListing(id);
  if (!p) return NextResponse.json({ error: "Questa casa non è più in vendita." }, { status: 404 });
  if (p.account_id === me.id) return NextResponse.json({ error: "Questa è la tua casa." }, { status: 400 });

  const body = (await req.json().catch(() => null)) as { message?: unknown; consent?: unknown } | null;
  if (body?.consent !== true)
    return NextResponse.json({ error: "Serve il consenso a dare i tuoi contatti al proprietario." }, { status: 400 });
  if (!(await getBuyer(me.id)))
    return NextResponse.json({ error: "Completa prima il tuo profilo di chi compra.", profile: true }, { status: 400 });
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 600) : "";
  const quiet = await justAsked(p.id);
  const saved = await requestVisit(me.id, p.id, message);
  if (!saved)
    return NextResponse.json({ error: "Non riusciamo a mandare la richiesta. Riprova tra poco." }, { status: 502 });
  if (saved === "nuova" && !quiet) after(() => avvisa(p, new URL(req.url).origin));
  return NextResponse.json({ ok: true });
}
