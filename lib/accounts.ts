import type { Report, ReportInput } from "@/lib/report-schema";

// Account e case su Supabase (migrazione 0006). Solo il server legge e scrive, con la service role key.

function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return {
    url: `${url}/rest/v1`,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  };
}

export const accountsEnabled = () => db() !== null;

export type Account = { id: string; phone: string; name: string | null; created_at: string };
export type Property = {
  id: string;
  created_at: string;
  updated_at: string;
  address: string | null;
  mode: string | null;
  account_id?: string;
  house: Record<string, unknown>;
  valuation: { low?: number | null; high?: number | null; timing?: string; [k: string]: unknown } | null;
  // Pacchetto scelto (migrazione 0007). Mancano se la migrazione non è ancora applicata.
  package?: PackageId | null;
  package_at?: string | null;
  package_price?: number | null;
  paid_at?: string | null;
};
export type PackageId = "base" | "completo";
export type SavedReport = { id: string; created_at: string; status: string; property_id: string | null; report: Report | null; input: ReportInput };

const q = encodeURIComponent;

// Se il database non risponde, non facciamo cadere la pagina: la chiamata risulta semplicemente fallita.
async function dbFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (err) {
    console.error("Supabase non raggiungibile:", err instanceof Error ? err.message : err);
    return new Response(null, { status: 503 });
  }
}

