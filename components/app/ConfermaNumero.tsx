"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

// Ci si iscrive senza SMS. Prima del primo documento si conferma il cellulare con un codice, una volta per accesso:
// se il numero fosse sbagliato, i documenti finirebbero nell'account di un altro.
// postDocumento() manda la richiesta; se il server chiede la conferma apre il popup e, a codice giusto, la rimanda da solo.

const EVENT = "ediligo:conferma-numero";
type Ask = { phone: string; done: (ok: boolean) => void };

export async function postDocumento(url: string, body: unknown): Promise<Response> {
  const send = () => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const res = await send();
  if (res.status !== 403) return res;
  const j = (await res.clone().json().catch(() => null)) as { conferma?: string } | null;
  if (!j?.conferma) return res;
  const ok = await new Promise<boolean>((done) =>
    window.dispatchEvent(new CustomEvent<Ask>(EVENT, { detail: { phone: j.conferma!, done } })),
  );
  return ok ? send() : res;
}

export function ConfermaNumero() {
  const [ask, setAsk] = useState<Ask | null>(null);
  const [sent, setSent] = useState(false);
  const [demo, setDemo] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const next = (e as CustomEvent<Ask>).detail;
      setSent(false);
      setCode("");
      setError("");
      setAsk((old) => {
        old?.done(false); // un altro file scelto mentre il popup era aperto
        return next;
      });
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);

  useEffect(() => {
    if (!ask) return;
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      ask.done(false);
      setAsk(null);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
    };
  }, [ask]);
  useEffect(() => {
    if (sent) input.current?.focus();
  }, [sent]);

  if (!ask) return null;
  const close = (ok: boolean) => {
    ask.done(ok);
    setAsk(null);
  };
  const post = async (url: string, body: object) => {
    setBusy(true);
    setError("");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: ask.phone, privacyConsent: true, ...body }),
    }).catch(() => null);
    const j = (await res?.json().catch(() => null)) as { error?: string; demo?: boolean } | null;
    setBusy(false);
    if (res?.ok) return j ?? {};
    setError(j?.error ?? "Sei offline. Controlla la connessione e riprova.");
    return null;
  };
  const manda = async () => {
    const j = await post("/api/otp/send", {});
    if (!j) return;
    setDemo(Boolean(j.demo));
    setSent(true);
  };
  const verifica = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return setError("Il codice ha 6 cifre.");
    if (await post("/api/otp/verify", { code, login: true })) close(true);
  };

  return (
    <div className="pm-backdrop" onClick={(e) => e.target === e.currentTarget && close(false)}>
      <div className="pm" role="dialog" aria-modal="true" aria-labelledby="cn-title" tabIndex={-1} ref={box}>
        <button type="button" className="pm-x" aria-label="Chiudi" onClick={() => close(false)}>
          <Icon name="close" size={18} />
        </button>
        <div className="pm-head">
          <h2 id="cn-title">Conferma il tuo cellulare</h2>
          <p>
            {sent ? "Scrivi il codice che abbiamo mandato al " : "Prima di caricare i documenti ti mandiamo un codice al "}
            <strong>{ask.phone.replace(/^(\+39)(\d{3})(\d{3})(\d+)$/, "$1 $2 $3 $4")}</strong>. Così siamo sicuri che li vedi solo tu.
          </p>
        </div>
        {sent ? (
          <form onSubmit={verifica} className="login-form">
            <label htmlFor="cn-code">Codice di 6 cifre</label>
            <input
              ref={input}
              id="cn-code"
              className="input"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
            {demo && <p className="small muted">Modalità prova: nessun SMS, il codice è 123456.</p>}
            <button className="btn btn-blue btn-lg pm-pay" disabled={busy}>
              {busy ? "Controllo…" : "Conferma e carica"}
            </button>
            <button type="button" className="link-btn" onClick={manda} disabled={busy}>
              Manda un altro codice
            </button>
          </form>
        ) : (
          <button type="button" className="btn btn-blue btn-lg pm-pay" onClick={manda} disabled={busy}>
            {busy ? "Invio…" : "Mandami il codice"}
          </button>
        )}
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <p className="small muted pm-note">Il numero è sbagliato? Non caricare documenti e scrivici in chat.</p>
      </div>
    </div>
  );
}
