import { createHash, timingSafeEqual } from "node:crypto";
import { MUTUO, TEMPI, pick } from "@/lib/compratori-opzioni";

// Segretaria virtuale (ElevenLabs): le due cose che può fare sul sito sono cercare una casa in vendita e lasciare
// la richiesta di chi chiama. Ogni chiamata porta la chiave SEGRETARIA_SECRET: senza, il servizio è spento.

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
