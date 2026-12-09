import zoneData from "@/data/zone-milano.json";
import italiaData from "@/data/zone-italia.json";

export type Zone = {
  id: string;
  name: string;
  areas: string;
  min: number; // OMI stato normale
  max: number;
  ottimoMin?: number | null; // OMI stato ottimo
  ottimoMax?: number | null;
  lat?: number;
  lng?: number;
  history?: { p: string; mid: number }[];
  city?: string; // assente = Milano
};

export const DEFAULT_CITY = "Milano";

// Milano ha confini e storico; gli altri capoluoghi di provincia solo le zone OMI dell'ultimo semestre.
const milano: Zone[] = (zoneData.zones as Zone[]).map((z) => ({ ...z, city: DEFAULT_CITY }));
const altre: Zone[] = italiaData.cities.flatMap((c) => c.zones as Zone[]);
export const zones: Zone[] = [...milano, ...altre];

export type City = { name: string; prov: string; region: string };
export const cities: City[] = [
  { name: DEFAULT_CITY, prov: "MI", region: "Lombardia" },
  ...italiaData.cities.map((c) => ({ name: c.name, prov: c.prov, region: c.region })),
];
export const cityOfZone = (zoneId: string): string => zones.find((z) => z.id === zoneId)?.city ?? DEFAULT_CITY;
export const zonesOfCity = (city: string): Zone[] => zones.filter((z) => z.city === city);
export const zoneSource = {
  isSample: zoneData.source === "esempio",
  label: zoneData.source === "esempio" ? "Dati di esempio" : `Dati OMI ${zoneData.period ?? ""}`.trim(),
};

// Assegna un punto alla zona con il centro più vicino. È un'approssimazione per il prototipo:
// con i dati OMI reali si usano i confini ufficiali delle zone (file KML dell'Agenzia delle Entrate).
export function zoneForPoint(lat: number, lng: number): Zone | null {
  let best: Zone | null = null;
  let bestD = Infinity;
  const kx = Math.cos((lat * Math.PI) / 180);
  for (const z of milano) {
    if (z.lat === undefined || z.lng === undefined) continue;
    const d = ((z.lng - lng) * kx) ** 2 + (z.lat - lat) ** 2;
    if (d < bestD) {
      bestD = d;
      best = z;
    }
  }
  return best;
}

// Andamento dei prezzi OMI della zona (centro della forchetta) negli ultimi N anni.
export function zoneTrend(zone: Zone, years: number): { pct: number; from: string; to: string } | null {
  const h = zone.history;
  if (!h || h.length < years * 2 + 1) return null;
  const last = h[h.length - 1];
  const first = h[h.length - 1 - years * 2];
  return { pct: last.mid / first.mid - 1, from: first.p, to: last.p };
}

export type Condition = "da-ristrutturare" | "buono" | "ristrutturato" | "nuovo";
export type Extra = "balcone" | "terrazzo" | "giardino" | "box" | "cantina";
export type Energy = "non-so" | "alta" | "media" | "bassa";
// Che metri ha dato il venditore: commerciali (visura, annuncio) o misurati dentro casa.
export type SqmKind = "commerciali" | "calpestabili" | "non-so";
export type Outdoor = "balcone" | "terrazzo" | "giardino";
export type OutdoorSize = "s" | "m" | "l";

export type ValuationInput = {
  zoneId: string;
  sqm: number;
  condition: Condition;
  floor: number; // 0 = piano terra
  lift: boolean;
  extras: Extra[];
  energy: Energy;
  sqmKind?: SqmKind;
  outdoorSize?: Partial<Record<Outdoor, OutdoorSize>>;
  boxIncluded?: boolean;
};

export type Adjustment = { label: string; pct: number };
export type AreaRow = { label: string; sqm: number; weight: number };

// Fasce di grandezza degli spazi esterni: m² usati nel calcolo e testo mostrato al venditore.
export const outdoorSizes: Record<Outdoor, Record<OutdoorSize, { sqm: number; label: string }>> = {
  balcone: { s: { sqm: 4, label: "Fino a 5 m²" }, m: { sqm: 8, label: "5–12 m²" }, l: { sqm: 15, label: "Oltre 12 m²" } },
  terrazzo: { s: { sqm: 12, label: "Fino a 15 m²" }, m: { sqm: 25, label: "15–40 m²" }, l: { sqm: 50, label: "Oltre 40 m²" } },
  giardino: { s: { sqm: 35, label: "Fino a 50 m²" }, m: { sqm: 100, label: "50–150 m²" }, l: { sqm: 200, label: "Oltre 150 m²" } },
};

