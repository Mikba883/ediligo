"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { REPORT_KEY } from "@/lib/report-key";
import type { Report } from "@/lib/report-schema";
import { euro } from "@/lib/site";

type Stored = { token: string; input: Record<string, unknown> };
type Photo = { id: string; name: string; dataUrl: string };
type Phase =
  | { at: "loading" }
  | { at: "missing" }
  | { at: "photos" }
  | { at: "working"; step: "search" | "write" }
  | { at: "done"; report: Report }
  | { at: "error"; message: string; retry: boolean };

const MAX_PHOTOS = 12;
const MAX_SIDE = 1280;

// Ridimensiona la foto nel browser: meno dati da inviare, e il modello non ha bisogno di più di così.
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Qualcosa non ha funzionato. Riprova.");
  return json as T;
}

export function ReportFlow() {
  const [stored, setStored] = useState<Stored | null>(null);
  const [phase, setPhase] = useState<Phase>({ at: "loading" });
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [notes, setNotes] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [adding, setAdding] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(REPORT_KEY);
      const parsed = raw ? (JSON.parse(raw) as Stored) : null;
      if (parsed?.token && parsed.input) {
        setStored(parsed);
        setPhase({ at: "photos" });
        return;
      }
    } catch {
      // sessionStorage non disponibile
    }
    setPhase({ at: "missing" });
  }, []);

  useEffect(() => {
    titleRef.current?.focus();
  }, [phase.at]);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setPhotoError("");
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return setPhotoError(`Puoi caricare al massimo ${MAX_PHOTOS} foto.`);
    setAdding(true);
    const added: Photo[] = [];
    let failed = 0;
    for (const file of Array.from(files).slice(0, room)) {
      try {
        added.push({ id: crypto.randomUUID(), name: file.name, dataUrl: await shrink(file) });
      } catch {
        failed++;
      }
    }
    setPhotos((p) => [...p, ...added]);
    if (failed) setPhotoError(`${failed} foto non si sono potute leggere. Usa foto JPG o PNG.`);
    else if (files.length > room) setPhotoError(`Abbiamo tenuto le prime ${MAX_PHOTOS} foto.`);
    setAdding(false);
  }

  async function run() {
    if (!stored) return;
    const input = { ...stored.input, notes };
    try {
      setPhase({ at: "working", step: "search" });
      const found = await post<{ id: string; comparables: string }>("/api/report/comparables", {
        token: stored.token,
        input,
      });
      setPhase({ at: "working", step: "write" });
      const { report } = await post<{ report: Report }>("/api/report/generate", {
        token: stored.token,
        id: found.id,
        input,
        comparables: found.comparables,
        photos: photos.map((p) => ({ mediaType: "image/jpeg", data: p.dataUrl.split(",")[1] })),
      });
      setPhase({ at: "done", report });
    } catch (e) {
      setPhase({ at: "error", message: e instanceof Error ? e.message : "Qualcosa non ha funzionato.", retry: true });
    }
  }

  return (
    <div className="flow">
      <div className="flow-top">
        <Link href="/" aria-label="Ediligo, torna alla home" className="logo">
          <Logo />
        </Link>
        <span />
        <Link href="/" className="icon-btn" aria-label="Esci">
          <Icon name="close" />
        </Link>
      </div>

      <main className="flow-body" id="contenuto">
        <div className="q report-page">
          {phase.at === "loading" && <span className="spinner" aria-label="Caricamento" />}

          {phase.at === "missing" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Prima facciamo la valutazione.
              </h1>
              <p className="sub">
                Il report con l&apos;AI parte dai dati della valutazione e dal tuo cellulare verificato. Ci vogliono 2
                minuti.
              </p>
              <div className="q-actions">
                <Link href="/valuta" className="btn btn-blue btn-lg">
                  Inizia la valutazione
                </Link>
              </div>
            </>
          )}

          {phase.at === "photos" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Carica le foto di casa tua.
              </h1>
              <p className="sub">
                Da 5 a {MAX_PHOTOS} foto: soggiorno, cucina, bagni, camere, la vista dalla finestra e, se puoi, ingresso e
                facciata del palazzo. Vanno bene quelle del telefono.
              </p>

              <div className="q-body">
                <label className={`photo-drop${adding ? " busy" : ""}`}>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = "";
                    }}
                    disabled={adding || photos.length >= MAX_PHOTOS}
                  />
                  <Icon name="spark" size={22} />
                  <strong>{adding ? "Preparo le foto…" : "Scegli le foto"}</strong>
                  <span>
                    {photos.length} di {MAX_PHOTOS}
                  </span>
                </label>
                {photoError && (
                  <p className="err" role="alert">
                    {photoError}
                  </p>
                )}

                {photos.length > 0 && (
                  <ul className="photo-grid">
                    {photos.map((p) => (
                      <li key={p.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.dataUrl} alt={p.name} />
                        <button
                          type="button"
                          className="photo-remove"
                          aria-label={`Togli ${p.name}`}
                          onClick={() => setPhotos((ps) => ps.filter((x) => x.id !== p.id))}
                        >
                          <Icon name="close" size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="field" style={{ marginTop: "1.5rem" }}>
                  <label htmlFor="r-notes">Qualcosa che le foto non mostrano? (facoltativo)</label>
                  <textarea
                    id="r-notes"
                    className="input"
                    rows={3}
                    maxLength={1000}
                    placeholder="Es. caldaia nuova nel 2023, spese condominiali 150 € al mese, portineria, doppia esposizione"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <p className="small muted" style={{ marginTop: "1rem" }}>
                  Le foto servono solo a scrivere il report: non le salviamo e non le pubblichiamo. Ci vogliono circa 2–4
                  minuti.
                </p>
              </div>

              <div className="q-actions">
                <button type="button" className="btn btn-blue btn-lg" onClick={run} disabled={adding}>
                  {photos.length ? "Scrivi il mio report" : "Continua senza foto"}
                </button>
              </div>
              {photos.length === 0 && (
                <p className="small muted" style={{ marginTop: "0.75rem" }}>
                  Senza foto la stima è meno precisa: l&apos;AI non può vedere lo stato della casa.
                </p>
              )}
            </>
          )}

          {phase.at === "working" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Sto preparando il tuo report.
              </h1>
              <p className="sub">Non chiudere la pagina: ci vogliono un paio di minuti.</p>
              <ul className="analysis q-body" aria-live="polite">
                <WorkRow done={phase.step === "write"} label="Cerco annunci simili nella tua zona" />
                <WorkRow done={false} pending={phase.step === "search"} label="Guardo le foto e scrivo il report" />
              </ul>
            </>
          )}

          {phase.at === "error" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Il report non è riuscito.
              </h1>
              <p className="sub">{phase.message}</p>
              <div className="q-actions">
                {phase.retry && (
                  <button type="button" className="btn btn-blue" onClick={() => setPhase({ at: "photos" })}>
                    Riprova
                  </button>
                )}
                <Link href="/valuta" className="btn btn-soft">
                  Rifai la valutazione
                </Link>
              </div>
            </>
          )}

          {phase.at === "done" && <ReportView report={phase.report} titleRef={titleRef} />}
        </div>
      </main>
    </div>
  );
}

