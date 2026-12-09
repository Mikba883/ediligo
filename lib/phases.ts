import type { Property, SavedReport } from "@/lib/accounts";

// Le 7 fasi della vendita, le stesse della timeline in home. Ogni casa ha il suo stato per fase.
export type PhaseId = "valutazione" | "documenti" | "ape" | "annuncio" | "visite" | "proposta" | "rogito";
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
    text: "Visura, planimetria e conformità: ti diciamo cosa manca prima che lo scopra chi compra. Se serve, il geometra va in Comune.",
    who: "Geometra",
    you: "Carichi i documenti",
    when: "1–2 settimane",
    pack: "base",
  },
  {
    id: "ape",
    title: "APE e sopralluogo",
    short: "APE",
    icon: "spark",
    text: "Il certificatore viene a casa e rilascia l'attestato energetico, obbligatorio per pubblicare l'annuncio.",
    who: "Certificatore",
    you: "Apri la porta",
    when: "1 settimana",
    pack: "completo",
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
    text: "La segretaria AI risponde, chiede budget e mutuo e fissa le visite negli orari che scegli tu.",
    who: "Segretaria AI",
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
  valutazione: ["Valore stimato con i dati OMI", "Report completo con l'AI", "Strategia di prezzo e tempi di vendita"],
  documenti: [
    "Carichi visura, planimetria, atto e APE: l'AI li legge e ti dice cosa manca",
    "Controllo dei casi particolari: mutuo, eredità, più proprietari, inquilino",
    "La lista di cosa preparare per il rogito, già pronta per il notaio",
  ],
  ape: [
    "Ti diciamo se il tuo APE è ancora valido",
    "Fissiamo noi il sopralluogo con un certificatore accreditato",
    "Un geometra controlla che la casa sia in regola, con relazione scritta",
  ],
  annuncio: [
    "Annuncio scritto dall'AI per Immobiliare.it, Idealista e Casa.it",
    "Foto con luce e colori sistemati e arredamento virtuale, dichiarato",
    "Pubblicazione guidata dal tuo account privato",
  ],
  visite: [
    "La segretaria AI risponde ai contatti al posto tuo",
    "Filtra chi ha budget e mutuo e fissa le visite negli orari che scegli",
    "Calendario delle visite con promemoria",
  ],
  proposta: [
    "Ti diciamo se l'offerta è buona e fin dove trattare",
    "Proposta e compromesso su modelli controllati da un avvocato",
    "Nel piano Assistito l'avvocato rilegge tutto prima della firma",
  ],
  rogito: ["Checklist completa per il notaio", "Promemoria di scadenze, utenze e consegna chiavi", "Nessuna provvigione: il ricavato resta a te"],
};

export const isPhase = (v: string): v is PhaseId => PHASES.some((p) => p.id === v);

export type HouseProgress = {
  states: Record<PhaseId, PhaseState>;
  done: number;
  current: PhaseId;
  report: SavedReport | null;
};

// La fase è compresa nel pacchetto della casa? Il Completo comprende tutto, l'Annuncio tutto tranne l'APE.
export function covers(pack: Property["package"], ph: Phase): boolean {
  if (ph.pack === "gratis") return true;
  if (pack === "completo") return true;
  return pack === "base" && ph.pack === "base";
}

// Oggi l'unica fase che si completa da sola è la valutazione (valore + report AI).
// Le altre si sbloccano con un pacchetto: finché non c'è, la prima è "bloccata", le altre "da fare".
// Con un pacchetto le fasi comprese sono "da fare" (la prima "adesso"), quelle escluse restano bloccate.
export function progress(p: Property, reports: SavedReport[]): HouseProgress {
  const report = reports.find((r) => r.property_id === p.id && r.status === "done" && r.report) ?? null;
  const states = {} as Record<PhaseId, PhaseState>;
  PHASES.forEach((ph) => (states[ph.id] = p.package && !covers(p.package, ph) ? "locked" : "todo"));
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
