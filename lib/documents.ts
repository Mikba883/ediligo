// Documenti della casa (migrazione 0009): righe nella tabella documents, file nel bucket privato "documenti".
// Solo il server legge e scrive, con la service role key. Il browser carica il file con un link firmato,
// valido per un solo caricamento, così il file non passa dalla funzione su Vercel (che ha un limite di 4,5 MB).

export const DOC_BUCKET = "documenti";
export const MAX_DOC_BYTES = 10 * 1024 * 1024;
export const DOC_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
export type DocMime = (typeof DOC_TYPES)[number];

export type DocKindId = "provenienza" | "visura" | "planimetria" | "ipotecaria" | "ape" | "pratiche";

export type DocKind = {
  id: DocKindId;
  name: string;
  why: string;
  where: string; // dove si trova, in una frase
  check: string; // cosa deve leggere l'AI
  required: boolean; // obbligatorio per vendere (e per preparare proposta e preliminare)
  when: string; // quando serve, in una frase
};

// I documenti che l'AI legge. Per ognuno estrae dati fissi (vedi DocFacts), che poi il semaforo incrocia.
export const DOC_KINDS: DocKind[] = [
  {
    id: "provenienza",
    name: "Rogito o successione",
    why: "Con quale atto hai avuto la casa: chi è proprietario, con che quote e da quando.",
    where: "Ce l'hai tu dall'acquisto; se no, il notaio che l'ha fatto o l'Archivio notarile ne danno una copia.",
    check:
      "Tipo di atto (compravendita, donazione, successione), data, quanti sono i proprietari e con che quote, se il venditore è tra loro. Gli estremi dei titoli edilizi citati nell'atto (licenze, concessioni, condoni, CILA, SCIA). Se è una successione, se risulta l'accettazione dell'eredità.",
    required: true,
    when: "Subito: il notaio lo chiede per primo, e serve per scrivere proposta e preliminare.",
  },
  {
    id: "visura",
    name: "Visura catastale",
    why: "I dati della casa al Catasto e chi ne risulta intestatario.",
    where: "Gratis sul sito dell'Agenzia delle Entrate con SPID (servizi catastali) o in un ufficio del Catasto.",
    check:
      "Che sia una visura per immobile e recente. Categoria (A/2, A/3…), classe, vani, superficie catastale, rendita. Quanti sono gli intestatari e se il venditore è tra loro. Se l'indirizzo corrisponde alla casa.",
    required: true,
    when: "Prima dell'annuncio e di nuovo al rogito: deve essere recente e corrispondere all'atto.",
  },
  {
    id: "planimetria",
    name: "Planimetria catastale",
    why: "Il disegno della casa depositato al Catasto: deve corrispondere a com'è oggi.",
    where: "Sul sito dell'Agenzia delle Entrate con SPID, insieme alla visura, oppure da un geometra.",
    check:
      "Che sia la planimetria depositata al Catasto. Conta locali e bagni, descrivi la disposizione delle stanze e confrontala con i dati del venditore: se non tornano, dillo.",
    required: true,
    when: "Prima dell'annuncio: al rogito dichiari che corrisponde alla casa com'è oggi.",
  },
  {
    id: "ipotecaria",
    name: "Ispezione ipotecaria",
    why: "Dice se sulla casa ci sono ipoteche o pignoramenti.",
    where: "Sul sito dell'Agenzia delle Entrate con SPID (consultazione dei tuoi immobili) oppure tramite un notaio o un geometra.",
    check:
      "Data dell'ispezione. Quante ipoteche risultano ancora attive (non cancellate) e quanti pignoramenti. Altre trascrizioni o annotazioni che pesano sulla vendita (sequestri, domande giudiziali, servitù).",
    required: false,
    when: "Prima della proposta, se hai un mutuo o hai dubbi: il notaio la rifà comunque prima del rogito.",
  },
  {
    id: "ape",
    name: "APE",
    why: "Attestato energetico: serve già per pubblicare l'annuncio.",
    where: "Lo rilascia un certificatore energetico dopo un sopralluogo; quelli già fatti sono nel catasto energetico della Regione.",
    check:
      "Classe energetica, codice identificativo dell'attestato, data di rilascio e scadenza (10 anni dal rilascio). Se la classe è diversa da quella dichiarata dal venditore, dillo.",
    required: true,
    when: "Prima di pubblicare l'annuncio: la classe energetica va scritta nell'annuncio, e l'APE si allega al rogito.",
  },
  {
    id: "pratiche",
    name: "Pratiche del Comune",
    why: "I lavori fatti in casa devono avere la loro pratica edilizia.",
    where: "Dall'archivio edilizio del Comune (accesso agli atti) o dal tecnico che le ha presentate. Mettile tutte in un solo PDF.",
    check:
      "Elenca ogni pratica (licenza, concessione, condono, DIA, CILA, SCIA, agibilità) con numero e data, in ordine di data. Se c'è la planimetria catastale, confronta il progetto approvato più recente con la planimetria: stanze, aperture, bagni. Segnala lavori che sembrano fatti senza pratica.",
    required: false,
    when: "Se hai fatto lavori in casa: servono per dimostrare che la casa è in regola con il Comune.",
  },
];

