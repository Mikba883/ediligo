import { day } from "@/lib/casa-data";
import type { Vista } from "@/lib/ingresso";
import { ID_DOCS, listIdentita } from "@/lib/identita";

// I documenti personali per Account. Quelli solo di chi compra (il mutuo) chi vende li vede se li ha già caricati: nome, a cosa servono, quando li hai caricati.
export async function docsPersonali(accountId: string, vista: Vista) {
  const files = await listIdentita(accountId);
  return ID_DOCS.filter((x) => vista === "compra" || !("solo" in x) || files.some((y) => y.kind === x.id)).map((x) => {
    const f = files.find((y) => y.kind === x.id);
    return { id: x.id, name: x.name, hint: x.hint, required: x.required, at: f?.updated_at ? day(f.updated_at) : null };
  });
}
