import type { DocFacts, Persona } from "@/lib/documents";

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
};

export type Draft = {
  title: string;
  subtitle: string;
  clauses: { title: string; text: string }[];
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

export function buildDraft(kind: DraftKind, f: DraftFacts, x: DraftFields): Draft {
  const seller = sellerOf(f);
  const buyer = buyerOf(f, x.buyer);
  const price = money(x.price);
  const deposit = money(x.deposit);

  if (kind === "proposta") {
    const clauses = [
      { title: "Immobile", text: property(f) },
      {
        title: "Prezzo offerto",
        text: `La parte acquirente offre per l'acquisto il prezzo di ${price}.`,
      },
      {
        title: "Pagamento",
        text: `All'accettazione della proposta, ${deposit} a titolo di caparra confirmatoria (art. 1385 c.c.), con assegno non trasferibile intestato alla parte venditrice o bonifico; il saldo al rogito.`,
      },
      {
        title: "Rogito",
        text: `Il rogito sarà stipulato entro il ${date(x.deedBy)} davanti al notaio scelto dalla parte acquirente, con spese notarili a suo carico.`,
      },
      ...(x.mortgage
        ? [
            {
              title: "Condizione mutuo",
              text: `La proposta è subordinata alla concessione alla parte acquirente di un mutuo entro ${v(x.mortgageDays)} giorni dall'accettazione. Se il mutuo non viene concesso, la caparra è restituita per intero.`,
            },
          ]
        : []),
      { title: "Stato dell'immobile", text: encumbrances(f) },
      { title: "Provenienza", text: provenance(f) },
      { title: "Conformità", text: compliance(f) },
      { title: "Prestazione energetica", text: energy(f) },
      ...(x.extras.trim() ? [{ title: "Compresi nel prezzo", text: x.extras.trim() }] : []),
      {
        title: "Irrevocabilità",
        text: `La proposta è irrevocabile fino al ${date(x.validUntil)} (art. 1329 c.c.). Si intende accettata quando la parte acquirente riceve l'accettazione firmata dalla parte venditrice. Con l'accettazione, le parti si impegnano a firmare il contratto preliminare o direttamente il rogito.`,
      },
    ];
    return {
      title: "Proposta irrevocabile d'acquisto",
      subtitle: `La parte acquirente ${comma(buyer)} propone alla parte venditrice ${comma(seller)} di acquistare l'immobile descritto qui sotto, alle seguenti condizioni.`,
      clauses,
    };
  }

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
      text: "Questo contratto va registrato all'Agenzia delle Entrate entro 20 giorni dalla firma: imposta di registro di 200 €, più lo 0,5% della caparra (e il 3% di eventuali acconti), oltre ai bolli.",
    },
  ];
  return {
    title: "Contratto preliminare di compravendita",
    subtitle: `Tra ${seller}, parte venditrice, e ${buyer}, parte acquirente.`,
    clauses,
  };
}
