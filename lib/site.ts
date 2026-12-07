// Configurazione centrale: prezzi dei pacchetti, contatti, testi ripetuti.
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
  cta: string;
};

export const packages: Package[] = [
  {
    id: "gratis",
    name: "Quotazione",
    price: 0,
    summary: "Per sapere quanto vale casa tua e cosa ti serve per venderla.",
    includes: [
      "Stima del valore con i dati OMI della tua zona",
      "La lista dei documenti che servono per vendere",
    ],
    cta: "Calcola il valore",
  },
  {
    id: "base",
    name: "Annuncio",
    price: 290,
    summary: "Documenti, annuncio e foto pronti. Tu lo pubblichi e ricevi i contatti.",
    includes: [
      "Tutto quello della quotazione",
      "Controllo dei documenti con l'AI e cosa ti manca per il rogito",
      "Annuncio scritto per Immobiliare.it, Idealista e Casa.it",
      "Foto migliorate e arredamento virtuale, dichiarato",
      "Ti diciamo se il tuo APE è ancora valido (serve per pubblicare)",
      "Pubblicazione guidata dal tuo account privato",
      "Compromesso preparato su un modello controllato da un avvocato",
    ],
    cta: "Scegli Annuncio",
  },
  {
    id: "completo",
    name: "Completo",
    price: 990,
    summary: "Arrivi alle visite con tutto in regola e qualcuno al tuo fianco.",
    includes: [
      "Tutto quello del pacchetto Annuncio",
      "APE: fissiamo noi il sopralluogo con un certificatore accreditato",
      "Un geometra controlla che la casa sia in regola",
      "Verifica in Comune e relazione scritta",
      "Una persona di Ediligo con te fino alla proposta",
    ],
    cta: "Scegli Completo",
  },
];

// Acconto rimborsabile per prenotare un pacchetto (test di disponibilità a pagare).
export const depositEuro = 39;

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
