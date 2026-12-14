import { NextResponse } from "next/server";
import { getAccount, getProperty, patchHouse } from "@/lib/accounts";
import { casaPath, deleteFoto, fotoResponse, putFoto, readUpload } from "@/lib/foto";
import { sessionPhone } from "@/lib/session";

// La foto della casa, per la scheda dell'immobile. house.foto = data dell'ultima foto (serve anche a rinfrescare la cache).
async function own(id: string) {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  const p = account ? await getProperty(account.id, id) : null;
  return account && p ? { account, p } : null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const o = await own((await params).id);
  return o ? fotoResponse(casaPath(o.account.id, o.p.id)) : new Response(null, { status: 404 });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const o = await own((await params).id);
  if (!o) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });
  const up = await readUpload(req);
  if (typeof up === "string") return NextResponse.json({ error: up }, { status: 400 });
  if (!(await putFoto(casaPath(o.account.id, o.p.id), up.body, up.mime)))
    return NextResponse.json({ error: "Non riusciamo a salvare la foto. Riprova tra poco." }, { status: 502 });
  await patchHouse(o.account.id, o.p.id, { foto: new Date().toISOString() });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const o = await own((await params).id);
  if (!o) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });
  await deleteFoto(casaPath(o.account.id, o.p.id));
  await patchHouse(o.account.id, o.p.id, { foto: null });
  return NextResponse.json({ ok: true });
}
