import type { Report, ReportInput } from "@/lib/report-schema";

// Archivio dei report su Supabase (tabella public.reports, migrazione 0004).
// Senza Supabase configurato i report funzionano lo stesso, ma non vengono salvati.

const MAX_PER_DAY = 3;

function conn() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return {
    url: `${url}/rest/v1/reports`,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  };
}

// Limite in memoria quando Supabase non c'è (sviluppo): si azzera a ogni riavvio.
const memory = new Map<string, number[]>();

export async function reportsToday(phone: string): Promise<number> {
  const c = conn();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  if (!c) return (memory.get(phone) ?? []).filter((t) => t > Date.now() - 24 * 60 * 60 * 1000).length;
  const res = await fetch(
    `${c.url}?select=id&phone=eq.${encodeURIComponent(phone)}&created_at=gte.${encodeURIComponent(since)}`,
    { headers: { ...c.headers, Prefer: "count=exact", Range: "0-0" }, cache: "no-store" },
  );
  if (!res.ok) throw new Error("Archivio dei report non raggiungibile.");
  const total = res.headers.get("content-range")?.split("/")[1];
  return Number(total ?? 0);
}

export const canStartReport = async (phone: string) => (await reportsToday(phone)) < MAX_PER_DAY;

export async function startReport(phone: string, input: ReportInput, propertyId: string | null = null): Promise<string> {
  const c = conn();
  if (!c) {
    memory.set(phone, [...(memory.get(phone) ?? []), Date.now()]);
    return `locale-${crypto.randomUUID()}`;
  }
  const res = await fetch(c.url, {
    method: "POST",
    headers: { ...c.headers, Prefer: "return=representation" },
    body: JSON.stringify({ phone, input, property_id: propertyId }),
  });
  if (!res.ok) throw new Error("Non riusciamo a salvare la richiesta.");
  const [row] = (await res.json()) as { id: string }[];
  return row.id;
}

async function update(id: string, phone: string, fields: Record<string, unknown>) {
  const c = conn();
  if (!c || id.startsWith("locale-")) return;
  await fetch(`${c.url}?id=eq.${encodeURIComponent(id)}&phone=eq.${encodeURIComponent(phone)}`, {
    method: "PATCH",
    headers: { ...c.headers, Prefer: "return=minimal" },
    body: JSON.stringify(fields),
  });
}

export const saveComparables = (id: string, phone: string, comparables: string) =>
  update(id, phone, { comparables, status: "searched" });
export const saveReport = (id: string, phone: string, report: Report, photoCount: number) =>
  update(id, phone, { report, photo_count: photoCount, status: "done" });
export const markFailed = (id: string, phone: string, error?: unknown) =>
  update(id, phone, { status: "failed", error: errorText(error) });

// Testo breve dell'errore, per capire dal database perché un report non è riuscito.
function errorText(e: unknown): string | null {
  if (e == null) return null;
  const parts = [e instanceof Error ? `${e.name}: ${e.message}` : String(e)];
  const status = (e as { status?: unknown }).status;
  if (status) parts.unshift(`HTTP ${status}`);
  return parts.join(" · ").slice(0, 2000);
}

// Legge la richiesta salvata al passaggio 1 (dati della casa e annunci trovati), solo se è dello stesso telefono.
export async function loadStarted(
  id: string,
  phone: string,
): Promise<{ input: ReportInput; comparables: string | null; status: string } | null> {
  const c = conn();
  if (!c || id.startsWith("locale-")) return null;
  const res = await fetch(
    `${c.url}?select=input,comparables,status&id=eq.${encodeURIComponent(id)}&phone=eq.${encodeURIComponent(phone)}`,
    { headers: c.headers, cache: "no-store" },
  );
  if (!res.ok) return null;
  const [row] = (await res.json()) as { input: ReportInput; comparables: string | null; status: string }[];
  return row ?? null;
}
