// Documenti della casa (migrazione 0009): righe nella tabella documents, file nel bucket privato "documenti".
// Solo il server legge e scrive, con la service role key. Il browser carica il file con un link firmato,
// valido per un solo caricamento, così il file non passa dalla funzione su Vercel (che ha un limite di 4,5 MB).

export const DOC_BUCKET = "documenti";
export const MAX_DOC_BYTES = 10 * 1024 * 1024;
export const DOC_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
export type DocMime = (typeof DOC_TYPES)[number];

export type DocKindId = "visura" | "planimetria" | "provenienza" | "conformita" | "ape" | "condominio";

export type DocKind = {
  id: DocKindId;
  name: string;
  why: string;
  where: string; // dove si trova, in una frase
  check: string; // cosa deve controllare l'AI
};

export const DOC_KINDS: DocKind[] = [
  {
    id: "visura",
    name: "Visura catastale",
    why: "Dice chi è il proprietario e com'è accatastata la casa.",
    where: "Gratis sul sito dell'Agenzia delle Entrate con SPID (servizi catastali) o in un ufficio del Catasto.",
    check:
      "È una visura catastale per immobile (non per soggetto) e recente (meglio di meno di 6 mesi). L'indirizzo corrisponde alla casa. Categoria (A/2, A/3…), classe, vani, superficie catastale, rendita. Se il venditore risulta tra gli intestatari e quanti sono. Se ci sono box o cantine come unità separate.",
  },
  {
    id: "planimetria",
    name: "Planimetria catastale",
    why: "Deve corrispondere a com'è la casa oggi.",
    where: "Sul sito dell'Agenzia delle Entrate con SPID, insieme alla visura, oppure da un geometra.",
    check:
      "È la planimetria depositata al Catasto (con timbro o intestazione dell'Agenzia). Indirizzo e piano corrispondono. Conta i locali e i bagni disegnati e confrontali con quelli dichiarati dal venditore: se non tornano, la casa potrebbe non essere conforme e va detto. Segnala se sembra vecchia (es. disegnata a mano) o se mancano balconi o locali dichiarati.",
  },
  {
    id: "provenienza",
    name: "Atto di provenienza",
    why: "Il rogito o la successione con cui hai avuto la casa.",
    where: "Ce l'hai tu dall'acquisto; se no, il notaio che l'ha fatto o l'Archivio notarile ne danno una copia.",
    check:
      "È un atto di compravendita, donazione o una dichiarazione di successione. Data e notaio. L'immobile descritto corrisponde (indirizzo, dati catastali se ci sono). Se il venditore risulta tra chi riceve la casa. Se è una donazione recente (meno di 20 anni) segnalalo: alcune banche chiedono garanzie in più a chi compra. Se è una successione, ricorda che serve anche l'accettazione dell'eredità trascritta.",
  },
  {
    id: "conformita",
    name: "Conformità urbanistica",
    why: "I lavori fatti devono essere stati dichiarati in Comune.",
    where: "Pratiche edilizie (CILA, SCIA, licenza, condono) dall'archivio del Comune o dal tecnico che le ha presentate.",
    check:
      "Che tipo di pratica è (licenza, concessione, condono, CILA, SCIA, agibilità…), data e Comune. Se riguarda questa casa. Cosa autorizza. Ricorda che la conformità completa la conferma un tecnico confrontando pratiche, planimetria e stato attuale.",
  },
  {
    id: "ape",
    name: "APE",
    why: "Attestato energetico: serve già per pubblicare l'annuncio.",
    where: "Lo rilascia un certificatore energetico dopo un sopralluogo; quelli già fatti sono nel catasto energetico della Regione.",
    check:
      "È un Attestato di Prestazione Energetica. Classe energetica e indice (kWh/m² anno). Data di rilascio e scadenza: dura 10 anni, ma decade prima se la caldaia non ha i controlli in regola. Indirizzo e dati catastali corrispondono. Se la classe è diversa da quella dichiarata dal venditore, dillo.",
  },
  {
    id: "condominio",
    name: "Spese e regolamento di condominio",
    why: "Chi compra chiede quanto si spende e se ci sono lavori in arrivo.",
    where: "Li chiedi all'amministratore: ultimo consuntivo, preventivo, regolamento e verbali delle ultime assemblee.",
    check:
      "Che documento è (consuntivo, preventivo, regolamento, verbale, dichiarazione dell'amministratore). Spese annue ordinarie per questa unità, se ci sono. Lavori straordinari approvati o in discussione e chi li paga. Rate non pagate o debiti verso il condominio.",
  },
];

