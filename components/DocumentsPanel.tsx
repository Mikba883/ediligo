"use client";

import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { DocFacts, DocKind, DocKindId, DocStatus, HouseDoc } from "@/lib/documents";
import { semaforo } from "@/lib/semaforo";

// Documenti della casa: per ognuno carichi un PDF o una foto, l'AI lo legge ed estrae i dati,
// il semaforo li incrocia. Il file va dritto su Supabase Storage con un link firmato; poi chiediamo al server di leggerlo.

const lightLabel = { verde: "🟢", giallo: "🟡", rosso: "🔴", incompleto: "⚪" } as const;

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

const pill: Record<DocStatus | "vuoto", { text: string; tone: string }> = {
  vuoto: { text: "Da caricare", tone: "todo" },
  caricamento: { text: "Caricamento…", tone: "now" },
  verifica: { text: "In lettura…", tone: "now" },
  ok: { text: "In regola", tone: "ok" },
  attenzione: { text: "Da sistemare", tone: "warn" },
  illeggibile: { text: "Non leggibile", tone: "bad" },
  errore: { text: "Lettura non riuscita", tone: "bad" },
  caricato: { text: "Caricato", tone: "now" },
};

type Row = HouseDoc | { status: "caricamento" | "verifica"; kind: DocKindId; filename: string };

