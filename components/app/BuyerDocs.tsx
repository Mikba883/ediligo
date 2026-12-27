"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ACCEPT, carica } from "@/components/app/carica";
import { Icon } from "@/components/Icon";

// I documenti personali, nell'Account: carica, apri, sostituisci, cancella. PDF o foto, massimo 10 MB.
type Doc = { id: string; name: string; hint: string; required: boolean; at: string | null };

function Row({ d }: { d: Doc }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/compratore/documenti/${d.id}`;

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    const up = await carica(url, file);
    setBusy(false);
    if ("error" in up) return setError(up.error);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm(`Cancellare "${d.name}"?`)) return;
    setBusy(true);
    await fetch(url, { method: "DELETE" }).catch(() => null);
    setBusy(false);
    router.refresh();
  }

  return (
    <li className={`bd-row${d.at ? " is-ok" : ""}`}>
      <span className="bd-ico" aria-hidden="true">
        <Icon name={d.at ? "check" : "doc"} size={18} stroke={d.at ? 3 : 2} />
      </span>
      <span className="bd-text">
        <strong>
          {d.name}
          {!d.required && <small> · facoltativo</small>}
        </strong>
        <small>{d.at ? `Caricato il ${d.at}` : d.hint}</small>
        {error && (
          <span className="bd-err" role="alert">
            {error}
          </span>
        )}
      </span>
      <span className="bd-actions">
        {d.at && (
          <a href={url} target="_blank" rel="noopener noreferrer" className="bd-btn" aria-label={`Apri ${d.name}`}>
            Apri
          </a>
        )}
        <button type="button" className={`bd-btn${d.at ? "" : " is-main"}`} onClick={() => input.current?.click()} disabled={busy}>
          {busy ? "…" : d.at ? "Cambia" : "Carica"}
        </button>
        {d.at && (
          <button type="button" className="bd-btn bd-del" onClick={remove} disabled={busy} aria-label={`Cancella ${d.name}`}>
            <Icon name="trash" size={15} />
          </button>
        )}
      </span>
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={pick} />
    </li>
  );
}

export function BuyerDocs({ docs }: { docs: Doc[] }) {
  return (
    <ul className="bd-list">
      {docs.map((d) => (
        <Row key={d.id} d={d} />
      ))}
    </ul>
  );
}
