"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { IdKindId } from "@/lib/documents";

// Documenti d'identità di chi vende e di chi compra, nella pagina Proposta e compromesso.
// Si caricano come gli altri documenti (link firmato, poi lettura con l'AI); i dati letti finiscono nella bozza.

export type IdSlot = {
  kind: IdKindId;
  name: string;
  hint: string;
  doc: { id: string; filename: string; status: string; who: string | null; problems: string[] } | null;
};

const ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";
const MAX_BYTES = 10 * 1024 * 1024;

export function IdDocsPanel({ propertyId, slots }: { propertyId: string; slots: IdSlot[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Partial<Record<IdKindId, "caricamento" | "lettura">>>({});
  const [errors, setErrors] = useState<Partial<Record<IdKindId, string>>>({});
  const set = (k: IdKindId, s: "caricamento" | "lettura" | null) =>
    setBusy((b) => {
      const n = { ...b };
      if (s) n[k] = s;
      else delete n[k];
      return n;
    });
  const err = (k: IdKindId, m: string) => setErrors((e) => ({ ...e, [k]: m }));

  async function upload(kind: IdKindId, file: File) {
    err(kind, "");
    if (!ACCEPT.split(",").includes(file.type)) return err(kind, "Carica un PDF o una foto (JPG, PNG o WebP).");
    if (file.size > MAX_BYTES) return err(kind, "Il file pesa più di 10 MB.");
    set(kind, "caricamento");
    const fail = (m: string) => {
      set(kind, null);
      err(kind, m);
    };
    const start = await fetch(`/api/casa/${propertyId}/documenti`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, filename: file.name, mime: file.type, size: file.size }),
    }).catch(() => null);
    const s = (await start?.json().catch(() => null)) as { id?: string; uploadUrl?: string; error?: string } | null;
    if (!start?.ok || !s?.id || !s.uploadUrl) return fail(s?.error ?? "Non riusciamo a caricare il file. Riprova tra poco.");
    const put = await fetch(s.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type, "x-upsert": "false" }, body: file }).catch(
      () => null,
    );
    if (!put?.ok) return fail("Il caricamento si è interrotto. Controlla la connessione e riprova.");
    set(kind, "lettura");
    const check = await fetch(`/api/casa/${propertyId}/documenti/${s.id}`, { method: "POST" }).catch(() => null);
    const c = (await check?.json().catch(() => null)) as { error?: string } | null;
    set(kind, null);
    if (!check?.ok) err(kind, c?.error ?? "La lettura non è riuscita. Riprova tra poco.");
    router.refresh();
  }

  async function remove(kind: IdKindId, id: string, filename: string) {
    if (!confirm(`Cancelli ${filename}?`)) return;
    const res = await fetch(`/api/casa/${propertyId}/documenti/${id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) router.refresh();
    else err(kind, "Non riusciamo a cancellare il file. Riprova tra poco.");
  }

  return (
    <section className="phase-box id-docs">
      <h2>Documenti d&apos;identità</h2>
      <p className="muted">
        Carica i documenti di chi firma: leggiamo nome, nascita, codice fiscale, residenza e numero del documento e li scriviamo nella bozza.
        Puoi cancellarli quando vuoi.
      </p>
      <ul>
        {slots.map((s) => {
          const b = busy[s.kind];
          const d = s.doc;
          return (
            <li key={s.kind} className={`id-slot${d?.status === "ok" ? " is-ok" : d ? " is-warn" : ""}`}>
              <div className="id-slot-text">
                <strong>{s.name}</strong>
                {b ? (
                  <small>{b === "caricamento" ? "Caricamento…" : "Sto leggendo il documento…"}</small>
                ) : d ? (
                  <small>
                    {d.who ? `Letto: ${d.who}` : d.status === "illeggibile" ? "Non si legge: prova con una foto più nitida." : d.filename}
                    {d.problems.length > 0 && ` · ${d.problems.join(" · ")}`}
                  </small>
                ) : (
                  <small>{s.hint}</small>
                )}
                {errors[s.kind] && <small className="id-slot-err">{errors[s.kind]}</small>}
              </div>
              <div className="id-slot-actions">
                <label className={`btn btn-sm ${d ? "btn-soft" : "btn-blue"}${b ? " is-disabled" : ""}`}>
                  <Icon name="upload" size={15} /> {d ? "Sostituisci" : "Carica"}
                  <input
                    type="file"
                    accept={ACCEPT}
                    hidden
                    disabled={Boolean(b)}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) upload(s.kind, file);
                    }}
                  />
                </label>
                {d && !b && (
                  <button type="button" className="btn btn-sm btn-soft" onClick={() => remove(s.kind, d.id, d.filename)} aria-label={`Cancella ${s.name}`}>
                    <Icon name="close" size={14} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
