import type { Property, SavedReport } from "@/lib/accounts";

// Le fasi della vendita (l'APE è uno dei documenti), le stesse della timeline in home. Ogni casa ha il suo stato per fase.
export type PhaseId =
  | "valutazione"
  | "documenti"
  | "annuncio"
  | "visite"
  | "proposta"
  | "rogito";
export type PhaseState = "ok" | "now" | "locked" | "todo";

export type Phase = {
  id: PhaseId;
  title: string;
  short: string;
  icon: string;
  text: string;
  who: string;
  you: string;
  when: string;
  pack: "gratis" | "base" | "completo";
  soon?: boolean;
};

export const PHASES: Phase[] = [
  {
    id: "valutazione",
    title: "Scopri quanto vale",
    short: "Valutazione",
    icon: "euro",
    text: "Il valore della casa con i dati della tua zona e il report con l'AI: prezzo giusto per l'annuncio, punti forti e cosa sistemare.",
    who: "L'app",
    you: "Rispondi a poche domande",
    when: "2 minuti",
    pack: "gratis",
  },
  {
    id: "documenti",
    title: "Documenti in regola",
    short: "Documenti",
    icon: "doc",
    text: "L'AI legge rogito, visura, planimetria, ipoteche, APE e pratiche del Comune, incrocia i dati e ti dà il semaforo. Se serve, il geometra va in Comune e il certificatore fa l'APE.",
    who: "Geometra",
    you: "Carichi i documenti",
    when: "1–2 settimane",
    pack: "base",
  },
  {
    id: "annuncio",
    title: "Annuncio e foto",
    short: "Annuncio",
    icon: "home",
    text: "Testo scritto dall'AI, foto con luce e colori sistemati, prezzo consigliato. Lo pubblichi tu, come privato, sui portali.",
    who: "L'app",
    you: "Pubblichi l'annuncio",
    when: "2–3 giorni",
    pack: "base",
  },
  {
    id: "visite",
    title: "Visite con chi è serio",
    short: "Visite",
    icon: "calendar",
    text: "La segretaria virtuale risponde al posto tuo e chiede budget e mutuo. Il tuo numero resta privato.",
    who: "Segretaria virtuale",
    you: "Fai vedere casa",
    when: "Finché serve",
    pack: "base",
    soon: true,
  },
  {
    id: "proposta",
    title: "Proposta e compromesso",
    short: "Proposta",
    icon: "chat",
    text: "Ti diciamo se l'offerta è buona e fin dove trattare. L'avvocato rilegge proposta e compromesso prima che tu firmi.",
    who: "Avvocato",
    you: "Decidi tu il prezzo",
    when: "2–4 settimane",
    pack: "base",
  },
  {
    id: "rogito",
    title: "Rogito e chiavi",
    short: "Rogito",
    icon: "shield",
    text: "Checklist dei documenti per il notaio, niente sorprese all'ultimo. Consegni le chiavi e la provvigione resta a te.",
    who: "Notaio",
    you: "Firmi e incassi",
    when: "Il giorno del rogito",
    pack: "base",
  },
];

// Cosa trovi in ogni fase quando è sbloccata: si mostra, sfocato, nelle fasi bloccate.
export const PHASE_GETS: Record<PhaseId, string[]> = {
  valutazione: [
    "Valore stimato con i dati OMI",
    "Report completo con l'AI",
    "Strategia di prezzo e tempi di vendita",
  ],
  documenti: [
    "L'AI legge rogito, visura, planimetria, ispezione ipotecaria, APE e pratiche del Comune",
    "Incrocia i dati e ti dà il semaforo: tutto torna, da gestire o serve un professionista",
    "Mutuo da chiudere, eredità, casa comprata da meno di 5 anni, APE in scadenza: te lo diciamo subito",
    "Non firma e non certifica: la conferma resta a notaio, geometra e certificatore",
  ],
  annuncio: [
    "Annuncio scritto dall'AI per Immobiliare.it, Idealista e Casa.it",
    "Foto con luce e colori sistemati e arredamento virtuale, dichiarato",
    "Pubblicazione guidata dal tuo account privato",
  ],
  visite: [
    "In arrivo: la segretaria virtuale risponde al posto tuo, il tuo numero resta privato",
    "Chiede budget, mutuo e tempi, poi ti manda la richiesta",
    "Calendario delle visite con promemoria",
  ],
  proposta: [
    "Ti diciamo se l'offerta è buona e fin dove trattare",
    "Proposta e compromesso su modelli controllati da un avvocato",
    "Nel piano Assistito l'avvocato rilegge tutto prima della firma",
  ],
  rogito: [
    "Checklist completa per il notaio",
    "Promemoria di scadenze, utenze e consegna chiavi",
    "Nessuna provvigione: il ricavato resta a te",
  ],
};

export const isPhase = (v: string): v is PhaseId =>
  PHASES.some((p) => p.id === v);
export const PHASE_COUNT = PHASES.length;

export type HouseProgress = {
  states: Record<PhaseId, PhaseState>;
  done: number;
  current: PhaseId;
  report: SavedReport | null;
};

// La fase è compresa nel pacchetto della casa? L'Assistito comprende tutto, l'Essenziale le fasi "base".
export function covers(pack: Property["package"], ph: Phase): boolean {
  if (ph.pack === "gratis") return true;
  if (pack === "completo") return true;
  return pack === "base" && ph.pack === "base";
}

// Oggi l'unica fase che si completa da sola è la valutazione (valore + report AI).
// Le altre si sbloccano con un pacchetto: finché non c'è, la prima è "bloccata", le altre "da fare".
// Con un pacchetto le fasi comprese sono "da fare" (la prima "adesso"), quelle escluse restano bloccate.
export function progress(p: Property, reports: SavedReport[]): HouseProgress {
  const report =
    reports.find(
      (r) => r.property_id === p.id && r.status === "done" && r.report,
    ) ?? null;
  const states = {} as Record<PhaseId, PhaseState>;
  PHASES.forEach(
    (ph) =>
      (states[ph.id] = p.package && !covers(p.package, ph) ? "locked" : "todo"),
  );
  states.valutazione = report ? "ok" : "now";
  if (report) states.documenti = p.package ? "now" : "locked";
  const done = Object.values(states).filter((s) => s === "ok").length;
  const current = report ? "documenti" : "valutazione";
  return { states, done, current, report };
}

export const stateLabel: Record<PhaseState, string> = {
  ok: "Fatto",
  now: "Adesso",
  locked: "Da sbloccare",
  todo: "Da fare",
};
