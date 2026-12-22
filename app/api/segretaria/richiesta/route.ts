import { NextResponse, after } from "next/server";
import { avvisa, findByCodice, justAsked, normCodice, saveCall } from "@/lib/compratori";
import { isSegretaria, parseCall } from "@/lib/segretaria";

// La segretaria virtuale lascia la richiesta di chi ha chiamato: il venditore la trova in "Chi è interessato alla tua casa".
// "messaggio" lo legge la segretaria, così non dice di aver passato una richiesta che non è stata salvata.
export async function POST(req: Request) {
  if (!isSegretaria(req)) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const no = (messaggio: string) => NextResponse.json({ ok: false, messaggio });
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const codice = normCodice(b.codice);
  const p = codice ? await findByCodice(codice) : null;
  if (!p) return no("Casa non trovata: cerca di nuovo la casa e usa il codice che ricevi.");
  const call = parseCall(b);
  if (typeof call === "string") return no(call);
  const quiet = await justAsked(p.id);
  const saved = await saveCall(p.id, call);
  if (!saved) return no("Richiesta non salvata. Scusati e invita a riprovare più tardi.");
  if (saved === "nuova" && !quiet) after(() => avvisa(p, new URL(req.url).origin));
  return NextResponse.json({ ok: true, messaggio: "Richiesta passata al proprietario." });
}
