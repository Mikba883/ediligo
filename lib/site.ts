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
const annuncioPrice = 290;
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
    name: "Essenziale",
    price: annuncioPrice,
    summary: "Documenti, annuncio e foto pronti. Tu lo pubblichi, la segretaria AI ti fissa le visite.",
    includes: [
      "Tutto quello del piano Gratis",
      "L'AI legge i documenti (rogito, visura, planimetria, ipoteche, APE, pratiche del Comune) ed estrae i dati",
      "Incrocia i dati e ti dà il semaforo: tutto torna, da gestire o serve un professionista",
      "Annuncio scritto per Immobiliare.it, Idealista e Casa.it",
      "Foto migliorate e arredamento virtuale, dichiarato",
      "Ti diciamo se il tuo APE è ancora valido. Se va rifatto, passi all'Assistito pagando solo la differenza",
      "Pubblicazione guidata dal tuo account privato",
      "Segretaria AI: risponde ai contatti, filtra i compratori e fissa le visite negli orari che scegli tu",
      "Proposta d'acquisto e compromesso preparati su modelli controllati da un avvocato",
    ],
    points: [
      "Documenti letti dall'AI, con il semaforo",
      "Annuncio scritto e foto migliorate",
      "Pubblichi tu sui portali, ti guidiamo noi",
      "Segretaria AI che fissa le visite",
      "Proposta e compromesso pronti",
    ],
    cta: "Scegli Essenziale",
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

// Home B: un solo piano con tutti i servizi. Si attiva come il pacchetto "completo" (stesso prezzo),
// così l'area riservata e il database non cambiano. Per cambiare il prezzo basta toccare completoPrice.
export type ServiceGroup = { icon: string; title: string; items: string[] };
export const unico = {
  id: "completo" as const,
  name: "Ediligo",
  price: completoPrice,
  summary: "Tutto quello che serve per vendere casa da privato, dai documenti al rogito.",
  groups: [
    {
      icon: "doc",
      title: "Documenti controllati",
      items: [
        "L'AI legge rogito o successione, visura, planimetria, ipoteche, APE e pratiche del Comune",
        "Incrocia i dati e ti dà il semaforo: tutto torna, da gestire, serve un professionista",
      ],
    },
    {
      icon: "list",
      title: "Richieste e moduli pronti",
      items: [
        "Delega per il Comune e richiesta di accesso agli atti",
        "Istanza di rettifica catastale, se ci sono errori",
        "Proposta d'acquisto e preliminare già compilati",
        "Imposte del preliminare calcolate e registrazione pronta",
      ],
    },
    {
      icon: "users",
      title: "Professionisti compresi",
      items: [
        "Geometra: controlla la casa e verifica in Comune",
        "Certificatore: sopralluogo e APE",
        "Avvocato: rilegge proposta e preliminare prima della firma",
      ],
    },
    {
      icon: "calendar",
      title: "Tutto organizzato",
      items: [
        "Area riservata con i passi da fare e i documenti in ordine",
        "Schede pronte per geometra, certificatore e notaio",
        "Una persona di Ediligo con te fino alla proposta",
      ],
    },
  ] as ServiceGroup[],
  excluded: "Non compresi: notaio e imposte di vendita, sanatorie e lavori per mettere in regola la casa (preventivo a parte, sempre a prezzo fisso).",
};
