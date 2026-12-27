import type { Answers } from "@/lib/consulenza";
import { REQUIRED, present } from "@/lib/area";
import type { DocCheck, DocFacts, DocKindId, DocStatus } from "@/lib/documents";

// Il semaforo dei documenti: incrocia i dati che l'AI ha letto da ogni documento.
// Verde: tutto torna. Giallo: c'è qualcosa da gestire. Rosso: serve un professionista.
// Sono regole fisse e dichiarate, non un giudizio dell'AI: l'AI legge, le regole incrociano.

export type Light = "verde" | "giallo" | "rosso";
export type SemaforoItem = { light: Light; text: string; who?: string; kind?: DocKindId };
export type Semaforo = {
  light: Light | "incompleto";
  title: string;
  items: SemaforoItem[];
  missing: DocKindId[];
};

type DocLike = {
  kind: string;
  status: DocStatus;
  check?: DocCheck | null;
  created_at?: string;
  updated_at?: string;
};

const NAME: Record<DocKindId, string> = {
  provenienza: "Rogito o successione",
  visura: "Visura catastale",
  planimetria: "Planimetria",
  ipotecaria: "Ispezione ipotecaria",
  ape: "APE",
  pratiche: "Pratiche del Comune",
};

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
const it = (d: Date) =>
  d.toLocaleDateString("it-IT", {
    timeZone: "Europe/Rome",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

// La luce da mostrare, la stessa per chi vende e per chi compra: rosso e giallo contano anche a documenti incompleti;
// il verde solo con tutti gli obbligatori caricati e letti.
export type Luce = Light | "spento";
export function luce(s: Semaforo, docs: { kind: string; status: DocStatus }[]): Luce {
  if (s.items.some((x) => x.light === "rosso")) return "rosso";
  if (s.items.some((x) => x.light === "giallo")) return "giallo";
  const by = new Map(docs.map((d) => [d.kind, d.status]));
  return REQUIRED.every((k) => present(by.get(k))) && !docs.some((d) => d.status === "caricato") ? "verde" : "spento";
}

// survey: le risposte al questionario, per vedere se tornano con i documenti.
export function semaforo(docs: DocLike[], opts: { survey?: Answers | null; today?: Date } = {}): Semaforo {
  const today = opts.today ?? new Date();
  const survey = opts.survey ?? null;
  const by = new Map(docs.map((d) => [d.kind, d]));
  const facts = <K extends DocKindId>(k: K) => by.get(k)?.check?.fatti as DocFacts[K] | undefined;
  const items: SemaforoItem[] = [];
  // Per ogni documento, se una regola ne ha già parlato: così i problemi segnalati dall'AI non si ripetono.
  const covered = new Set<string>();
  const red = (text: string, who?: string, kind?: DocKindId) => {
    items.push({ light: "rosso", text, who, kind });
    if (kind) covered.add(kind);
  };
  const yellow = (text: string, who?: string, kind?: DocKindId) => {
    items.push({ light: "giallo", text, who, kind });
    if (kind) covered.add(kind);
  };
  const green = (text: string) => items.push({ light: "verde", text });

  const missing = ALL.filter((k) => !by.has(k));
  for (const k of ALL) {
    const st = by.get(k)?.status;
    if (st === "illeggibile" || st === "errore") missing.push(k);
  }
  // Salvati ma non ancora letti: non bastano per dire che tutto torna.
  const unread = ALL.some((k) => by.get(k)?.status === "caricato");

  const prov = facts("provenienza");
  const vis = facts("visura");
  const plan = facts("planimetria");
  const ipo = facts("ipotecaria");
  const ape = facts("ape");
  const prat = facts("pratiche");

  // Il documento è quello giusto, e della casa giusta (indirizzo e Comune)?
  for (const k of ALL) {
    const c = by.get(k)?.check;
    if (!c || !c.leggibile) continue;
    if (c.documento_giusto === false) {
      red(
        `${NAME[k]}: il file caricato non è il documento richiesto${c.documento_riconosciuto ? ` (sembra: ${c.documento_riconosciuto})` : ""}. Carica quello giusto.`,
        undefined,
        k,
      );
    } else if (c.casa_corrisponde === false) {
      red(`${NAME[k]}: indirizzo o Comune non sono quelli della tua casa. Controlla di aver caricato il documento giusto.`, undefined, k);
    }
  }

  // Intestatari
  if (vis?.venditore_intestatario === false || prov?.venditore_tra_i_proprietari === false) {
    red("L'intestatario risulta diverso dal venditore.", "Notaio", vis?.venditore_intestatario === false ? "visura" : "provenienza");
  } else if (vis?.venditore_intestatario) {
    green("Il venditore è tra gli intestatari.");
  }
  if (vis?.intestatari && prov?.proprietari && vis.intestatari !== prov.proprietari) {
    yellow(`Il Catasto ha ${vis.intestatari} intestatari, l'atto ${prov.proprietari}: la visura va aggiornata.`, "Geometra", "visura");
  }

  // Visura recente: al rogito ne serve una aggiornata.
  const visDate = parseDate(vis?.data);
  if (visDate && addMonths(visDate, 6) < today) {
    yellow(`La visura è del ${it(visDate)}: scaricane una recente (è gratis con SPID), così i dati sono aggiornati.`, undefined, "visura");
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
    if ((ipo.pignoramenti ?? 0) > 0) red("Sulla casa risulta un pignoramento.", "Avvocato", "ipotecaria");
    if ((ipo.ipoteche_attive ?? 0) > 0) {
      yellow("C'è un'ipoteca: il mutuo va chiuso al rogito. Chiedi alla banca il conteggio per estinguerlo.", undefined, "ipotecaria");
    } else if (ipo.ipoteche_attive === 0 && !ipo.pignoramenti) {
      green("Nessuna ipoteca né pignoramento.");
    }
  }

  // Planimetria e pratiche
  if (plan?.corrisponde_ai_dati === false) red("La planimetria non corrisponde alla casa com'è oggi.", "Geometra", "planimetria");
  if (prat?.confronto_con_planimetria === "diverso" || prat?.lavori_senza_pratica) {
    red("Il progetto approvato in Comune è diverso dalla planimetria: ci sono lavori senza pratica.", "Geometra", "pratiche");
  } else if (prat?.confronto_con_planimetria === "uguale" && plan?.corrisponde_ai_dati !== false) {
    green("Progetto approvato e planimetria corrispondono.");
  } else if (prat && prat.confronto_con_planimetria === "non_fatto" && by.has("planimetria")) {
    // Ricaricarle serve solo se le pratiche sono state lette prima che arrivasse la planimetria.
    const pratAt = by.get("pratiche")?.updated_at ?? by.get("pratiche")?.created_at;
    const planAt = by.get("planimetria")?.created_at;
    if (pratAt && planAt && pratAt < planAt) {
      yellow("Ricarica le pratiche del Comune: ora c'è la planimetria e le confrontiamo.", undefined, "pratiche");
    } else {
      yellow(
        "Non siamo riusciti a confrontare il progetto approvato con la planimetria: servono i disegni del progetto (le tavole), non solo l'elenco delle pratiche.",
        "Geometra",
        "pratiche",
      );
    }
  }

  // APE
  const scade = parseDate(ape?.scadenza) ?? (parseDate(ape?.rilascio) ? addMonths(parseDate(ape!.rilascio)!, 120) : null);
  if (scade) {
    if (scade < today) yellow(`L'APE è scaduto il ${it(scade)}: va rifatto prima dell'annuncio.`, "Certificatore", "ape");
    else if (scade < addMonths(today, 6))
      yellow(`L'APE scade il ${it(scade)}: se la vendita va per le lunghe, va rifatto.`, "Certificatore", "ape");
    else green(`APE valido fino al ${it(scade)}.`);
  }

  // Le risposte al questionario tornano con i documenti?
  if (survey) {
    const owners = Math.max(vis?.intestatari ?? 0, prov?.proprietari ?? 0);
    if (survey.proprietari === "solo_io" && owners > 1) {
      yellow(
        `Hai risposto che sei l'unico proprietario, ma i documenti ne indicano ${owners}: devono firmare tutti, anche la proposta.`,
        "Notaio",
      );
    }
    if (survey.mutuo === "no" && (ipo?.ipoteche_attive ?? 0) > 0) {
      yellow(
        "Hai risposto che non c'è un mutuo, ma risulta un'ipoteca iscritta: se il mutuo è finito, l'ipoteca va cancellata (di solito ci pensa la banca).",
      );
    }
    const worksFound = prat?.confronto_con_planimetria === "diverso" || prat?.lavori_senza_pratica || plan?.corrisponde_ai_dati === false;
    if (survey.lavori === "no" && worksFound) {
      yellow(
        "Hai risposto che non hai fatto lavori, ma i documenti mostrano differenze: magari li ha fatti chi c'era prima. Vanno sistemati comunque.",
      );
    }
    const said = survey.provenienza;
    if (prov?.tipo && prov.tipo !== "altro" && typeof said === "string" && said !== "non_so" && said !== prov.tipo) {
      yellow(
        `Hai risposto che la casa l'hai avuta in un altro modo, ma l'atto caricato è una ${prov.tipo}: controlla di aver caricato l'atto giusto.`,
      );
    }
  }

  // Ogni documento "da sistemare" conta, anche quando le regole sopra non coprono il problema.
  for (const k of ALL) {
    const d = by.get(k);
    if (d?.status !== "attenzione" || covered.has(k)) continue;
    const first = d.check?.problemi?.[0];
    const more = (d.check?.problemi?.length ?? 0) - 1;
    yellow(
      first
        ? `${NAME[k]}: ${first.problema}${more > 0 ? ` (e ${more} ${more === 1 ? "altra cosa" : "altre cose"})` : ""}`
        : `${NAME[k]}: c'è qualcosa da sistemare, apri il documento per i dettagli.`,
      undefined,
      k,
    );
  }

  const order: Record<Light, number> = { rosso: 0, giallo: 1, verde: 2 };
  items.sort((a, b) => order[a.light] - order[b.light]);

  const has = (l: Light) => items.some((i) => i.light === l);
  const light = has("rosso") ? "rosso" : has("giallo") ? "giallo" : missing.length || unread ? "incompleto" : "verde";
  const title = {
    rosso: "Serve un professionista",
    giallo: "Da gestire",
    verde: "Tutto torna",
    incompleto: missing.length === ALL.length ? "Carica i documenti" : missing.length ? "Mancano dei documenti" : "Documenti da controllare",
  }[light];
  return { light, title, items, missing: [...new Set(missing)] };
}
