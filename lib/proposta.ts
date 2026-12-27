import type { DocFacts, Persona } from "@/lib/documents";
import { euro, quotaAcquirente } from "@/lib/site";

// Bozza di proposta d'acquisto o di contratto preliminare (compromesso), precompilata con i dati
// che l'AI ha letto dai documenti e con quelli che scrive il venditore. È una bozza su modello:
// va fatta controllare al notaio (o all'avvocato) prima della firma. Quello che manca resta "________".

export type DraftKind = "proposta" | "preliminare";

export type DraftFacts = {
  address: string | null;
  city: string | null; // Comune della casa: per il Catasto e per la firma
  seller: string | null;
  // Dati letti dai documenti d'identità caricati (chi vende, e l'eventuale altro proprietario; chi compra).
  sellers?: Persona[];
  buyerId?: Persona | null;
  planimetria?: Partial<DocFacts["planimetria"]> | null;
  visura: Partial<DocFacts["visura"]> | null;
  provenienza: Partial<DocFacts["provenienza"]> | null;
  ape: Partial<DocFacts["ape"]> | null;
  ipotecaria: Partial<DocFacts["ipotecaria"]> | null;
  pratiche: Partial<DocFacts["pratiche"]> | null;
};

export type DraftFields = {
  buyer: string;
  price: string; // euro, solo cifre
  deposit: string; // caparra, euro
  deedBy: string; // AAAA-MM-GG, rogito entro
  validUntil: string; // AAAA-MM-GG, proposta irrevocabile fino a
  mortgage: boolean; // proposta subordinata al mutuo
  mortgageDays: string;
  extras: string; // arredi inclusi, cantina, box…
  // Solo nella proposta. Quello che resta vuoto si completa a penna.
  second: string; // altra caparra dopo l'accettazione, euro
  secondBy: string; // AAAA-MM-GG
  use: "" | "libera" | "proprietario" | "affittata"; // chi c'è in casa oggi
  rentUntil: string; // AAAA-MM-GG, fine dell'affitto
  rent: string; // canone annuo, euro
  usufruct: string; // usufruttuario, se c'è
  plants: "" | "conformi" | "non_conformi"; // impianti
  works: "" | "no" | "si"; // spese condominiali straordinarie già deliberate
  worksText: string;
  rules: "" | "allegato" | "non_allegato"; // regolamento di condominio
  notary: string;
  escrow: boolean; // deposito del prezzo dal notaio
  contact: string; // dove chi compra riceve l'accettazione
  notes: string;
};

export const EMPTY_FIELDS: DraftFields = {
  buyer: "",
  price: "",
  deposit: "",
  deedBy: "",
  validUntil: "",
  mortgage: false,
  mortgageDays: "45",
  extras: "",
  second: "",
  secondBy: "",
  use: "",
  rentUntil: "",
  rent: "",
  usufruct: "",
  plants: "",
  works: "",
  worksText: "",
  rules: "",
  notary: "",
  escrow: false,
  contact: "",
  notes: "",
};

// Le condizioni che arrivano dal browser: testi tagliati alla misura giusta, scelte solo tra quelle previste.
export function parseFields(raw: Record<string, unknown> | null | undefined): DraftFields {
  const text = (k: keyof DraftFields, max: number) => (typeof raw?.[k] === "string" ? (raw[k] as string).trim().slice(0, max) : "");
  const one = <T extends string>(k: keyof DraftFields, all: readonly T[]) => all.find((x) => x === raw?.[k]) ?? "";
  return {
    buyer: text("buyer", 120),
    price: text("price", 20),
    deposit: text("deposit", 20),
    deedBy: text("deedBy", 10),
    validUntil: text("validUntil", 10),
    mortgage: raw?.mortgage === true,
    mortgageDays: text("mortgageDays", 4),
    extras: text("extras", 1000),
    second: text("second", 20),
    secondBy: text("secondBy", 10),
    use: one("use", ["libera", "proprietario", "affittata"] as const),
    rentUntil: text("rentUntil", 10),
    rent: text("rent", 20),
    usufruct: text("usufruct", 160),
    plants: one("plants", ["conformi", "non_conformi"] as const),
    works: one("works", ["no", "si"] as const),
    worksText: text("worksText", 500),
    rules: one("rules", ["allegato", "non_allegato"] as const),
    notary: text("notary", 160),
    escrow: raw?.escrow === true,
    contact: text("contact", 160),
    notes: text("notes", 1500),
  };
}

