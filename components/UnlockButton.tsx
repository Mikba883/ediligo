"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { attivaPiano, useRitorno } from "@/components/app/attiva";
import { euro } from "@/lib/site";

// "Sblocca": chiede conferma, attiva il pacchetto sulla casa e ricarica la pagina.
// Con il pagamento online acceso porta a Stripe: come si paga lo diciamo prima della conferma.
export function UnlockButton({
  propertyId,
  pack,
  name,
  price,
  upgrade,
  tone = "btn-ink",
  online,
}: {
  propertyId: string;
  pack: "base" | "completo";
  name: string;
  price: number;
  upgrade?: boolean;
  tone?: string;
  online: boolean;
}) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useRitorno(() => setBusy(false));

  async function confirm() {
    setBusy(true);
    setError("");
    const r = await attivaPiano(propertyId, pack);
    if (r.stato === "via") return;
    if (r.stato === "errore") {
      setError(r.testo);
      return setBusy(false);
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
        {online
          ? "Paghi con carta sulla pagina sicura di Stripe. Il piano si attiva appena il pagamento è confermato."
          : "Il piano si attiva subito. Il pagamento online arriva a breve: per ora ti contattiamo noi per pagare."}
      </p>
      <div className="unlock-actions">
        <button type="button" className="btn btn-blue" onClick={confirm} disabled={busy}>
          {busy ? "Un attimo…" : online ? `Paga ${euro(price)}` : `Sì, attiva ${name}`}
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