export const isDocKind = (k: unknown): k is DocKindId => DOC_KINDS.some((d) => d.id === k);

export type DocCheck = {
  leggibile: boolean;
  documento_riconosciuto: string;
  documento_giusto: boolean;
  esito: "in_regola" | "da_sistemare" | "non_leggibile";
  sintesi: string;
  dati: { voce: string; valore: string }[];
  problemi: { problema: string; cosa_fare: string }[];
};

export type DocStatus = "caricamento" | "verifica" | "ok" | "attenzione" | "illeggibile" | "errore" | "caricato";

export type HouseDoc = {
  id: string;
  created_at: string;
  updated_at: string;
  property_id: string;
  kind: DocKindId;
  path: string;
  filename: string;
  mime: DocMime;
  size: number;
  status: DocStatus;
  check: DocCheck | null;
};

function conn() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return {
    base: url,
    rest: `${url}/rest/v1/documents`,
    storage: `${url}/storage/v1`,
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  };
}

const q = encodeURIComponent;
const FIELDS = "id,created_at,updated_at,property_id,kind,path,filename,mime,size,status,check";

async function safe(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, { cache: "no-store", ...init });
  } catch (err) {
    console.error("Supabase non raggiungibile:", err instanceof Error ? err.message : err);
    return new Response(null, { status: 503 });
  }
}

// L'ultimo file per ogni tipo di documento.
export async function listDocs(accountId: string, propertyId: string): Promise<HouseDoc[]> {
  const c = conn();
  if (!c) return [];
  const res = await safe(
    `${c.rest}?select=${FIELDS}&account_id=eq.${q(accountId)}&property_id=eq.${q(propertyId)}&order=created_at.desc`,
    { headers: c.headers },
  );
  if (!res.ok) return [];
  const rows = (await res.json()) as HouseDoc[];
  const latest = new Map<string, HouseDoc>();
  for (const r of rows) if (!latest.has(r.kind) && r.status !== "caricamento") latest.set(r.kind, r);
  return [...latest.values()];
}

