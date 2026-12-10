import type { DocFacts } from "@/lib/documents";

// Bozza di proposta d'acquisto o di contratto preliminare (compromesso), precompilata con i dati
// che l'AI ha letto dai documenti e con quelli che scrive il venditore. È una bozza su modello:
// va fatta controllare al notaio (o all'avvocato) prima della firma. Quello che manca resta "________".

export type DraftKind = "proposta" | "preliminare";

export type DraftFacts = {
  address: string | null;
  seller: string | null;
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

export type Draft = { title: string; subtitle: string; clauses: { title: string; text: string }[] };

const BLANK = "________";
const v = (x: string | number | null | undefined) => (x === null || x === undefined || x === "" ? BLANK : String(x));
const money = (s: string) => {
  const n = Number(s.replace(/[^\d]/g, ""));
  return n ? `${n.toLocaleString("it-IT")} €` : `${BLANK} €`;
};
const date = (s: string | null | undefined) =>
  s && /^\d{4}-\d{2}-\d{2}$/.test(s)
    ? new Date(`${s}T12:00:00`).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })
    : BLANK;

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
  return `Appartamento in ${v(f.address)}, censito al Catasto Fabbricati del Comune di Milano al foglio ${BLANK}, particella ${BLANK}, subalterno ${BLANK}${cat ? `, ${cat}` : ""}, come da visura e planimetria catastale.`;
}

function provenance(f: DraftFacts) {
  const p = f.provenienza;
  if (!p?.tipo) return `L'immobile è pervenuto alla parte venditrice con atto di ${BLANK} del ${BLANK}.`;
  const tipo = { compravendita: "compravendita", donazione: "donazione", successione: "successione", altro: BLANK }[p.tipo];
  return `L'immobile è pervenuto alla parte venditrice per ${tipo} del ${date(p.data)}${p.quote ? `, con le seguenti quote: ${p.quote}` : ""}.`;
}

function encumbrances(f: DraftFacts) {
  const i = f.ipotecaria;
  const base = "L'immobile sarà trasferito libero da persone e cose, da ipoteche, pignoramenti, trascrizioni pregiudizievoli, oneri e pesi.";
  if ((i?.ipoteche_attive ?? 0) > 0)
    return `${base} L'ipoteca oggi iscritta sarà estinta e cancellata a cura e spese della parte venditrice, al più tardi contestualmente al rogito, anche con il prezzo di vendita.`;
  return base;
}

function compliance(f: DraftFacts) {
  const titles = (f.pratiche?.elenco ?? []).map((x) => `${x.tipo}${x.numero ? ` n. ${x.numero}` : ""}${x.data ? ` del ${date(x.data)}` : ""}`);
  const fromDeed = f.provenienza?.titoli_edilizi ?? [];
  const all = [...titles, ...fromDeed.filter((t) => !titles.includes(t))];
  return `La parte venditrice dichiara che l'immobile è conforme ai titoli edilizi${all.length ? ` (${all.join("; ")})` : ` (${BLANK})`} e che i dati catastali e la planimetria depositata corrispondono allo stato di fatto, come sarà confermato nell'atto ai sensi dell'art. 29, comma 1-bis, della legge 52/1985.`;
}

function energy(f: DraftFacts) {
  const a = f.ape;
  return `L'immobile è dotato di Attestato di Prestazione Energetica${a?.codice ? ` n. ${a.codice}` : ` n. ${BLANK}`}, classe ${v(a?.classe)}, valido fino al ${date(a?.scadenza)}, che la parte acquirente dichiara di aver ricevuto.`;
}

export function buildDraft(kind: DraftKind, f: DraftFacts, x: DraftFields): Draft {
  const seller = v(f.seller);
  const buyer = v(x.buyer.trim());
  const price = money(x.price);
  const deposit = money(x.deposit);

  if (kind === "proposta") {
    const clauses = [
      { title: "Immobile", text: property(f) },
      { title: "Prezzo offerto", text: `La parte acquirente offre per l'acquisto il prezzo di ${price}.` },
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
      subtitle: `La parte acquirente ${buyer} propone alla parte venditrice ${seller} di acquistare l'immobile descritto qui sotto, alle seguenti condizioni.`,
      clauses,
    };
  }

  const clauses = [
    { title: "Premessa", text: provenance(f) },
    { title: "Oggetto", text: `La parte venditrice promette di vendere e la parte acquirente promette di acquistare: ${property(f)}` },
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
