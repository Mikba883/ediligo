import { z } from "zod";
import type { Condition, Energy, Extra, Outdoor, OutdoorSize, SqmKind } from "@/lib/valuation";

// Dettagli in più che il venditore può dare nella pagina del report (tutti facoltativi).
export type Building = "epoca" | "1945-1990" | "1990-2010" | "dopo-2010" | "non-so";
export type Light = "molto" | "normale" | "poco" | "non-so";
export type View = "verde-cortile" | "strada-tranquilla" | "strada-trafficata" | "non-so";
export type Heating = "autonomo" | "centralizzato" | "non-so";
export type Works = "si" | "no" | "non-so";

// Dati della casa: quelli della valutazione, più quelli letti dall'annuncio o dai documenti.
export type ReportInput = {
  address: string;
  zoneId: string;
  sqm: number;
  sqmKind: SqmKind;
  condition: Condition;
  floor: number;
  lift: boolean;
  extras: Extra[];
  outdoorSize: Partial<Record<Outdoor, OutdoorSize>>;
  boxIncluded: boolean;
  energy: Energy;
  listingUrl: string | null;
  listingPrice: number | null;
  rooms: number | null;
  bathrooms: number | null;
  building: Building;
  light: Light;
  view: View;
  heating: Heating;
  condoFees: number | null;
  works: Works;
  sourceNotes: string[];
  photoUrls: string[];
  notes: string;
};

const CONDITIONS: Condition[] = ["da-ristrutturare", "buono", "ristrutturato", "nuovo"];
const EXTRAS: Extra[] = ["balcone", "terrazzo", "giardino", "box", "cantina"];
const ENERGIES: Energy[] = ["non-so", "alta", "media", "bassa"];
const SQM_KINDS: SqmKind[] = ["commerciali", "calpestabili", "non-so"];
const SIZES: OutdoorSize[] = ["s", "m", "l"];
const BUILDINGS: Building[] = ["epoca", "1945-1990", "1990-2010", "dopo-2010", "non-so"];
const LIGHTS: Light[] = ["molto", "normale", "poco", "non-so"];
const VIEWS: View[] = ["verde-cortile", "strada-tranquilla", "strada-trafficata", "non-so"];
const HEATINGS: Heating[] = ["autonomo", "centralizzato", "non-so"];
const WORKS: Works[] = ["si", "no", "non-so"];

const pick = <T extends string>(v: unknown, list: T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);
const num = (v: unknown, min: number, max: number): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : null;
};
const strings = (v: unknown, max: number, len: number): string[] =>
  Array.isArray(v)
    ? v
        .filter((x): x is string => typeof x === "string" && x.trim() !== "")
        .slice(0, max)
        .map((x) => x.trim().slice(0, len))
    : [];

// Le foto dell'annuncio si passano all'AI per link: solo https e solo dai siti delle immagini dei portali.
const PHOTO_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(im-cdn\.it|immobiliare\.it|idealista\.it|idealista\.com|casa\.it|subito\.it|wikicasa\.it)\//i;
export const isListingPhoto = (u: string) => PHOTO_HOSTS.test(u) && u.length < 500;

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
  const extras = Array.isArray(r.extras) ? (r.extras.filter((e) => EXTRAS.includes(e as Extra)) as Extra[]) : [];
  const rawSize = (r.outdoorSize && typeof r.outdoorSize === "object" ? r.outdoorSize : {}) as Record<string, unknown>;
  const outdoorSize: Partial<Record<Outdoor, OutdoorSize>> = {};
  for (const o of ["balcone", "terrazzo", "giardino"] as const) {
    if (SIZES.includes(rawSize[o] as OutdoorSize)) outdoorSize[o] = rawSize[o] as OutdoorSize;
  }
  return {
    address: r.address.trim().slice(0, 200),
    zoneId: r.zoneId.slice(0, 10),
    sqm,
    sqmKind: pick(r.sqmKind, SQM_KINDS, "commerciali"),
    condition: pick(r.condition, CONDITIONS, "buono"),
    floor,
    lift: r.lift === true,
    extras,
    outdoorSize,
    boxIncluded: r.boxIncluded !== false,
    energy: pick(r.energy, ENERGIES, "non-so"),
    listingUrl: typeof r.listingUrl === "string" && r.listingUrl.startsWith("https://") ? r.listingUrl.slice(0, 500) : null,
    listingPrice: num(r.listingPrice, 10_000, 50_000_000),
    rooms: num(r.rooms, 1, 30),
    bathrooms: num(r.bathrooms, 1, 15),
    building: pick(r.building, BUILDINGS, "non-so"),
    light: pick(r.light, LIGHTS, "non-so"),
    view: pick(r.view, VIEWS, "non-so"),
    heating: pick(r.heating, HEATINGS, "non-so"),
    condoFees: num(r.condoFees, 0, 5000),
    works: pick(r.works, WORKS, "non-so"),
    sourceNotes: strings(r.sourceNotes, 8, 300),
    photoUrls: strings(r.photoUrls, 8, 500).filter(isListingPhoto),
    notes: typeof r.notes === "string" ? r.notes.trim().slice(0, 1000) : "",
  };
}

