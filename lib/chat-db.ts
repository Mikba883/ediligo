// Messaggi della chat dell'area riservata (migrazione 0011). Solo il server legge e scrive.
// Se la tabella non c'è ancora, le funzioni restituiscono null e la chat resta solo nel browser.

export type ChatRole = "user" | "bot" | "operator" | "system";
export type ChatRow = { id: string; created_at: string; account_id: string; property_id: string | null; role: ChatRole; text: string };

function conn() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return {
    rest: `${url}/rest/v1/chat_messages`,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  };
}

const q = encodeURIComponent;

async function safe(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, { cache: "no-store", ...init });
  } catch {
    return new Response(null, { status: 503 });
  }
}

export async function listChat(accountId: string, limit = 200): Promise<ChatRow[] | null> {
  const c = conn();
  if (!c) return null;
  const res = await safe(`${c.rest}?select=*&account_id=eq.${q(accountId)}&order=created_at.desc&limit=${limit}`, { headers: c.headers });
  if (!res.ok) return null;
  return ((await res.json()) as ChatRow[]).reverse();
}

export async function addChat(
  accountId: string,
  propertyId: string | null,
  rows: { role: ChatRole; text: string; at?: string }[],
): Promise<ChatRow[] | null> {
  const c = conn();
  if (!c || !rows.length) return null;
  // Orari crescenti di 1 ms: i messaggi salvati insieme restano nell'ordine giusto.
  const t = Date.now();
  const res = await safe(c.rest, {
    method: "POST",
    headers: { ...c.headers, Prefer: "return=representation" },
    body: JSON.stringify(
      rows.map((r, i) => ({
        account_id: accountId,
        property_id: propertyId,
        role: r.role,
        text: r.text.slice(0, 4000),
        created_at: r.at ?? new Date(t + i).toISOString(),
      })),
    ),
  });
  return res.ok ? ((await res.json()) as ChatRow[]) : null;
}

// Ultimo messaggio di ogni conversazione, per gli elenchi dell'admin.
export async function lastChats(): Promise<Map<string, ChatRow>> {
  const c = conn();
  const out = new Map<string, ChatRow>();
  if (!c) return out;
  const res = await safe(`${c.rest}?select=*&order=created_at.desc&limit=3000`, { headers: c.headers });
  if (!res.ok) return out;
  for (const r of (await res.json()) as ChatRow[]) if (!out.has(r.account_id)) out.set(r.account_id, r);
  return out;
}
