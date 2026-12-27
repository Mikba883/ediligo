import { NextResponse } from "next/server";
import { getAccount } from "@/lib/accounts";
import { DOC_TYPES, MAX_DOC_BYTES, fileUrl, type DocMime } from "@/lib/documents";
import { linkFirmata, ricevuta, segnaFirmata } from "@/lib/proposte";
import { sessionPhone } from "@/lib/session";

type P = { params: Promise<{ docId: string }> };
async function mia(params: P["params"]) {
  const phone = await sessionPhone();
  const me = phone ? await getAccount(phone) : null;
  return me ? ricevuta(me.id, (await params).docId) : null;
}
const no = (error: string, status: number) => NextResponse.json({ error }, { status });

// Chi compra riapre la copia firmata che ha caricato.
export async function GET(_req: Request, { params }: P) {
  const x = await mia(params);
  const url = x?.firmata_at ? await fileUrl(x) : null;
  return url ? NextResponse.redirect(url) : new Response(null, { status: 404 });
}

// Passo 1: il link per caricare la copia firmata direttamente nell'archivio.
export async function POST(req: Request, { params }: P) {
  const x = await mia(params);
  if (!x) return no("Documento non trovato: forse chi vende l'ha ritirato.", 404);
  if (x.firmata_at) return no("Hai già mandato la copia firmata.", 409);
  const b = (await req.json().catch(() => null)) as { mime?: unknown; size?: unknown } | null;
  if (!DOC_TYPES.includes(b?.mime as DocMime)) return no("Carica un PDF o una foto (JPG, PNG o WebP).", 400);
  if (typeof b?.size !== "number" || b.size <= 0 || b.size > MAX_DOC_BYTES) return no("Il file deve pesare al massimo 10 MB.", 400);
  const link = await linkFirmata(x, b.mime as DocMime);
  return link ? NextResponse.json(link) : no("Non riusciamo a preparare il caricamento. Riprova tra poco.", 502);
}

// Passo 2: il file è arrivato, la segniamo come firmata.
export async function PUT(req: Request, { params }: P) {
  const x = await mia(params);
  if (!x) return no("Documento non trovato: forse chi vende l'ha ritirato.", 404);
  const b = (await req.json().catch(() => null)) as { path?: unknown } | null;
  return typeof b?.path === "string" && (await segnaFirmata(x, b.path))
    ? NextResponse.json({ ok: true })
    : no("La copia firmata non è arrivata. Riprova.", 400);
}
