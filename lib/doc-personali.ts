import { day } from "@/lib/casa-data";
import { ID_DOCS, listIdentita } from "@/lib/identita";

// I documenti personali come li vogliono Account e profilo di chi compra: nome, a cosa servono, quando li hai caricati.
export async function docsPersonali(accountId: string) {
  const files = await listIdentita(accountId);
  return ID_DOCS.map((x) => {
    const f = files.find((y) => y.kind === x.id);
    return { id: x.id, name: x.name, hint: x.hint, required: x.required, at: f?.updated_at ? day(f.updated_at) : null };
  });
}
