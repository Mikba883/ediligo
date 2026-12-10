"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";

// Login admin: cellulare, poi codice SMS (o password se l'SMS non è attivo).
export function AdminLogin() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<"sms" | "password" | "demo" | null>(null);
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(body: Record<string, string>) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/accesso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Accesso non riuscito.");
        return null;
      }
      return json;
    } catch {
      setError("Sei offline. Controlla la connessione.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="adm-login">
      <div className="adm-login-card">
        <div className="adm-login-logo">
          <Logo />
          <span className="adm-badge">Admin</span>
        </div>
        <h1>Accesso riservato</h1>
        {!mode ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const json = await call({ step: "start", phone });
              if (json) {
                setPhone(json.phone);
                setMode(json.mode);
              }
            }}
          >
            <label htmlFor="adm-phone">Cellulare</label>
            <input id="adm-phone" className="input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            {error && <p className="err">{error}</p>}
            <button className="btn btn-blue btn-lg" disabled={busy}>
              {busy ? "Attendi…" : "Continua"} <Icon name="arrow" size={18} />
            </button>
          </form>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const json = await call(mode === "password" ? { step: "verify", phone, password: secret } : { step: "verify", phone, code: secret });
              if (json) router.replace("/admin/lead");
            }}
          >
            <label htmlFor="adm-secret">{mode === "password" ? "Password admin" : `Codice ricevuto al ${phone}`}</label>
            <input
              id="adm-secret"
              className="input"
              type={mode === "password" ? "password" : "text"}
              inputMode={mode === "password" ? undefined : "numeric"}
              autoComplete={mode === "password" ? "current-password" : "one-time-code"}
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
            />
            {mode === "demo" && <p className="small muted">Sviluppo: il codice è 123456.</p>}
            {error && <p className="err">{error}</p>}
            <button className="btn btn-blue btn-lg" disabled={busy}>
              {busy ? "Controllo…" : "Entra"}
            </button>
            <button type="button" className="adm-textbtn" onClick={() => (setMode(null), setSecret(""), setError(""))}>
              Cambia numero
            </button>
          </form>
        )}
        <p className="small muted">Resti collegato su questo dispositivo finché non esci.</p>
      </div>
    </div>
  );
}

export function AdminLogout() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="adm-link adm-out"
      onClick={async () => {
        await fetch("/api/admin/esci", { method: "POST" }).catch(() => null);
        router.replace("/admin/accesso");
        router.refresh();
      }}
    >
      <Icon name="back" size={18} /> Esci
    </button>
  );
}
