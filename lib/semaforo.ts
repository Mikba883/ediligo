import type { DocCheck, DocFacts, DocKindId, DocStatus } from "@/lib/documents";

// Il semaforo dei documenti: incrocia i dati che l'AI ha letto da ogni documento.
// Verde: tutto torna. Giallo: c'è qualcosa da gestire. Rosso: serve un professionista.
// Sono regole fisse e dichiarate, non un giudizio dell'AI: l'AI legge, le regole incrociano.

export type Light = "verde" | "giallo" | "rosso";
export type SemaforoItem = { light: Light; text: string; who?: string };
export type Semaforo = {
  light: Light | "incompleto";
  title: string;
  items: SemaforoItem[];
  missing: DocKindId[];
};

type DocLike = { kind: string; status: DocStatus; check?: DocCheck | null };

const ALL: DocKindId[] = ["provenienza", "visura", "planimetria", "ipotecaria", "ape", "pratiche"];

// "AAAA-MM-GG" → Date; null se il formato non torna.
function parseDate(s: string | null | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const addMonths = (d: Date, m: number) => {
  const x = new Date(d);
  x.setMonth(x.getMonth() + m);
  return x;
};
const it = (d: Date) => d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

export function semaforo(docs: DocLike[], today = new Date()): Semaforo {
  const by = new Map(docs.map((d) => [d.kind, d]));
  const facts = <K extends DocKindId>(k: K) => by.get(k)?.check?.fatti as DocFacts[K] | undefined;
  const items: SemaforoItem[] = [];
  const red = (text: string, who: string) => items.push({ light: "rosso", text, who });
  const yellow = (text: string, who?: string) => items.push({ light: "giallo", text, who });
  const green = (text: string) => items.push({ light: "verde", text });

  const missing = ALL.filter((k) => !by.has(k));
  for (const k of ALL) {
    const st = by.get(k)?.status;
    if (st === "illeggibile" || st === "errore") missing.push(k);
  }

  const prov = facts("provenienza");
  const vis = facts("visura");
  const plan = facts("planimetria");
  const ipo = facts("ipotecaria");
  const ape = facts("ape");
  const prat = facts("pratiche");

  // Intestatari
  if (vis?.venditore_intestatario === false || prov?.venditore_tra_i_proprietari === false) {
    red("L'intestatario risulta diverso dal venditore.", "Notaio");
  } else if (vis?.venditore_intestatario) {
    green("Il venditore è tra gli intestatari.");
  }
  if (vis?.intestatari && prov?.proprietari && vis.intestatari !== prov.proprietari) {
    yellow(`Il Catasto ha ${vis.intestatari} intestatari, l'atto ${prov.proprietari}: la visura va aggiornata.`, "Geometra");
  }

  // Provenienza
  if (prov?.tipo === "successione") {
    yellow(
      prov.accettazione_eredita
        ? "Casa avuta in eredità: l'accettazione risulta, il notaio la controlla."
        : "Casa avuta in eredità: va controllato che l'accettazione dell'eredità sia trascritta.",
      "Notaio",
    );
  }
  if (prov?.tipo === "donazione") {
    yellow("Casa avuta in donazione: alcune banche chiedono garanzie in più a chi compra con il mutuo.", "Notaio");
  }
  const bought = parseDate(prov?.data);
  if (bought && prov?.tipo === "compravendita" && addMonths(bought, 60) > today) {
    yellow(
      `Comprata il ${it(bought)}, meno di 5 anni fa: sulla differenza di prezzo si possono pagare tasse, e se avevi le agevolazioni prima casa vanno ricomprate entro un anno.`,
      "Commercialista o notaio",
    );
  }

  // Ipoteche e pignoramenti
  if (ipo) {
    if ((ipo.pignoramenti ?? 0) > 0) red("Sulla casa risulta un pignoramento.", "Avvocato");
    if ((ipo.ipoteche_attive ?? 0) > 0) {
      yellow("C'è un'ipoteca: il mutuo va chiuso al rogito. Chiedi alla banca il conteggio per estinguerlo.");
    } else if (ipo.ipoteche_attive === 0 && !ipo.pignoramenti) {
      green("Nessuna ipoteca né pignoramento.");
    }
  }

  // Planimetria e pratiche
  if (plan?.corrisponde_ai_dati === false) red("La planimetria non corrisponde alla casa com'è oggi.", "Geometra");
  if (prat?.confronto_con_planimetria === "diverso" || prat?.lavori_senza_pratica) {
    red("Il progetto approvato in Comune è diverso dalla planimetria: ci sono lavori senza pratica.", "Geometra");
  } else if (prat?.confronto_con_planimetria === "uguale" && plan?.corrisponde_ai_dati !== false) {
    green("Progetto approvato e planimetria corrispondono.");
  } else if (prat && prat.confronto_con_planimetria === "non_fatto" && by.has("planimetria")) {
    yellow("Ricarica le pratiche del Comune: ora c'è la planimetria e le confrontiamo.");
  }

  // APE
  const scade = parseDate(ape?.scadenza) ?? (parseDate(ape?.rilascio) ? addMonths(parseDate(ape!.rilascio)!, 120) : null);
  if (scade) {
    if (scade < today) yellow(`L'APE è scaduto il ${it(scade)}: va rifatto prima dell'annuncio.`, "Certificatore");
    else if (scade < addMonths(today, 6)) yellow(`L'APE scade il ${it(scade)}: se la vendita va per le lunghe, va rifatto.`, "Certificatore");
    else green(`APE valido fino al ${it(scade)}.`);
  }

  // Documenti segnalati da sistemare con problemi non coperti dalle regole sopra
  for (const k of ALL) {
    const d = by.get(k);
    if (d?.status === "attenzione" && !d.check?.fatti) yellow(`${d.check?.documento_riconosciuto ?? k}: ricaricalo per incrociare i dati.`);
  }

  const order: Record<Light, number> = { rosso: 0, giallo: 1, verde: 2 };
  items.sort((a, b) => order[a.light] - order[b.light]);

  const has = (l: Light) => items.some((i) => i.light === l);
  const light = has("rosso") ? "rosso" : has("giallo") ? "giallo" : missing.length ? "incompleto" : "verde";
  const title = {
    rosso: "Serve un professionista",
    giallo: "Da gestire",
    verde: "Tutto torna",
    incompleto: missing.length === ALL.length ? "Carica i documenti" : "Mancano dei documenti",
  }[light];
  return { light, title, items, missing: [...new Set(missing)] };
}
