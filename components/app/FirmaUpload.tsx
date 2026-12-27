"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ACCEPT, carica } from "@/components/app/carica";
import { Icon } from "@/components/Icon";

// Chi compra: stampa il documento e carica la copia firmata.
export function FirmaUpload({ id, firmata }: { id: string; firmata: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/compratore/proposte/${id}`;

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!window.confirm("Mandi questa copia firmata a chi vende? Dopo non si può cambiare.")) return;
    setBusy(true);
    setError("");
    const up = await carica(url, file);
    if ("error" in up) {
      setBusy(false);
      return setError(up.error);
    }
    const res = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: up.path }) }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    setBusy(false);
    if (!res?.ok) return setError(data?.error ?? "Non riusciamo a mandarla. Riprova tra poco.");
    router.refresh();
  }

  return (
    <div className="firma-azioni">
      <button type="button" className="btn btn-soft" onClick={() => window.print()}>
        <Icon name="doc" size={16} /> Stampa o salva PDF
      </button>
      {firmata ? (
        <a href={url} className="btn btn-soft">
          <Icon name="check" size={16} /> Apri la copia firmata
        </a>
      ) : (
        <button type="button" className="btn btn-blue" onClick={() => input.current?.click()} disabled={busy}>
          <Icon name="upload" size={16} /> {busy ? "Caricamento…" : "Carica la copia firmata"}
        </button>
      )}
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={pick} />
    </div>
  );
}
