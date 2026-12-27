"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { Caricamento } from "@/components/Caricamento";
import { markKnown, savePhone, savedPhone, type Vista } from "@/lib/ingresso";

// Accesso con il cellulare: niente password, arriva un codice via SMS.
// vista: cosa si trova dopo il login, per il testo. Senza onNew (area /casa) il testo rimanda alla valutazione. Con onNew (ingresso di /area): cosa fare se il numero è nuovo.
export function AccountLogin({ onNew, vista }: { onNew?: (justVerified: boolean) => void; vista?: Vista } = {}) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Codice giusto: finché la pagina dell'area non è pronta resta la schermata di attesa.
  const [entering, startEntering] = useTransition();

  useEffect(() => setPhone((p) => p || savedPhone()), []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!privacy) return setError("Serve il consenso privacy per mandarti il codice.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, privacyConsent: true }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return setError(json.error ?? "Non riusciamo a mandare il codice.");
      setSentTo(json.phone);
      setDemo(Boolean(json.demo));
    } catch {
      setError("Sei offline. Controlla la connessione e riprova.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (code.replace(/\D/g, "").length !== 6) return setError("Il codice ha 6 cifre.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: sentTo, code, login: true, privacyConsent: true }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return setError(json.error ?? "Codice non valido.");
      if (json.isNew) {
        savePhone(phone);
        if (onNew) return onNew(true);
        return setError("Non troviamo un account con questo numero. Lo crei con la valutazione gratis, qui sotto.");
      }
      if (!json.account) return setError("Gli account non sono ancora attivi. Riprova più tardi.");
      markKnown();
      startEntering(() => router.refresh());
    } catch {
      setError("Sei offline. Controlla la connessione e riprova.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-card">
      {entering && <Caricamento title="Stai entrando" lines={["Codice giusto, apriamo la tua area…", vista === "compra" ? "Carichiamo le case che hai visto…" : "Carichiamo i tuoi immobili…"]} />}
      {onNew ? (
        <>
          <h1>Bello rivederti</h1>
          <p className="sub">Scrivi il cellulare con cui ti sei registrato. Niente password: ti mandiamo un codice via SMS.</p>
        </>
      ) : (
        <>
          <h1>La mia casa</h1>
          <p className="sub">
            Entra con il cellulare che hai usato per la valutazione. Niente password: ti mandiamo un codice via SMS e ritrovi casa,
            valutazioni e report.
          </p>
        </>
      )}

      {!sentTo ? (
        <form onSubmit={send} className="login-form">
          <label htmlFor="login-phone">Cellulare</label>
          <input
            id="login-phone"
            className="input"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="347 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <label className="consent">
            <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
            <span>
              Ho letto l&apos;<Link href="/privacy">informativa privacy</Link>
            </span>
          </label>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-blue btn-lg" disabled={busy}>
            {busy ? "Invio…" : "Mandami il codice"}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="login-form">
          <label htmlFor="login-code">Codice ricevuto al {sentTo}</label>
          <input
            id="login-code"
            className="input input-otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
          {demo && <p className="small muted">Modalità prova: il codice è 123456.</p>}
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-blue btn-lg" disabled={busy}>
            {busy ? "Controllo…" : "Entra"}
          </button>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setSentTo(null);
              setCode("");
              setError("");
            }}
          >
            Cambia numero
          </button>
        </form>
      )}

      <p className="small muted login-new">
        Non hai ancora un account?{" "}
        {onNew ? (
          <button type="button" className="link-btn" onClick={() => onNew(false)}>
            Crealo ora
          </button>
        ) : (
          <>
            <Link href="/valuta">Fai la valutazione gratis</Link>: l&apos;account nasce lì.
          </>
        )}
      </p>
    </div>
  );
}

// Esci: cancella la sessione. Con `to` porta su quella pagina (es. la home), altrimenti ricarica la pagina.
export function LogoutButton({ className = "btn btn-soft", to, children }: { className?: string; to?: string; children?: ReactNode }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        markKnown();
        await fetch("/api/esci", { method: "POST" }).catch(() => {});
        if (to) {
          router.push(to);
          router.refresh();
        } else router.refresh();
      }}
    >
      {children ?? "Esci"}
    </button>
  );
}

export function DeletePropertyButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="link-btn danger"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm("Eliminare questa casa e i suoi dati salvati?")) return;
        setBusy(true);
        await fetch(`/api/casa/${id}`, { method: "DELETE" }).catch(() => {});
        router.refresh();
      }}
    >
      Elimina
    </button>
  );
}
