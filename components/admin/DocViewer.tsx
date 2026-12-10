"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";

// Documenti del cliente: elenco a sinistra, anteprima a destra (PDF o foto), con apri e scarica.
export type AdminDocRow = {
  id: string;
  kind: string;
  kindName: string;
  required: boolean;
  filename: string;
  mime: string;
  size: number;
  status: string;
  created_at: string;
  latest: boolean;
  summary: string | null;
};

const STATUS: Record<string, { text: string; tone: string }> = {
  ok: { text: "OK", tone: "ok" },
  attenzione: { text: "Da sistemare", tone: "warn" },
  illeggibile: { text: "Non leggibile", tone: "bad" },
  errore: { text: "Lettura non riuscita", tone: "bad" },
  verifica: { text: "In lettura", tone: "now" },
  caricato: { text: "Caricato", tone: "now" },
};
const kb = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.round(n / 1000)} KB`);

export function DocViewer({ docs, missing }: { docs: AdminDocRow[]; missing: { name: string; required: boolean }[] }) {
  const [sel, setSel] = useState<AdminDocRow | null>(docs.find((d) => d.latest) ?? null);
  const [old, setOld] = useState(false);
  const shown = docs.filter((d) => old || d.latest);
  const src = sel ? `/api/admin/documenti/${sel.id}` : null;

  return (
    <div className="adm-docs">
      <div className="adm-doc-list">
        <ul>
          {shown.map((d) => {
            const st = STATUS[d.status] ?? { text: d.status, tone: "now" };
            return (
              <li key={d.id}>
                <button type="button" className="adm-doc" aria-pressed={sel?.id === d.id} onClick={() => setSel(d)}>
                  <Icon name="doc" size={18} />
                  <span>
                    <strong>
                      {d.kindName}
                      {!d.latest && " (versione precedente)"}
                    </strong>
                    <small className="adm-sub">
                      {d.filename} · {kb(d.size)} · {new Date(d.created_at).toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}
                    </small>
                  </span>
                  <span className={`req-badge tone-${st.tone}`}>{st.text}</span>
                </button>
              </li>
            );
          })}
          {missing.map((m) => (
            <li key={m.name} className="adm-doc is-missing">
              <Icon name="upload" size={18} />
              <span>
                <strong>{m.name}</strong>
                <small className="adm-sub">Non caricato{m.required ? " · obbligatorio" : ""}</small>
              </span>
            </li>
          ))}
        </ul>
        {docs.some((d) => !d.latest) && (
          <button type="button" className="adm-textbtn" onClick={() => setOld((v) => !v)}>
            {old ? "Nascondi le versioni precedenti" : "Mostra anche le versioni precedenti"}
          </button>
        )}
      </div>

      <div className="adm-preview">
        {sel && src ? (
          <>
            <div className="adm-preview-bar">
              <strong>{sel.filename}</strong>
              <span className="adm-row">
                <a className="btn btn-sm" href={src} target="_blank" rel="noreferrer">
                  <Icon name="link" size={14} /> Apri
                </a>
                <a className="btn btn-blue btn-sm" href={`${src}?scarica=1`}>
                  <Icon name="down" size={14} /> Scarica
                </a>
              </span>
            </div>
            {sel.summary && <p className="adm-preview-note">{sel.summary}</p>}
            {sel.mime === "application/pdf" ? (
              <iframe key={sel.id} src={src} title={`Anteprima di ${sel.filename}`} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={sel.id} src={src} alt={`Anteprima di ${sel.filename}`} />
            )}
          </>
        ) : (
          <p className="adm-empty">Nessun documento caricato.</p>
        )}
      </div>
    </div>
  );
}
