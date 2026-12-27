import { NextResponse } from "next/server";
import { getAccount } from "@/lib/accounts";
import { ID_TYPES, MAX_ID, deleteIdentita, getIdentita, isIdDocKind, linkIdentita } from "@/lib/identita";
import { numeroDaConfermare, sessionPhone } from "@/lib/session";

// I documenti personali (identità, codice fiscale, mutuo, stato civile): solo il titolare li carica, li apre e li cancella.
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

// Il link per caricare il file direttamente nell'archivio.
export async function POST(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const m = await me((await params).kind);
  if (!m) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { mime?: unknown; size?: unknown } | null;
  if (typeof b?.mime !== "string" || !ID_TYPES.includes(b.mime)) return NextResponse.json({ error: "Carica un PDF o una foto (JPG, PNG o WebP)." }, { status: 400 });
  if (typeof b.size !== "number" || b.size <= 0 || b.size > MAX_ID)
    return NextResponse.json({ error: "Il file deve pesare al massimo 10 MB." }, { status: 400 });
  const conferma = await numeroDaConfermare();
  if (conferma) return NextResponse.json({ error: "Per caricare i documenti conferma il tuo cellulare.", conferma }, { status: 403 });
  const uploadUrl = await linkIdentita(m.account.id, m.kind);
  return uploadUrl
    ? NextResponse.json({ uploadUrl })
    : NextResponse.json({ error: "Non riusciamo a salvare il documento. Riprova tra poco." }, { status: 502 });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const m = await me((await params).kind);
  if (!m) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  return (await deleteIdentita(m.account.id, m.kind))
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Non riusciamo a cancellarlo. Riprova." }, { status: 502 });
}
