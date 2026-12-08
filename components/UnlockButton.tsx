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
}: {
  propertyId: string;
  pack: "base" | "completo";
  name: string;
  price: number;
  upgrade?: boolean;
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
      setError(data?.error ?? "Non riusciamo ad attivare il pacchetto. Riprova tra poco.");
      setBusy(false);
      return;
    }
    router.refresh();
  }

  const label = upgrade ? `Passa al ${name} · ${euro(price)}` : `Sblocca con ${name} · ${euro(price)}`;

  if (!ask)
    return (
      <button type="button" className="btn btn-ink" onClick={() => setAsk(true)}>
        {label}
      </button>
    );

  return (
    <div className="unlock-confirm" role="group" aria-label={`Conferma il pacchetto ${name}`}>
      <p className="small">
        {upgrade ? (
          <>
            Passi al pacchetto <strong>{name}</strong> pagando la differenza: <strong>{euro(price)}</strong>.
          </>
        ) : (
          <>
            Attivi il pacchetto <strong>{name}</strong> a <strong>{euro(price)}</strong>, prezzo fisso.
          </>
        )}{" "}
        Il pagamento online non è ancora attivo: le fasi si sbloccano subito e ti contattiamo noi per il pagamento.
      </p>
      <div className="unlock-actions">
        <button type="button" className="btn btn-blue" onClick={confirm} disabled={busy}>
          {busy ? "Attivo…" : "Conferma"}
        </button>
        <button type="button" className="btn btn-soft" onClick={() => setAsk(false)} disabled={busy}>
          Annulla
        </button>
      </div>
      {error && (
        <p className="small" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
