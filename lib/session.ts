import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Sessione del venditore dopo la verifica del cellulare: niente password, il numero è la chiave.
// Cookie firmato (HttpOnly) che dura 60 giorni: chi torna un altro giorno ritrova la sua casa.
// Formato: <telefono>.<scadenza in ms>.<firma HMAC>

export const SESSION_COOKIE = "ediligo_sessione";
const VALID_MS = 60 * 24 * 60 * 60 * 1000;

function secret(): string | null {
  const s = process.env.REPORT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (s) return s;
  return process.env.NODE_ENV === "production" ? null : "solo-per-sviluppo";
}

const sign = (body: string, key: string) => createHmac("sha256", key).update(`sessione:${body}`).digest("base64url");

export function createSessionValue(phone: string): string | null {
  const key = secret();
  if (!key) return null;
  const body = `${phone}.${Date.now() + VALID_MS}`;
  return `${body}.${sign(body, key)}`;
}

export function readSessionValue(value: string | undefined): string | null {
  const key = secret();
  if (!key || !value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [phone, exp, sig] = parts;
  const expected = Buffer.from(sign(`${phone}.${exp}`, key));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (!/^\+39\d{9,10}$/.test(phone) || !(Number(exp) > Date.now())) return null;
  return phone;
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: VALID_MS / 1000,
};

// Telefono verificato della sessione corrente, oppure null.
export async function sessionPhone(): Promise<string | null> {
  const jar = await cookies();
  return readSessionValue(jar.get(SESSION_COOKIE)?.value);
}