// Crea l'account al primo accesso, oppure aggiorna nome e ultimo accesso.
export async function upsertAccount(phone: string, name?: string): Promise<Account | null> {
  const c = db();
  if (!c) return null;
  const row: Record<string, unknown> = { phone, last_login_at: new Date().toISOString() };
  if (name?.trim()) row.name = name.trim().slice(0, 120);
  const res = await dbFetch(`${c.url}/accounts?on_conflict=phone`, {
    method: "POST",
    headers: { ...c.headers, Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(row),
  });
  if (!res.ok) return null;
  const [acc] = (await res.json()) as Account[];
  return acc ?? null;
}

export async function getAccount(phone: string): Promise<Account | null> {
  const c = db();
  if (!c) return null;
  const res = await dbFetch(`${c.url}/accounts?select=id,phone,name,created_at&phone=eq.${q(phone)}`, { headers: c.headers, cache: "no-store" });
  if (!res.ok) return null;
  const [acc] = (await res.json()) as Account[];
  return acc ?? null;
}

// true / false, oppure null se il database non risponde (da non scambiare per "non ha un account").
export async function phoneHasAccount(phone: string): Promise<boolean | null> {
  const c = db();
  if (!c) return null;
  const res = await dbFetch(`${c.url}/accounts?select=id&phone=eq.${q(phone)}`, { headers: c.headers, cache: "no-store" });
  if (!res.ok) return null;
  return ((await res.json()) as unknown[]).length > 0;
}

export async function createProperty(
  accountId: string,
  house: Record<string, unknown>,
  valuation: Record<string, unknown> | null,
  mode?: string,
): Promise<string | null> {
  const c = db();
  if (!c) return null;
  const res = await dbFetch(`${c.url}/properties`, {
    method: "POST",
    headers: { ...c.headers, Prefer: "return=representation" },
    body: JSON.stringify({
      account_id: accountId,
      address: typeof house.address === "string" ? house.address.slice(0, 200) : null,
      mode: mode ?? (typeof valuation?.mode === "string" ? valuation.mode : null),
      house,
      valuation,
    }),
  });
  if (!res.ok) return null;
  const [row] = (await res.json()) as { id: string }[];
  return row?.id ?? null;
}

// Tutte le colonne: così le pagine funzionano anche prima che la migrazione dei pacchetti sia applicata.
const PROPERTY_FIELDS = "*";

export async function listProperties(accountId: string): Promise<Property[]> {
  const c = db();
  if (!c) return [];
  const res = await dbFetch(`${c.url}/properties?select=${PROPERTY_FIELDS}&account_id=eq.${q(accountId)}&order=created_at.desc`, {
    headers: c.headers,
    cache: "no-store",
  });
  return res.ok ? ((await res.json()) as Property[]) : [];
}

export async function getProperty(accountId: string, id: string): Promise<Property | null> {
  const c = db();
  if (!c || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const res = await dbFetch(`${c.url}/properties?select=${PROPERTY_FIELDS}&id=eq.${q(id)}&account_id=eq.${q(accountId)}`, {
    headers: c.headers,
    cache: "no-store",
  });
  if (!res.ok) return null;
  const [row] = (await res.json()) as Property[];
  return row ?? null;
}

// Attiva un pacchetto sulla casa. Il pagamento arriva dopo: paid_at resta vuoto.
export async function setPackage(accountId: string, id: string, pack: PackageId, price: number): Promise<boolean> {
  const c = db();
  if (!c || !/^[0-9a-f-]{36}$/.test(id)) return false;
  const res = await dbFetch(`${c.url}/properties?id=eq.${q(id)}&account_id=eq.${q(accountId)}`, {
    method: "PATCH",
    headers: { ...c.headers, Prefer: "return=minimal" },
    body: JSON.stringify({ package: pack, package_at: new Date().toISOString(), package_price: price, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) console.error("Pacchetto non salvato:", res.status, await res.text().catch(() => ""));
  return res.ok;
}

export async function deleteProperty(accountId: string, id: string): Promise<boolean> {
  const c = db();
  if (!c || !/^[0-9a-f-]{36}$/.test(id)) return false;
  const res = await dbFetch(`${c.url}/properties?id=eq.${q(id)}&account_id=eq.${q(accountId)}`, {
    method: "DELETE",
    headers: { ...c.headers, Prefer: "return=minimal" },
  });
  return res.ok;
}

// Report dello stesso telefono (la tabella dei report è già legata al cellulare verificato).
export async function listReports(phone: string): Promise<SavedReport[]> {
  const c = db();
  if (!c) return [];
  const res = await dbFetch(
    `${c.url}/reports?select=id,created_at,status,property_id,report,input&phone=eq.${q(phone)}&order=created_at.desc&limit=50`,
    { headers: c.headers, cache: "no-store" },
  );
  return res.ok ? ((await res.json()) as SavedReport[]) : [];
}

export async function getReport(phone: string, id: string): Promise<SavedReport | null> {
  const c = db();
  if (!c || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const res = await dbFetch(`${c.url}/reports?select=id,created_at,status,property_id,report,input&id=eq.${q(id)}&phone=eq.${q(phone)}`, {
    headers: c.headers,
    cache: "no-store",
  });
  if (!res.ok) return null;
  const [row] = (await res.json()) as SavedReport[];
  return row ?? null;
}

// Aggiorna i dati della casa (colonna house, jsonb): legge, unisce e riscrive. Così le cose nuove dell'app
// (annuncio, codice, architetto, numero dell'annuncio) non hanno bisogno di colonne nuove.
// accountId null = admin (solo dal server, dopo requireAdmin).
export async function patchHouse(accountId: string | null, id: string, patch: Record<string, unknown>): Promise<Property | null> {
  const c = db();
  if (!c || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const own = accountId ? `&account_id=eq.${q(accountId)}` : "";
  const res = await dbFetch(`${c.url}/properties?select=${PROPERTY_FIELDS}&id=eq.${q(id)}${own}`, { headers: c.headers, cache: "no-store" });
  if (!res.ok) return null;
  const [row] = (await res.json()) as Property[];
  if (!row) return null;
  const house = { ...(row.house ?? {}), ...patch };
  const up = await dbFetch(`${c.url}/properties?id=eq.${q(id)}${own}`, {
    method: "PATCH",
    headers: { ...c.headers, Prefer: "return=minimal" },
    body: JSON.stringify({ house, updated_at: new Date().toISOString() }),
  });
  if (!up.ok) {
    console.error("Casa non aggiornata:", up.status, await up.text().catch(() => ""));
    return null;
  }
  return { ...row, house };
}

// La valutazione di una casa già nell'account. Dal modulo entrano solo questi dati, e solo se compilati:
// indirizzo, codice, annuncio e foto della casa restano quelli che ci sono.
const VALUED = [
  "zoneId", "sqm", "sqmKind", "condition", "floor", "lift", "extras", "outdoorSize", "boxIncluded", "energy", "listingUrl",
  "listingPrice", "rooms", "bathrooms", "heating", "condoFees", "building", "sourceNotes", "photoUrls",
];
export async function saveValuation(
  accountId: string,
  id: string,
  house: Record<string, unknown>,
  valuation: Record<string, unknown> | null,
): Promise<boolean> {
  const c = db();
  if (!c) return false;
  const patch = Object.fromEntries(VALUED.filter((k) => house[k] !== undefined && house[k] !== null).map((k) => [k, house[k]]));
  if (!(await patchHouse(accountId, id, patch))) return false;
  const res = await dbFetch(`${c.url}/properties?id=eq.${q(id)}&account_id=eq.${q(accountId)}`, {
    method: "PATCH",
    headers: { ...c.headers, Prefer: "return=minimal" },
    body: JSON.stringify({ valuation, updated_at: new Date().toISOString() }),
  });
  return res.ok;
}

// Esiste già una casa con questo codice annuncio? (Il codice deve essere unico.)
export async function codiceTaken(code: string): Promise<boolean> {
  const c = db();
  if (!c) return false;
  const res = await dbFetch(`${c.url}/properties?select=id&house->>codice=eq.${q(code)}&limit=1`, { headers: c.headers, cache: "no-store" });
  return res.ok ? ((await res.json()) as unknown[]).length > 0 : false;
}
