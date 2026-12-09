import { NextResponse } from "next/server";
import { getAccount, getProperty } from "@/lib/accounts";
import { AiRefusal, aiConfigured, findComparables } from "@/lib/ai-report";
import { parseReportInput } from "@/lib/report-schema";
import { readReportToken } from "@/lib/report-token";
import { canStartReport, markFailed, saveComparables, startReport } from "@/lib/reports-db";

// Passaggio 1 del report: cerca annunci simili in zona.
export const maxDuration = 300;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { token?: string; input?: unknown; propertyId?: string };
  const phone = readReportToken(body.token);
  if (!phone) {
    return NextResponse.json({ error: "Verifica il cellulare per ricevere il report." }, { status: 401 });
  }
  const input = parseReportInput(body.input);
  if (!input) return NextResponse.json({ error: "Mancano dei dati della casa. Rifai la valutazione." }, { status: 400 });
  if (!aiConfigured()) {
    return NextResponse.json({ error: "Il report con l'AI non è ancora attivo. Riprova tra qualche giorno." }, { status: 503 });
  }

  let id: string;
  try {
    if (!(await canStartReport(phone))) {
      return NextResponse.json({ error: "Hai già chiesto 3 report oggi. Riprova domani." }, { status: 429 });
    }
    // Il report si collega alla casa salvata nell'account, solo se è dello stesso telefono.
    let propertyId: string | null = null;
    if (typeof body.propertyId === "string") {
      const account = await getAccount(phone);
      if (account && (await getProperty(account.id, body.propertyId))) propertyId = body.propertyId;
    }
    id = await startReport(phone, input, propertyId);
  } catch {
    return NextResponse.json({ error: "Non riusciamo a registrare la richiesta. Riprova tra poco." }, { status: 502 });
  }

  try {
    const { text, searches } = await findComparables(input);
    await saveComparables(id, phone, text);
    return NextResponse.json({ id, comparables: text, searches });
  } catch (e) {
    await markFailed(id, phone, e);
    console.error("report/comparables", e);
    const msg =
      e instanceof AiRefusal
        ? "Non siamo riusciti a cercare gli annunci per questa casa."
        : "La ricerca degli annunci non è riuscita. Riprova tra poco.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
