import { DOC_BUCKET } from "@/lib/documents";

// I documenti di chi compra: identità, codice fiscale e (se c'è) la delibera del mutuo.
// Stanno nello Storage privato a percorsi fissi (`{account}/identita/{tipo}`): niente tabelle nuove.
// Li vede solo chi li ha caricati. Servono per la proposta d'acquisto e per il notaio (fase 3, con il suo consenso).

export const ID_DOCS = [
  { id: "documento", name: "Documento d'identità", hint: "Carta d'identità o passaporto, fronte e retro (anche in un PDF).", required: true },
  { id: "codice_fiscale", name: "Codice fiscale", hint: "Tessera sanitaria o codice fiscale, se non è già sul documento.", required: false },
  { id: "mutuo", name: "Delibera o pre-delibera del mutuo", hint: "Se compri con il mutuo: la lettera della banca.", required: false },
] as const;
export type IdDocKind = (typeof ID_DOCS)[number]["id"];
export const isIdDocKind = (k: string): k is IdDocKind => ID_DOCS.some((d) => d.id === k);

export const ID_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const MAX_ID = 10 * 1024 * 1024;

export type IdDocFile = { kind: IdDocKind; updated_at: string; mime: string; size: number };

function conn() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { storage: `${url}/storage/v1`, headers: { apikey: key, Authorization: `Bearer ${key}` } };
}

const UUID = /^[0-9a-f-]{36}$/;
export const idPath = (accountId: string, kind: IdDocKind) => `${accountId}/identita/${kind}`;

// Quali documenti ci sono (dalla lista dello Storage, con data e tipo di file).
export async function listIdentita(accountId: string): Promise<IdDocFile[]> {
  const c = conn();
  if (!c || !UUID.test(accountId)) return [];
  try {
    const res = await fetch(`${c.storage}/object/list/${DOC_BUCKET}`, {
      method: "POST",
      headers: { ...c.headers, "Content-Type": "application/json" },
      body: JSON.stringify({ prefix: `${accountId}/identita/`, limit: 20 }),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as { name: string; updated_at?: string; created_at?: string; metadata?: { mimetype?: string; size?: number } }[];
    return rows.flatMap((r) => {
      const kind = r.name.split("/").pop() ?? "";
      if (!isIdDocKind(kind)) return [];
      return [{ kind, updated_at: r.updated_at ?? r.created_at ?? "", mime: r.metadata?.mimetype ?? "", size: r.metadata?.size ?? 0 }];
    });
  } catch {
    return [];
  }
}

export async function putIdentita(accountId: string, kind: IdDocKind, body: ArrayBuffer, mime: string): Promise<boolean> {
  const c = conn();
  if (!c) return false;
  try {
    const res = await fetch(`${c.storage}/object/${DOC_BUCKET}/${idPath(accountId, kind)}`, {
      method: "POST",
      headers: { ...c.headers, "Content-Type": mime, "x-upsert": "true" },
      body,
    });
    if (!res.ok) console.error("Documento non caricato:", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch {
    return false;
  }
}

export async function getIdentita(accountId: string, kind: IdDocKind): Promise<Response | null> {
  const c = conn();
  if (!c) return null;
  try {
    const res = await fetch(`${c.storage}/object/authenticated/${DOC_BUCKET}/${idPath(accountId, kind)}`, { headers: c.headers, cache: "no-store" });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

export async function deleteIdentita(accountId: string, kind: IdDocKind): Promise<boolean> {
  const c = conn();
  if (!c) return false;
  const res = await fetch(`${c.storage}/object/${DOC_BUCKET}`, {
    method: "DELETE",
    headers: { ...c.headers, "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [idPath(accountId, kind)] }),
  }).catch(() => null);
  return Boolean(res?.ok);
}
