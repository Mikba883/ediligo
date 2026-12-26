// Chi può candidarsi per il team Ediligo. Il notaio non c'è: lo sceglie chi compra.
export const PROFESSIONI = [
  "Geometra",
  "Architetto",
  "Ingegnere",
  "Certificatore APE",
  "Avvocato",
  "Studio tecnico",
  "Altro",
] as const;
export type Professione = (typeof PROFESSIONI)[number];
export const isProfessione = (v: unknown): v is Professione => PROFESSIONI.includes(v as Professione);

// source_page del contatto: l'admin lo usa per distinguerli da chi vende casa.
export const FONTE_PRO = "professionisti";
