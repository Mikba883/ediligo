// Caricamento di un file dal browser: il server controlla e dà un link firmato, il file va dritto nell'archivio.
// Non passa dal sito, che accetta richieste fino a circa 4 MB: le foto del telefono sono spesso più grandi.
export const ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

export async function carica(url: string, file: File): Promise<{ path?: string } | { error: string }> {
  if (!ACCEPT.split(",").includes(file.type)) return { error: "Carica un PDF o una foto (JPG, PNG o WebP)." };
  if (file.size > 10 * 1024 * 1024) return { error: "Il file pesa più di 10 MB." };
  const start = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mime: file.type, size: file.size }),
  }).catch(() => null);
  const s = (await start?.json().catch(() => null)) as { uploadUrl?: string; path?: string; error?: string } | null;
  if (!start?.ok || !s?.uploadUrl) return { error: s?.error ?? "Non riusciamo a caricare il file. Riprova tra poco." };
  const put = await fetch(s.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file }).catch(() => null);
  return put?.ok ? { path: s.path } : { error: "Il caricamento si è interrotto. Controlla la connessione e riprova." };
}
