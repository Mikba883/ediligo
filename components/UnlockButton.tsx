"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { euro } from "@/lib/site";

// "Sblocca": chiede conferma, attiva il pacchetto sulla casa e ricarica la pagina.
// Il pagamento online non c'è ancora: lo diciamo prima della conferma.
export function UnlockButton({
  propertyId,
  pack,
  name,
  price,
  upgrade,
  tone = "btn-ink",
}: {
  propertyId: string;
  pack: "base" | "completo";
  name: string;
  price: number;
  upgrade?: boolean;
  tone?: string;
}) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/casa/${propertyId}/pacchetto`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pack }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    if (!res?.ok) {
      setError(data?.error ?? "Non riusciamo ad attivare il piano. Riprova tra poco.");
      setBusy(false);
      return;
    }
    router.refresh();
  }

  const label = upgrade ? `Passa al piano ${name} · +${euro(price)}` : `Passa al piano ${name} · ${euro(price)}`;

  if (!ask)
    return (
      <button type="button" className={`btn ${tone}`} onClick={() => setAsk(true)}>
        {label}
      </button>
    );

  return (
    <div className="unlock-confirm" role="group" aria-label={`Conferma il piano ${name}`}>
      <p className="unlock-title">Attivi il piano {name}?</p>
      <p className="unlock-price">
        <strong>{euro(price)}</strong>
        <span>{upgrade ? "solo la differenza, una volta sola" : "una volta sola, niente percentuali"}</span>
      </p>
      <p className="small unlock-note">
        Il piano si attiva subito. Il pagamento online arriva a breve: per ora ti contattiamo noi per pagare.
      </p>
      <div className="unlock-actions">
        <button type="button" className="btn btn-blue" onClick={confirm} disabled={busy}>
          {busy ? "Attivo…" : `Sì, attiva ${name}`}
        </button>
        <button type="button" className="unlock-cancel" onClick={() => setAsk(false)} disabled={busy}>
          Annulla
        </button>
      </div>
      {error && (
        <p className="small unlock-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
