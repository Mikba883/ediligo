"use client";

import Link from "next/link";
import { useState } from "react";
import { PROFESSIONI } from "@/lib/professionisti";

export function ProForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setState("sending");
    setError("");
    const res = await fetch("/api/professionisti", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...Object.fromEntries(d), privacyConsent: d.get("privacy") === "on" }),
    }).catch(() => null);
    if (res?.ok) return setState("sent");
    const json = await res?.json().catch(() => null);
    setError(json?.error ?? "Invio non riuscito. Controlla la connessione e riprova.");
    setState("idle");
  }

  if (state === "sent") {
    return (
      <div className="pro-form pro-sent" role="status">
        <h2>Abbiamo i tuoi contatti</h2>
        <p>Li leggiamo e ti ricontattiamo per conoscerci.</p>
        <Link href="/" className="btn btn-blue">
          Torna alla home
        </Link>
      </div>
    );
  }

  return (
    <form className="pro-form" onSubmit={onSubmit}>
      <h2>Lasciaci i tuoi contatti</h2>
      <fieldset>
        <legend>Cosa fai</legend>
        <div className="pro-jobs">
          {PROFESSIONI.map((p) => (
            <label key={p}>
              <input type="radio" name="professione" value={p} required />
              <span>{p}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="pro-name">Nome e cognome</label>
        <input id="pro-name" name="name" className="input" autoComplete="name" required maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="pro-studio">Studio (facoltativo)</label>
        <input id="pro-studio" name="studio" className="input" autoComplete="organization" maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="pro-phone">Telefono</label>
        <input id="pro-phone" name="phone" type="tel" className="input" autoComplete="tel" required maxLength={30} />
      </div>
      <div className="field">
        <label htmlFor="pro-email">Email</label>
        <input id="pro-email" name="email" type="email" className="input" autoComplete="email" required maxLength={200} />
      </div>
      <div className="field pro-full">
        <label htmlFor="pro-zona">In quali comuni lavori</label>
        <input id="pro-zona" name="zona" className="input" placeholder="Milano, Sesto San Giovanni" required maxLength={80} />
      </div>
      <div className="field pro-full">
        <label htmlFor="pro-note">Vuoi dirci altro? (facoltativo)</label>
        <textarea id="pro-note" name="note" className="input" rows={3} maxLength={600} />
      </div>
      <input name="sito" className="pro-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label className="consent pro-full">
        <input type="checkbox" name="privacy" required />
        <span>
          Ho letto l&apos;<Link href="/privacy">informativa privacy</Link> e voglio essere ricontattato per collaborare con Ediligo.
        </span>
      </label>
      {error && (
        <p className="form-msg err pro-full" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-blue btn-lg pro-full" disabled={state === "sending"}>
        {state === "sending" ? "Invio in corso" : "Entra nel team"}
      </button>
    </form>
  );
}
