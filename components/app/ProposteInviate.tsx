"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";

// Chi vende: cosa ha mandato, a chi, e se è tornato firmato.
type Item = { id: string; nome: string; a: string; prezzo: string | null; inviata: string; firmata: string | null };

export function ProposteInviate({ propertyId, list }: { propertyId: string; list: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function ritira(x: Item) {
    if (!window.confirm(`Ritiri "${x.nome}"? ${x.a} non vedrà più il documento.`)) return;
    setBusy(x.id);
    setError("");
    const res = await fetch(`/api/casa/${propertyId}/proposte/${x.id}`, { method: "DELETE" }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    setBusy("");
    if (!res?.ok) setError(data?.error ?? "Non riusciamo a ritirare il documento. Riprova tra poco.");
    router.refresh();
  }

  return (
    <section className="app-section prop-sent" id="mandate" aria-labelledby="h-mandate">
      <h2 id="h-mandate" className="app-h2">
        Inviate a chi compra
      </h2>
      <ul className="bd-list">
        {list.map((x) => (
          <li key={x.id} className={`bd-row${x.firmata ? " is-ok" : ""}`}>
            <span className="bd-ico" aria-hidden="true">
              <Icon name={x.firmata ? "check" : "clock"} size={18} />
            </span>
            <span className="bd-text">
              <strong>
                {x.nome} a {x.a}
              </strong>
              <small>
                {x.prezzo ? `${x.prezzo} · ` : ""}
                {x.firmata ? `Copia firmata ricevuta il ${x.firmata}. Ora firma anche tu.` : `Da firmare, invio del ${x.inviata}`}
              </small>
            </span>
            <span className="bd-actions">
              {x.firmata ? (
                <a href={`/api/casa/${propertyId}/proposte/${x.id}`} className="bd-btn is-main">
                  Scarica
                </a>
              ) : (
                <button type="button" className="bd-btn" onClick={() => ritira(x)} disabled={busy === x.id}>
                  {busy === x.id ? "…" : "Ritira"}
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
