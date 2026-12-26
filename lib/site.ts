// Configurazione centrale: prezzi dei piani, contatti, testi ripetuti.
// I prezzi sono ipotesi da validare con i primi clienti (vedi piano MVP).

export const site = {
  name: "Ediligo",
  city: "Milano",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
};

export type Package = {
  id: "gratis" | "base" | "completo";
  name: string;
  price: number; // euro, IVA inclusa
  summary: string;
  includes: string[];
  // Versione breve, per la pagina dei piani: pochi punti da leggere in un colpo d'occhio.
  points: string[];
  cta: string;
};

// Piani: Gratis (account), Essenziale (fai tu con l'AI), Assistito (con i professionisti e una persona al tuo fianco).
// Chi ha già l'Essenziale passa all'Assistito pagando solo la differenza.
const annuncioPrice = 300;
const completoPrice = 990;
export const upgradeEuro = completoPrice - annuncioPrice;

export const packages: Package[] = [
  {
    id: "gratis",
    name: "Gratis",
    price: 0,
    summary: "Il tuo account: quanto vale casa tua, il report completo e cosa ti serve per venderla.",
    includes: [
      "Stima del valore con i dati OMI della tua zona",
      "Report completo con l'AI: confronti, mercato del quartiere, strategia e quanto ti resta in tasca",
      "Valutazioni e report salvati nella tua area",
      "La lista dei documenti che servono per vendere",
    ],
    points: [],
    cta: "Calcola il valore",
  },
  {
    id: "base",
    name: "Supporto Completo",
    price: annuncioPrice,
    summary: "Documenti, annuncio e foto pronti. Tu lo pubblichi, in arrivo la segretaria virtuale che risponde al posto tuo.",
    includes: [
      "Tutto quello del piano Gratis",
      "L'AI legge i documenti (rogito, visura, planimetria, ipoteche, APE, pratiche del Comune) ed estrae i dati",
      "Incrocia i dati e ti dà il semaforo: tutto torna, da gestire o serve un professionista",
      "Annuncio scritto per Immobiliare.it, Idealista e Casa.it",
      "Foto migliorate e arredamento virtuale, dichiarato",
      "Ti diciamo se il tuo APE è ancora valido. Se va rifatto, passi all'Assistito pagando solo la differenza",
      "Pubblicazione guidata dal tuo account privato",
      "Segretaria virtuale (in arrivo): risponde al posto tuo, chiede budget e mutuo e il tuo numero resta privato",
      "Proposta d'acquisto e compromesso preparati su modelli controllati da un avvocato",
    ],
    points: [
      "Documenti letti dall'AI, con il semaforo",
      "Annuncio scritto e foto migliorate",
      "Pubblichi tu sui portali, ti guidiamo noi",
      "Segretaria virtuale (in arrivo): il tuo numero resta privato",
      "Proposta e compromesso pronti",
    ],
    cta: "Scegli Supporto Completo",
  },
  {
    id: "completo",
    name: "Assistito",
    price: completoPrice,
    summary: "Arrivi alle visite con tutto in regola e qualcuno al tuo fianco.",
    includes: [
      "Tutto quello del piano Essenziale",
      "APE: fissiamo noi il sopralluogo con un certificatore accreditato",
      "Un geometra controlla che la casa sia in regola",
      "Verifica in Comune e relazione scritta",
      "L'avvocato controlla la tua proposta e il tuo compromesso prima della firma",
      "Una persona di Ediligo con te fino alla proposta",
    ],
    points: [
      "Tutto l'Essenziale",
      "APE fatto da un certificatore",
      "Geometra: casa in regola, verificata in Comune",
      "Avvocato che controlla proposta e compromesso",
      "Una persona di Ediligo con te",
    ],
    cta: "Scegli Assistito",
  },
];


// Provvigione tipica di un'agenzia a carico del venditore a Milano.
export const agencyRate = 0.03;
export const vatRate = 0.22;

export const euro = (n: number) =>
  new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
    // In italiano i numeri a 4 cifre non vengono raggruppati di default: li raggruppiamo sempre per coerenza.
    useGrouping: "always" as unknown as boolean,
  }).format(n);

