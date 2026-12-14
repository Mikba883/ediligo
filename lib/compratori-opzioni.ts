// Le scelte del profilo di chi compra e gli stati dei visitatori: senza codice del server, si usano anche nei moduli.

export const BUDGET = [
  { id: "fino_200", label: "Fino a 200 mila €" },
  { id: "200_350", label: "200–350 mila €" },
  { id: "350_500", label: "350–500 mila €" },
  { id: "500_800", label: "500–800 mila €" },
  { id: "oltre_800", label: "Oltre 800 mila €" },
] as const;
export const MUTUO = [
  { id: "no", label: "No, compro senza mutuo" },
  { id: "approvato", label: "Sì, già approvato" },
  { id: "in_corso", label: "Sì, lo sto chiedendo" },
  { id: "da_chiedere", label: "Sì, ancora da chiedere" },
] as const;
export const TEMPI = [
  { id: "subito", label: "Subito, entro 3 mesi" },
  { id: "6_mesi", label: "Entro 6 mesi" },
  { id: "anno", label: "Entro un anno" },
  { id: "guardo", label: "Sto solo guardando" },
] as const;

type Opt = readonly { id: string; label: string }[];
export const labelOf = (list: Opt, id: string | null | undefined) => list.find((x) => x.id === id)?.label ?? null;
export const pick = (list: Opt, v: unknown) => (typeof v === "string" && list.some((x) => x.id === v) ? v : null);

export const SELLER_STATUS = [
  { id: "nuovo", label: "Da contattare" },
  { id: "contattato", label: "Contattato" },
  { id: "visita_fissata", label: "Visita fissata" },
  { id: "visita_fatta", label: "Visita fatta" },
  { id: "interessato", label: "Interessato" },
  { id: "non_interessato", label: "Non interessato" },
] as const;
export type SellerStatus = (typeof SELLER_STATUS)[number]["id"];

export type BuyerInput = {
  email: string | null;
  budget: string | null;
  mutuo: string | null;
  tempi: string | null;
  zona: string | null;
  note: string | null;
};
