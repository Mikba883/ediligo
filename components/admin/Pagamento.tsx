"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Segna un bonifico arrivato, o lo annulla. Prima della conferma dice cosa succede.
export function Pagamento({ propertyId, azione, importo }: { propertyId: string; azione: "bonifico" | "annulla"; importo: string }) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function go() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/admin/casa/${propertyId}/pagamento`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ azione }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    setBusy(false);
    if (!res?.ok) return setError(data?.error ?? "Non salvato. Riprova.");
    setAsk(false);
    router.refresh();
  }

  return (
    <div className="adm-paga">
      {ask ? (
        <>
          <p>
            {azione === "bonifico"
              ? `Hai ricevuto ${importo} sul conto? Il cliente risulterà pagato e avrà il Supporto Completo.`
              : "Il cliente torna \"da incassare\". Il Supporto Completo resta attivo."}
          </p>
          <button type="button" className="btn btn-blue btn-sm" onClick={go} disabled={busy}>
            {busy ? "Salvo…" : azione === "bonifico" ? "Sì, segna pagato" : "Sì, annulla il bonifico"}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setAsk(false)} disabled={busy}>
            Lascia com&apos;è
          </button>
        </>
      ) : (
        <button type="button" className="btn btn-sm" onClick={() => setAsk(true)}>
          {azione === "bonifico" ? "Segna bonifico ricevuto" : "Annulla il bonifico"}
        </button>
      )}
      {error && (
        <small className="adm-err" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