// Il report che l'AI deve restituire. I nomi dei campi sono in italiano perché li legge anche il modello.
export const ReportSchema = z.object({
  sintesi: z.string().describe("Due o tre frasi per il venditore: quanto vale la casa e perché."),
  prezzo: z.object({
    valore_min: z.number().describe("Euro, arrotondato a 5.000."),
    valore_max: z.number().describe("Euro, arrotondato a 5.000."),
    prezzo_annuncio_consigliato: z.number().describe("Euro, arrotondato a 5.000: il prezzo con cui pubblicare."),
    prezzo_al_mq: z.number().describe("Valore al m² commerciale, a metà forchetta, senza il box."),
    margine_errore_pct: z.number().describe("Di quanto può sbagliare la stima, in percento (es. 5, 8, 12)."),
    ragionamento: z.string().describe("Come si arriva al prezzo: confronti corretti, stato dalle foto, OMI come controllo."),
  }),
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
        descrizione: z.string().describe("Es. 'Trilocale, 2° piano con ascensore, ristrutturato'."),
        indirizzo_o_zona: z.string(),
        tipo: z.enum(["in_vendita", "ribassato", "venduto"]).describe("Venduto solo se la fonte dice che è venduto."),
        metri_quadri: z.number().nullable(),
        prezzo: z.number().nullable().describe("Prezzo richiesto o, se venduto, prezzo di vendita."),
        prezzo_al_mq: z.number().nullable(),
        correzioni: z
          .array(z.object({ fattore: z.string().describe("Es. 'Piano più alto', 'Da ristrutturare'."), percentuale: z.number() }))
          .describe("Correzioni per renderlo paragonabile alla casa del venditore: positive se la casa del venditore vale di più."),
        prezzo_al_mq_corretto: z.number().nullable().describe("Prezzo al m² dopo le correzioni e lo sconto di trattativa."),
        somiglianza: z.enum(["alta", "media", "bassa"]),
        fonte_url: z.string().nullable(),
      }),
    )
    .describe("Solo annunci presenti nelle ricerche fornite, dal più simile. Lista vuota se non ce ne sono di utili."),
  mercato_zona: z.object({
    prezzo_medio_mq_zona: z.number().nullable().describe("Prezzo medio richiesto al m² nel quartiere, se trovato."),
    andamento: z.string().describe("Una frase sull'andamento dei prezzi nella zona."),
    tempo_medio_vendita_mesi: z.number().nullable(),
    sconto_medio_trattativa_pct: z.number().nullable(),
    annunci_simili_in_vendita: z.number().nullable().describe("Quanti annunci simili sono in vendita ora, circa."),
    domanda: z.enum(["alta", "media", "bassa", "non_disponibile"]),
    commento: z.string().describe("Cosa significano questi numeri per chi vende questa casa."),
    fonti: z.array(z.object({ nome: z.string(), url: z.string().nullable() })),
  }),
  tempo_di_vendita: z.object({
    mesi_min: z.number(),
    mesi_max: z.number(),
    motivazione: z.string(),
  }),
  strategia: z.object({
    prezzo_minimo_trattativa: z.number().describe("Sotto questo prezzo non conviene scendere. Euro, arrotondato a 5.000."),
    piano: z
      .array(z.object({ quando: z.string().describe("Es. 'Prime 2 settimane'."), cosa_fare: z.string() }))
      .describe("3 o 4 passi in ordine di tempo: lancio, controllo dei contatti, eventuale ritocco del prezzo."),
    obiezioni: z
      .array(z.object({ obiezione: z.string(), risposta: z.string() }))
      .describe("Le 3 obiezioni più probabili dei compratori su questa casa, con una risposta onesta."),
  }),
  affitto: z
    .object({ mensile_min: z.number(), mensile_max: z.number(), commento: z.string() })
    .nullable()
    .describe("Affitto mensile indicativo a canone libero, se i dati lo permettono."),
  prima_di_pubblicare: z.array(z.string()).describe("Da 2 a 6 azioni concrete prima dell'annuncio, dalla più utile."),
  pagella: z
    .array(
      z.object({
        voce: z.enum([
          "posizione",
          "stato",
          "luminosita",
          "piano_e_ascensore",
          "spazi_esterni",
          "efficienza_energetica",
          "servizi_e_trasporti",
          "condominio",
        ]),
        voto: z.number().describe("Da 1 a 10 rispetto alle case in vendita nella stessa zona. 6 = nella media."),
        commento: z.string().describe("Una frase: perché questo voto e quanto pesa sul prezzo."),
      }),
    )
    .describe("Una riga per ognuna delle 8 voci, nello stesso ordine."),
  scenari: z
    .array(
      z.object({
        nome: z.enum(["veloce", "mercato", "ambizioso"]),
        prezzo_annuncio: z.number().describe("Euro, arrotondato a 5.000."),
        prezzo_atteso: z.number().describe("Prezzo di vendita probabile dopo la trattativa. Euro, arrotondato a 5.000."),
        mesi_min: z.number(),
        mesi_max: z.number(),
        quando_sceglierlo: z.string().describe("Per chi è adatto e cosa rischia."),
      }),
    )
    .describe("Esattamente 3 scenari: vendere in fretta, al prezzo di mercato, puntare in alto."),
  quartiere: z.object({
    ritratto: z.string().describe("Tre o quattro frasi sul quartiere: com'è, chi ci vive, perché piace."),
    trasporti: z.array(z.string()).describe("Metro, tram, passante, stazioni vicine con la distanza a piedi indicativa, solo se trovati."),
    servizi: z.array(z.string()).describe("Scuole, parchi, negozi, ospedali, università vicini, solo se trovati."),
    compratore_tipo: z.string().describe("Chi compra di solito una casa così in questa zona e cosa cerca."),
    novita: z.string().nullable().describe("Progetti che cambiano il quartiere (nuove linee, riqualificazioni), con la fonte; null se non ce ne sono."),
  }),
  interventi: z
    .array(
      z.object({
        intervento: z.string().describe("Es. 'Imbiancare e sistemare le piccole riparazioni', 'Rifare il bagno'."),
        costo_min: z.number().describe("Euro, indicativo."),
        costo_max: z.number().describe("Euro, indicativo."),
        aumento_valore_pct: z.number().describe("Di quanto può salire il prezzo di vendita, in percento."),
        conviene: z.boolean().describe("Il guadagno atteso supera il costo e il tempo perso?"),
        commento: z.string(),
      }),
    )
    .describe("Da 3 a 5 interventi prima della vendita, dal più conveniente. Includi sempre anche quelli che non convengono, se sono una tentazione comune."),
  annuncio: z.object({
    titolo: z.string().describe("Titolo dell'annuncio, massimo 70 caratteri, concreto, senza maiuscole urlate."),
    apertura: z.string().describe("Le prime 3 frasi dell'annuncio: i punti forti veri, nessuna esagerazione."),
    parole_chiave: z.array(z.string()).describe("5–8 parole che i compratori cercano e che questa casa può usare."),
  }),
  documenti: z
    .array(
      z.object({
        documento: z.string(),
        perche: z.string().describe("Perché serve per questa casa, in una frase."),
        priorita: z.enum(["alta", "media", "bassa"]),
      }),
    )
    .describe("I documenti da preparare per vendere questa casa, a partire dai casi particolari che emergono dai dati (box separato, lavori condominiali, APE mancante...)."),
  affidabilita: z.enum(["alta", "media", "bassa"]),
  limiti: z.string().describe("Cosa manca per una stima più precisa, detto in modo semplice."),
});

export type Report = z.infer<typeof ReportSchema>;
