"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { openPremium } from "@/components/PremiumModal";
import { SemaforoCard } from "@/components/SemaforoCard";
import type {
  DocFacts,
  DocKind,
  DocKindId,
  DocStatus,
  HouseDoc,
} from "@/lib/documents";
import type { Answers } from "@/lib/consulenza";
import { semaforo } from "@/lib/semaforo";

// Documenti della casa: per ognuno carichi un PDF o una foto, l'AI lo legge ed estrae i dati,
// il semaforo li incrocia. Il file va dritto su Supabase Storage con un link firmato; poi chiediamo al server di leggerlo.

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

const pill: Record<DocStatus | "vuoto", { text: string; tone: string }> = {
  vuoto: { text: "Da caricare", tone: "todo" },
  caricamento: { text: "Caricamento…", tone: "now" },
  verifica: { text: "In lettura…", tone: "now" },
  ok: { text: "OK", tone: "ok" },
  attenzione: { text: "Da sistemare", tone: "warn" },
  illeggibile: { text: "Non leggibile", tone: "bad" },
  errore: { text: "Lettura non riuscita", tone: "bad" },
  caricato: { text: "Caricato", tone: "now" },
};

// La "i" accanto al nome: passandoci sopra (o toccandola) dice cos'è, quando serve e dove si trova.
function DocInfo({ k }: { k: DocKind }) {
  const id = `info-${k.id}`;
  return (
    <span className="doc-info">
      <button
        type="button"
        className="doc-info-btn"
        aria-label={`Cos'è: ${k.name}`}
        aria-describedby={id}
      >
        i
      </button>
      <span role="tooltip" id={id} className="doc-tip">
        <strong>Cos&apos;è</strong> {k.why}
        <strong>Quando serve</strong> {k.when}
        <strong>Dove lo trovi</strong> {k.where}
      </span>
    </span>
  );
}

type Row =
  | HouseDoc
  | { status: "caricamento" | "verifica"; kind: DocKindId; filename: string };

