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

// Home B: un solo pacchetto, tutto incluso: Premium (pacchetto "base"), lo stesso nome dell'area riservata.
// Prezzi e contenuti sono ipotesi da validare con i primi clienti: per cambiarli basta toccare questo blocco.
export type ServiceGroup = { icon: string; title: string; items: string[] };

// Pacchetto vendita Ediligo: i cinque passi della home, dal sopralluogo al notaio.
const pacchettoPrice = 300;

export const unico = {
  id: "base" as const,
  name: "Premium",
  title: "Pacchetto vendita Ediligo",
  price: pacchettoPrice,
  summary: "Sopralluogo, verifica dei documenti, attestazione per l'annuncio, proposta d'acquisto e documenti pronti per il notaio.",
  groups: [
    {
      icon: "tool",
      title: "Sopralluogo",
      items: ["Un architetto o un tecnico viene a vedere la casa e verifica che corrisponda alle carte"],
    },
    {
      icon: "doc",
      title: "Verifica della documentazione",
      items: [
        "Planimetria",
        "Visura catastale",
        "Conformità urbanistica",
        "APE (Attestato di Prestazione Energetica)",
        "Semaforo verde, giallo o rosso e lista di cosa manca per il rogito",
      ],
    },
    {
      icon: "megaphone",
      title: "Metti in vendita la tua casa",
      items: [
        "Attestazione \"Documentazione verificata Ediligo\" da mostrare nell'annuncio",
        "Pubblichi tu, come privato, su Immobiliare.it, Idealista e Subito",
      ],
    },
    {
      icon: "key",
      title: "Proposta d'acquisto e notaio",
      items: [
        "Proposta d'acquisto generata in modo semplice e guidato",
        "Documentazione raccolta e pronta da inviare al notaio di fiducia dell'acquirente",
      ],
    },
  ] as ServiceGroup[],
  excluded:
    "Eventuali pratiche, regolarizzazioni, nuovi APE e prestazioni tecniche aggiuntive sono preventivati separatamente. Non compresi: notaio e imposte di vendita.",
};

// Servizi opzionali, da aggiungere al pacchetto.
export type Optional = { icon: string; title: string; text: string; price: string; priceNote?: string };
export const optionals: Optional[] = [
  {
    icon: "camera",
    title: "Shooting fotografico professionale",
    text: "Servizio fotografico di qualità per valorizzare il tuo immobile.",
    price: euro(40),
  },
  {
    icon: "user",
    title: "Gestione completa tramite agente convenzionato",
    text: "Ti affianchiamo un agente professionista per tutta la vendita.",
    price: "1,5% + 1,5%",
    priceNote: "venditore + acquirente",
  },
];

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
