import { NextResponse } from "next/server";
import { getAccount } from "@/lib/accounts";
import { deleteFoto, fotoResponse, profiloPath, putFoto, readUpload } from "@/lib/foto";
import { sessionPhone } from "@/lib/session";

// La foto profilo dell'account: la vede solo chi è dentro con quell'account.
async function me() {
  const phone = await sessionPhone();
  return phone ? await getAccount(phone) : null;
}

export async function GET() {
  const a = await me();
  return a ? fotoResponse(profiloPath(a.id)) : new Response(null, { status: 401 });
}

export async function POST(req: Request) {
  const a = await me();
  if (!a) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  const up = await readUpload(req);
  if (typeof up === "string") return NextResponse.json({ error: up }, { status: 400 });
  return (await putFoto(profiloPath(a.id), up.body, up.mime))
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Non riusciamo a salvare la foto. Riprova tra poco." }, { status: 502 });
}

export async function DELETE() {
  const a = await me();
  if (!a) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  await deleteFoto(profiloPath(a.id));
  return NextResponse.json({ ok: true });
}
