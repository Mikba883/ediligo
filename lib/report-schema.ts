import { z } from "zod";
import type { Condition, Energy, Extra } from "@/lib/valuation";

// Dati della casa che il venditore ha già dato nella valutazione.
export type ReportInput = {
  address: string;
  zoneId: string;
  sqm: number;
  condition: Condition;
  floor: number;
  lift: boolean;
  extras: Extra[];
  energy: Energy;
  listingUrl: string | null;
  notes: string;
};

const CONDITIONS: Condition[] = ["da-ristrutturare", "buono", "ristrutturato", "nuovo"];
const EXTRAS: Extra[] = ["balcone", "terrazzo", "giardino", "box", "cantina"];
const ENERGIES: Energy[] = ["non-so", "alta", "media", "bassa"];

// Controlla i dati arrivati dal browser: niente di quello che manda il client viene usato senza verifica.
export function parseReportInput(raw: unknown): ReportInput | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const sqm = Number(r.sqm);
  const floor = Number(r.floor);
  if (typeof r.address !== "string" || !r.address.trim()) return null;
  if (typeof r.zoneId !== "string" || !r.zoneId) return null;
  if (!Number.isFinite(sqm) || sqm < 15 || sqm > 1000) return null;
  if (!Number.isInteger(floor) || floor < 0 || floor > 60) return null;
  const condition = CONDITIONS.includes(r.condition as Condition) ? (r.condition as Condition) : "buono";
  const energy = ENERGIES.includes(r.energy as Energy) ? (r.energy as Energy) : "non-so";
  const extras = Array.isArray(r.extras) ? (r.extras.filter((e) => EXTRAS.includes(e as Extra)) as Extra[]) : [];
  return {
    address: r.address.trim().slice(0, 200),
    zoneId: r.zoneId.slice(0, 10),
    sqm,
    condition,
    floor,
    lift: r.lift === true,
    extras,
    energy,
    listingUrl: typeof r.listingUrl === "string" && r.listingUrl.startsWith("https://") ? r.listingUrl.slice(0, 500) : null,
    notes: typeof r.notes === "string" ? r.notes.trim().slice(0, 1000) : "",
  };
}

// Il report che l'AI deve restituire. I nomi dei campi sono in italiano perché li legge anche il modello.
export const ReportSchema = z.object({
  sintesi: z.string().describe("Due o tre frasi per il venditore: quanto vale la casa e perché."),
  stato_dalle_foto: z.object({
    giudizio: z.enum(["da-ristrutturare", "buono", "ristrutturato", "nuovo", "non-valutabile"]),
    coerente_con_dichiarato: z.boolean().describe("Lo stato visto nelle foto corrisponde a quello dichiarato dal venditore?"),
    commento: z.string().describe("Cosa si vede nelle foto: finiture, bagni, cucina, pavimenti, infissi, luce."),
  }),
  punti_di_forza: z.array(z.string()).describe("Da 3 a 6 punti, concreti, da usare anche nell'annuncio."),
  criticita: z.array(z.string()).describe("Da 2 a 6 punti che possono abbassare il prezzo o allungare i tempi."),
  confronti: z
    .array(
      z.object({
        descrizione: z.string().describe("Es. 'Trilocale 85 m², 2° piano con ascensore, ristrutturato'."),
        indirizzo_o_zona: z.string(),
        metri_quadri: z.number().nullable(),
        prezzo_richiesto: z.number().nullable(),
        prezzo_al_mq: z.number().nullable(),
        fonte_url: z.string().nullable(),
        differenze: z.string().describe("In cosa è migliore o peggiore della casa del venditore."),
      }),
    )
    .describe("Solo annunci presenti nelle ricerche fornite. Lista vuota se non ce ne sono di utili."),
  prezzo: z.object({
    valore_min: z.number().describe("Euro, arrotondato a 5.000."),
    valore_max: z.number().describe("Euro, arrotondato a 5.000."),
    prezzo_annuncio_consigliato: z.number().describe("Euro, arrotondato a 5.000."),
    prezzo_al_mq: z.number(),
    ragionamento: z.string().describe("Come si arriva al prezzo: OMI, confronti, stato dalle foto, correzioni."),
  }),
  tempo_di_vendita: z.object({
    mesi_min: z.number(),
    mesi_max: z.number(),
    con_prezzo_consigliato: z.string().describe("Cosa aspettarsi pubblicando al prezzo consigliato."),
    motivazione: z.string(),
  }),
  prima_di_pubblicare: z.array(z.string()).describe("Da 2 a 6 azioni concrete prima dell'annuncio, dalla più utile."),
  affidabilita: z.enum(["alta", "media", "bassa"]),
  limiti: z.string().describe("Cosa manca per una stima più precisa, detto in modo semplice."),
});

export type Report = z.infer<typeof ReportSchema>;
