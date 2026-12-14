import { DOC_BUCKET } from "@/lib/documents";

// Foto dell'app: la foto profilo dell'account e la foto della casa. Stanno nello Storage privato (stesso bucket
// dei documenti) e si vedono solo passando dal sito, che controlla di chi sono. Percorsi fissi: niente colonne nuove.

export const MAX_FOTO = 4 * 1024 * 1024;
export const FOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function conn() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { storage: `${url}/storage/v1`, headers: { apikey: key, Authorization: `Bearer ${key}` } };
}

export const profiloPath = (accountId: string) => `${accountId}/foto/profilo`;
export const casaPath = (accountId: string, propertyId: string) => `${accountId}/${propertyId}/foto/casa`;

export async function putFoto(path: string, body: ArrayBuffer, mime: string): Promise<boolean> {
  const c = conn();
  if (!c) return false;
  try {
    const res = await fetch(`${c.storage}/object/${DOC_BUCKET}/${path}`, {
      method: "POST",
      headers: { ...c.headers, "Content-Type": mime, "x-upsert": "true", "Cache-Control": "60" },
      body,
    });
    if (!res.ok) console.error("Foto non caricata:", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (err) {
    console.error("Storage non raggiungibile:", err instanceof Error ? err.message : err);
    return false;
  }
}

export async function getFoto(path: string): Promise<Response | null> {
  const c = conn();
  if (!c) return null;
  try {
    const res = await fetch(`${c.storage}/object/authenticated/${DOC_BUCKET}/${path}`, { headers: c.headers, cache: "no-store" });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

export async function deleteFoto(path: string): Promise<void> {
  const c = conn();
  if (!c) return;
  await fetch(`${c.storage}/object/${DOC_BUCKET}`, {
    method: "DELETE",
    headers: { ...c.headers, "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [path] }),
  }).catch(() => null);
}

// Risposta con l'immagine (o 404): privata, in cache per poco.
export async function fotoResponse(path: string): Promise<Response> {
  const res = await getFoto(path);
  if (!res) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return new Response(res.body, {
    headers: { "Content-Type": res.headers.get("content-type") ?? "image/jpeg", "Cache-Control": "private, max-age=300" },
  });
}

// Legge il file inviato dal browser (corpo grezzo, già ridimensionato) e lo controlla.
export async function readUpload(req: Request): Promise<{ body: ArrayBuffer; mime: string } | string> {
  const mime = (req.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!FOTO_TYPES.includes(mime)) return "Carica una foto JPG, PNG o WebP.";
  const body = await req.arrayBuffer();
  if (!body.byteLength) return "Il file è vuoto.";
  if (body.byteLength > MAX_FOTO) return "La foto è troppo grande (massimo 4 MB).";
  return { body, mime };
}
