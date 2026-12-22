import { NextResponse } from "next/server";
import { listForSale, normCodice } from "@/lib/compratori";
import { listingTitle } from "@/lib/listing";
import { isSegretaria, matchStreet } from "@/lib/segretaria";
import { annuncioOf, codiceOf, comuneOf } from "@/lib/vendita";

// La segretaria virtuale cerca la casa di cui parla chi chiama, con la via o con il codice.
// Riceve solo quello che chi compra vede già nell'annuncio: mai il numero civico, il proprietario o i suoi contatti.
export async function POST(req: Request) {
  if (!isSegretaria(req)) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const via = typeof b.via === "string" ? b.via.slice(0, 120) : "";
  const codice = normCodice(b.codice);
  const all = await listForSale();
  if (!all) return NextResponse.json({ ok: false, messaggio: "Ricerca non disponibile in questo momento." });

  const byCode = codice ? all.filter((p) => codiceOf(p) === codice) : [];
  const found = byCode.length ? byCode : via ? all.filter((p) => matchStreet(via, p.address, comuneOf(p))) : [];
  return NextResponse.json({
    ok: true,
    trovate: found.length,
    case: found.slice(0, 4).map((p) => {
      const a = annuncioOf(p);
      return {
        codice: codiceOf(p),
        titolo: listingTitle(p),
        comune: comuneOf(p),
        prezzo_euro: a?.prezzo ?? null,
        metri_quadri: a?.mq ?? null,
        locali: a?.locali ?? null,
        bagni: a?.bagni ?? null,
        piano: a?.piano ?? null,
        spese_condominiali_euro_al_mese: a?.spese ?? null,
        punti_forti: a?.plus ?? [],
        annuncio: a?.testo.slice(0, 2500) ?? null,
      };
    }),
  });
}
