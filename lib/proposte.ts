import { avvisaCompratore } from "@/lib/avvisi";
import { DOC_BUCKET, conn, safe, signUpload, type DocMime } from "@/lib/documents";
import type { Draft, DraftKind } from "@/lib/proposta";

// Proposte e preliminari che chi vende manda a chi compra. Stanno nella tabella documents (migrazione 0009):
// la riga è di chi compra (account_id), sulla casa di chi vende (property_id). In "check" c'è il testo com'era
// quando è partito: se chi vende cambia la bozza, chi compra vede la nuova solo se gliela rimanda.
// Chi compra stampa, firma a mano e carica la copia firmata: il file sta in "path".

const KINDS: Record<DraftKind, string> = { proposta: "proposta_inviata", preliminare: "preliminare_inviato" };
const IN_KINDS = `in.(${Object.values(KINDS).join(",")})`;
export const NOMI: Record<DraftKind, string> = { proposta: "Proposta d'acquisto", preliminare: "Preliminare (compromesso)" };

export type Contenuto = { draft: Draft; city: string | null; address: string | null; price: number | null; deedBy: string | null; buyer: string; seller: string | null };
export type Inviata = {
  id: string;
  kind: DraftKind;
  property_id: string;
  buyer_id: string;
  sent_at: string;
  firmata_at: string | null;
  path: string;
  filename: string;
  c: Contenuto;
};

type Row = {
  id: string;
  account_id: string;
  property_id: string;
  created_at: string;
  updated_at: string;
  kind: string;
  path: string;
  filename: string;
  status: string;
  check: Contenuto | null;
};
const FIELDS = "id,account_id,property_id,created_at,updated_at,kind,path,filename,status,check";
const UUID = /^[0-9a-f-]{36}$/;
const q = encodeURIComponent;

const toInviata = (r: Row): Inviata[] =>
  r.check
    ? [
        {
          id: r.id,
          kind: r.kind === KINDS.preliminare ? "preliminare" : "proposta",
          property_id: r.property_id,
          buyer_id: r.account_id,
          sent_at: r.created_at,
          firmata_at: r.status === "firmato" ? r.updated_at : null,
          path: r.path,
          filename: r.filename,
          c: r.check,
        },
      ]
    : [];

async function list(filter: string): Promise<Inviata[]> {
  const c = conn();
  if (!c) return [];
  const res = await safe(`${c.rest}?select=${FIELDS}&${filter}&kind=${IN_KINDS}&status=in.(inviato,firmato)&order=created_at.desc&limit=100`, {
    headers: c.headers,
  });
  return res.ok ? ((await res.json()) as Row[]).flatMap(toInviata) : [];
}

export const ricevute = async (buyerId: string) => (UUID.test(buyerId) ? list(`account_id=eq.${q(buyerId)}`) : []);
export const inviate = async (propertyId: string) => (UUID.test(propertyId) ? list(`property_id=eq.${q(propertyId)}`) : []);
export const ricevuta = async (buyerId: string, id: string) =>
  UUID.test(buyerId) && UUID.test(id) ? ((await list(`account_id=eq.${q(buyerId)}&id=eq.${q(id)}`))[0] ?? null) : null;
export const inviata = async (propertyId: string, id: string) =>
  UUID.test(propertyId) && UUID.test(id) ? ((await list(`property_id=eq.${q(propertyId)}&id=eq.${q(id)}`))[0] ?? null) : null;

// Cambia solo quelle ancora da firmare: una copia firmata non si tocca più.
async function cambia(filter: string, fields: Record<string, unknown>): Promise<number> {
  const c = conn();
  if (!c) return 0;
  const res = await safe(`${c.rest}?${filter}&kind=${IN_KINDS}&status=eq.inviato`, {
    method: "PATCH",
    headers: { ...c.headers, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ ...fields, updated_at: new Date().toISOString() }),
  });
  return res.ok ? ((await res.json()) as unknown[]).length : 0;
}

export async function manda(buyerId: string, propertyId: string, kind: DraftKind, contenuto: Contenuto): Promise<boolean> {
  const c = conn();
  if (!c || !UUID.test(buyerId) || !UUID.test(propertyId)) return false;
  // La versione di prima, se non è firmata, lascia il posto a questa. Prima si salva la nuova.
  const old = (await inviate(propertyId)).filter((x) => x.buyer_id === buyerId && x.kind === kind && !x.firmata_at);
  const res = await safe(c.rest, {
    method: "POST",
    headers: { ...c.headers, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({
      account_id: buyerId,
      property_id: propertyId,
      kind: KINDS[kind],
      path: "",
      filename: NOMI[kind],
      mime: "application/pdf",
      size: 0,
      status: "inviato",
      check: contenuto,
    }),
  });
  if (!res.ok) {
    console.error("Proposta non mandata:", res.status, await res.text().catch(() => ""));
    return false;
  }
  await Promise.all(old.map((x) => cambia(`id=eq.${q(x.id)}`, { status: "sostituito" })));
  return true;
}

export const ritira = async (propertyId: string, id: string) =>
  UUID.test(propertyId) && UUID.test(id) && (await cambia(`id=eq.${q(id)}&property_id=eq.${q(propertyId)}`, { status: "ritirato" })) > 0;

// L'SMS a chi compra. Come quello al proprietario: parte solo se gli SMS sono accesi, e non blocca niente.
export async function avvisa(buyerPhone: string, id: DraftKind, origin: string) {
  await avvisaCompratore(buyerPhone, id === "proposta" ? "la proposta d'acquisto" : "il preliminare", `${origin}/area/compra/proposte`);
}

// ---------- La copia firmata ----------

const EXT: Record<DocMime, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const dir = (x: Inviata) => `${x.buyer_id}/firmati/${x.id}/`;

// Un percorso nuovo ogni volta: un link vecchio non può riscrivere la copia già consegnata.
export async function linkFirmata(x: Inviata, mime: DocMime): Promise<{ uploadUrl: string; path: string } | null> {
  const path = `${dir(x)}${crypto.randomUUID()}.${EXT[mime]}`;
  const uploadUrl = await signUpload(path);
  return uploadUrl ? { uploadUrl, path } : null;
}

export async function segnaFirmata(x: Inviata, path: string): Promise<boolean> {
  const c = conn();
  const name = path.slice(dir(x).length);
  if (!c || !path.startsWith(dir(x)) || !/^[0-9a-f-]{36}\.(pdf|jpg|png|webp)$/.test(name)) return false;
  // Il file deve essere arrivato davvero.
  const res = await safe(`${c.storage}/object/list/${DOC_BUCKET}`, {
    method: "POST",
    headers: { ...c.headers, "Content-Type": "application/json" },
    body: JSON.stringify({ prefix: dir(x), limit: 100 }),
  });
  if (!res.ok || !((await res.json()) as { name: string }[]).some((f) => f.name.split("/").pop() === name)) return false;
  const filename = `${NOMI[x.kind]} firmata.${path.split(".").pop()}`.replace(/\(compromesso\) firmata/, "firmato");
  return (await cambia(`id=eq.${q(x.id)}&account_id=eq.${q(x.buyer_id)}`, { status: "firmato", path, filename })) > 0;
}
