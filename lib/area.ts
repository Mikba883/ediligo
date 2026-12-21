import type { Property } from "@/lib/accounts";
import { DOC_KINDS, type DocKindId, type DocStatus } from "@/lib/documents";

// Area riservata (home B): due livelli. Free = consulenza e lista dei documenti.
// Premium = il piano Essenziale (pacchetto "base", o "completo" per chi l'ha già): carichi i documenti,
// l'AI li legge, semaforo, proposta e preliminare precompilati.

export const isPremium = (p: Property | null) => p?.package === "base" || p?.package === "completo";
export const planLabel = (p: Property | null) => (isPremium(p) ? "Supporto Completo" : "Free");

export const initials = (name: string | null | undefined) =>
  (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]!.toUpperCase())
    .join("") || "Tu";

export const fmtPhone = (p: string) => p.replace(/^\+39(\d{3})(\d{3})(\d+)$/, "+39 $1 $2 $3");

export const REQUIRED: DocKindId[] = DOC_KINDS.filter((k) => k.required).map((k) => k.id);

// Un documento "c'è" quando è caricato e si legge (anche se c'è qualcosa da sistemare).
export const present = (st: DocStatus | undefined) => st === "ok" || st === "attenzione" || st === "caricato";

export function missingRequired(docs: { kind: string; status: DocStatus }[]): DocKindId[] {
  const by = new Map(docs.map((d) => [d.kind, d.status]));
  return REQUIRED.filter((k) => !present(by.get(k)));
}
