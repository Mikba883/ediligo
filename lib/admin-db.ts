import type { Account, Property } from "@/lib/accounts";
import type { HouseDoc } from "@/lib/documents";
import { DOC_BUCKET } from "@/lib/documents";
import { FONTE_PRO } from "@/lib/professionisti";

// Letture e scritture dell'area admin (service role). Le tabelle del CRM arrivano con la migrazione 0011:
// senza, l'elenco funziona lo stesso e tag e note non si salvano.

function conn() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return {
    rest: `${url}/rest/v1`,
    storage: `${url}/storage/v1`,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  };
}

const q = encodeURIComponent;
const UUID = /^[0-9a-f-]{36}$/;

async function get<T>(path: string): Promise<T[]> {
  const c = conn();
  if (!c) return [];
  try {
    const res = await fetch(`${c.rest}/${path}`, { headers: c.headers, cache: "no-store" });
    return res.ok ? ((await res.json()) as T[]) : [];
  } catch {
    return [];
  }
}

async function send(path: string, method: string, body?: unknown, prefer = "return=minimal"): Promise<boolean> {
  const c = conn();
  if (!c) return false;
  try {
    const res = await fetch(`${c.rest}/${path}`, {
      method,
      headers: { ...c.headers, Prefer: prefer },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) console.error("Admin:", method, path.split("?")[0], res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch {
    return false;
  }
}

export type AdminAccount = Account & { last_login_at?: string | null };
export type Lead = {
  id: string;
  created_at: string;
  name: string;
  email: string | null;
  phone: string | null;
  zone: string | null;
  need: string;
  source_page: string | null;
  account_id: string | null;
  survey?: Record<string, unknown> | null;
  marketing_consent?: boolean;
};
export type Tag = "da_lavorare" | "da_ricontattare" | "win" | "lost";
export type CrmRow = { contact: string; tag: Tag; recall_at: string | null; updated_at: string };
export type Note = { id: string; created_at: string; contact: string; text: string; author: string | null };

export const TAGS: { id: Tag; label: string }[] = [
  { id: "da_lavorare", label: "Da lavorare" },
  { id: "da_ricontattare", label: "Da ricontattare" },
  { id: "win", label: "Win" },
  { id: "lost", label: "Lost" },
];
export const isTag = (t: unknown): t is Tag => TAGS.some((x) => x.id === t);

// Un contatto del CRM: una persona con account (con le sue case e richieste), oppure un lead senza account.
export type Contact = {
  id: string;
  kind: "account" | "lead";
  name: string;
  phone: string | null;
  email: string | null;
  created_at: string;
  last_login_at: string | null;
  source: string | null;
  premium: boolean;
  plan: string;
  address: string | null;
  tag: Tag;
  manualTag: Tag | null;
  recall_at: string | null;
  leads: Lead[];
  properties: Property[];
};

const PLAN = (p: Property | undefined) => (p?.package === "completo" ? "Completo" : p?.package === "base" ? "Premium" : "Free");

function emailOf(leads: Lead[], props: Property[]): string | null {
  for (const l of leads) if (l.email) return l.email;
  for (const p of props) if (typeof p.house?.email === "string" && p.house.email) return p.house.email as string;
  return null;
}

export async function loadContacts(): Promise<Contact[]> {
  const [accounts, properties, leads, crm] = await Promise.all([
    get<AdminAccount>("accounts?select=*&order=created_at.desc&limit=5000"),
    get<Property>("properties?select=*&order=created_at.desc&limit=5000"),
    get<Lead>("leads?select=*&order=created_at.desc&limit=5000"),
    get<CrmRow>("crm_contacts?select=*&limit=10000"),
  ]);
  const crmBy = new Map(crm.map((r) => [r.contact, r]));
  const propsBy = new Map<string, Property[]>();
  for (const p of properties) {
    const acc = (p as Property & { account_id: string }).account_id;
    propsBy.set(acc, [...(propsBy.get(acc) ?? []), p]);
  }
  const leadsBy = new Map<string, Lead[]>();
  for (const l of leads) if (l.account_id) leadsBy.set(l.account_id, [...(leadsBy.get(l.account_id) ?? []), l]);

  const fromAccounts: Contact[] = accounts.map((a) => {
    const props = propsBy.get(a.id) ?? [];
    const ls = leadsBy.get(a.id) ?? [];
    const paid = props.find((p) => p.package);
    const premium = Boolean(paid);
    const c = crmBy.get(a.id);
    return {
      id: a.id,
      kind: "account",
      name: a.name || ls[0]?.name || "Senza nome",
      phone: a.phone,
      email: emailOf(ls, props),
      created_at: a.created_at,
      last_login_at: a.last_login_at ?? null,
      source: ls[ls.length - 1]?.source_page ?? props[props.length - 1]?.mode ?? null,
      premium,
      plan: PLAN(paid),
      address: (paid ?? props[0])?.address ?? null,
      tag: premium ? "win" : (c?.tag ?? "da_lavorare"),
      manualTag: c?.tag ?? null,
      recall_at: c?.recall_at ?? null,
      leads: ls,
      properties: props,
    };
  });
  const fromLeads: Contact[] = leads
    .filter((l) => !l.account_id)
    .map((l) => {
      const c = crmBy.get(l.id);
      return {
        id: l.id,
        kind: "lead",
        name: l.name,
        phone: l.phone,
        email: l.email,
        created_at: l.created_at,
        last_login_at: null,
        source: l.source_page,
        premium: false,
        plan: l.source_page === FONTE_PRO ? "Professionista" : "—",
        address: typeof l.survey?.address === "string" ? (l.survey.address as string) : l.zone,
        tag: c?.tag ?? "da_lavorare",
        manualTag: c?.tag ?? null,
        recall_at: c?.recall_at ?? null,
        leads: [l],
        properties: [],
      };
    });
  return [...fromAccounts, ...fromLeads].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function loadContact(id: string): Promise<Contact | null> {
  if (!UUID.test(id)) return null;
  // Basta caricare tutto e cercare: i numeri sono piccoli e così la logica resta una sola.
  return (await loadContacts()).find((c) => c.id === id) ?? null;
}

export async function listNotes(contact: string): Promise<Note[]> {
  if (!UUID.test(contact)) return [];
  return get<Note>(`crm_notes?select=*&contact=eq.${q(contact)}&order=created_at.desc&limit=200`);
}

export async function addNote(contact: string, text: string, author: string): Promise<boolean> {
  if (!UUID.test(contact)) return false;
  return send("crm_notes", "POST", { contact, text: text.slice(0, 4000), author });
}

export async function setCrm(contact: string, fields: { tag?: Tag; recall_at?: string | null }): Promise<boolean> {
  if (!UUID.test(contact)) return false;
  return send(
    "crm_contacts?on_conflict=contact",
    "POST",
    { contact, ...fields, updated_at: new Date().toISOString() },
    "resolution=merge-duplicates,return=minimal",
  );
}

// Clienti Premium: case con un pacchetto, con il loro account.
export type Client = { property: Property & { account_id: string }; account: AdminAccount; email: string | null };

export async function loadClients(): Promise<Client[]> {
  const [props, accounts, leads] = await Promise.all([
    get<Property & { account_id: string }>("properties?select=*&package=not.is.null&order=package_at.desc.nullslast&limit=2000"),
    get<AdminAccount>("accounts?select=*&limit=5000"),
    get<Lead>("leads?select=account_id,email&email=not.is.null&limit=5000"),
  ]);
  const acc = new Map(accounts.map((a) => [a.id, a]));
  const mail = new Map<string, string>();
  for (const l of leads) if (l.account_id && l.email && !mail.has(l.account_id)) mail.set(l.account_id, l.email);
  return props
    .filter((p) => acc.has(p.account_id))
    .map((p) => ({
      property: p,
      account: acc.get(p.account_id)!,
      email: mail.get(p.account_id) ?? (typeof p.house?.email === "string" ? (p.house.email as string) : null),
    }));
}

export async function loadClient(propertyId: string): Promise<Client | null> {
  if (!UUID.test(propertyId)) return null;
  const [p] = await get<Property & { account_id: string }>(`properties?select=*&id=eq.${q(propertyId)}`);
  if (!p) return null;
  const [a] = await get<AdminAccount>(`accounts?select=*&id=eq.${q(p.account_id)}`);
  if (!a) return null;
  const [l] = await get<Lead>(`leads?select=email&account_id=eq.${q(a.id)}&email=not.is.null&limit=1`);
  return { property: p, account: a, email: l?.email ?? (typeof p.house?.email === "string" ? (p.house.email as string) : null) };
}

// Tutti i file della casa (anche le versioni vecchie, dalla più recente).
export async function adminDocs(propertyId: string): Promise<HouseDoc[]> {
  if (!UUID.test(propertyId)) return [];
  return get<HouseDoc>(
    `documents?select=id,created_at,updated_at,property_id,kind,path,filename,mime,size,status,check&property_id=eq.${q(propertyId)}&status=neq.caricamento&kind=not.in.(proposta_inviata,preliminare_inviato)&order=created_at.desc`,
  );
}

export async function adminDoc(id: string): Promise<HouseDoc | null> {
  if (!UUID.test(id)) return null;
  const [d] = await get<HouseDoc>(`documents?select=id,created_at,updated_at,property_id,kind,path,filename,mime,size,status,check&id=eq.${q(id)}`);
  return d ?? null;
}

// Link firmato (5 minuti) per vedere il file nel browser o scaricarlo.
export async function adminDocUrl(doc: HouseDoc, download: boolean): Promise<string | null> {
  const c = conn();
  if (!c) return null;
  try {
    const res = await fetch(`${c.storage}/object/sign/${DOC_BUCKET}/${doc.path}`, {
      method: "POST",
      headers: c.headers,
      body: JSON.stringify({ expiresIn: 300 }),
    });
    if (!res.ok) return null;
    const { signedURL } = (await res.json()) as { signedURL: string };
    return `${c.storage}${signedURL}${download ? `&download=${q(doc.filename)}` : ""}`;
  } catch {
    return null;
  }
}

// Quante note ha ogni contatto, per l'elenco.
export async function noteCounts(): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  for (const n of await get<{ contact: string }>("crm_notes?select=contact&limit=20000")) out.set(n.contact, (out.get(n.contact) ?? 0) + 1);
  return out;
}

// Quanti tipi di documento ha caricato ogni casa.
export async function adminDocsCount(): Promise<Map<string, number>> {
  const kinds = new Map<string, Set<string>>();
  for (const d of await get<{ property_id: string; kind: string }>("documents?select=property_id,kind&status=neq.caricamento&kind=not.in.(proposta_inviata,preliminare_inviato)&limit=20000")) {
    kinds.set(d.property_id, (kinds.get(d.property_id) ?? new Set()).add(d.kind));
  }
  return new Map([...kinds].map(([k, v]) => [k, v.size]));
}
