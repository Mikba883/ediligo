import { NextResponse } from "next/server";
import { listForSale, normCodice, type Listing } from "@/lib/compratori";
import { listingTitle } from "@/lib/listing";
import { farFrom, hasWanted, isSegretaria, matchStreet, maybeStreet, parseWanted, streetName } from "@/lib/segretaria";
import { annuncioOf, codiceOf, comuneOf } from "@/lib/vendita";

// La segretaria virtuale cerca la casa di cui parla chi chiama: con il codice, con la via o da come la descrive
// (comune, zona, prezzo, locali). Solo case Premium con il codice.
// Riceve solo quello che chi compra vede già nell'annuncio e la via: mai il numero civico, il proprietario o i suoi contatti.
// "trovata_con" dice quanto fidarsi: con "via_simile" e "descrizione" la segretaria deve farsi confermare la casa.
type Come = "codice" | "via" | "via_simile" | "descrizione";

export async function POST(req: Request) {
  if (!isSegretaria(req)) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const via = typeof b.via === "string" ? b.via.slice(0, 120) : "";
  const codice = normCodice(b.codice);
  const wanted = parseWanted(b);
  const all = await listForSale();
  if (!all) return NextResponse.json({ ok: false, messaggio: "Ricerca non disponibile in questo momento." });

  const describe = () =>
    all
      .flatMap((p) => {
        const a = annuncioOf(p);
        const far = farFrom(wanted, {
          comune: comuneOf(p),
          address: p.address,
          testo: `${a?.titolo ?? ""} ${a?.testo ?? ""}`,
          prezzo: a?.prezzo ?? null,
          locali: a?.locali ?? null,
        });
        return far === null ? [] : [{ p, far }];
      })
      .sort((x, y) => x.far - y.far)
      .map((x) => x.p);

  const steps: [Come, () => Listing[]][] = [
    ["codice", () => (codice ? all.filter((p) => codiceOf(p) === codice) : [])],
    ["via", () => (via ? all.filter((p) => matchStreet(via, p.address, comuneOf(p))) : [])],
    ["via_simile", () => (via ? all.filter((p) => maybeStreet(via, p.address)) : [])],
    ["descrizione", () => (hasWanted(wanted) ? describe() : [])],
  ];
  let found: Listing[] = [];
  let come: Come | null = null;
  for (const [name, run] of steps) {
    found = run();
    if (found.length) {
      come = name;
      break;
    }
  }

  return NextResponse.json({
    ok: true,
    trovate: found.length,
    trovata_con: come,
    case: found.slice(0, 4).map((p) => {
      const a = annuncioOf(p);
      return {
        codice: codiceOf(p),
        titolo: listingTitle(p),
        via: streetName(p.address),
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
