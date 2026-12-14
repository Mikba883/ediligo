import { NextResponse } from "next/server";
import { getAccount } from "@/lib/accounts";
import { ID_TYPES, MAX_ID, deleteIdentita, getIdentita, isIdDocKind, putIdentita } from "@/lib/identita";
import { sessionPhone } from "@/lib/session";

// I documenti di chi compra (identità, codice fiscale, mutuo): solo il titolare li carica, li apre e li cancella.
async function me(kind: string) {
  if (!isIdDocKind(kind)) return null;
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  return account ? { account, kind } : null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const m = await me((await params).kind);
  const file = m ? await getIdentita(m.account.id, m.kind) : null;
  if (!file) return new Response(null, { status: 404 });
  return new Response(file.body, {
    headers: {
      "Content-Type": file.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
    },
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const m = await me((await params).kind);
  if (!m) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  const mime = (req.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!ID_TYPES.includes(mime)) return NextResponse.json({ error: "Carica un PDF o una foto (JPG, PNG)." }, { status: 400 });
  const body = await req.arrayBuffer();
  if (!body.byteLength) return NextResponse.json({ error: "Il file è vuoto." }, { status: 400 });
  if (body.byteLength > MAX_ID) return NextResponse.json({ error: "Il file è troppo grande (massimo 10 MB)." }, { status: 400 });
  if (!(await putIdentita(m.account.id, m.kind, body, mime)))
    return NextResponse.json({ error: "Non riusciamo a salvare il documento. Riprova tra poco." }, { status: 502 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const m = await me((await params).kind);
  if (!m) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  return (await deleteIdentita(m.account.id, m.kind))
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Non riusciamo a cancellarlo. Riprova." }, { status: 502 });
}
