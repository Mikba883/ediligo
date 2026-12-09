import { NextResponse } from "next/server";
import { AiRefusal, aiConfigured, writeReport, type Photo } from "@/lib/ai-report";
import { parseReportInput } from "@/lib/report-schema";
import { readReportToken } from "@/lib/report-token";
import { loadStarted, markFailed, saveReport } from "@/lib/reports-db";

// Passaggio 2 del report: foto + dati + annunci trovati → report.
export const maxDuration = 300;

const MAX_PHOTOS = 12;
const MAX_PHOTO_CHARS = 1_500_000; // circa 1,1 MB per foto, dopo il ridimensionamento nel browser
const TYPES: Photo["mediaType"][] = ["image/jpeg", "image/png", "image/webp"];

function parsePhotos(raw: unknown): Photo[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_PHOTOS) return null;
  const photos: Photo[] = [];
  for (const p of raw) {
    const { mediaType, data } = (p ?? {}) as Record<string, unknown>;
    if (!TYPES.includes(mediaType as Photo["mediaType"])) return null;
    if (typeof data !== "string" || data.length > MAX_PHOTO_CHARS || !/^[A-Za-z0-9+/=]+$/.test(data)) return null;
    photos.push({ mediaType: mediaType as Photo["mediaType"], data });
  }
  return photos;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    token?: string;
    id?: string;
    input?: unknown;
    comparables?: string;
    photos?: unknown;
  };
  const phone = readReportToken(body.token);
  if (!phone) return NextResponse.json({ error: "Verifica il cellulare per ricevere il report." }, { status: 401 });
  if (typeof body.id !== "string") return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
  const photos = parsePhotos(body.photos);
  if (!photos) {
    return NextResponse.json({ error: `Carica al massimo ${MAX_PHOTOS} foto, in formato JPG, PNG o WebP.` }, { status: 400 });
  }
  if (!aiConfigured()) {
    return NextResponse.json({ error: "Il report con l'AI non è ancora attivo. Riprova tra qualche giorno." }, { status: 503 });
  }

  // Con Supabase i dati e gli annunci si rileggono dall'archivio; senza (sviluppo) arrivano dal browser.
  const started = await loadStarted(body.id, phone);
  if (process.env.SUPABASE_URL && !body.id.startsWith("locale-") && !started) {
    return NextResponse.json({ error: "Richiesta non trovata. Ricomincia il report." }, { status: 404 });
  }
  const input = started?.input ?? parseReportInput(body.input);
  const comparables = started?.comparables ?? (typeof body.comparables === "string" ? body.comparables.slice(0, 20000) : "");
  if (!input) return NextResponse.json({ error: "Mancano dei dati della casa. Rifai la valutazione." }, { status: 400 });
  if (started?.status === "done") {
    return NextResponse.json({ error: "Questo report è già stato scritto." }, { status: 409 });
  }

  try {
    const report = await writeReport(input, comparables || "Nessun annuncio simile disponibile.", photos);
    await saveReport(body.id, phone, report, photos.length + input.photoUrls.length);
    return NextResponse.json({ report });
  } catch (e) {
    await markFailed(body.id, phone, e);
    console.error("report/generate", e);
    const msg =
      e instanceof AiRefusal ? "Non siamo riusciti a scrivere il report per questa casa." : "Il report non è riuscito. Riprova tra poco.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
