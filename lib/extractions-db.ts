import { createHash } from "node:crypto";

// Limite alle letture con l'AI prima della verifica del cellulare (tabella public.extractions, migrazione 0005).
// L'IP non si salva: solo un'impronta con il segreto del sito, che non si può ricondurre all'indirizzo.

const MAX_PER_DAY = 8;
const DAY = 24 * 60 * 60 * 1000;

export function ipHash(req: Request): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "sconosciuto";
  const salt = process.env.REPORT_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "solo-per-sviluppo";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

function conn() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return {
    url: `${url}/rest/v1/extractions`,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  };
}

const memory = new Map<string, number[]>();

export async function canExtract(hash: string): Promise<boolean> {
  const c = conn();
  if (!c) return (memory.get(hash) ?? []).filter((t) => t > Date.now() - DAY).length < MAX_PER_DAY;
  const since = new Date(Date.now() - DAY).toISOString();
  const res = await fetch(`${c.url}?select=id&ip_hash=eq.${hash}&created_at=gte.${encodeURIComponent(since)}`, {
    headers: { ...c.headers, Prefer: "count=exact", Range: "0-0" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Archivio non raggiungibile.");
  return Number(res.headers.get("content-range")?.split("/")[1] ?? 0) < MAX_PER_DAY;
}

export async function logExtraction(hash: string, kind: "link" | "documenti", ok: boolean) {
  const c = conn();
  if (!c) {
    memory.set(hash, [...(memory.get(hash) ?? []), Date.now()]);
    return;
  }
  await fetch(c.url, {
    method: "POST",
    headers: { ...c.headers, Prefer: "return=minimal" },
    body: JSON.stringify({ ip_hash: hash, kind, ok }),
  }).catch(() => undefined);
}
