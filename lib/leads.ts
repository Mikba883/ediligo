import type { LostCall } from "@/lib/segretaria";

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

export const FONTE_SEGRETARIA = "segretaria";
const MAX_LOST_DAY = 60;

// Chi ha chiamato la segretaria virtuale senza trovare la casa. Una riga per telefonata, con un limite al giorno contro gli scherzi.
// privacy_consent: la tabella lo vuole vero. Qui chi chiama ha sentito l'avviso e chiede lui di essere richiamato (art. 6.1.b GDPR).
export async function saveLostCall({ conversation_id, name, phone, ...detto }: LostCall): Promise<boolean> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const since = encodeURIComponent(new Date(Date.now() - 864e5).toISOString());
  const res = await fetch(
    `${url}/rest/v1/leads?select=conversazione:survey->>conversazione&source_page=eq.${FONTE_SEGRETARIA}&created_at=gte.${since}&limit=${MAX_LOST_DAY}`,
    { cache: "no-store", headers: { apikey: key, Authorization: `Bearer ${key}` } },
  ).catch(() => null);
  if (!res?.ok) return false;
  const today = (await res.json()) as { conversazione: string | null }[];
  if (today.some((x) => x.conversazione === conversation_id)) return true;
  if (today.length >= MAX_LOST_DAY) return false;
  return saveLead(
    {
      name,
      phone,
      phone_verified: false,
      need: "Cerca casa: non trovata al telefono",
      survey: { conversazione: conversation_id, ...detto },
      privacy_consent: true,
      marketing_consent: false,
      source_page: FONTE_SEGRETARIA,
    },
    "segretaria",
  );
}
