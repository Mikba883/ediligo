import type { SemaforoItem } from "@/lib/semaforo";

// Il questionario della consulenza gratuita (home B). Le risposte si salvano nella casa (properties.house.survey)
// e danno un primo semaforo, prima ancora di caricare i documenti.

export type Option = { v: string; label: string; hint?: string };
export type Question = { id: string; title: string; sub?: string; multi?: boolean; options: Option[] };

export const QUESTIONS: Question[] = [
  {
    id: "tipo",
    title: "Che casa vuoi vendere?",
    options: [
      { v: "appartamento", label: "Appartamento" },
      { v: "indipendente", label: "Villa o casa indipendente" },
      { v: "altro", label: "Altro", hint: "Box, ufficio, negozio…" },
    ],
  },
  {
    id: "provenienza",
    title: "Come l'hai avuta?",
    options: [
      { v: "compravendita", label: "L'ho comprata" },
      { v: "successione", label: "In eredità" },
      { v: "donazione", label: "In donazione" },
      { v: "non_so", label: "Non lo so" },
    ],
  },
  {
    id: "da_quando",
    title: "Da quanto tempo è tua?",
    options: [
      { v: "meno_5", label: "Meno di 5 anni" },
      { v: "piu_5", label: "Più di 5 anni" },
      { v: "non_so", label: "Non lo so" },
    ],
  },
  {
    id: "proprietari",
    title: "Chi sono i proprietari?",
    options: [
      { v: "solo_io", label: "Solo io" },
      { v: "piu_persone", label: "Più persone", hint: "Coniuge, fratelli, altri eredi…" },
      { v: "non_io", label: "Non sono io", hint: "Vendo per un familiare" },
    ],
  },
  {
    id: "mutuo",
    title: "C'è ancora un mutuo da pagare?",
    options: [
      { v: "si", label: "Sì" },
      { v: "no", label: "No" },
      { v: "non_so", label: "Non lo so" },
    ],
  },
  {
    id: "lavori",
    title: "Hai fatto lavori in casa?",
    sub: "Spostato muri, aperto o chiuso porte, rifatto bagni o cucina in un'altra posizione.",
    options: [
      { v: "no", label: "No" },
      { v: "con_pratica", label: "Sì, con la pratica in Comune" },
      { v: "non_so", label: "Sì, ma non so se c'è la pratica" },
    ],
  },
  {
    id: "documenti",
    title: "Quali documenti hai già?",
    sub: "Scegli tutti quelli che hai. Va benissimo anche nessuno.",
    multi: true,
    options: [
      { v: "provenienza", label: "Rogito o successione" },
      { v: "visura", label: "Visura catastale" },
      { v: "planimetria", label: "Planimetria" },
      { v: "ape", label: "APE" },
      { v: "pratiche", label: "Pratiche del Comune" },
      { v: "nessuno", label: "Nessuno" },
    ],
  },
  {
    id: "quando",
    title: "Quando vuoi vendere?",
    options: [
      { v: "subito", label: "Il prima possibile" },
      { v: "3_mesi", label: "Entro 3 mesi" },
      { v: "6_mesi", label: "Entro 6 mesi" },
      { v: "valuto", label: "Sto valutando" },
    ],
  },
];

export type Answers = Record<string, string | string[]>;

// Ripulisce le risposte che arrivano dal browser: solo domande e opzioni previste.
export function cleanAnswers(raw: unknown): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== "object") return out;
  const r = raw as Record<string, unknown>;
  for (const q of QUESTIONS) {
    const ok = new Set(q.options.map((o) => o.v));
    const v = r[q.id];
    if (q.multi && Array.isArray(v)) out[q.id] = v.filter((x): x is string => typeof x === "string" && ok.has(x));
    else if (typeof v === "string" && ok.has(v)) out[q.id] = v;
  }
  return out;
}

export const labelOf = (qid: string, v: string) => QUESTIONS.find((q) => q.id === qid)?.options.find((o) => o.v === v)?.label ?? v;

// Primo semaforo dalle risposte: le stesse regole di lib/semaforo.ts, ma su quello che ci ha detto il venditore.
export function primoControllo(a: Answers): SemaforoItem[] {
  const items: SemaforoItem[] = [];
  if (a.proprietari === "non_io") items.push({ light: "rosso", text: "Il venditore non è il proprietario: serve una procura.", who: "Notaio" });
  if (a.lavori === "non_so") items.push({ light: "rosso", text: "Lavori fatti senza sapere se c'è la pratica: va controllato in Comune.", who: "Geometra" });
  if (a.mutuo === "si") items.push({ light: "giallo", text: "C'è un mutuo: va chiuso al rogito. Chiedi alla banca il conteggio per estinguerlo." });
  if (a.provenienza === "successione") items.push({ light: "giallo", text: "Casa avuta in eredità: va controllato che l'accettazione sia trascritta.", who: "Notaio" });
  if (a.provenienza === "donazione") items.push({ light: "giallo", text: "Casa avuta in donazione: alcune banche chiedono garanzie in più a chi compra.", who: "Notaio" });
  if (a.da_quando === "meno_5" && a.provenienza === "compravendita")
    items.push({ light: "giallo", text: "Comprata da meno di 5 anni: controlliamo tasse sulla differenza di prezzo e agevolazioni prima casa." });
  if (a.proprietari === "piu_persone") items.push({ light: "giallo", text: "Più proprietari: devono firmare tutti, anche la proposta." });
  if (a.mutuo === "no") items.push({ light: "verde", text: "Nessun mutuo da chiudere." });
  if (a.proprietari === "solo_io") items.push({ light: "verde", text: "Sei l'unico proprietario." });
  if (a.lavori === "no" || a.lavori === "con_pratica") items.push({ light: "verde", text: "Nessun lavoro senza pratica, da quello che ci dici." });
  return items;
}
