import { twilioAuth } from "@/lib/otp";

// Avviso via SMS al proprietario quando arriva una richiesta per la sua casa (dall'app o dalla segretaria virtuale)
// e a chi compra quando riceve una proposta o un preliminare.
// Spento finché manca TWILIO_SMS_FROM: un numero (+39…), un Messaging Service (MG…) o un nome mittente ("Ediligo").
// Nell'SMS non ci sono dati di chi compra: quelli si leggono solo dopo il login.

// Tiene solo i caratteri che stanno in un SMS normale: uno solo fuori dall'elenco raddoppia il costo.
const plain = (s: string) => s.replace(/[’‘`]/g, "'").replace(/[^A-Za-z0-9 .,'\/\-àèéìòù]/g, "").replace(/\s+/g, " ").trim();

export function testoAvviso(address: string | null, link: string): string {
  const via = plain(address?.split(",")[0] ?? "").slice(0, 30).trim();
  return `Ediligo: nuova richiesta per ${via || "la tua casa"}. ${link}`;
}

export const avvisaProprietario = (to: string, address: string | null, link: string) => sms(to, testoAvviso(address, link));
export const avvisaCompratore = (to: string, cosa: string, link: string) => sms(to, `Ediligo: hai ricevuto ${plain(cosa)} da leggere e firmare. ${link}`);

async function sms(to: string, body: string): Promise<void> {
  const from = process.env.TWILIO_SMS_FROM?.trim();
  const sid = process.env.TWILIO_ACCOUNT_SID;
  if (!from || !sid || !process.env.TWILIO_AUTH_TOKEN) return;
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: { Authorization: twilioAuth(), "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: to, Body: body, [/^MG[0-9a-f]{32}$/i.test(from) ? "MessagingServiceSid" : "From"]: from }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return;
    const err = (await res.json().catch(() => ({}))) as { code?: number };
    console.error("Avviso SMS non inviato:", res.status, err.code);
  } catch (err) {
    console.error("Avviso SMS non inviato:", err instanceof Error ? err.name : "errore");
  }
}
