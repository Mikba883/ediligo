import { createHmac, timingSafeEqual } from "node:crypto";

// Permesso firmato che il server dà dopo la verifica del cellulare.
// Serve a chiedere il report con l'AI: ogni report costa, quindi solo chi ha verificato il numero può chiederlo.
// Formato: <telefono>.<scadenza in ms>.<firma HMAC>

const VALID_MS = 24 * 60 * 60 * 1000;

function secret(): string | null {
  const s = process.env.REPORT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (s) return s;
  return process.env.NODE_ENV === "production" ? null : "solo-per-sviluppo";
}

const sign = (body: string, key: string) => createHmac("sha256", key).update(body).digest("base64url");

export function createReportToken(phone: string): string | null {
  const key = secret();
  if (!key) return null;
  const body = `${phone}.${Date.now() + VALID_MS}`;
  return `${body}.${sign(body, key)}`;
}

// Restituisce il telefono verificato, oppure null se il permesso non è valido o è scaduto.
export function readReportToken(token: unknown): string | null {
  const key = secret();
  if (!key || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [phone, exp, sig] = parts;
  const expected = Buffer.from(sign(`${phone}.${exp}`, key));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (!/^\+39\d{9,10}$/.test(phone) || !(Number(exp) > Date.now())) return null;
  return phone;
}