const CANTINA_SQM = 6;
const WALLS = 0.1; // i muri valgono circa il 10% in più sulla superficie calpestabile

// Superficie commerciale con i pesi d'uso comune (DPR 138/1998 e norma UNI 10750):
// balconi e terrazzi 30% fino a 25 m² e 10% oltre, giardino 10% fino alla superficie della casa e 2% oltre, cantina 25%.
// Se il venditore ha dato metri commerciali (visura, annuncio), gli accessori sono già compresi.
export function commercialArea(input: ValuationInput): { total: number; rows: AreaRow[] } {
  const kind = input.sqmKind ?? "commerciali";
  if (kind !== "calpestabili") {
    return {
      total: Math.round(input.sqm),
      rows: [{ label: kind === "commerciali" ? "Superficie commerciale indicata" : "Superficie indicata (presa come commerciale)", sqm: input.sqm, weight: 1 }],
    };
  }
  const rows: AreaRow[] = [{ label: "Superficie calpestabile", sqm: input.sqm, weight: 1 }, { label: "Muri (circa 10%)", sqm: Math.round(input.sqm * WALLS), weight: 1 }];
  for (const o of ["balcone", "terrazzo"] as const) {
    if (!input.extras.includes(o)) continue;
    const sqm = outdoorSizes[o][input.outdoorSize?.[o] ?? "m"].sqm;
    rows.push({ label: o === "balcone" ? "Balconi" : "Terrazzo", sqm: Math.min(sqm, 25), weight: 0.3 });
    if (sqm > 25) rows.push({ label: o === "balcone" ? "Balconi oltre 25 m²" : "Terrazzo oltre 25 m²", sqm: sqm - 25, weight: 0.1 });
  }
  if (input.extras.includes("giardino")) {
    const sqm = outdoorSizes.giardino[input.outdoorSize?.giardino ?? "m"].sqm;
    rows.push({ label: "Giardino", sqm: Math.min(sqm, input.sqm), weight: 0.1 });
    if (sqm > input.sqm) rows.push({ label: "Giardino oltre la superficie della casa", sqm: sqm - input.sqm, weight: 0.02 });
  }
  if (input.extras.includes("cantina")) rows.push({ label: "Cantina (circa 6 m²)", sqm: CANTINA_SQM, weight: 0.25 });
  const total = Math.round(rows.reduce((t, r) => t + r.sqm * r.weight, 0));
  return { total, rows };
}

export type ValuationResult = {
  zone: Zone;
  baseLabel: string;
  baseMin: number;
  baseMax: number;
  low: number;
  high: number;
  sqmLow: number;
  sqmHigh: number;
  listingPrice: number;
  adjustments: Adjustment[];
  area: { total: number; rows: AreaRow[] };
  boxValue: number; // 0 se non c'è o si vende a parte
  boxSeparate: boolean;
};

// Lo stato della casa sceglie la fascia OMI: "normale" o "ottimo".
// Da ristrutturare: metà bassa della fascia normale, con un ulteriore -10% sul minimo.
// Ristrutturata: a metà tra normale e ottimo. Nuova: fascia ottimo.
const conditionLabel: Record<Condition, string> = {
  "da-ristrutturare": "Da ristrutturare: metà bassa della fascia OMI normale",
  buono: "In buono stato: fascia OMI normale",
  ristrutturato: "Ristrutturata: tra fascia OMI normale e ottimo",
  nuovo: "Nuova: fascia OMI ottimo",
};

function baseRange(zone: Zone, condition: Condition): [number, number] {
  const nMin = zone.min;
  const nMax = zone.max;
  const oMin = zone.ottimoMin ?? nMax;
  const oMax = zone.ottimoMax ?? nMax * 1.15;
  switch (condition) {
    case "da-ristrutturare":
      return [nMin * 0.9, (nMin + nMax) / 2];
    case "buono":
      return [nMin, nMax];
    case "ristrutturato":
      return [(nMin + oMin) / 2, (nMax + oMax) / 2];
    case "nuovo":
      return [oMin, oMax];
  }
}