export function whatsappHref(text: string) {
  if (!site.whatsappNumber) return null;
  return `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

// Home B: un solo pacchetto, tutto incluso: "Supporto Completo" (pacchetto "base"; nel codice resta "premium").
// Prezzi e contenuti sono ipotesi da validare con i primi clienti: per cambiarli basta toccare questo blocco.
export type ServiceGroup = { icon: string; title: string; items: string[] };

// Chi vende anticipa unico.price all'inizio. Quando chi compra firma il preliminare paga quotaAcquirente,
// e il prezzo anticipato torna a chi vende. L'anticipo si incassa con Stripe (lib/payments.ts); quota e rimborso non sono ancora nell'app.
export const quotaAcquirente = 500;

export const unico = {
  id: "base" as const,
  name: "Supporto Completo",
  price: annuncioPrice,
  summary: "Valore, documenti, proposta e preliminare, con un professionista al tuo fianco quando serve.",
  groups: [
    {
      icon: "chart",
      title: "Quanto vale casa tua",
      items: [
        "Stima del valore con i dati OMI della zona",
        "Report completo con l'AI: confronti, mercato del quartiere, strategia e quanto ti resta in tasca",
        "Valutazioni e report salvati nella tua area",
      ],
    },
    {
      icon: "doc",
      title: "Documenti controllati dall'AI",
      items: [
        "Lista dei documenti che servono per vendere",
        "Controllo di rogito, visura, planimetria, ispezione ipotecaria e APE, con semaforo verde, giallo o rosso e lista di cosa manca per il rogito",
        "Casi particolari: mutuo da chiudere, eredità, più proprietari, inquilino, edilizia convenzionata",
        "Controllo della validità dell'APE (se va rifatto, ti affianchiamo un certificatore)",
      ],
    },
    // "Annuncio e visite" tolto per ora: al suo posto, nella home, c'è il riquadro "Mai da solo".
    {
      icon: "key",
      title: "Proposta, preliminare e rogito",
      items: [
        "Proposta d'acquisto e preliminare preparati su modelli controllati da un avvocato",
        "Imposte del preliminare calcolate e pratica di registrazione pronta",
        "Fascicolo ordinato per il notaio e per la banca dell'acquirente",
      ],
    },
  ] as ServiceGroup[],
  excluded: "Non compresi: notaio e imposte di vendita. Pratiche da regolarizzare, APE nuovo e altri lavori tecnici si fanno solo se servono, con un preventivo a parte.",
};

// Servizi extra: su preventivo, non compresi nel piano. Li fa un professionista incaricato da Ediligo.
export type Extra = { name: string; when: string; price: string };
export const extras: Extra[] = [
  {
    name: "Correzione della planimetria catastale (DOCFA)",
    when: "La planimetria non corrisponde alla casa reale",
    price: "350–850 € (tributi compresi)",
  },
  {
    name: "Regolarizzazione di lavori fatti senza pratica (CILA a lavori finiti)",
    when: "Lavori in casa mai comunicati al Comune",
    price: "600–1.000 € + sanzione del Comune 1.000 €",
  },
  {
    name: "Revisione dell'avvocato sul caso specifico",
    when: "Eredità, più proprietari, mutuo da chiudere, clausole diverse dal modello",
    price: "su preventivo",
  },
  {
    name: "Correzione dei dati catastali (nome, indirizzo)",
    when: "Errori nella visura",
    price: "gratis, la prepara Ediligo",
  },
  {
    name: "APE nuovo con sopralluogo, certificatore accreditato",
    when: "APE mancante o scaduto",
    price: "150–300 €",
  },
  {
    name: "Relazione di conformità del geometra, con sopralluogo",
    when: "Consigliata sempre, necessaria se ci sono stati lavori",
    price: "400–800 €",
  },
  {
    name: "Accesso agli atti in Comune, gestito da Ediligo con delega",
    when: "Per avere le pratiche edilizie della casa",
    price: "su preventivo (+ diritti del Comune)",
  },
];
