// Salva un contatto nella tabella leads (migrazione 0001, colonne aggiunte in 0006 e 0010).
// Se la migrazione 0010 non è ancora applicata, riprova senza le risposte (survey).
export async function saveLead(row: Record<string, unknown>, label = "lead"): Promise<boolean> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const post = (body: Record<string, unknown>) =>
    fetch(`${url}/rest/v1/leads`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(body),
    }).catch(() => null);
  let res = await post(row);
  if (!res?.ok && "survey" in row) {
    const { survey: _drop, ...rest } = row; // eslint-disable-line @typescript-eslint/no-unused-vars
    res = await post(rest);
  }
  if (!res?.ok) console.error(`${label}: contatto non salvato`, res?.status, await res?.text().catch(() => ""));
  return Boolean(res?.ok);
}
