import { NextResponse } from "next/server";
import { getAccount, getProperty } from "@/lib/accounts";
import { DOC_TYPES, MAX_DOC_BYTES, docsToday, isDocKind, isIdKind, startUpload, type DocMime } from "@/lib/documents";
import { isPremium } from "@/lib/area";
import { numeroDaConfermare, sessionPhone } from "@/lib/session";

// Passo 1 del caricamento: controlla piano, tipo e dimensione, crea la riga e un link firmato
// con cui il browser carica il file direttamente su Supabase Storage.
const MAX_PER_DAY = 40;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  if (!account) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });

  const property = await getProperty(account.id, (await params).id);
  if (!property) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });
  if (!isPremium(property)) {
    return NextResponse.json({ error: "Per caricare i documenti serve il Supporto Completo." }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as { kind?: unknown; filename?: unknown; mime?: unknown; size?: unknown } | null;
  const { kind, filename, mime, size } = body ?? {};
  if (!isDocKind(kind) && !isIdKind(kind)) return NextResponse.json({ error: "Documento non valido." }, { status: 400 });
  if (!DOC_TYPES.includes(mime as DocMime)) {
    return NextResponse.json({ error: "Carica un PDF o una foto (JPG, PNG o WebP)." }, { status: 400 });
  }
  if (typeof size !== "number" || size <= 0 || size > MAX_DOC_BYTES) {
    return NextResponse.json({ error: "Il file deve pesare al massimo 10 MB." }, { status: 400 });
  }
  if ((await docsToday(account.id)) >= MAX_PER_DAY) {
    return NextResponse.json({ error: "Hai caricato molti file oggi. Riprova domani." }, { status: 429 });
  }

  const conferma = await numeroDaConfermare();
  if (conferma) return NextResponse.json({ error: "Per caricare i documenti conferma il tuo cellulare.", conferma }, { status: 403 });

  const name = typeof filename === "string" && filename.trim() ? filename.trim() : "documento";
  const started = await startUpload(account.id, property.id, kind, name, mime as DocMime, size);
  return started
    ? NextResponse.json({ id: started.doc.id, uploadUrl: started.uploadUrl })
    : NextResponse.json({ error: "Non riusciamo a preparare il caricamento. Riprova tra poco." }, { status: 502 });
}