// Gli spazi esterni contano già nei metri commerciali: qui resta solo quanto piacciono ai compratori a Milano.
const extraAdj: Partial<Record<Extra, Adjustment>> = {
  balcone: { label: "Spazio esterno: balcone", pct: 0.01 },
  terrazzo: { label: "Spazio esterno: terrazzo", pct: 0.03 },
  giardino: { label: "Spazio esterno: giardino privato", pct: 0.03 },
};

// Box: valore a sé, circa 13 m² al 45% del prezzo medio di zona (in linea con le quotazioni OMI dei box a Milano).
const BOX_SQM = 13;
const BOX_RATIO = 0.45;

const energyAdj: Record<Energy, Adjustment | null> = {
  "non-so": null,
  alta: { label: "Classe energetica A o B", pct: 0.05 },
  media: null,
  bassa: { label: "Classe energetica E, F o G", pct: -0.04 },
};

// Sconto medio in trattativa a Milano intorno al 6%: l'annuncio parte un po' sopra la stima.
const NEGOTIATION_MARGIN = 0.06;

function floorAdj(floor: number, lift: boolean): Adjustment | null {
  if (floor === 0) return { label: "Piano terra", pct: -0.08 };
  if (floor >= 3 && !lift) return { label: `${floor}° piano senza ascensore`, pct: -0.1 };
  if (floor >= 4 && lift) return { label: `${floor}° piano con ascensore`, pct: 0.04 };
  return null;
}

const round5k = (n: number) => Math.round(n / 5000) * 5000;

export function estimate(input: ValuationInput): ValuationResult | null {
  const zone = zones.find((z) => z.id === input.zoneId);
  if (!zone || !Number.isFinite(input.sqm) || input.sqm < 15 || input.sqm > 1000) return null;

  const [baseMin, baseMax] = baseRange(zone, input.condition);
  const adjustments = [
    floorAdj(input.floor, input.lift),
    ...input.extras.map((e) => extraAdj[e] ?? null),
    energyAdj[input.energy],
  ].filter((a): a is Adjustment => a !== null && a !== undefined);

  const factor = adjustments.reduce((f, a) => f * (1 + a.pct), 1);
  const sqmLow = baseMin * factor;
  const sqmHigh = baseMax * factor;
  const area = commercialArea(input);
  const hasBox = input.extras.includes("box");
  const boxIncluded = hasBox && input.boxIncluded !== false;
  const boxValue = boxIncluded ? Math.round((BOX_SQM * ((zone.min + zone.max) / 2) * BOX_RATIO) / 1000) * 1000 : 0;
  const low = round5k(sqmLow * area.total + boxValue);
  const high = round5k(sqmHigh * area.total + boxValue);

  return {
    zone,
    baseLabel: conditionLabel[input.condition],
    baseMin: Math.round(baseMin / 10) * 10,
    baseMax: Math.round(baseMax / 10) * 10,
    low,
    high,
    sqmLow: Math.round(sqmLow / 10) * 10,
    sqmHigh: Math.round(sqmHigh / 10) * 10,
    listingPrice: round5k(((low + high) / 2) * (1 + NEGOTIATION_MARGIN)),
    adjustments,
    area,
    boxValue,
    boxSeparate: hasBox && !boxIncluded,
  };
}

const LISTING_HOSTS = ["immobiliare.it", "idealista.it", "casa.it", "subito.it", "wikicasa.it"];

export function parseListingUrl(raw: string): { ok: true; host: string; url: string } | { ok: false; error: string } {
  const value = raw.trim();
  if (!value) return { ok: false, error: "Incolla il link del tuo annuncio." };
  let url: URL;
  try {
    url = new URL(value.startsWith("http") ? value : `https://${value}`);
  } catch {
    return { ok: false, error: "Questo non sembra un link. Copialo dalla barra del browser o dal pulsante Condividi." };
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  const match = LISTING_HOSTS.find((h) => host === h || host.endsWith(`.${h}`));
  if (!match) {
    return { ok: false, error: "Per ora leggiamo annunci di Immobiliare.it, Idealista, Casa.it, Subito e Wikicasa." };
  }
  return { ok: true, host: match, url: url.toString() };
}
