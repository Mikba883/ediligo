import { createHmac, timingSafeEqual } from "node:crypto";

// Stripe via API HTTP. Solo il server: le chiavi stanno nelle variabili di Vercel.
//
// off      = nessuna chiave: il piano si attiva subito e il saldo si gestisce a mano, come prima.
// prova    = chiavi di prova (sk_test_…): si paga con le carte finte, nessun soldo vero.
// vero     = chiavi vere più PAGAMENTI_VERI=1.
// bloccato = configurazione a metà, o chiavi vere senza PAGAMENTI_VERI: non si paga e non si attiva niente.
export type PayMode = "off" | "prova" | "vero" | "bloccato";

export function payMode(): PayMode {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  const hook = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!key && !hook) return "off";
  if (!key || !hook) return "bloccato";
  if (/^(sk|rk)_test_/.test(key)) return "prova";
  if (/^(sk|rk)_live_/.test(key) && process.env.PAGAMENTI_VERI === "1") return "vero";
  return "bloccato";
}

export const payOnline = () => payMode() !== "off";

export type StripeSession = {
  id: string;
  url: string | null;
  status: "open" | "complete" | "expired";
  payment_status: "paid" | "unpaid" | "no_payment_required";
  amount_total: number | null;
  currency: string | null;
  livemode: boolean;
  payment_intent: string | null;
  metadata: Record<string, string> | null;
};

// status 0 = Stripe non raggiungibile.
type Reply<T> = { status: number; data: T | null };

async function call<T>(path: string, params?: Record<string, string>, idempotencyKey?: string): Promise<Reply<T>> {
  const mode = payMode();
  if (mode !== "prova" && mode !== "vero") return { status: 0, data: null };
  // Un altro indirizzo serve solo alle prove automatiche: con le chiavi vere si parla sempre con Stripe.
  const base = (mode === "prova" && process.env.STRIPE_API_BASE) || "https://api.stripe.com";
  try {
    const res = await fetch(`${base}/v1/${path}`, {
      method: params ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY!.trim()}`,
        ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: params ? new URLSearchParams(params).toString() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json().catch(() => null)) as (T & { error?: { message?: string } }) | null;
    if (!res.ok) console.error("Stripe:", path.split("?")[0], res.status, data?.error?.message ?? "");
    return { status: res.status, data: res.ok ? data : null };
  } catch (err) {
    console.error("Stripe non raggiungibile:", err instanceof Error ? err.message : err);
    return { status: 0, data: null };
  }
}

export const SESSION_ID = /^cs_[A-Za-z0-9_]{5,200}$/;

export const createSession = (params: Record<string, string>, key: string) => call<StripeSession>("checkout/sessions", params, key);
export const getSession = (id: string) => call<StripeSession>(`checkout/sessions/${encodeURIComponent(id)}`);
export const expireSession = (id: string) => call<StripeSession>(`checkout/sessions/${encodeURIComponent(id)}/expire`, {});

// Firma del webhook: HMAC di "<t>.<corpo>", valida 5 minuti. Senza firma giusta non si crede a niente.
export function validSignature(body: string, header: string | null): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret || !header) return false;
  const parts = header.split(",").map((x) => x.trim().split("=") as [string, string]);
  const t = parts.find(([k]) => k === "t")?.[1];
  if (!t || !(Math.abs(Date.now() / 1000 - Number(t)) <= 300)) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${body}`).digest("hex"));
  return parts.some(([k, v]) => {
    const given = Buffer.from(v ?? "");
    return k === "v1" && given.length === expected.length && timingSafeEqual(given, expected);
  });
}
