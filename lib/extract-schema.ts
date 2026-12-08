import { z } from "zod";

// Dati della casa letti dall'annuncio o dai documenti (visura, planimetria, APE, rogito).
// null = non c'è scritto. Niente nomi né codici fiscali: solo dati sull'immobile.
export const ExtractSchema = z.object({
  leggibile: z.boolean().describe("false se la pagina o i documenti non si sono potuti leggere o non riguardano una casa."),
  documenti_riconosciuti: z.array(z.string()).describe("Es. 'Visura catastale', 'Planimetria', 'APE', 'Annuncio Immobiliare.it'."),
  indirizzo: z.string().nullable().describe("Via e numero civico, senza città. null se non c'è il civico o la via."),
  metri_quadri: z.number().nullable(),
  tipo_metri: z
    .enum(["commerciali", "calpestabili", "non_indicato"])
    .describe("La superficie catastale della visura e quella degli annunci sono commerciali."),
  locali: z.number().nullable(),
  bagni: z.number().nullable(),
  piano: z.number().nullable().describe("0 per piano terra o rialzato. Per i duplex, il piano più basso."),
  ascensore: z.boolean().nullable(),
  stato: z.enum(["da-ristrutturare", "buono", "ristrutturato", "nuovo", "non_indicato"]),
  balcone_mq: z.number().nullable().describe("Totale dei balconi in m²; 0 se si vede che non ci sono, null se non si sa."),
  terrazzo_mq: z.number().nullable(),
  giardino_mq: z.number().nullable(),
  cantina: z.boolean().nullable(),
  box: z.boolean().nullable(),
  classe_energetica: z.string().nullable().describe("Lettera e numero come scritti, es. 'A2', 'D', 'G'."),
  anno_costruzione: z.number().nullable(),
  riscaldamento: z.enum(["autonomo", "centralizzato", "non_indicato"]),
  spese_condominiali_mese: z.number().nullable(),
  prezzo_richiesto: z.number().nullable().describe("Solo per gli annunci."),
  intestatari: z.number().nullable().describe("Quante persone risultano proprietarie, solo il numero."),
  foto_urls: z.array(z.string()).describe("Link diretti alle foto dell'annuncio (https), massimo 8. Vuoto per i documenti."),
  note: z
    .array(z.string())
    .describe("Da 0 a 5 cose utili per chi vende, in frasi brevi: APE scaduto, più proprietari, categoria catastale, difformità visibili."),
});

export type Extracted = z.infer<typeof ExtractSchema>;