function WorkRow({ done, pending, label }: { done: boolean; pending?: boolean; label: string }) {
  return (
    <li className={done ? "done" : undefined}>
      <span className="analysis-ico" aria-hidden="true">
        {done ? <Icon name="check" size={16} stroke={3} /> : pending ? <span className="dot" /> : <span className="spinner" />}
      </span>
      <span>
        <strong>{label}</strong>
      </span>
    </li>
  );
}

const reliability: Record<Report["affidabilita"], string> = {
  alta: "Affidabilità alta",
  media: "Affidabilità media",
  bassa: "Affidabilità bassa",
};

const months = (a: number, b: number) => (a === b ? `${a} mesi` : `${a}–${b} mesi`);

function ReportView({ report, titleRef }: { report: Report; titleRef: React.RefObject<HTMLHeadingElement | null> }) {
  const p = report.prezzo;
  const t = report.tempo_di_vendita;
  return (
    <>
      <h1 ref={titleRef} tabIndex={-1}>
        Il report di casa tua.
      </h1>
      <p className="sub">{report.sintesi}</p>

      <div className="result-hero">
        <div className="label">Valore stimato</div>
        <div className="result-value">
          {Math.round(p.valore_min / 1000)}–{Math.round(p.valore_max / 1000)} mila €
        </div>
        <div className="report-kpis">
          <div>
            <span>Prezzo d&apos;annuncio consigliato</span>
            <strong>{euro(p.prezzo_annuncio_consigliato)}</strong>
          </div>
          <div>
            <span>Al metro quadro</span>
            <strong>{euro(p.prezzo_al_mq)}</strong>
          </div>
          <div>
            <span>Tempo di vendita</span>
            <strong>{months(t.mesi_min, t.mesi_max)}</strong>
          </div>
        </div>
        <span className={`report-badge r-${report.affidabilita}`}>{reliability[report.affidabilita]}</span>
      </div>

      <section className="report-sec">
        <h2>Come arriviamo al prezzo</h2>
        <p>{p.ragionamento}</p>
      </section>

      <div className="report-two">
        <section className="report-sec tone-mint">
          <h2>Punti di forza</h2>
          <ul>
            {report.punti_di_forza.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
        <section className="report-sec tone-peach">
          <h2>Criticità</h2>
          <ul>
            {report.criticita.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="report-sec">
        <h2>Cosa si vede dalle foto</h2>
        <p>{report.stato_dalle_foto.commento}</p>
        {!report.stato_dalle_foto.coerente_con_dichiarato && report.stato_dalle_foto.giudizio !== "non-valutabile" && (
          <p className="notice">Dalle foto lo stato sembra diverso da quello che hai indicato: ne abbiamo tenuto conto.</p>
        )}
      </section>

      <section className="report-sec">
        <h2>Case simili in vendita in zona</h2>
        {report.confronti.length === 0 ? (
          <p>Non abbiamo trovato annunci abbastanza simili: la stima si basa soprattutto sui dati OMI e sulle foto.</p>
        ) : (
          <ul className="comp-list">
            {report.confronti.map((c, i) => (
              <li key={i}>
                <div className="comp-head">
                  <strong>{c.descrizione}</strong>
                  {c.prezzo_richiesto !== null && <span>{euro(c.prezzo_richiesto)}</span>}
                </div>
                <div className="comp-meta">
                  {c.indirizzo_o_zona}
                  {c.metri_quadri !== null && ` · ${c.metri_quadri} m²`}
                  {c.prezzo_al_mq !== null && ` · ${euro(c.prezzo_al_mq)}/m²`}
                  {c.fonte_url && /^https:\/\//.test(c.fonte_url) && (
                    <>
                      {" · "}
                      <a href={c.fonte_url} target="_blank" rel="noopener noreferrer nofollow">
                        Vedi annuncio
                      </a>
                    </>
                  )}
                </div>
                <p>{c.differenze}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="report-sec">
        <h2>Quanto ci vorrà a vendere</h2>
        <p>
          <strong>{months(t.mesi_min, t.mesi_max)}.</strong> {t.con_prezzo_consigliato}
        </p>
        <p>{t.motivazione}</p>
      </section>

      <section className="report-sec tone-sky">
        <h2>Prima di pubblicare</h2>
        <ol>
          {report.prima_di_pubblicare.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </section>

      <p className="small muted" style={{ marginTop: "1.5rem" }}>
        {report.limiti} Report scritto con l&apos;AI a partire da dati OMI dell&apos;Agenzia delle Entrate, annunci
        pubblici e le tue foto. È una stima, non una perizia.
      </p>

      <div className="next-grid">
        <Link href="/#prezzi" className="btn btn-ink">
          Guarda i pacchetti
        </Link>
        <button type="button" className="btn btn-soft" onClick={() => window.print()}>
          Stampa o salva in PDF
        </button>
      </div>
    </>
  );
}
