import { NextResponse } from "next/server";
import { ExtractRefusal, extractFromDocs, extractFromListing, type DocFile } from "@/lib/ai-extract";
import { aiConfigured } from "@/lib/ai-report";
import { canExtract, ipHash, logExtraction } from "@/lib/extractions-db";
import { parseListingUrl } from "@/lib/valuation";

// Legge i dati della casa da un annuncio o da documenti, per compilare la scheda da confermare.
export const maxDuration = 120;

const MAX_FILES = 4;
const MAX_TOTAL_CHARS = 4_200_000; // circa 3 MB di file in tutto: il corpo della richiesta su Vercel arriva a 4,5 MB
const TYPES: DocFile["mediaType"][] = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

function parseFiles(raw: unknown): DocFile[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_FILES) return null;
  let total = 0;
  const files: DocFile[] = [];
  for (const f of raw) {
    const { mediaType, data } = (f ?? {}) as Record<string, unknown>;
    if (!TYPES.includes(mediaType as DocFile["mediaType"])) return null;
    if (typeof data !== "string" || !/^[A-Za-z0-9+/=]+$/.test(data)) return null;
    total += data.length;
    files.push({ mediaType: mediaType as DocFile["mediaType"], data });
  }
  return total <= MAX_TOTAL_CHARS ? files : null;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { kind?: string; url?: string; files?: unknown };
  if (body.kind !== "link" && body.kind !== "documenti") {
    return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
  }
  const kind = body.kind;
  const listing = kind === "link" ? parseListingUrl(String(body.url ?? "")) : null;
  if (listing && !listing.ok) return NextResponse.json({ error: listing.error }, { status: 400 });
  const files = kind === "documenti" ? parseFiles(body.files) : null;
  if (kind === "documenti" && !files) {
    return NextResponse.json({ error: `Carica da 1 a ${MAX_FILES} file, PDF o foto, al massimo 3 MB in tutto.` }, { status: 400 });
  }
  if (!aiConfigured()) {
    return NextResponse.json({ error: "La lettura automatica non è ancora attiva. Rispondi alle domande: ci vogliono 2 minuti." }, { status: 503 });
  }

  const hash = ipHash(req);
  try {
    if (!(await canExtract(hash))) {
      return NextResponse.json({ error: "Hai fatto molte letture oggi. Rispondi alle domande, oppure riprova domani." }, { status: 429 });
    }
  } catch {
    return NextResponse.json({ error: "Servizio non raggiungibile. Riprova tra poco." }, { status: 502 });
  }

  try {
    const data = listing?.ok ? await extractFromListing(listing.url) : await extractFromDocs(files!);
    await logExtraction(hash, kind, data.leggibile);
    if (!data.leggibile) {
      const msg =
        kind === "link"
          ? "Non riusciamo ad aprire questo annuncio: alcuni portali bloccano la lettura automatica."
          : "Non riusciamo a leggere questi file. Prova con un PDF o con foto più nitide.";
      return NextResponse.json({ error: msg }, { status: 422 });
    }
    return NextResponse.json({ data });
  } catch (e) {
    await logExtraction(hash, kind, false);
    console.error("estrai", e);
    const msg = e instanceof ExtractRefusal ? "Non riusciamo a leggere questo contenuto." : "La lettura non è riuscita. Riprova tra poco.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