export type Clause = { title: string; text: string; points?: string[] };
export type Draft = {
  title: string;
  subtitle: string;
  clauses: Clause[];
  // Le firme, nell'ordine. Le bozze mandate prima non le hanno: il foglio usa quelle di una volta.
  signs?: { text?: string; who: string }[];
};

const BLANK = "________";
const v = (x: string | number | null | undefined) => (x === null || x === undefined || x === "" ? BLANK : String(x));
const money = (s: string) => {
  const n = Number(s.replace(/[^\d]/g, ""));
  return n ? `${n.toLocaleString("it-IT")} €` : `${BLANK} €`;
};
const date = (s: string | null | undefined) =>
  s && /^\d{4}-\d{2}-\d{2}$/.test(s)
    ? new Date(`${s}T12:00:00`).toLocaleDateString("it-IT", {
        timeZone: "Europe/Rome",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : BLANK;

// Quanti sono i proprietari secondo i documenti (visura o atto). 1 se non si sa.
export const ownersOf = (f: DraftFacts) => Math.max(f.visura?.intestatari ?? 0, f.provenienza?.proprietari ?? 0, 1);
export const cityOf = (f: DraftFacts) => f.city || f.visura?.comune || null;

export const fullName = (p: Persona | null | undefined) => [p?.nome, p?.cognome].filter(Boolean).join(" ").trim();

// Una parte come si scrive nei contratti: "Mario Rossi, nato a Milano il 3 maggio 1970, codice fiscale …,
// residente in …, identificato con carta d'identità n. … rilasciata da …". Quello che manca resta "________".
export function party(p: Persona): string {
  const f = p.sesso === "F";
  return [
    v(fullName(p)),
    `${f ? "nata" : "nato"} a ${v(p.nato_a)} il ${date(p.nato_il)}`,
    `codice fiscale ${v(p.codice_fiscale?.toUpperCase())}`,
    `residente in ${v(p.residenza)}`,
    `${f ? "identificata" : "identificato"} con ${p.documento ?? "documento"} n. ${v(p.numero)}${p.rilasciato_da ? ` ${/^(carta|patente|tessera)/i.test(p.documento ?? "") ? "rilasciata" : "rilasciato"} da ${p.rilasciato_da}` : ""}`,
  ].join(", ");
}

// Dopo una parte scritta per esteso (con le virgole) serve una virgola prima del verbo.
const comma = (s: string) => (s.includes(",") ? `${s},` : s);

// Chi vende: con più proprietari firmano tutti. Con i documenti d'identità caricati scriviamo i dati completi;
// i proprietari di cui non c'è il documento restano da scrivere a mano.
export const sellerOf = (f: DraftFacts) => {
  const known = (f.sellers ?? []).filter((p) => fullName(p));
  const names = known.length ? known.map(party) : [v(f.seller)];
  const rest = Math.max(ownersOf(f), names.length) - names.length;
  if (rest > 0) names.push(rest === 1 ? BLANK : `${BLANK} (gli altri ${rest} proprietari)`);
  return names.length > 1 ? `${names.slice(0, -1).join("; ")} e ${names[names.length - 1]}` : names[0];
};

// Chi compra: se il nome scritto è quello del documento caricato, i dati completi dal documento.
export function buyerOf(f: DraftFacts, typed: string) {
  const t = typed.trim();
  const id = f.buyerId && fullName(f.buyerId) ? f.buyerId : null;
  if (id && (!t || t.toLowerCase() === fullName(id).toLowerCase())) return party(id);
  return v(t);
}

// Le quote lette dall'atto, solo se sono frazioni pulite: mai frasi copiate dall'atto vecchio
// ("all'acquirente" lì era chi comprava allora, non chi compra adesso).
function cleanQuote(q: string | null | undefined) {
  if (!q) return null;
  return /acquirent|vendit|parte|donatari|erede/i.test(q) ? null : q;
}

// La casa ha difformità note (dal semaforo): allora non si dichiara la conformità.
export function conformityIssues(f: DraftFacts): string[] {
  const out: string[] = [];
  if (f.planimetria?.corrisponde_ai_dati === false) out.push("la planimetria catastale non corrisponde allo stato di fatto");
  if (f.pratiche?.confronto_con_planimetria === "diverso" || f.pratiche?.lavori_senza_pratica) {
    const diff = (f.pratiche?.differenze ?? []).filter(Boolean);
    out.push(`lo stato di fatto è diverso dal progetto approvato in Comune${diff.length ? ` (${diff.join("; ")})` : ""}`);
  }
  return out;
}

function property(f: DraftFacts) {
  const vis = f.visura ?? {};
  const cat = [
    vis.categoria && `categoria ${vis.categoria}`,
    vis.classe && `classe ${vis.classe}`,
    vis.vani && `vani ${vis.vani.toLocaleString("it-IT")}`,
    vis.superficie_mq && `superficie catastale ${vis.superficie_mq} m²`,
    vis.rendita_euro && `rendita ${vis.rendita_euro.toLocaleString("it-IT", { minimumFractionDigits: 2 })} €`,
  ]
    .filter(Boolean)
    .join(", ");
  return `Appartamento in ${v(f.address)}, censito al Catasto Fabbricati del Comune di ${v(cityOf(f))} al foglio ${v(vis.foglio)}, particella ${v(vis.particella)}, subalterno ${v(vis.subalterno)}${cat ? `, ${cat}` : ""}, come da visura e planimetria catastale.`;
}

function provenance(f: DraftFacts) {
  const p = f.provenienza;
  if (!p?.tipo) return `L'immobile è pervenuto alla parte venditrice con atto di ${BLANK} del ${BLANK}.`;
  const tipo = {
    compravendita: "compravendita",
    donazione: "donazione",
    successione: "successione",
    altro: BLANK,
  }[p.tipo];
  const n = ownersOf(f);
  const quote = cleanQuote(p.quote);
  const owners = n > 1 ? `, ed è oggi di proprietà di ${n} persone${quote ? ` (quote: ${quote})` : ""}, che firmano tutte` : "";
  return `L'immobile è pervenuto alla parte venditrice per ${tipo} del ${date(p.data)}${owners}.`;
}

function encumbrances(f: DraftFacts) {
  const i = f.ipotecaria;
  const base =
    "L'immobile sarà trasferito libero da persone e cose, da ipoteche, pignoramenti, trascrizioni pregiudizievoli, oneri e pesi.";
  if ((i?.ipoteche_attive ?? 0) > 0)
    return `${base} L'ipoteca oggi iscritta sarà estinta e cancellata a cura e spese della parte venditrice, al più tardi contestualmente al rogito, anche con il prezzo di vendita.`;
  return base;
}

// "Licenza n. 1203 del 15 giugno 1961" e "Licenza n. 1203 del 15/06/1961" sono lo stesso titolo:
// lo riconosciamo dal numero (e dall'anno), non dal testo.
function titleKey(t: string) {
  const num = t.match(/\bn(?:\.|°|umero)?\s*([\w/-]*\d[\w/-]*)/i)?.[1]?.toLowerCase();
  const year = t.match(/\b(1[89]\d\d|20\d\d)\b/)?.[1];
  return num ? `${num}|${year ?? ""}` : t.toLowerCase().replace(/\s+/g, " ").trim();
}

function titles(f: DraftFacts) {
  const fromPratiche = (f.pratiche?.elenco ?? []).map((x) => ({
    text: `${x.tipo}${x.numero ? ` n. ${x.numero}` : ""}${x.data ? ` del ${date(x.data)}` : ""}`,
    key: titleKey(`${x.numero ? `n. ${x.numero}` : x.tipo} ${x.data?.slice(0, 4) ?? ""}`),
  }));
  const fromDeed = (f.provenienza?.titoli_edilizi ?? []).map((t) => ({
    text: t,
    key: titleKey(t),
  }));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of [...fromPratiche, ...fromDeed]) {
    // Stesso numero senza anno da una parte: è lo stesso titolo.
    const num = t.key.split("|")[0];
    const dup = seen.has(t.key) || [...seen].some((k) => k.split("|")[0] === num && (k.endsWith("|") || t.key.endsWith("|")));
    if (dup) continue;
    seen.add(t.key);
    out.push(t.text);
  }
  return out;
}

function compliance(f: DraftFacts) {
  const all = titles(f);
  const list = all.length ? ` (${all.join("; ")})` : ` (${BLANK})`;
  const issues = conformityIssues(f);
  if (issues.length) {
    return `La parte venditrice dichiara che, rispetto ai titoli edilizi${list} e ai dati catastali, risulta che ${issues.join(" e che ")}. La parte venditrice si impegna a regolarizzare queste difformità a propria cura e spese (con pratica in sanatoria e/o aggiornamento catastale) prima del rogito, che potrà essere stipulato solo a regolarizzazione avvenuta, ai sensi dell'art. 29, comma 1-bis, della legge 52/1985.`;
  }
  // Planimetria mai letta: la conformità non si dichiara, resta da verificare.
  if (!f.planimetria) {
    return `La conformità dell'immobile ai titoli edilizi${list} e la corrispondenza dei dati catastali e della planimetria depositata allo stato di fatto sono da verificare prima della firma: ${BLANK}. La dichiarazione della parte venditrice sarà resa nell'atto ai sensi dell'art. 29, comma 1-bis, della legge 52/1985.`;
  }
  return `La parte venditrice dichiara che l'immobile è conforme ai titoli edilizi${list} e che i dati catastali e la planimetria depositata corrispondono allo stato di fatto, come sarà confermato nell'atto ai sensi dell'art. 29, comma 1-bis, della legge 52/1985.`;
}

function energy(f: DraftFacts) {
  const a = f.ape;
  return `L'immobile è dotato di Attestato di Prestazione Energetica${a?.codice ? ` n. ${a.codice}` : ` n. ${BLANK}`}, classe ${v(a?.classe)}, valido fino al ${date(a?.scadenza)}, che la parte acquirente dichiara di aver ricevuto.`;
}

// La proposta segue il modello usato dalle agenzie: accettata, vale già come contratto preliminare.
// Rispetto a quel modello non ci sono mediatore, provvigione e penale: le parti trattano da sole.
function proposta(f: DraftFacts, x: DraftFields, seller: string, buyer: string): Draft {
  const num = (t: string) => Number(t.replace(/\D/g, "")) || 0;
  const price = num(x.price);
  const second = num(x.second);
  const saldo = price && num(x.deposit) ? price - num(x.deposit) - second : 0;
  const cat = f.visura?.categoria?.toUpperCase().replace(/\s/g, "") ?? "";
  const abitazione = /^A\/?0?([1-9]|11)$/.test(cat);
  const i = f.ipotecaria;
  const liberaDaPesi = i?.ipoteche_attive === 0 && i.pignoramenti === 0 && !i.altre_formalita?.length;
  const pesi = [
    (i?.ipoteche_attive ?? 0) > 0 && `${i!.ipoteche_attive === 1 ? "un'ipoteca" : `${i!.ipoteche_attive} ipoteche`}`,
    (i?.pignoramenti ?? 0) > 0 && `${i!.pignoramenti === 1 ? "un pignoramento" : `${i!.pignoramenti} pignoramenti`}`,
    ...(i?.altre_formalita ?? []),
  ].filter(Boolean);
  const oggi = {
    "": `Stato attuale (libero, occupato dal proprietario o affittato): ${BLANK}.`,
    libera: "Oggi l'immobile è libero da persone.",
    proprietario: "Oggi l'immobile è occupato dalla parte venditrice, che lo lascia libero da persone e cose entro il rogito.",
    affittata: `Oggi l'immobile è affittato, con contratto che scade il ${date(x.rentUntil)} e canone annuo di ${money(x.rent)}. L'affitto passa alla parte acquirente con il rogito, salvo diverso accordo scritto.`,
  }[x.use];
  const libero = x.use === "affittata" ? "" : " libero da persone e cose,";
  return {
    title: "Proposta irrevocabile d'acquisto",
    subtitle: `La parte acquirente ${comma(buyer)} per sé o per persona, ente o società da nominare entro il rogito, si impegna in modo irrevocabile ad acquistare dalla parte venditrice ${comma(seller)} l'immobile descritto qui sotto, alle seguenti condizioni.`,
    clauses: [
      {
        title: "Descrizione dell'immobile",
        text: property(f),
        points: [
          provenance(f),
          `Destinazione d'uso: ${abitazione ? "residenziale" : BLANK}. Composizione: ${v(f.planimetria?.disposizione?.replace(/\.\s*$/, ""))}.`,
          ...(x.usufruct ? [`Usufruttuario: ${x.usufruct}, che firma anche l'accettazione.`] : []),
          energy(f),
          oggi,
          ...(x.extras.trim() ? [`Compresi nel prezzo: ${x.extras.trim()}`] : []),
          "La parte acquirente ha visto l'immobile e lo accetta nello stato di fatto in cui si trova.",
        ],
      },
      {
        title: "Dichiarazioni della parte venditrice",
        text: "Accettando la proposta, la parte venditrice conferma quanto segue.",
        points: [
          compliance(f),
          `Gli impianti ${x.plants ? `${x.plants === "conformi" ? "sono" : "non sono"} conformi alle norme vigenti` : `(conformi o non conformi alle norme vigenti): ${BLANK}`}.`,
          "Le spese condominiali scadute sono pagate, o saranno pagate entro il rogito.",
          x.works === "no"
            ? "A oggi non sono state deliberate spese condominiali straordinarie."
            : `Spese condominiali straordinarie già deliberate, importo e chi le paga: ${x.works === "si" ? v(x.worksText) : BLANK}.`,
          x.rules === "allegato"
            ? "Il regolamento di condominio è allegato."
            : x.rules === "non_allegato"
              ? "Il regolamento di condominio non è allegato: la parte acquirente può chiederlo prima di firmare."
              : `Regolamento di condominio (allegato o non allegato): ${BLANK}.`,
          "La parte venditrice conserva l'immobile con cura fino alla consegna.",
          liberaDaPesi
            ? "Dall'ispezione ipotecaria non risultano ipoteche, pignoramenti o altre trascrizioni pregiudizievoli."
            : `Ipoteche, pignoramenti e altre trascrizioni pregiudizievoli oggi presenti: ${pesi.length ? pesi.join("; ") : BLANK}.`,
        ],
      },
      {
        title: "Rogito e consegna",
        text: `Il rogito sarà firmato entro il ${date(x.deedBy)}, a nome della parte acquirente o della persona che avrà nominato, davanti al notaio ${v(x.notary)}, scelto dalla parte acquirente. Spese notarili e imposte dell'acquisto sono a carico della parte acquirente, tranne quelle che la legge mette a carico di chi vende.`,
        points: [
          "Le chiavi si consegnano al rogito, salvo diverso accordo scritto. Da quel momento diritti e spese passano alla parte acquirente.",
          `Al rogito l'immobile sarà${libero} in regola con le norme edilizie e urbanistiche e vendibile, senza ipoteche, pignoramenti, liti, oneri e pesi.${(i?.ipoteche_attive ?? 0) > 0 ? " L'ipoteca oggi iscritta sarà estinta e cancellata a cura e spese della parte venditrice, al più tardi al rogito, anche con il prezzo di vendita." : ""}`,
          "Prima del rogito la parte venditrice consegna l'atto di provenienza, i dati catastali e la planimetria.",
          "L'immobile si trasferisce con le servitù attive e passive e con la quota delle parti comuni (art. 1117 c.c.). La parte acquirente accetta il regolamento di condominio.",
        ],
      },
      { title: "Prezzo", text: `Il prezzo offerto, a corpo e non a misura, è di ${money(x.price)}. Tiene conto anche della situazione urbanistica, edilizia e degli impianti dell'immobile.` },
      {
        title: "Pagamento",
        text: "Il prezzo si paga alla parte venditrice con bonifico o assegno non trasferibile intestato a lei, così:",
        points: [
          `${money(x.deposit)} a titolo di caparra confirmatoria (art. 1385 c.c.), ${x.mortgage ? "quando si avvera la condizione del mutuo: prima non si versa nulla" : "quando la parte acquirente riceve l'accettazione della proposta"};`,
          ...(second ? [`${money(x.second)} entro il ${date(x.secondBy)}${x.mortgage ? ", ma mai prima che si avveri la condizione del mutuo" : ""}, come ulteriore caparra confirmatoria;`] : []),
          `${saldo > 0 ? money(String(saldo)) : `il saldo di ${BLANK} €`} alla firma del rogito.`,
          x.escrow
            ? "La parte acquirente chiede che il saldo resti in deposito dal notaio fino alla trascrizione del rogito (legge 147/2013, art. 1, comma 63)."
            : "La parte acquirente può chiedere al notaio il deposito del prezzo fino alla trascrizione del rogito (legge 147/2013, art. 1, comma 63).",
        ],
      },
      ...(x.mortgage
        ? [
            {
              title: "Condizione del mutuo",
              text: `La proposta è subordinata alla concessione di un mutuo alla parte acquirente entro ${v(x.mortgageDays)} giorni dall'accettazione. Se il mutuo non viene concesso, la proposta perde ogni effetto, nessuno deve nulla all'altro e le somme eventualmente versate sono restituite per intero.`,
            },
          ]
        : []),
      {
        title: "Fino a quando vale",
        text: `La proposta è irrevocabile fino al ${date(x.validUntil)} compreso (art. 1329 c.c.). Se la parte venditrice non accetta entro quel giorno, la proposta perde efficacia e le somme eventualmente già ricevute sono restituite entro 7 giorni, senza interessi né penali.`,
      },
      {
        title: "Conclusione del contratto",
        text: `La proposta diventa contratto preliminare vincolante per tutti quando la parte acquirente viene a conoscenza dell'accettazione: con la sua firma in fondo a questo foglio, oppure con raccomandata o PEC a ${v(x.contact)}. Se una parte non rispetta l'impegno, l'altra può chiedere al giudice il trasferimento dell'immobile (art. 2932 c.c.). Le parti possono riscrivere gli stessi accordi in un preliminare più completo.`,
      },
      { title: "Registrazione", text: REGISTRAZIONE },
      {
        title: "Nessuna provvigione",
        text: `Le parti hanno trattato da sole, senza mediatore: nessuna provvigione è dovuta. La parte acquirente paga a Ediligo solo la quota fissa di ${euro(quotaAcquirente)}, alla conclusione del contratto preliminare.`,
      },
      { title: "Dati personali", text: "Le parti usano i dati scritti qui solo per questa compravendita e per gli obblighi di legge (Regolamento UE 2016/679)." },
      { title: "Foro competente", text: `Per ogni controversia è competente il Foro di ${v(cityOf(f))}.` },
      { title: "Note", text: x.notes.trim() || BLANK },
    ],
    signs: [
      { who: "La parte acquirente" },
      {
        text: "Ai sensi degli artt. 1341 e 1342 c.c., la parte acquirente approva in modo specifico le clausole: Pagamento, Fino a quando vale, Conclusione del contratto, Foro competente.",
        who: "La parte acquirente",
      },
      { text: "Per accettazione della proposta e di tutti gli impegni che contiene.", who: ownersOf(f) > 1 ? "La parte venditrice (firmano tutti i proprietari)" : "La parte venditrice" },
      { text: "Per avvenuta conoscenza dell'accettazione (art. 1326 c.c.).", who: "La parte acquirente" },
    ],
  };
}

const REGISTRAZIONE =
  "Il contratto preliminare si registra all'Agenzia delle Entrate entro 30 giorni dalla sua conclusione: imposta di registro di 200 €, più lo 0,5% di caparra e acconti, oltre ai bolli.";

export function buildDraft(kind: DraftKind, f: DraftFacts, x: DraftFields): Draft {
  const seller = sellerOf(f);
  const buyer = buyerOf(f, x.buyer);
  const price = money(x.price);
  const deposit = money(x.deposit);

  if (kind === "proposta") return proposta(f, x, seller, buyer);

  const clauses = [
    { title: "Premessa", text: provenance(f) },
    {
      title: "Oggetto",
      text: `La parte venditrice promette di vendere e la parte acquirente promette di acquistare: ${property(f)}`,
    },
    {
      title: "Prezzo e pagamento",
      text: `Il prezzo è di ${price}. Alla firma di questo contratto la parte acquirente versa ${deposit} a titolo di caparra confirmatoria (art. 1385 c.c.), di cui la parte venditrice rilascia quietanza; il saldo sarà pagato al rogito.`,
    },
    {
      title: "Rogito e consegna",
      text: `Il rogito sarà stipulato entro il ${date(x.deedBy)} davanti al notaio scelto dalla parte acquirente, con spese notarili a suo carico. Le chiavi sono consegnate al rogito.`,
    },
    ...(x.mortgage
      ? [
          {
            title: "Condizione mutuo",
            text: `Il contratto è sottoposto alla condizione che alla parte acquirente sia concesso un mutuo entro ${v(x.mortgageDays)} giorni dalla firma. In mancanza, il contratto si scioglie e la caparra è restituita per intero.`,
          },
        ]
      : []),
    { title: "Garanzie", text: encumbrances(f) },
    { title: "Conformità urbanistica e catastale", text: compliance(f) },
    { title: "Prestazione energetica", text: energy(f) },
    ...(x.extras.trim() ? [{ title: "Compresi nel prezzo", text: x.extras.trim() }] : []),
    {
      title: "Registrazione",
      text: REGISTRAZIONE,
    },
  ];
  return {
    title: "Contratto preliminare di compravendita",
    subtitle: `Tra ${seller}, parte venditrice, e ${buyer}, parte acquirente.`,
    clauses,
  };
}
