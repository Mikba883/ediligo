import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { normalizeItalianMobile, otpMode } from "@/lib/otp";

// Accesso admin: un elenco di cellulari autorizzati (ADMIN_PHONES, separati da virgola).
// Il numero da solo non basta: serve anche il codice via SMS (Twilio) oppure, senza Twilio, la password ADMIN_PASSWORD.
// Cookie firmato e separato da quello dei clienti, valido 1 anno: resti dentro finché non esci.

export const ADMIN_COOKIE = "ediligo_admin";
const VALID_MS = 365 * 24 * 60 * 60 * 1000;
// Admin: +393408954247, Beppe +393349914541.
const DEFAULT_ADMINS = "+393408954247,+393349914541";

export function adminPhones(): string[] {
  return (process.env.ADMIN_PHONES || DEFAULT_ADMINS)
    .split(",")
    .map((p) => normalizeItalianMobile(p))
    .filter((p): p is string => Boolean(p));
}

export const isAdminPhone = (phone: string | null) => Boolean(phone && adminPhones().includes(phone));

// Come si entra: codice SMS, password, codice di prova (solo in sviluppo), oppure è spento.
export function adminLoginMode(): "sms" | "password" | "demo" | "off" {
  const otp = otpMode();
  if (otp === "twilio") return "sms";
  if (process.env.ADMIN_PASSWORD) return "password";
  // Il codice di prova 123456 non apre mai l'admin in produzione.
  return process.env.NODE_ENV !== "production" ? "demo" : "off";
}

export function checkAdminPassword(given: string): boolean {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return false;
  const a = Buffer.from(createHmac("sha256", "admin").update(given).digest());
  const b = Buffer.from(createHmac("sha256", "admin").update(pass).digest());
  return timingSafeEqual(a, b);
}

function secret(): string | null {
  const s = process.env.REPORT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (s) return s;
  return process.env.NODE_ENV === "production" ? null : "solo-per-sviluppo";
}

const sign = (body: string, key: string) => createHmac("sha256", key).update(`admin:${body}`).digest("base64url");

export function createAdminValue(phone: string): string | null {
  const key = secret();
  if (!key) return null;
  const body = `${phone}.${Date.now() + VALID_MS}`;
  return `${body}.${sign(body, key)}`;
}

export function readAdminValue(value: string | undefined): string | null {
  const key = secret();
  if (!key || !value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [phone, exp, sig] = parts;
  const expected = Buffer.from(sign(`${phone}.${exp}`, key));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (!(Number(exp) > Date.now())) return null;
  // Se il numero viene tolto da ADMIN_PHONES, la sessione smette subito di valere.
  return isAdminPhone(phone) ? phone : null;
}

export const adminCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: VALID_MS / 1000,
};

export async function adminPhone(): Promise<string | null> {
  const jar = await cookies();
  return readAdminValue(jar.get(ADMIN_COOKIE)?.value);
}

// Per le pagine: senza sessione admin si va al login.
export async function requireAdmin(): Promise<string> {
  const phone = await adminPhone();
  if (!phone) redirect("/admin/accesso");
  return phone;
}