export async function getDoc(accountId: string, id: string): Promise<HouseDoc | null> {
  const c = conn();
  if (!c || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const res = await safe(`${c.rest}?select=${FIELDS}&id=eq.${q(id)}&account_id=eq.${q(accountId)}`, { headers: c.headers });
  if (!res.ok) return null;
  const [row] = (await res.json()) as HouseDoc[];
  return row ?? null;
}

// Quanti file ha caricato l'account nelle ultime 24 ore: un tetto contro gli abusi (ogni verifica costa).
export async function docsToday(accountId: string): Promise<number> {
  const c = conn();
  if (!c) return 0;
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const res = await safe(`${c.rest}?select=id&account_id=eq.${q(accountId)}&created_at=gte.${q(since)}`, { headers: c.headers });
  return res.ok ? ((await res.json()) as unknown[]).length : 0;
}

const extOf: Record<DocMime, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Crea la riga e un link firmato per caricare il file direttamente su Storage.
export async function startUpload(
  accountId: string,
  propertyId: string,
  kind: DocKindId,
  filename: string,
  mime: DocMime,
  size: number,
): Promise<{ doc: HouseDoc; uploadUrl: string } | null> {
  const c = conn();
  if (!c) return null;
  const path = `${accountId}/${propertyId}/${kind}/${crypto.randomUUID()}.${extOf[mime]}`;
  const sign = await safe(`${c.storage}/object/upload/sign/${DOC_BUCKET}/${path}`, {
    method: "POST",
    headers: { ...c.headers, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!sign.ok) {
    console.error("Link di caricamento non creato:", sign.status, await sign.text().catch(() => ""));
    return null;
  }
  const { url } = (await sign.json()) as { url: string };
  const res = await safe(c.rest, {
    method: "POST",
    headers: { ...c.headers, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({
      account_id: accountId,
      property_id: propertyId,
      kind,
      path,
      filename: filename.slice(0, 160),
      mime,
      size,
      status: "caricamento",
    }),
  });
  if (!res.ok) {
    console.error("Documento non salvato:", res.status, await res.text().catch(() => ""));
    return null;
  }
  const [doc] = (await res.json()) as HouseDoc[];
  return { doc, uploadUrl: `${c.storage}${url}` };
}

export async function updateDoc(
  accountId: string,
  id: string,
  fields: { status: DocStatus; check?: DocCheck | null; error?: string | null },
): Promise<void> {
  const c = conn();
  if (!c) return;
  await safe(`${c.rest}?id=eq.${q(id)}&account_id=eq.${q(accountId)}`, {
    method: "PATCH",
    headers: { ...c.headers, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ ...fields, updated_at: new Date().toISOString() }),
  });
}

// Il file, letto dal server per la verifica. null se non c'è (caricamento non finito).
export async function readDocFile(doc: HouseDoc): Promise<Buffer | null> {
  const c = conn();
  if (!c) return null;
  const res = await safe(`${c.storage}/object/authenticated/${DOC_BUCKET}/${doc.path}`, { headers: c.headers });
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

// Link per scaricare il proprio file, valido 5 minuti.
export async function docDownloadUrl(doc: HouseDoc): Promise<string | null> {
  const c = conn();
  if (!c) return null;
  const res = await safe(`${c.storage}/object/sign/${DOC_BUCKET}/${doc.path}`, {
    method: "POST",
    headers: { ...c.headers, "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: 300 }),
  });
  if (!res.ok) return null;
  const { signedURL } = (await res.json()) as { signedURL: string };
  // download=nome: il browser lo scarica con il nome originale invece di aprirlo.
  return `${c.storage}${signedURL}&download=${q(doc.filename)}`;
}

// Cancella righe e file. Con except si tengono quelli indicati (es. il file appena caricato).
async function removeRows(accountId: string, rows: Pick<HouseDoc, "id" | "path">[]): Promise<boolean> {
  const c = conn();
  if (!c || !rows.length) return true;
  await safe(`${c.storage}/object/${DOC_BUCKET}`, {
    method: "DELETE",
    headers: { ...c.headers, "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: rows.map((r) => r.path) }),
  });
  const res = await safe(`${c.rest}?account_id=eq.${q(accountId)}&id=in.(${rows.map((r) => r.id).join(",")})`, {
    method: "DELETE",
    headers: { ...c.headers, Prefer: "return=minimal" },
  });
  return res.ok;
}

export const deleteDoc = (accountId: string, doc: HouseDoc) => removeRows(accountId, [doc]);

// Un solo file per tipo: quando ne arriva uno nuovo, i precedenti dello stesso tipo si cancellano.
export async function dropOlder(accountId: string, doc: HouseDoc): Promise<void> {
  const c = conn();
  if (!c) return;
  const res = await safe(
    `${c.rest}?select=id,path&account_id=eq.${q(accountId)}&property_id=eq.${q(doc.property_id)}&kind=eq.${q(doc.kind)}&id=neq.${q(doc.id)}`,
    { headers: c.headers },
  );
  if (res.ok) await removeRows(accountId, (await res.json()) as HouseDoc[]);
}
