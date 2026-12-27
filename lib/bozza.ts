import type { Account, Property } from "@/lib/accounts";
import type { DocFacts, HouseDoc, IdDoc, IdKindId } from "@/lib/documents";
import { fullName, type DraftFacts } from "@/lib/proposta";
import { cityOfZone } from "@/lib/valuation";

// I dati della bozza, letti dai documenti della casa e dai documenti d'identità di chi firma.
// Li usano la pagina della proposta e l'invio a chi compra: così parte la stessa bozza che si vede.
export function bozzaFacts(account: Account, p: Property | null, docs: HouseDoc[], ids: IdDoc[]): DraftFacts {
  const idBy = new Map(ids.map((x) => [x.kind, x]));
  const person = (k: IdKindId) => {
    const c = idBy.get(k)?.check;
    return c?.leggibile && c.documento_identita && fullName(c.persona) ? c.persona : null;
  };
  const by = new Map(docs.map((x) => [x.kind, x]));
  const facts = <K extends keyof DocFacts>(k: K) => (by.get(k)?.check?.fatti as DocFacts[K] | undefined) ?? null;
  const house = (p?.house ?? {}) as Record<string, unknown>;
  const city =
    (typeof house.zoneId === "string" ? cityOfZone(house.zoneId) : null) ||
    (typeof house.city === "string" && house.city.trim() ? house.city.trim() : null) ||
    facts("visura")?.comune ||
    null;
  return {
    address: p?.address ?? null,
    city,
    seller: account.name,
    sellers: [person("id_venditore"), person("id_venditore_2")].filter((x) => x !== null),
    buyerId: person("id_compratore"),
    planimetria: facts("planimetria"),
    visura: facts("visura"),
    provenienza: facts("provenienza"),
    ape: facts("ape"),
    ipotecaria: facts("ipotecaria"),
    pratiche: facts("pratiche"),
  };
}