export function DocumentsPanel({
  propertyId,
  kinds,
  initial,
  unlocked,
}: {
  propertyId: string | null;
  kinds: DocKind[];
  initial: HouseDoc[];
  unlocked: boolean;
}) {
  const [docs, setDocs] = useState<Record<string, Row>>(() => Object.fromEntries(initial.map((d) => [d.kind, d])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  const setRow = (kind: string, row: Row | null) =>
    setDocs((all) => {
      const next = { ...all };
      if (row) next[kind] = row;
      else delete next[kind];
      return next;
    });
  const setError = (kind: string, msg: string) => setErrors((all) => ({ ...all, [kind]: msg }));

  async function upload(kind: DocKindId, file: File) {
    setError(kind, "");
    if (!ACCEPT.split(",").includes(file.type)) return setError(kind, "Carica un PDF o una foto (JPG, PNG o WebP).");
    if (file.size > MAX_BYTES) return setError(kind, "Il file pesa più di 10 MB: prova a scansionarlo a risoluzione più bassa.");
    const before = docs[kind];
    setRow(kind, { status: "caricamento", kind, filename: file.name });
    const fail = (msg: string) => {
      setRow(kind, before ?? null);
      setError(kind, msg);
    };

    const start = await fetch(`/api/casa/${propertyId}/documenti`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, filename: file.name, mime: file.type, size: file.size }),
    }).catch(() => null);
    const s = (await start?.json().catch(() => null)) as { id?: string; uploadUrl?: string; error?: string } | null;
    if (!start?.ok || !s?.id || !s.uploadUrl) return fail(s?.error ?? "Non riusciamo a caricare il file. Riprova tra poco.");

    const put = await fetch(s.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type, "x-upsert": "false" },
      body: file,
    }).catch(() => null);
    if (!put?.ok) return fail("Il caricamento si è interrotto. Controlla la connessione e riprova.");

    setRow(kind, { status: "verifica", kind, filename: file.name });
    const check = await fetch(`/api/casa/${propertyId}/documenti/${s.id}`, { method: "POST" }).catch(() => null);
    const c = (await check?.json().catch(() => null)) as { doc?: HouseDoc; error?: string } | null;
    if (c?.doc) setRow(kind, c.doc);
    else setRow(kind, before ?? null);
    if (!check?.ok) setError(kind, c?.error ?? "La verifica non è riuscita. Riprova tra poco.");
  }

  async function remove(kind: DocKindId, doc: HouseDoc) {
    if (!confirm(`Cancelli ${doc.filename}?`)) return;
    const res = await fetch(`/api/casa/${propertyId}/documenti/${doc.id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) setRow(kind, null);
    else setError(kind, "Non riusciamo a cancellare il file. Riprova tra poco.");
  }

  const light = useMemo(() => semaforo(Object.values(docs).filter((d): d is HouseDoc => "id" in d)), [docs]);
  const nameOf = (id: DocKindId) => kinds.find((k) => k.id === id)?.name ?? id;
  const okCount = kinds.filter((k) => docs[k.id]?.status === "ok").length;
  const fixCount = kinds.filter((k) => ["attenzione", "illeggibile", "errore"].includes(docs[k.id]?.status ?? "")).length;
  const loaded = kinds.filter((k) => docs[k.id]).length;

  return (
    <section className="phase-box docs-panel" aria-labelledby="docs-title">
      <div className="docs-head">
        <h2 id="docs-title">Cosa ti serve</h2>
        {unlocked && (
          <div className="docs-score" aria-live="polite">
            <span>
              <strong>
                {okCount} di {kinds.length}
              </strong>{" "}
              in regola
              {fixCount > 0 && <span className="docs-fix"> · {fixCount} da sistemare</span>}
            </span>
            <span className="docs-bar" aria-hidden="true">
              <span style={{ width: `${(okCount / kinds.length) * 100}%` }} />
            </span>
          </div>
        )}
      </div>

      {unlocked && (
        <div className={`semaforo is-${light.light}`} aria-live="polite">
          <div className="semaforo-head">
            <span className="semaforo-dot" aria-hidden="true">
              {lightLabel[light.light]}
            </span>
            <strong>{light.title}</strong>
          </div>
          {light.items.length > 0 && (
            <ul className="semaforo-items">
              {light.items.map((x) => (
                <li key={x.text} className={`is-${x.light}`}>
                  <span aria-hidden="true">{lightLabel[x.light]}</span>
                  <span>
                    {x.text}
                    {x.who && <small> · {x.who}</small>}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {light.missing.length > 0 && light.missing.length < kinds.length && (
            <p className="small">Per il semaforo completo mancano: {light.missing.map(nameOf).join(", ")}.</p>
          )}
          <p className="small muted">
            L&apos;AI legge i documenti e incrocia i dati. Non firma e non certifica: la conferma resta a notaio, geometra e
            certificatore.
          </p>
        </div>
      )}

      <ul className="doc-rows">
        {kinds.map((k) => {
          const row = docs[k.id];
          const saved = row && "id" in row ? row : null;
          const busy = row?.status === "caricamento" || row?.status === "verifica";
          const st = pill[row?.status ?? "vuoto"];
          const check = saved?.check;
          return (
            <li key={k.id} className={`doc-row is-${row?.status ?? "vuoto"}`}>
              <div className="doc-main">
                <span className={`doc-ico tone-${st.tone}`} aria-hidden="true">
                  <Icon name={row?.status === "ok" ? "check" : row && !busy && st.tone !== "now" ? "alert" : "doc"} size={18} />
                </span>
                <div className="doc-text">
                  <strong>{k.name}</strong>
                  <small>{k.why}</small>
                  {row && (
                    <span className="doc-file">
                      {saved ? (
                        <a href={`/api/casa/${propertyId}/documenti/${saved.id}`} target="_blank" rel="noreferrer">
                          {saved.filename}
                        </a>
                      ) : (
                        row.filename
                      )}
                    </span>
                  )}
                </div>
                <span className={`state-pill ${st.tone}`}>
                  {busy && <span className="doc-spin" aria-hidden="true" />}
                  {st.text}
                </span>
              </div>

              {check && (
                <div className="doc-check">
                  <p>{check.sintesi}</p>
                  {check.problemi.length > 0 && (
                    <ul className="doc-problems">
                      {check.problemi.map((x) => (
                        <li key={x.problema}>
                          <strong>{x.problema}</strong> {x.cosa_fare}
                        </li>
                      ))}
                    </ul>
                  )}
                  {k.id === "pratiche" && (check.fatti as DocFacts["pratiche"] | undefined)?.elenco.length ? (
                    <ol className="doc-pratiche">
                      {[...(check.fatti as DocFacts["pratiche"]).elenco]
                        .sort((a, b) => (a.data ?? "9999").localeCompare(b.data ?? "9999"))
                        .map((x, n) => (
                          <li key={n}>
                            <strong>{x.tipo}</strong>
                            {x.numero && ` n. ${x.numero}`}
                            {x.data && ` · ${new Date(`${x.data}T12:00:00`).toLocaleDateString("it-IT")}`}
                          </li>
                        ))}
                    </ol>
                  ) : null}
                  {check.dati.length > 0 && (
                    <details>
                      <summary>Dati letti dal documento</summary>
                      <dl className="doc-data">
                        {check.dati.map((x) => (
                          <div key={x.voce}>
                            <dt>{x.voce}</dt>
                            <dd>{x.valore}</dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  )}
                </div>
              )}
              {saved?.status === "caricato" && (
                <p className="doc-note small">Salvato. La lettura con l&apos;AI non è ancora attiva: lo controlliamo noi.</p>
              )}

              {!row && <p className="doc-where small">Dove lo trovi: {k.where}</p>}
              {errors[k.id] && (
                <p className="doc-error small" role="alert">
                  {errors[k.id]}
                </p>
              )}

              {unlocked && propertyId && (
                <div className="doc-actions">
                  <input
                    ref={(el) => {
                      inputs.current[k.id] = el;
                    }}
                    type="file"
                    accept={ACCEPT}
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) upload(k.id, f);
                    }}
                  />
                  <button
                    type="button"
                    className={`btn ${row ? "btn-soft" : "btn-blue"} btn-sm`}
                    disabled={busy}
                    onClick={() => inputs.current[k.id]?.click()}
                  >
                    <Icon name="upload" size={16} /> {row ? "Carica di nuovo" : "Carica"}
                  </button>
                  {saved && !busy && (
                    <button type="button" className="doc-delete" onClick={() => remove(k.id, saved)}>
                      Elimina
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <p className="small muted">
        {unlocked
          ? `PDF o foto, fino a 10 MB. I file restano privati: li vedi solo tu e puoi cancellarli quando vuoi.${loaded ? "" : " Puoi caricarli anche in giorni diversi."}`
          : "Con il piano Essenziale carichi qui i documenti: l'AI li legge, incrocia i dati e ti dà il semaforo. Restano salvati e puoi aggiungerli anche in giorni diversi."}
      </p>
    </section>
  );
}