export const isDocKind = (k: unknown): k is DocKindId => DOC_KINDS.some((d) => d.id === k);

// Documenti d'identità delle parti, caricati dalla pagina Proposta e compromesso:
// l'AI legge i dati anagrafici che servono per scrivere chi vende e chi compra.
// Stanno nella stessa tabella dei documenti della casa, ma il semaforo e la lista dei documenti non li vedono.
export type IdKindId = "id_venditore" | "id_venditore_2" | "id_compratore";
export const ID_KINDS: { id: IdKindId; name: string; hint: string }[] = [
  { id: "id_venditore", name: "Tuo documento d'identità", hint: "Carta d'identità o passaporto, fronte e retro, più il codice fiscale se non c'è sul documento." },
  { id: "id_venditore_2", name: "Documento dell'altro proprietario", hint: "Serve se la casa è di più persone: firmano tutte." },
  { id: "id_compratore", name: "Documento di chi compra", hint: "Caricalo solo con il suo consenso: serve solo a scrivere i suoi dati nella bozza." },
];
export const isIdKind = (k: unknown): k is IdKindId => ID_KINDS.some((d) => d.id === k);

export type Persona = {
  nome: string | null;
  cognome: string | null;
  sesso: "M" | "F" | null;
  nato_a: string | null;
  nato_il: string | null; // AAAA-MM-GG
  codice_fiscale: string | null;
  residenza: string | null; // indirizzo completo, con Comune
  documento: string | null; // carta d'identità, passaporto, patente
  numero: string | null;
  rilasciato_da: string | null;
  scadenza: string | null; // AAAA-MM-GG
};
export type IdCheck = {
  leggibile: boolean;
  documento_identita: boolean;
  persona: Persona;
  problemi: string[];
};
export type IdDoc = Omit<HouseDoc, "kind" | "check"> & { kind: IdKindId; check: IdCheck | null };

// I dati fissi che l'AI estrae da ogni documento. null = non si legge o non c'è.
export type DocFacts = {
  provenienza: {
    tipo: "compravendita" | "donazione" | "successione" | "altro" | null;
    data: string | null; // AAAA-MM-GG
    proprietari: number | null;
    quote: string | null;
    venditore_tra_i_proprietari: boolean | null;
    titoli_edilizi: string[];
    accettazione_eredita: boolean | null;
  };
  visura: {
    categoria: string | null;
    classe: string | null;
    vani: number | null;
    superficie_mq: number | null;
    rendita_euro: number | null;
    intestatari: number | null;
    venditore_intestatario: boolean | null;
    // Aggiunti dopo: mancano nelle visure lette prima.
    data?: string | null; // AAAA-MM-GG, data della visura
    comune?: string | null;
    foglio?: string | null;
    particella?: string | null;
    subalterno?: string | null;
  };
  planimetria: {
    locali: number | null;
    bagni: number | null;
    disposizione: string | null;
    corrisponde_ai_dati: boolean | null;
  };
  ipotecaria: {
    data: string | null;
    ipoteche_attive: number | null;
    pignoramenti: number | null;
    altre_formalita: string[];
  };
  ape: {
    classe: string | null;
    codice: string | null;
    rilascio: string | null;
    scadenza: string | null;
  };
  pratiche: {
    elenco: { tipo: string; numero: string | null; data: string | null }[];
    confronto_con_planimetria: "uguale" | "diverso" | "non_fatto";
    differenze: string[];
    lavori_senza_pratica: boolean | null;
  };
};