export function DocumentsPanel({
  propertyId,
  kinds,
  initial,
  unlocked,
  lockedHref,
  survey,
}: {
  survey?: Answers | null; // risposte al questionario: il semaforo controlla che tornino con i documenti
  propertyId: string | null;
  kinds: DocKind[];
  initial: HouseDoc[];
  unlocked: boolean;
  lockedHref?: string; // dove porta "Carica" se il piano non c'è; senza, si apre il popup Premium
}) {
  const router = useRouter();
  const [docs, setDocs] = useState<Record<string, Row>>(() =>
    Object.fromEntries(initial.map((d) => [d.kind, d])),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  const setRow = (kind: string, row: Row | null) =>
    setDocs((all) => {
      const next = { ...all };
      if (row) next[kind] = row;
      else delete next[kind];
      return next;
    });
  const setError = (kind: string, msg: string) =>
    setErrors((all) => ({ ...all, [kind]: msg }));

  async function upload(kind: DocKindId, file: File) {
    setError(kind, "");
    if (!ACCEPT.split(",").includes(file.type))
      return setError(kind, "Carica un PDF o una foto (JPG, PNG o WebP).");
    if (file.size > MAX_BYTES)
      return setError(
        kind,
        "Il file pesa più di 10 MB: prova a scansionarlo a risoluzione più bassa.",
      );
    const before = docs[kind];
    setRow(kind, { status: "caricamento", kind, filename: file.name });
    const fail = (msg: string) => {
      setRow(kind, before ?? null);
      setError(kind, msg);
    };

    const start = await fetch(`/api/casa/${propertyId}/documenti`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        filename: file.name,
        mime: file.type,
        size: file.size,
      }),
    }).catch(() => null);
    const s = (await start?.json().catch(() => null)) as {
      id?: string;
      uploadUrl?: string;
      error?: string;
    } | null;
    if (!start?.ok || !s?.id || !s.uploadUrl)
      return fail(
        s?.error ?? "Non riusciamo a caricare il file. Riprova tra poco.",
      );

    const put = await fetch(s.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type, "x-upsert": "false" },
      body: file,
    }).catch(() => null);
    if (!put?.ok)
      return fail(
        "Il caricamento si è interrotto. Controlla la connessione e riprova.",
      );

    setRow(kind, { status: "verifica", kind, filename: file.name });
    const check = await fetch(`/api/casa/${propertyId}/documenti/${s.id}`, {
      method: "POST",
    }).catch(() => null);
    const c = (await check?.json().catch(() => null)) as {
      doc?: HouseDoc;
      error?: string;
    } | null;
    if (c?.doc) setRow(kind, c.doc);
    else setRow(kind, before ?? null);
    router.refresh(); // aggiorna "X di 4 obbligatori" e i passi, che arrivano dal server
    if (!check?.ok)
      setError(
        kind,
        c?.error ?? "La verifica non è riuscita. Riprova tra poco.",
      );
  }

  async function remove(kind: DocKindId, doc: HouseDoc) {
    if (!confirm(`Cancelli ${doc.filename}?`)) return;
    const res = await fetch(`/api/casa/${propertyId}/documenti/${doc.id}`, {
      method: "DELETE",
    }).catch(() => null);
    if (res?.ok) {
      setRow(kind, null);
      router.refresh();
    } else
      setError(kind, "Non riusciamo a cancellare il file. Riprova tra poco.");
  }

  const light = useMemo(
    () => semaforo(Object.values(docs).filter((d): d is HouseDoc => "id" in d), { survey }),
    [docs, survey],
  );
  const loaded = kinds.filter((k) => docs[k.id]).length;
  const lock = () =>
    lockedHref ? window.location.assign(lockedHref) : openPremium("Per caricare i documenti passa al Supporto Completo");
  return (
    <div className="docs-stack">
      <SemaforoCard
        light={light}
        docs={Object.values(docs).map((d) => ({
          kind: d.kind,
          status: d.status,
        }))}
        kinds={kinds}
        locked={!unlocked}
      />

      <section className="phase-box docs-panel" aria-labelledby="docs-title">
        <div className="docs-head">
          <h2 id="docs-title">I tuoi documenti</h2>
          <span className="small muted">
            {kinds.filter((k) => k.required).length} obbligatori ·{" "}
            {kinds.filter((k) => !k.required).length} facoltativi
          </span>
        </div>

        <ul className="doc-rows">
          {kinds.map((k) => {
            const row = docs[k.id];
            const saved = row && "id" in row ? row : null;
            const busy =
              row?.status === "caricamento" || row?.status === "verifica";
            const st = pill[row?.status ?? "vuoto"];
            const check = saved?.check;
            return (
              <li key={k.id} className={`doc-row is-${row?.status ?? "vuoto"}`}>
                <div className="doc-main">
                  <span
                    className={`doc-ico tone-${st.tone}`}
                    aria-hidden="true"
                  >
                    <Icon
                      name={
                        row?.status === "ok"
                          ? "check"
                          : row && !busy && st.tone !== "now"
                            ? "alert"
                            : "doc"
                      }
                      size={18}
                    />
                  </span>
                  <div className="doc-text">
                    <span className="doc-title">
                      <strong>{k.name}</strong>
                      {/* Prima del caricamento: obbligatorio/facoltativo. Dopo: com'è andato (OK, da sistemare…). */}
                      {row ? (
                        <span className={`req-badge tone-${st.tone}`}>
                          {busy && <span className="doc-spin" aria-hidden="true" />}
                          {row.status === "ok" && <Icon name="check" size={11} stroke={3.5} />}
                          {st.text}
                        </span>
                      ) : (
                        <span className={`req-badge ${k.required ? "is-req" : "is-opt"}`}>
                          {k.required ? "Obbligatorio" : "Facoltativo"}
                        </span>
                      )}
                      <DocInfo k={k} />
                    </span>
                    <small>{k.why}</small>
                    {row && (
                      <span className="doc-file">
                        <Icon name="doc" size={14} />
                        {saved ? (
                          <a href={`/api/casa/${propertyId}/documenti/${saved.id}`} target="_blank" rel="noreferrer">
                            {saved.filename}
                          </a>
                        ) : (
                          <span>{row.filename}</span>
                        )}
                        {unlocked && saved && !busy && (
                          <span className="doc-file-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              title="Carica di nuovo"
                              aria-label={`Carica di nuovo ${k.name}`}
                              onClick={() => inputs.current[k.id]?.click()}
                            >
                              <Icon name="refresh" size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn is-danger"
                              title="Elimina"
                              aria-label={`Elimina ${k.name}`}
                              onClick={() => remove(k.id, saved)}
                            >
                              <Icon name="trash" size={15} />
                            </button>
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                  {!row && (
                    <button
                      type="button"
                      className="btn btn-blue btn-sm doc-upload"
                      onClick={() => (unlocked ? inputs.current[k.id]?.click() : lock())}
                    >
                      <Icon name="upload" size={16} /> Carica
                      {!unlocked && <Icon name="lock" size={14} />}
                    </button>
                  )}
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
                    {k.id === "pratiche" &&
                    (check.fatti as DocFacts["pratiche"] | undefined)?.elenco
                      .length ? (
                      <ol className="doc-pratiche">
                        {[...(check.fatti as DocFacts["pratiche"]).elenco]
                          .sort((a, b) =>
                            (a.data ?? "9999").localeCompare(b.data ?? "9999"),
                          )
                          .map((x, n) => (
                            <li key={n}>
                              <strong>{x.tipo}</strong>
                              {x.numero && ` n. ${x.numero}`}
                              {x.data &&
                                ` · ${new Date(`${x.data}T12:00:00`).toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}`}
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
                  <p className="doc-note small">
                    Salvato. La lettura con l&apos;AI non è ancora attiva: lo
                    controlliamo noi.
                  </p>
                )}

                {errors[k.id] && (
                  <p className="doc-error small" role="alert">
                    {errors[k.id]}
                  </p>
                )}

                {unlocked && propertyId && (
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
                )}
              </li>
            );
          })}
        </ul>

        <p className="small muted">
          {unlocked
            ? `PDF o foto, fino a 10 MB. Li usiamo solo per preparare la vendita della tua casa, nel rispetto della privacy: non li pubblichiamo e non li diffondiamo. Puoi cancellarli quando vuoi.${loaded ? "" : " Puoi caricarli anche in giorni diversi."}`
            : "Con il Supporto Completo carichi qui i documenti: l'AI li legge, incrocia i dati e accende il semaforo. Restano salvati e puoi aggiungerli anche in giorni diversi."}
        </p>
      </section>
    </div>
  );
}
