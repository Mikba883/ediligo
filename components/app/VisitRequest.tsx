"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";

// "Chiedi di vederla": un messaggio facoltativo e il consenso a dare i contatti al proprietario.
export function VisitRequest({ propertyId, askedOn, hasProfile }: { propertyId: string; askedOn: string | null; hasProfile: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(askedOn);

  if (done)
    return (
      <div className="visit-done" role="status">
        <span className="visit-done-ico" aria-hidden="true">
          <Icon name="check" size={20} stroke={3} />
        </span>
        <span>
          <strong>Richiesta di visita inviata</strong>
          <small>
            {done === "ora" ? "Adesso" : `Il ${done}`}. Il proprietario ha il tuo profilo e ti contatta per fissare il giorno.
          </small>
        </span>
      </div>
    );

  if (!hasProfile)
    return (
      <div className="visit-box">
        <p className="small">Per chiedere una visita completa prima il tuo profilo: budget, mutuo e tempi.</p>
        <Link href="/area/compra#h-profilo" className="btn btn-blue btn-lg visit-btn">
          Completa il profilo <Icon name="arrow" size={18} />
        </Link>
      </div>
    );

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) return setError("Spunta il consenso: senza i tuoi contatti il proprietario non può richiamarti.");
    setBusy(true);
    setError("");
    const res = await fetch(`/api/compra/${propertyId}/visita`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, consent }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (!res?.ok || !data?.ok) return setError(data?.error ?? "Non riusciamo a mandare la richiesta. Riprova tra poco.");
    setDone("ora");
    router.refresh();
  }

  if (!open)
    return (
      <button type="button" className="btn btn-blue btn-lg visit-btn" onClick={() => setOpen(true)}>
        <Icon name="calendar" size={18} /> Chiedi di vederla
      </button>
    );

  return (
    <form className="visit-box" onSubmit={send}>
      <label className="bs-in">
        <span>
          Un messaggio per il proprietario <small>(facoltativo)</small>
        </span>
        <textarea
          className="input"
          rows={3}
          maxLength={600}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Es. Sono libero il sabato mattina e nei giorni feriali dopo le 18."
        />
      </label>
      <label className="consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Do il mio nome, cellulare, email e profilo al proprietario di questa casa, per essere ricontattato.</span>
      </label>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <button className="btn btn-blue btn-lg visit-btn" disabled={busy}>
        {busy ? "Invio…" : "Manda la richiesta"}
      </button>
      <button type="button" className="link-btn" onClick={() => setOpen(false)}>
        Annulla
      </button>
    </form>
  );
}
