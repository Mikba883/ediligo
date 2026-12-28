import { createHash, timingSafeEqual } from "node:crypto";
import { MUTUO, TEMPI, pick } from "@/lib/compratori-opzioni";

// Segretaria virtuale (ElevenLabs): sul sito può cercare una casa in vendita, lasciare la richiesta di chi chiama
// e, se la casa non si trova, lasciare il contatto a noi. Ogni chiamata porta la chiave SEGRETARIA_SECRET: senza, il servizio è spento.

const hash = (s: string) => createHash("sha256").update(s).digest();
export function isSegretaria(req: Request): boolean {
  const want = process.env.SEGRETARIA_SECRET;
  const got = req.headers.get("x-segretaria-key");
  return Boolean(want && want.length >= 24 && got && timingSafeEqual(hash(want), hash(got)));
}

// ---------- Trovare la via detta a voce ----------

const SKIP = new Set("via viale vicolo corso piazza piazzale piazzetta largo strada vicinale di de del dei della delle degli dello da la il lo le i gli l al a in numero civico casa".split(" "));
export const words = (s: string | null | undefined) =>
  (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !SKIP.has(w) && !/^\d/.test(w));

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
// Al telefono si capisce qualche lettera sbagliata: si perdona poco, e solo sulle parole lunghe.
const same = (a: string, b: string) => a === b || distance(a, b) <= (Math.min(a.length, b.length) >= 8 ? 2 : Math.min(a.length, b.length) >= 5 ? 1 : 0);

// Tutte le parole dette devono stare nell'indirizzo, e almeno una nella via (non basta dire "Milano").
export function matchStreet(said: string, address: string | null, comune: string | null): boolean {
  const ask = words(said);
  const street = words(address?.split(",")[0]);
  const all = [...street, ...words(address), ...words(comune)];
  return ask.some((w) => street.some((s) => same(w, s))) && ask.every((w) => all.some((s) => same(w, s)));
}

// Quando la ricerca precisa non trova niente: basta l'ultima parola della via ("Giuseppe Garibaldi" trova "Via Garibaldi").
// Può sbagliare casa, quindi la segretaria deve sempre farsi confermare la via.
export function maybeStreet(said: string, address: string | null): boolean {
  const last = words(streetName(address)).at(-1); // senza "scala B" e simili
  return Boolean(last) && words(said).some((w) => same(w, last!));
}

// La via senza il numero civico, che non si dice mai a chi chiama. "Via 20 Settembre 5" resta "Via 20 Settembre".
export function streetName(address: string | null): string | null {
  const out: string[] = [];
  for (const t of (address?.split(",")[0] ?? "").split(/\s+/).filter(Boolean)) {
    if (/^\d/.test(t) && words(out.join(" ")).length) break;
    out.push(t);
  }
  return out.join(" ").replace(/\s+(n\.?|nr\.?|num\.?|numero|civico)$/i, "") || null;
}

// ---------- Trovare la casa da come la descrive ----------

export type Wanted = { comune: string; zona: string; prezzo: number | null; locali: number | null };
export type Described = { comune: string | null; address: string | null; testo: string; prezzo: number | null; locali: number | null };

const num = (v: unknown, min: number, max: number) => {
  const n = typeof v === "string" ? Number(v.replace(/[^\d]/g, "") || NaN) : v;
  return typeof n === "number" && n >= min && n <= max ? n : null;
};
export const parseWanted = (b: Record<string, unknown>): Wanted => ({
  comune: typeof b.comune === "string" ? b.comune.slice(0, 60) : "",
  zona: typeof b.zona === "string" ? b.zona.slice(0, 80) : "",
  prezzo: num(b.prezzo, 10_000, 50_000_000),
  locali: num(b.locali, 1, 30),
});
export const hasWanted = (w: Wanted) => Boolean(words(w.comune).length || words(w.zona).length || w.prezzo || w.locali);

// Quanto una casa è lontana dalla descrizione (0 = uguale). null = non c'entra.
// Comune e zona devono tornare; prezzo e locali sono indicativi, perché chi chiama va a memoria.
export function farFrom(w: Wanted, h: Described): number | null {
  const every = (ask: string, where: string) => {
    const all = words(where);
    return words(ask).every((x) => all.some((s) => same(x, s)));
  };
  if (!every(w.comune, h.comune ?? "")) return null;
  // "zona" è una parola comune negli annunci: non deve bastare.
  if (!every(w.zona.replace(/\b(zona|quartiere|vicino|metro)\b/gi, " "), `${h.address ?? ""} ${h.testo}`)) return null;
  let far = 0;
  if (w.prezzo) {
    if (!h.prezzo) far += 1;
    else if (h.prezzo > w.prezzo * 1.15 || h.prezzo < w.prezzo * 0.7) return null;
    else far += Math.abs(h.prezzo - w.prezzo) / w.prezzo;
  }
  if (w.locali) {
    if (!h.locali) far += 1;
    else if (Math.abs(h.locali - w.locali) > 1) return null;
    else far += Math.abs(h.locali - w.locali) * 0.5;
  }
  return far;
}

// ---------- La richiesta ----------

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) || null : null);

// Fisso o cellulare italiano, oppure un numero estero con il prefisso.
export function callPhone(v: unknown): string | null {
  if (typeof v !== "string" && typeof v !== "number") return null;
  const s = String(v).replace(/[^\d+]/g, "").replace(/^00/, "+");
  const n = s.startsWith("+") ? s : /^39[03]\d{8,}$/.test(s) && s.length >= 12 ? `+${s}` : `+39${s}`;
  return /^\+39(3\d{8,9}|0\d{5,10})$/.test(n) || /^\+(?!39)[1-9]\d{7,14}$/.test(n) ? n : null;
}

export type CallInput = {
  conversation_id: string;
  name: string;
  phone: string;
  budget: string | null;
  mutuo: string | null;
  tempi: string | null;
  availability: string | null;
  questions: string | null;
  offer: string | null;
};
export function parseCall(b: Record<string, unknown>): CallInput | string {
  const conversation_id = text(b.conversazione, 120);
  const name = text(b.nome, 80);
  const phone = callPhone(b.telefono);
  if (!conversation_id) return "Manca il codice della conversazione.";
  if (!name) return "Manca il nome di chi chiama: chiedilo.";
  if (!phone) return "Il numero di telefono non è completo o non è giusto: chiedi di ripeterlo cifra per cifra.";
  return {
    conversation_id,
    name,
    phone,
    budget: text(b.budget, 80),
    mutuo: pick(MUTUO, b.mutuo),
    tempi: pick(TEMPI, b.tempi),
    availability: text(b.disponibilita, 300),
    questions: text(b.domande, 500),
    offer: text(b.proposta, 120),
  };
}

// La casa non si trova: chi chiama lascia il contatto e cosa cerca, e lo richiamiamo noi.
export type LostCall = Pick<CallInput, "conversation_id" | "name" | "phone" | "budget" | "mutuo" | "tempi"> & { cerca: string };
export function parseLost(b: Record<string, unknown>): LostCall | string {
  const call = parseCall(b);
  if (typeof call === "string") return call;
  const cerca = text(b.cerca, 500);
  if (!cerca) return "Manca cosa cerca: scrivi la casa come l'ha descritta chi chiama.";
  const { conversation_id, name, phone, budget, mutuo, tempi } = call;
  return { conversation_id, name, phone, budget, mutuo, tempi, cerca };
}