export type DocCheck = {
  leggibile: boolean;
  documento_riconosciuto: string;
  documento_giusto: boolean;
  esito: "in_regola" | "da_sistemare" | "non_leggibile";
  sintesi: string;
  dati: { voce: string; valore: string }[];
  problemi: { problema: string; cosa_fare: string }[];
  casa_corrisponde?: boolean | null; // indirizzo e Comune del documento sono quelli della casa (manca nei controlli vecchi)
  fatti?: DocFacts[DocKindId]; // manca nei documenti controllati prima del semaforo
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

export function conn() {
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

export async function safe(input: string, init?: RequestInit): Promise<Response> {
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
  for (const r of rows) if (isDocKind(r.kind) && !latest.has(r.kind) && r.status !== "caricamento") latest.set(r.kind, r);
  return [...latest.values()];
}

// I documenti d'identità delle parti per questa casa (l'ultimo per ogni tipo).
export async function listIdDocs(accountId: string, propertyId: string): Promise<IdDoc[]> {
  const c = conn();
  if (!c) return [];
  const kinds = ID_KINDS.map((k) => k.id).join(",");
  const res = await safe(
    `${c.rest}?select=${FIELDS}&account_id=eq.${q(accountId)}&property_id=eq.${q(propertyId)}&kind=in.(${kinds})&order=created_at.desc`,
    { headers: c.headers },
  );
  if (!res.ok) return [];
  const latest = new Map<string, IdDoc>();
  for (const r of (await res.json()) as IdDoc[]) if (!latest.has(r.kind) && r.status !== "caricamento") latest.set(r.kind, r);
  return [...latest.values()];
}

export async function getDoc(accountId: string, id: string): Promise<HouseDoc | null> {
  const c = conn();
  if (!c || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const res = await safe(`${c.rest}?select=${FIELDS}&id=eq.${q(id)}&account_id=eq.${q(accountId)}`, { headers: c.headers });
  if (!res.ok) return null;
  const [row] = (await res.json()) as HouseDoc[];
  // Proposte e preliminari mandati a chi compra (lib/proposte.ts) stanno nella stessa tabella: qui non si toccano.
  return row && (isDocKind(row.kind) || isIdKind(row.kind)) ? row : null;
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

// Link firmato con cui il browser carica un file direttamente su Storage. Con upsert può sostituire quello che c'è.
export async function signUpload(path: string, upsert = false): Promise<string | null> {
  const c = conn();
  if (!c) return null;
  const sign = await safe(`${c.storage}/object/upload/sign/${DOC_BUCKET}/${path}`, {
    method: "POST",
    headers: { ...c.headers, "Content-Type": "application/json", ...(upsert ? { "x-upsert": "true" } : {}) },
    body: "{}",
  });
  if (!sign.ok) {
    console.error("Link di caricamento non creato:", sign.status, await sign.text().catch(() => ""));
    return null;
  }
  return `${c.storage}${((await sign.json()) as { url: string }).url}`;
}

// Crea la riga e un link firmato per caricare il file direttamente su Storage.
export async function startUpload(
  accountId: string,
  propertyId: string,
  kind: DocKindId | IdKindId,
  filename: string,
  mime: DocMime,
  size: number,
): Promise<{ doc: HouseDoc; uploadUrl: string } | null> {
  const c = conn();
  if (!c) return null;
  const path = `${accountId}/${propertyId}/${kind}/${crypto.randomUUID()}.${extOf[mime]}`;
  const uploadUrl = await signUpload(path);
  if (!uploadUrl) return null;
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
  return { doc, uploadUrl };
}

export async function updateDoc(
  accountId: string,
  id: string,
  fields: { status: DocStatus; check?: DocCheck | IdCheck | null; error?: string | null },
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
export async function fileUrl(doc: { path: string; filename: string }): Promise<string | null> {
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

export const docDownloadUrl = (doc: HouseDoc) => fileUrl(doc);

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
