import { NextResponse } from "next/server";
import { createProperty, getAccount, saveValuation } from "@/lib/accounts";
import { createReportToken } from "@/lib/report-token";
import { sessionPhone } from "@/lib/session";

// Salva una nuova valutazione nell'account di chi è già collegato (niente nuovo codice SMS).
export async function POST(req: Request) {
  const phone = await sessionPhone();
  if (!phone) return NextResponse.json({ error: "Accedi di nuovo con il tuo cellulare." }, { status: 401 });
  const account = await getAccount(phone);
  if (!account) return NextResponse.json({ error: "Accedi di nuovo con il tuo cellulare." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { house?: unknown; payload?: unknown; propertyId?: unknown };
  if (!body.house || typeof body.house !== "object") {
    return NextResponse.json({ error: "Mancano i dati della casa." }, { status: 400 });
  }
  const raw = JSON.stringify(body);
  if (raw.length > 60_000) return NextResponse.json({ error: "Dati troppo grandi." }, { status: 413 });
  // Valutazione di una casa che c'è già: si aggiorna quella, non se ne crea un'altra.
  if (typeof body.propertyId === "string") {
    const ok = await saveValuation(
      account.id,
      body.propertyId,
      body.house as Record<string, unknown>,
      body.payload && typeof body.payload === "object" ? (body.payload as Record<string, unknown>) : null,
    );
    if (!ok) return NextResponse.json({ error: "Non riusciamo a salvare la valutazione. Riprova." }, { status: 502 });
    return NextResponse.json({ propertyId: body.propertyId, reportToken: createReportToken(phone) });
  }
  const propertyId = await createProperty(
    account.id,
    body.house as Record<string, unknown>,
    body.payload && typeof body.payload === "object" ? (body.payload as Record<string, unknown>) : null,
  );
  if (!propertyId) return NextResponse.json({ error: "Non riusciamo a salvare la casa. Riprova." }, { status: 502 });
  return NextResponse.json({ propertyId, reportToken: createReportToken(phone) });
}
