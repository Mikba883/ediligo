import { NextResponse } from "next/server";
import { getAccount, getProperty } from "@/lib/accounts";
import { fileUrl } from "@/lib/documents";
import { inviata, ritira } from "@/lib/proposte";
import { sessionPhone } from "@/lib/session";

async function casa(id: string) {
  const phone = await sessionPhone();
  const me = phone ? await getAccount(phone) : null;
  return me ? getProperty(me.id, id) : null;
}
type P = { params: Promise<{ id: string; docId: string }> };

// Chi vende scarica la copia firmata da chi compra.
export async function GET(_req: Request, { params }: P) {
  const { id, docId } = await params;
  const p = await casa(id);
  const x = p ? await inviata(p.id, docId) : null;
  const url = x?.firmata_at ? await fileUrl(x) : null;
  return url ? NextResponse.redirect(url) : new Response(null, { status: 404 });
}

// La ritira, finché non è firmata: chi compra non la vede più.
export async function DELETE(_req: Request, { params }: P) {
  const { id, docId } = await params;
  const p = await casa(id);
  if (!p) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });
  return (await ritira(p.id, docId))
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Non si può più ritirare: forse è già firmata. Ricarica la pagina." }, { status: 409 });
}
