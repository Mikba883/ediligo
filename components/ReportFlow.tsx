"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { Stepper } from "./Stepper";
import { REPORT_KEY } from "@/lib/report-key";
import type {
  Building,
  Heating,
  Light,
  Report,
  View,
  Works,
} from "@/lib/report-schema";
import { agencyRate, euro, packages, vatRate } from "@/lib/site";
import { type ValuationInput, cityOfZone, estimate, zoneTrend } from "@/lib/valuation";

export type House = ValuationInput & {
  address: string;
  photoUrls?: string[];
  listingPrice?: number | null;
  [k: string]: unknown;
};
type Stored = { token: string; input: House; propertyId?: string | null };
type Photo = { id: string; name: string; dataUrl: string };
type Phase =
  | { at: "loading" }
  | { at: "missing" }
  | { at: "photos" }
  | { at: "working"; step: "search" | "write" }
  | { at: "done"; report: Report; house: House; date: Date }
  | { at: "error"; message: string; retry: boolean };
type More = {
  building: Building;
  light: Light;
  view: View;
  heating: Heating;
  condoFees: string;
  works: Works;
};

const MAX_PHOTOS = 12;
const MAX_SIDE = 1280;

const buildingOptions: [Building, string][] = [
  ["epoca", "D'epoca, prima del 1945"],
  ["1945-1990", "Dal 1945 al 1990"],
  ["1990-2010", "Dal 1990 al 2010"],
  ["dopo-2010", "Dopo il 2010"],
];
const lightOptions: [Light, string][] = [
  ["molto", "Molto luminosa"],
  ["normale", "Nella media"],
  ["poco", "Poco luminosa"],
];
const viewOptions: [View, string][] = [
  ["verde-cortile", "Su cortile o verde"],
  ["strada-tranquilla", "Su strada tranquilla"],
  ["strada-trafficata", "Su strada trafficata"],
];
const heatingOptions: [Heating, string][] = [
  ["autonomo", "Autonomo"],
  ["centralizzato", "Centralizzato"],
];
const worksOptions: [Works, string][] = [
  ["no", "No"],
  ["si", "Sì, già decisi"],
  ["non-so", "Non lo so"],
];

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
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(json.error ?? "Qualcosa non ha funzionato. Riprova.");
  return json as T;
}

export function ReportFlow() {
  const [stored, setStored] = useState<Stored | null>(null);
  const [phase, setPhase] = useState<Phase>({ at: "loading" });
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [listingPhotos, setListingPhotos] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [more, setMore] = useState<More>({
    building: "non-so",
    light: "non-so",
    view: "non-so",
    heating: "non-so",
    condoFees: "",
    works: "non-so",
  });
  const [photoError, setPhotoError] = useState("");
  const [adding, setAdding] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const begin = (parsed: Stored) => {
      const i = parsed.input;
      setStored(parsed);
      setListingPhotos(
        Array.isArray(i.photoUrls)
          ? i.photoUrls.filter((u) => typeof u === "string").slice(0, 8)
          : [],
      );
      setMore((m) => ({
        ...m,
        building: (i.building as Building) ?? "non-so",
        heating: (i.heating as Heating) ?? "non-so",
        condoFees: typeof i.condoFees === "number" ? String(i.condoFees) : "",
      }));
      setPhase({ at: "photos" });
    };
    // Dalla pagina "La mia casa": i dati arrivano dall'account, anche un altro giorno.
    const casa = new URLSearchParams(window.location.search).get("casa");
    if (casa) {
      fetch(`/api/casa/${encodeURIComponent(casa)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then(
          (json: {
            property: { id: string; house: House };
            reportToken: string | null;
          }) => {
            if (!json.reportToken) throw new Error();
            begin({
              token: json.reportToken,
              input: json.property.house,
              propertyId: json.property.id,
            });
          },
        )
        .catch(() => setPhase({ at: "missing" }));
      return;
    }
    try {
      const raw = sessionStorage.getItem(REPORT_KEY);
      const parsed = raw ? (JSON.parse(raw) as Stored) : null;
      if (parsed?.token && parsed.input) return begin(parsed);
    } catch {
      // sessionStorage non disponibile
    }
    setPhase({ at: "missing" });
  }, []);

  useEffect(() => {
    titleRef.current?.focus();
  }, [phase.at]);

  const totalPhotos = photos.length + listingPhotos.length;

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setPhotoError("");
    const room = MAX_PHOTOS - totalPhotos;
    if (room <= 0)
      return setPhotoError(`Puoi usare al massimo ${MAX_PHOTOS} foto.`);
    setAdding(true);
    const added: Photo[] = [];
    let failed = 0;
    for (const file of Array.from(files).slice(0, room)) {
      try {
        added.push({
          id: crypto.randomUUID(),
          name: file.name,
          dataUrl: await shrink(file),
        });
      } catch {
        failed++;
      }
    }
    setPhotos((p) => [...p, ...added]);
    if (failed)
      setPhotoError(
        `${failed} foto non si sono potute leggere. Usa foto JPG o PNG.`,
      );
    else if (files.length > room)
      setPhotoError(`Abbiamo tenuto le prime ${MAX_PHOTOS} foto.`);
    setAdding(false);
  }

  async function run() {
    if (!stored) return;
    const house: House = {
      ...stored.input,
      ...more,
      condoFees: more.condoFees ? Number(more.condoFees) : null,
      photoUrls: listingPhotos,
      notes,
    };
    try {
      setPhase({ at: "working", step: "search" });
      const found = await post<{ id: string; comparables: string }>(
        "/api/report/comparables",
        {
          token: stored.token,
          input: house,
          propertyId: stored.propertyId ?? undefined,
        },
      );
      setPhase({ at: "working", step: "write" });
      const { report } = await post<{ report: Report }>(
        "/api/report/generate",
        {
          token: stored.token,
          id: found.id,
          input: house,
          comparables: found.comparables,
          photos: photos.map((p) => ({
            mediaType: "image/jpeg",
            data: p.dataUrl.split(",")[1],
          })),
        },
      );
      setPhase({ at: "done", report, house, date: new Date() });
    } catch (e) {
      setPhase({
        at: "error",
        message: e instanceof Error ? e.message : "Qualcosa non ha funzionato.",
        retry: true,
      });
    }
  }

  return (
    <div className="flow">
      <div className="flow-top">
        <Link href="/" aria-label="Ediligo, torna alla home" className="logo">
          <Logo />
        </Link>
        {phase.at === "photos" ||
        phase.at === "working" ||
        phase.at === "done" ? (
          <Stepper
            current={phase.at === "photos" ? 0 : phase.at === "working" ? 1 : 2}
            phases={[
              { label: "Le foto", progress: phase.at === "photos" ? 0.5 : 1 },
              {
                label: "L'analisi",
                progress:
                  phase.at === "working"
                    ? phase.step === "search"
                      ? 0.35
                      : 0.75
                    : phase.at === "done"
                      ? 1
                      : 0,
              },
              { label: "Il report", progress: phase.at === "done" ? 1 : 0 },
            ]}
          />
        ) : (
          <span />
        )}
        <Link href="/" className="icon-btn" aria-label="Esci">
          <Icon name="close" />
        </Link>
      </div>

      <main className="flow-body" id="contenuto">
        <div className={`q${phase.at === "done" ? " report-doc" : ""}`}>
          {phase.at === "loading" && (
            <span className="spinner" aria-label="Caricamento" />
          )}

          {phase.at === "missing" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Prima facciamo la valutazione.
              </h1>
              <p className="sub">
                Il report con l&apos;AI parte dai dati della valutazione e dal
                tuo cellulare verificato. Ci vogliono 2 minuti.
              </p>
              <div className="q-actions">
                <Link href="/valuta" className="btn btn-blue btn-lg">
                  Inizia la valutazione
                </Link>
                <Link href="/casa" className="btn btn-soft btn-lg">
                  Ho già un account
                </Link>
              </div>
            </>
          )}

          {phase.at === "photos" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                {listingPhotos.length
                  ? "Le foto ci sono già."
                  : "Carica le foto di casa tua."}
              </h1>
              <p className="sub">
                {listingPhotos.length
                  ? `Abbiamo preso ${listingPhotos.length} foto dal tuo annuncio. Togli quelle che non servono e aggiungine altre, se vuoi: bagni e cucina contano molto.`
                  : `Da 5 a ${MAX_PHOTOS} foto: soggiorno, cucina, bagni, camere, la vista dalla finestra e, se puoi, ingresso e facciata del palazzo. Vanno bene quelle del telefono.`}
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
                    disabled={adding || totalPhotos >= MAX_PHOTOS}
                  />
                  <Icon name="spark" size={22} />
                  <strong>
                    {adding
                      ? "Preparo le foto…"
                      : totalPhotos
                        ? "Aggiungi altre foto"
                        : "Scegli le foto"}
                  </strong>
                  <span>
                    {totalPhotos} di {MAX_PHOTOS}
                  </span>
                </label>
                {photoError && (
                  <p className="err" role="alert">
                    {photoError}
                  </p>
                )}

                {totalPhotos > 0 && (
                  <ul className="photo-grid">
                    {listingPhotos.map((url, i) => (
                      <li key={url}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Foto ${i + 1} dell'annuncio`}
                          referrerPolicy="no-referrer"
                        />
                        <span className="photo-src">Annuncio</span>
                        <button
                          type="button"
                          className="photo-remove"
                          aria-label={`Togli la foto ${i + 1} dell'annuncio`}
                          onClick={() =>
                            setListingPhotos((ps) =>
                              ps.filter((x) => x !== url),
                            )
                          }
                        >
                          <Icon name="close" size={14} />
                        </button>
                      </li>
                    ))}
                    {photos.map((p) => (
                      <li key={p.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.dataUrl} alt={p.name} />
                        <button
                          type="button"
                          className="photo-remove"
                          aria-label={`Togli ${p.name}`}
                          onClick={() =>
                            setPhotos((ps) => ps.filter((x) => x.id !== p.id))
                          }
                        >
                          <Icon name="close" size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <details className="more-box">
                  <summary>
                    <span>
                      <strong>Altri dettagli</strong>
                      <span>
                        Facoltativi, un click ciascuno. Rendono più precisi i
                        confronti.
                      </span>
                    </span>
                    <Icon name="arrow" size={18} />
                  </summary>
                  <div className="more-grid">
                    <ChipGroup
                      label="Il palazzo"
                      options={buildingOptions}
                      value={more.building}
                      onChange={(v) => setMore({ ...more, building: v })}
                    />
                    <ChipGroup
                      label="La luce"
                      options={lightOptions}
                      value={more.light}
                      onChange={(v) => setMore({ ...more, light: v })}
                    />
                    <ChipGroup
                      label="L'affaccio"
                      options={viewOptions}
                      value={more.view}
                      onChange={(v) => setMore({ ...more, view: v })}
                    />
                    <ChipGroup
                      label="Riscaldamento"
                      options={heatingOptions}
                      value={more.heating}
                      onChange={(v) => setMore({ ...more, heating: v })}
                    />
                    <ChipGroup
                      label="Lavori condominiali in arrivo?"
                      options={worksOptions}
                      value={more.works}
                      onChange={(v) => setMore({ ...more, works: v })}
                    />
                    <div className="field">
                      <label htmlFor="r-fees">Spese condominiali al mese</label>
                      <div className="review-inline">
                        <input
                          id="r-fees"
                          className="input review-num"
                          inputMode="numeric"
                          placeholder="150"
                          value={more.condoFees}
                          onChange={(e) =>
                            setMore({
                              ...more,
                              condoFees: e.target.value
                                .replace(/\D/g, "")
                                .slice(0, 4),
                            })
                          }
                        />
                        <span className="unit-sm">€</span>
                      </div>
                    </div>
                  </div>
                </details>

                <div className="field" style={{ marginTop: "1.25rem" }}>
                  <label htmlFor="r-notes">
                    Qualcosa che le foto non mostrano? (facoltativo)
                  </label>
                  <textarea
                    id="r-notes"
                    className="input"
                    rows={3}
                    maxLength={1000}
                    placeholder="Es. caldaia nuova nel 2023, portineria, cantina appena ristrutturata"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <p className="small muted" style={{ marginTop: "1rem" }}>
                  Le foto servono solo a scrivere il report: non le salviamo e
                  non le pubblichiamo. Ci vogliono circa 2–4 minuti.
                </p>
              </div>

              <div className="q-actions">
                <button
                  type="button"
                  className="btn btn-blue btn-lg"
                  onClick={run}
                  disabled={adding}
                >
                  {totalPhotos ? "Scrivi il mio report" : "Continua senza foto"}
                </button>
              </div>
              {totalPhotos === 0 && (
                <p className="small muted" style={{ marginTop: "0.75rem" }}>
                  Senza foto la stima è meno precisa: l&apos;AI non può vedere
                  lo stato della casa.
                </p>
              )}
            </>
          )}

          {phase.at === "working" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Sto preparando il tuo report.
              </h1>
              <p className="sub">
                Non chiudere la pagina: ci vogliono un paio di minuti.
              </p>
              <ul className="analysis q-body" aria-live="polite">
                <WorkRow
                  done={phase.step === "write"}
                  label="Cerco case simili in vendita nella tua zona"
                />
                <WorkRow
                  done={phase.step === "write"}
                  label="Raccolgo tempi di vendita e prezzi del quartiere"
                />
                <WorkRow
                  done={false}
                  pending={phase.step === "search"}
                  label="Guardo le foto, faccio i confronti e scrivo il report"
                />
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
                  <button
                    type="button"
                    className="btn btn-blue"
                    onClick={() => setPhase({ at: "photos" })}
                  >
                    Riprova
                  </button>
                )}
                <Link href="/valuta" className="btn btn-soft">
                  Rifai la valutazione
                </Link>
              </div>
            </>
          )}

          {phase.at === "done" && (
            <ReportView
              report={phase.report}
              house={phase.house}
              date={phase.date}
              titleRef={titleRef}
            />
          )}
        </div>
      </main>
    </div>
  );
}

function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: [T, string][];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="field">
      <span className="q-label-sm">{label}</span>
      <div className="chips chips-sm" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            className="chip"
            onClick={() => onChange(value === v ? ("non-so" as T) : v)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function WorkRow({
  done,
  pending,
  label,
}: {
  done: boolean;
  pending?: boolean;
  label: string;
}) {
  return (
    <li className={done ? "done" : undefined}>
      <span className="analysis-ico" aria-hidden="true">
        {done ? (
          <Icon name="check" size={16} stroke={3} />
        ) : pending ? (
          <span className="dot" />
        ) : (
          <span className="spinner" />
        )}
      </span>
      <span>
        <strong>{label}</strong>
      </span>
    </li>
  );
}

/* ---------- Il report ---------- */

const reliability: Record<Report["affidabilita"], string> = {
  alta: "Affidabilità alta",
  media: "Affidabilità media",
  bassa: "Affidabilità bassa",
};
const compType: Record<Report["confronti"][number]["tipo"], string> = {
  in_vendita: "In vendita",
  ribassato: "Prezzo ribassato",
  venduto: "Venduto",
};
const demandText: Record<Report["mercato_zona"]["domanda"], string> = {
  alta: "Domanda alta",
  media: "Domanda nella media",
  bassa: "Domanda bassa",
  non_disponibile: "Domanda: dato non disponibile",
};

const months = (a: number, b: number) =>
  a === b ? `${fmt(a)} mesi` : `${fmt(a)}–${fmt(b)} mesi`;
const fmt = (n: number) =>
  n.toLocaleString("it-IT", { maximumFractionDigits: 1 });
const k = (n: number) =>
  `${Math.round(n / 1000).toLocaleString("it-IT")} mila €`;
const pct = (n: number) =>
  `${n > 0 ? "+" : n < 0 ? "−" : ""}${fmt(Math.abs(n))}%`;
const safeUrl = (u: string | null) => (u && /^https:\/\//.test(u) ? u : null);

const scoreName: Record<
  NonNullable<Report["pagella"]>[number]["voce"],
  string
> = {
  posizione: "Posizione",
  stato: "Stato della casa",
  luminosita: "Luce",
  piano_e_ascensore: "Piano e ascensore",
  spazi_esterni: "Spazi esterni",
  efficienza_energetica: "Efficienza energetica",
  servizi_e_trasporti: "Servizi e trasporti",
  condominio: "Condominio",
};
const scenarioName: Record<
  NonNullable<Report["scenari"]>[number]["nome"],
  { title: string; tone: string }
> = {
  veloce: { title: "Vendere in fretta", tone: "tone-peach" },
  mercato: { title: "Prezzo di mercato", tone: "tone-mint" },
  ambizioso: { title: "Puntare in alto", tone: "tone-lilac" },
};
const priorityText = {
  alta: "Subito",
  media: "Prima delle visite",
  bassa: "Prima del rogito",
} as const;

const TOC = [
  ["pagella", "Pagella"],
  ["prezzo", "Prezzo"],
  ["scenari", "Scenari"],
  ["confronti", "Confronti"],
  ["mercato", "Mercato"],
  ["quartiere", "Quartiere"],
  ["tasca", "In tasca"],
  ["strategia", "Strategia"],
  ["interventi", "Cosa conviene"],
  ["annuncio", "Annuncio"],
  ["documenti", "Documenti"],
] as const;

export function ReportView({
  report,
  house,
  date,
  titleRef,
}: {
  report: Report;
  house: House;
  date: Date;
  titleRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const p = report.prezzo;
  const t = report.tempo_di_vendita;
  const m = report.mercato_zona;
  const s = report.strategia;
  const base = useMemo(() => estimate(house), [house]);
  const area = base?.area.total ?? house.sqm;
  const box = base?.boxValue ?? 0;

  return (
    <article className="report">
      <div className="print-cover" aria-hidden="true">
        <Logo />
        <span>
          Report di valutazione ·{" "}
          {date.toLocaleDateString("it-IT", {
            timeZone: "Europe/Rome",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </span>
      </div>
      <header className="report-head">
        <div className="report-top-actions">
          <DownloadPdf address={house.address} className="btn btn-soft" />
        </div>
        <h1 ref={titleRef} tabIndex={-1}>
          Il report di casa tua.
        </h1>
        <p className="report-where">
          {house.address.toLowerCase().includes(cityOfZone(house.zoneId).toLowerCase())
            ? house.address
            : `${house.address}, ${cityOfZone(house.zoneId)}`}
          . {area} m² commerciali. Preparato il{" "}
          {date.toLocaleDateString("it-IT", {
            timeZone: "Europe/Rome",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
          .
        </p>
        <p className="sub">{report.sintesi}</p>
        <nav className="report-toc" aria-label="Sezioni del report">
          {TOC.filter(([id]) =>
            id === "pagella"
              ? report.pagella?.length
              : id === "scenari"
                ? report.scenari?.length
                : id === "quartiere"
                  ? report.quartiere
                  : id === "interventi"
                    ? report.interventi?.length
                    : id === "annuncio"
                      ? report.annuncio
                      : id === "documenti"
                        ? report.documenti?.length
                        : true,
          ).map(([id, label]) => (
            <a key={id} href={`#r-${id}`}>
              {label}
            </a>
          ))}
        </nav>
      </header>

      <section className="report-hero" aria-label="Valore stimato">
        <div className="report-hero-main">
          <span className="report-hero-label">Valore di mercato</span>
          <strong className="result-value">
            {Math.round(p.valore_min / 1000)}–{Math.round(p.valore_max / 1000)}{" "}
            mila €
          </strong>
          <span className={`report-badge r-${report.affidabilita}`}>
            {reliability[report.affidabilita]}, margine ±
            {fmt(p.margine_errore_pct)}%
          </span>
        </div>
        <dl className="report-kpis">
          <div>
            <dt>
              <Icon name="tag" size={15} />
              Prezzo d&apos;annuncio
            </dt>
            <dd>{euro(p.prezzo_annuncio_consigliato)}</dd>
          </div>
          <div>
            <dt>
              <Icon name="area" size={15} />
              Al m² commerciale
            </dt>
            <dd>{euro(p.prezzo_al_mq)}</dd>
          </div>
          <div>
            <dt>
              <Icon name="clock" size={15} />
              Tempo di vendita
            </dt>
            <dd>{months(t.mesi_min, t.mesi_max)}</dd>
          </div>
          <div>
            <dt>
              <Icon name="shield" size={15} />
              Non scendere sotto
            </dt>
            <dd>{euro(s.prezzo_minimo_trattativa)}</dd>
          </div>
        </dl>
      </section>

      {report.pagella?.length ? (
        <Section
          icon="star"
          tone="butter"
          id="pagella"
          title="La pagella di casa tua"
          lead="Voti da 1 a 10 rispetto alle case in vendita nella tua zona. 6 è la media."
        >
          <ul className="scores">
            {report.pagella.map((v) => {
              const vote = Math.max(1, Math.min(10, Math.round(v.voto)));
              return (
                <li key={v.voce}>
                  <div className="score-head">
                    <strong>{scoreName[v.voce]}</strong>
                    <span className="score-num">{vote}/10</span>
                  </div>
                  <div
                    className="score-bar"
                    role="img"
                    aria-label={`${scoreName[v.voce]}: ${vote} su 10`}
                  >
                    <i style={{ width: `${vote * 10}%` }} />
                    <b
                      className="score-avg"
                      style={{ left: "60%" }}
                      title="Media della zona"
                    />
                  </div>
                  <p>{v.commento}</p>
                </li>
              );
            })}
          </ul>
          <p className="small muted">
            La tacca grigia sulla barra è la media della zona.
          </p>
        </Section>
      ) : null}

      <Section
        icon="scale"
        tone="sky"
        id="prezzo"
        title="Come arriviamo al prezzo"
      >
        {base && (
          <PriceRuler
            report={report}
            base={base}
            area={area}
            box={box}
            listingPrice={
              typeof house.listingPrice === "number" ? house.listingPrice : null
            }
          />
        )}
        <p className="report-text">{p.ragionamento}</p>
        {base && (
          <table className="area-table">
            <caption>Superficie commerciale</caption>
            <tbody>
              {base.area.rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  <td>{r.sqm} m²</td>
                  <td>
                    {r.weight < 1 ? `al ${Math.round(r.weight * 100)}%` : ""}
                  </td>
                </tr>
              ))}
              <tr className="total">
                <th scope="row">Totale</th>
                <td>{area} m²</td>
                <td />
              </tr>
              {box > 0 && (
                <tr>
                  <th scope="row">Box compreso, valutato a parte</th>
                  <td>{euro(box)}</td>
                  <td />
                </tr>
              )}
            </tbody>
          </table>
        )}
      </Section>

      {report.scenari?.length ? (
        <Section
          icon="target"
          tone="lilac"
          id="scenari"
          title="Tre prezzi, tre strade"
          lead="Lo stesso appartamento si può vendere in modi diversi. Scegli in base a quanto hai fretta."
        >
          <div className="scenarios">
            {report.scenari.map((sc) => (
              <div
                key={sc.nome}
                className={`scenario ${scenarioName[sc.nome].tone} ${sc.nome === "mercato" ? "is-main" : ""}`}
              >
                <span className="scenario-name">
                  {scenarioName[sc.nome].title}
                  {sc.nome === "mercato" && <em>Consigliato</em>}
                </span>
                <dl>
                  <div>
                    <dt>Pubblica a</dt>
                    <dd>{euro(sc.prezzo_annuncio)}</dd>
                  </div>
                  <div>
                    <dt>Vendi a circa</dt>
                    <dd>{euro(sc.prezzo_atteso)}</dd>
                  </div>
                  <div>
                    <dt>In</dt>
                    <dd>{months(sc.mesi_min, sc.mesi_max)}</dd>
                  </div>
                </dl>
                <p>{sc.quando_sceglierlo}</p>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      <div className="report-two">
        <section className="report-card tone-mint">
          <h2 className="card-head">
            <span className="sec-ico sm t-mint">
              <Icon name="up" size={16} />
            </span>
            Punti di forza
          </h2>
          <ul>
            {report.punti_di_forza.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
        <section className="report-card tone-peach">
          <h2 className="card-head">
            <span className="sec-ico sm t-peach">
              <Icon name="alert" size={16} />
            </span>
            Criticità
          </h2>
          <ul>
            {report.criticita.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      </div>

      <Section icon="camera" tone="peach" title="Cosa si vede dalle foto">
        <p className="report-text">{report.stato_dalle_foto.commento}</p>
        {!report.stato_dalle_foto.coerente_con_dichiarato &&
          report.stato_dalle_foto.giudizio !== "non-valutabile" && (
            <p className="notice">
              Dalle foto lo stato sembra diverso da quello che hai indicato: ne
              abbiamo tenuto conto.
            </p>
          )}
      </Section>

      <Section
        icon="list"
        tone="sky"
        id="confronti"
        title="Le case a confronto"
        lead="Prezzo al m² di ogni annuncio, corretto per renderlo paragonabile a casa tua e tolto lo sconto di trattativa."
      >
        {report.confronti.length === 0 ? (
          <p className="report-text">
            Non abbiamo trovato annunci abbastanza simili: la stima si basa
            soprattutto sui dati OMI e sulle foto.
          </p>
        ) : (
          <ol className="comps">
            {report.confronti.map((c, i) => {
              const url = safeUrl(c.fonte_url);
              return (
                <li key={i} className={`comp sim-${c.somiglianza}`}>
                  <div className="comp-main">
                    <div className="comp-title">
                      <strong>{c.descrizione}</strong>
                      <span className={`comp-type t-${c.tipo}`}>
                        {compType[c.tipo]}
                      </span>
                    </div>
                    <p className="comp-meta">
                      {c.indirizzo_o_zona}
                      {c.metri_quadri !== null && `, ${c.metri_quadri} m²`}
                      {c.prezzo !== null && `, ${euro(c.prezzo)}`}
                      {c.prezzo_al_mq !== null &&
                        ` (${euro(c.prezzo_al_mq)} al m²)`}
                      {url && (
                        <>
                          {". "}
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                          >
                            Vedi l&apos;annuncio
                          </a>
                        </>
                      )}
                    </p>
                    {c.correzioni.length > 0 && (
                      <ul className="comp-adj" aria-label="Correzioni">
                        {c.correzioni.map((a) => (
                          <li
                            key={a.fattore}
                            className={a.percentuale >= 0 ? "up" : "down"}
                          >
                            {a.fattore} {pct(a.percentuale)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="comp-value">
                    <span>Corretto</span>
                    <strong>
                      {c.prezzo_al_mq_corretto !== null
                        ? euro(c.prezzo_al_mq_corretto)
                        : "n.d."}
                    </strong>
                    <span>al m², somiglianza {c.somiglianza}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Section>

      <Section
        icon="chart"
        tone="mint"
        id="mercato"
        title="Il mercato nel tuo quartiere"
      >
        {base?.zone.history && base.zone.history.length > 3 && (
          <OmiTrend history={base.zone.history} zoneName={base.zone.id} />
        )}
        {base && <TrendChips zone={base.zone} />}
        <dl className="market">
          <div>
            <dt>
              <span className="kpi-ico">
                <Icon name="tag" size={16} />
              </span>
              Prezzo medio richiesto
            </dt>
            <dd>
              {m.prezzo_medio_mq_zona !== null
                ? `${euro(m.prezzo_medio_mq_zona)}/m²`
                : "n.d."}
            </dd>
          </div>
          <div>
            <dt>
              <span className="kpi-ico">
                <Icon name="clock" size={16} />
              </span>
              Tempo medio di vendita
            </dt>
            <dd>
              {m.tempo_medio_vendita_mesi !== null
                ? `${fmt(m.tempo_medio_vendita_mesi)} mesi`
                : "n.d."}
            </dd>
          </div>
          <div>
            <dt>
              <span className="kpi-ico">
                <Icon name="percent" size={16} />
              </span>
              Sconto medio in trattativa
            </dt>
            <dd>
              {m.sconto_medio_trattativa_pct !== null
                ? `${fmt(m.sconto_medio_trattativa_pct)}%`
                : "n.d."}
            </dd>
          </div>
          <div>
            <dt>
              <span className="kpi-ico">
                <Icon name="home" size={16} />
              </span>
              Case simili in vendita
            </dt>
            <dd>
              {m.annunci_simili_in_vendita !== null
                ? `circa ${m.annunci_simili_in_vendita}`
                : "n.d."}
            </dd>
          </div>
        </dl>
        <p className="report-text">
          <span className={`demand d-${m.domanda}`}>
            {demandText[m.domanda]}
          </span>{" "}
          {m.andamento} {m.commento}
        </p>
        <p className="report-text">
          <strong>Casa tua: {months(t.mesi_min, t.mesi_max)}.</strong>{" "}
          {t.motivazione}
        </p>
        {m.fonti.length > 0 && (
          <p className="report-sources">
            Fonti:{" "}
            {m.fonti.map((f, i) => {
              const url = safeUrl(f.url);
              return (
                <span key={f.nome + i}>
                  {i > 0 && ", "}
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                    >
                      {f.nome}
                    </a>
                  ) : (
                    f.nome
                  )}
                </span>
              );
            })}
            .
          </p>
        )}
      </Section>

      {report.quartiere && (
        <Section icon="map" tone="lilac" id="quartiere" title="Il quartiere">
          <p className="report-text">{report.quartiere.ritratto}</p>
          <div className="report-two">
            {report.quartiere.trasporti.length > 0 && (
              <section className="report-card tone-sky">
                <h3>Come ti muovi</h3>
                <ul>
                  {report.quartiere.trasporti.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </section>
            )}
            {report.quartiere.servizi.length > 0 && (
              <section className="report-card tone-butter">
                <h3>Cosa c&apos;è vicino</h3>
                <ul>
                  {report.quartiere.servizi.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <p className="report-text">
            <strong>Chi compra qui.</strong> {report.quartiere.compratore_tipo}
          </p>
          {report.quartiere.novita && (
            <p
              className="notice"
              style={{ background: "var(--mint)", color: "var(--mint-ink)" }}
            >
              <strong>Cosa sta cambiando.</strong> {report.quartiere.novita}
            </p>
          )}
        </Section>
      )}

      <InPocket
        price={
          report.scenari?.find((x) => x.nome === "mercato")?.prezzo_atteso ??
          Math.round((p.valore_min + p.valore_max) / 2)
        }
      />

      <Section
        icon="key"
        tone="butter"
        id="strategia"
        title="La strategia di vendita"
      >
        <div className="strategy-prices">
          <div>
            <span>Pubblica a</span>
            <strong>{euro(p.prezzo_annuncio_consigliato)}</strong>
          </div>
          <div>
            <span>Accetta offerte da</span>
            <strong>{euro(s.prezzo_minimo_trattativa)}</strong>
          </div>
        </div>
        <ol className="timeline">
          {s.piano.map((x) => (
            <li key={x.quando}>
              <strong>{x.quando}</strong>
              <p>{x.cosa_fare}</p>
            </li>
          ))}
        </ol>
        {s.obiezioni.length > 0 && (
          <>
            <h3 className="report-h3">Cosa ti diranno i compratori</h3>
            <div className="objections">
              {s.obiezioni.map((o) => (
                <details key={o.obiezione}>
                  <summary>«{o.obiezione}»</summary>
                  <p>{o.risposta}</p>
                </details>
              ))}
            </div>
          </>
        )}
      </Section>

      <Section icon="check" tone="mint" title="Prima di pubblicare">
        <ul className="checklist">
          {report.prima_di_pubblicare.map((x) => (
            <li key={x}>
              <span className="tick" aria-hidden="true">
                <Icon name="check" size={13} stroke={3} />
              </span>
              {x}
            </li>
          ))}
        </ul>
      </Section>

      {report.interventi?.length ? (
        <Section
          icon="tool"
          tone="peach"
          id="interventi"
          title="Cosa conviene fare prima di vendere"
          lead={`Costi indicativi a ${cityOfZone(house.zoneId)} e quanto può salire il prezzo. Non tutto conviene.`}
        >
          <ul className="works">
            {report.interventi.map((w) => (
              <li key={w.intervento} className={w.conviene ? "yes" : "no"}>
                <div className="works-head">
                  <strong>{w.intervento}</strong>
                  <span
                    className={`state-pill ${w.conviene ? "ok" : "locked"}`}
                  >
                    {w.conviene ? "Conviene" : "Non conviene"}
                  </span>
                </div>
                <p className="works-nums">
                  Costo {euro(w.costo_min)}–{euro(w.costo_max)} · valore{" "}
                  {pct(w.aumento_valore_pct)}
                </p>
                <p>{w.commento}</p>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {report.annuncio && (
        <Section
          icon="megaphone"
          tone="rose"
          id="annuncio"
          title="La bozza del tuo annuncio"
          lead="L'inizio dell'annuncio, scritto sui punti forti veri di casa tua."
        >
          <div className="ad-draft">
            <strong>{report.annuncio.titolo}</strong>
            <p>{report.annuncio.apertura}</p>
            <p className="ad-more" aria-hidden="true">
              Descrizione completa, stanza per stanza, con le foto sistemate…
            </p>
          </div>
          {report.annuncio.parole_chiave.length > 0 && (
            <p className="small">
              Parole da usare: {report.annuncio.parole_chiave.join(" · ")}
            </p>
          )}
          <p className="small muted">
            Annuncio completo per Immobiliare.it, Idealista e Casa.it e foto
            migliorate: nel piano {packages.find((x) => x.id === "base")!.name}.
          </p>
        </Section>
      )}

      {report.documenti?.length ? (
        <Section
          icon="doc"
          tone="sky"
          id="documenti"
          title="I documenti da preparare"
        >
          <ul className="checklist docs-list">
            {report.documenti.map((x) => (
              <li key={x.documento}>
                <span className="tick" aria-hidden="true">
                  <Icon name="doc" size={13} stroke={2.5} />
                </span>
                <span>
                  <strong>{x.documento}</strong>{" "}
                  <span className={`prio p-${x.priorita}`}>
                    {priorityText[x.priorita]}
                  </span>
                  <br />
                  <small>{x.perche}</small>
                </span>
              </li>
            ))}
          </ul>
          <p className="small muted">
            Nel piano {packages.find((x) => x.id === "base")!.name} carichi i
            documenti e l&apos;AI ti dice cosa manca.
          </p>
        </Section>
      ) : null}

      {report.affitto && (
        <Section icon="home" tone="mint" title="E se la affittassi?">
          <p className="report-text">
            <strong>
              {euro(report.affitto.mensile_min)}–
              {euro(report.affitto.mensile_max)} al mese
            </strong>{" "}
            a canone libero, indicativo. {report.affitto.commento}
          </p>
        </Section>
      )}

      <footer className="report-foot">
        <p>
          {report.limiti} Report scritto con l&apos;AI a partire da quotazioni
          OMI dell&apos;Agenzia delle Entrate, annunci pubblici e le tue foto. È
          una stima, non una perizia.
        </p>
      </footer>

      <div className="next-grid report-actions">
        <DownloadPdf address={house.address} className="btn btn-ink" />
        <Link href="/casa" className="btn btn-soft">
          Vai a La mia casa
        </Link>
        <Link href="/casa/piani" className="btn btn-soft">
          Guarda i piani
        </Link>
      </div>
    </article>
  );
}

type Tone = "mint" | "lilac" | "peach" | "sky" | "butter" | "rose";

function Section({
  id,
  title,
  lead,
  icon,
  tone = "sky",
  children,
}: {
  id?: string;
  title: string;
  lead?: string;
  icon?: string;
  tone?: Tone;
  children: React.ReactNode;
}) {
  return (
    <section className="report-sec" id={id ? `r-${id}` : undefined}>
      <div className="sec-head">
        {icon && (
          <span className={`sec-ico t-${tone}`}>
            <Icon name={icon} size={20} />
          </span>
        )}
        <h2>{title}</h2>
      </div>
      {lead && <p className="report-lead">{lead}</p>}
      {children}
    </section>
  );
}

// Righello dei prezzi al m²: forchetta OMI, annunci simili corretti, valore di casa tua e prezzo d'annuncio.
function PriceRuler({
  report,
  base,
  area,
  box,
  listingPrice,
}: {
  report: Report;
  base: NonNullable<ReturnType<typeof estimate>>;
  area: number;
  box: number;
  listingPrice: number | null;
}) {
  const p = report.prezzo;
  const perSqm = (total: number) => Math.max(0, (total - box) / area);
  const ours = [perSqm(p.valore_min), perSqm(p.valore_max)];
  const ad = perSqm(p.prezzo_annuncio_consigliato);
  const current = listingPrice ? perSqm(listingPrice) : null;
  const zone = base.zone;
  const omiN = [zone.min, zone.max];
  const omiO = [zone.ottimoMin ?? zone.max, zone.ottimoMax ?? zone.max * 1.15];
  const comps = report.confronti
    .map((c) => ({ v: c.prezzo_al_mq_corretto ?? c.prezzo_al_mq, c }))
    .filter(
      (x): x is { v: number; c: Report["confronti"][number] } =>
        typeof x.v === "number" && x.v > 0,
    );

  const all = [
    ...ours,
    ad,
    ...omiN,
    ...omiO,
    ...comps.map((x) => x.v),
    ...(current ? [current] : []),
  ];
  const step =
    Math.max(...all) - Math.min(...all) > 6000
      ? 2000
      : Math.max(...all) - Math.min(...all) > 2500
        ? 1000
        : 500;
  const lo = Math.floor((Math.min(...all) * 0.96) / step) * step;
  const hi = Math.ceil((Math.max(...all) * 1.03) / step) * step;
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const w = (a: number, b: number) => `${((b - a) / (hi - lo)) * 100}%`;
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);

  const summary = `Prezzi al metro quadro. Casa tua: da ${euro(ours[0])} a ${euro(ours[1])}, annuncio consigliato ${euro(ad)}. Quotazioni OMI della zona: da ${euro(omiN[0])} a ${euro(omiO[1])}. ${comps.length} annunci simili, corretti, da ${comps.length ? euro(Math.min(...comps.map((c) => c.v))) : "n.d."} a ${comps.length ? euro(Math.max(...comps.map((c) => c.v))) : "n.d."}.`;

  return (
    <figure className="ruler">
      <div className="ruler-plot" role="img" aria-label={summary}>
        <div className="ruler-lane">
          <span className="ruler-name">Quotazioni OMI</span>
          <div className="ruler-track">
            <i
              className="band omi"
              style={{ left: x(omiN[0]), width: w(omiN[0], omiN[1]) }}
              title={`OMI stato normale: ${euro(omiN[0])}–${euro(omiN[1])}`}
            />
            <i
              className="band omi-top"
              style={{
                left: x(omiO[0]),
                width: w(omiO[0], Math.max(omiO[0], omiO[1])),
              }}
              title={`OMI stato ottimo: ${euro(omiO[0])}–${euro(omiO[1])}`}
            />
          </div>
        </div>
        <div className="ruler-lane">
          <span className="ruler-name">Annunci simili</span>
          <div className="ruler-track">
            {comps.map(({ v, c }, i) => (
              <i
                key={i}
                className={`dot t-${c.tipo} s-${c.somiglianza}`}
                style={{ left: x(v) }}
                title={`${c.descrizione}: ${euro(v)} al m² corretto`}
              />
            ))}
          </div>
        </div>
        <div className="ruler-lane ours">
          <span className="ruler-name">Casa tua</span>
          <div className="ruler-track">
            <i
              className="band value"
              style={{ left: x(ours[0]), width: w(ours[0], ours[1]) }}
            />
            <i className="pin ad" style={{ left: x(ad) }}>
              <b>Annuncio</b>
            </i>
            {current && (
              <i className="pin now" style={{ left: x(current) }}>
                <b>Oggi</b>
              </i>
            )}
          </div>
        </div>
        <div className="ruler-axis" aria-hidden="true">
          <span className="ruler-name" />
          <div className="ruler-track">
            {ticks.map((v) => (
              <span key={v} style={{ left: x(v) }}>
                {(v / 1000).toLocaleString("it-IT")}k
              </span>
            ))}
          </div>
        </div>
      </div>
      <figcaption>
        Euro al m² commerciale{box > 0 ? ", box escluso" : ""}. In verde il
        valore di casa tua, la tacca blu è il prezzo d&apos;annuncio consigliato
        {current ? ", quella grigia il prezzo del tuo annuncio di oggi" : ""}.
        Pallini: grigi in vendita, arancioni ribassati, verdi venduti; più
        chiari se meno simili. Valore totale: {k(p.valore_min)}–
        {k(p.valore_max)}.
      </figcaption>
    </figure>
  );
}

// Quanto resta al venditore: con un'agenzia (3% + IVA) e con Ediligo (prezzo fisso del piano).
function InPocket({ price }: { price: number }) {
  const agency = Math.round((price * agencyRate * (1 + vatRate)) / 100) * 100;
  const base = packages.find((x) => x.id === "base")!;
  const full = packages.find((x) => x.id === "completo")!;
  const rows = [
    {
      name: "Con un'agenzia",
      cost: agency,
      note: `provvigione ${Math.round(agencyRate * 100)}% + IVA`,
    },
    { name: `Ediligo ${base.name}`, cost: base.price, note: "prezzo fisso" },
    {
      name: `Ediligo ${full.name}`,
      cost: full.price,
      note: "prezzo fisso, con i professionisti",
    },
  ];
  return (
    <section className="report-sec" id="r-tasca">
      <div className="sec-head">
        <span className="sec-ico t-mint">
          <Icon name="euro" size={20} />
        </span>
        <h2>Quanto ti resta in tasca</h2>
      </div>
      <p className="report-lead">
        Su una vendita a {euro(price)}, il prezzo probabile dopo la trattativa.
      </p>
      <table className="pocket">
        <thead>
          <tr>
            <th scope="col">Come vendi</th>
            <th scope="col">Costo</th>
            <th scope="col">Ti resta</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.name} className={i > 0 ? "ours" : undefined}>
              <th scope="row">
                {r.name}
                <small>{r.note}</small>
              </th>
              <td>{euro(r.cost)}</td>
              <td>
                <strong>{euro(price - r.cost)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pocket-save">
        Con Ediligo risparmi da <strong>{euro(agency - full.price)}</strong> a{" "}
        <strong>{euro(agency - base.price)}</strong>.
      </p>
      <p className="small muted">
        Esclusi in tutti i casi notaio (lo paga chi compra), tasse ed eventuale
        estinzione del mutuo.
      </p>
    </section>
  );
}

// Andamento dei prezzi OMI della zona: una linea sola, centro della forchetta per semestre.
function OmiTrend({
  history,
  zoneName,
}: {
  history: { p: string; mid: number }[];
  zoneName: string;
}) {
  const h = history.slice(-20);
  const W = 640;
  const H = 160;
  const pad = { l: 8, r: 8, t: 30, b: 24 };
  const min = Math.min(...h.map((x) => x.mid));
  const max = Math.max(...h.map((x) => x.mid));
  const span = Math.max(1, max - min);
  const X = (i: number) => pad.l + (i / (h.length - 1)) * (W - pad.l - pad.r);
  const Y = (v: number) => pad.t + (1 - (v - min) / span) * (H - pad.t - pad.b);
  const first = h[0];
  const last = h[h.length - 1];
  const change = Math.round(((last.mid - first.mid) / first.mid) * 100);
  const d = h
    .map((x, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(x.mid).toFixed(1)}`)
    .join(" ");
  return (
    <figure className="omi-trend">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Prezzi OMI della zona ${zoneName} dal ${first.p} al ${last.p}: da ${euro(first.mid)} a ${euro(last.mid)} al m², ${change >= 0 ? "+" : ""}${change}%.`}
      >
        <line
          x1={pad.l}
          x2={W - pad.r}
          y1={H - pad.b}
          y2={H - pad.b}
          className="omi-base"
        />
        <path d={d} className="omi-line" />
        {h.map((x, i) => (
          <g key={x.p} className="omi-pt">
            <rect
              x={X(i) - W / h.length / 2}
              y={0}
              width={W / h.length}
              height={H}
              fill="transparent"
            >
              <title>{`${x.p}: ${euro(x.mid)} al m²`}</title>
            </rect>
            <circle cx={X(i)} cy={Y(x.mid)} r={i === h.length - 1 ? 5 : 0} />
          </g>
        ))}
        <text x={pad.l} y={H - 6} className="omi-label">
          {first.p}
        </text>
        <text x={W - pad.r} y={H - 6} textAnchor="end" className="omi-label">
          {last.p}
        </text>
        <text
          x={X(h.length - 1) - 10}
          y={Y(last.mid) - 10}
          textAnchor="end"
          className="omi-value"
        >
          {euro(last.mid)}/m²
        </text>
      </svg>
      <figcaption>
        Quotazioni OMI della zona {zoneName}, centro della forchetta, ultimi{" "}
        {h.length / 2} anni: {change >= 0 ? "+" : ""}
        {change}%. Passa sopra la linea per vedere ogni semestre.
      </figcaption>
    </figure>
  );
}

// Scarica il report in PDF con la stampa del browser: apre le risposte nascoste e dà al file un nome leggibile.
// Stampa il report come PDF: apre le parti chiuse e dà al file un nome leggibile.
export function printReport(address: string) {
  const details = Array.from(
    document.querySelectorAll<HTMLDetailsElement>(".report details"),
  );
  const closed = details.filter((d) => !d.open);
  closed.forEach((d) => (d.open = true));
  const title = document.title;
  document.title = `Report Ediligo - ${address.split(",")[0]}`;
  const restore = () => {
    closed.forEach((d) => (d.open = false));
    document.title = title;
    window.removeEventListener("afterprint", restore);
  };
  window.addEventListener("afterprint", restore);
  window.print();
}

function DownloadPdf({
  address,
  className,
}: {
  address: string;
  className: string;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => printReport(address)}
    >
      <Icon name="doc" size={18} /> Scarica il PDF
    </button>
  );
}

// Variazione dei prezzi OMI della zona, come le card "YoY" dei report di mercato.
function TrendChips({ zone }: { zone: Parameters<typeof zoneTrend>[0] }) {
  const items = [
    { label: "Ultimo anno", t: zoneTrend(zone, 1) },
    { label: "Ultimi 5 anni", t: zoneTrend(zone, 5) },
    { label: "Ultimi 10 anni", t: zoneTrend(zone, 10) },
  ].filter((x) => x.t);
  if (!items.length) return null;
  return (
    <ul
      className="trend-chips"
      aria-label="Andamento dei prezzi OMI della zona"
    >
      {items.map(({ label, t }) => {
        const pct = t!.pct * 100;
        const dir = pct > 0.5 ? "up" : pct < -0.5 ? "down" : "flat";
        return (
          <li key={label} className={`trend-chip ${dir}`}>
            <span className="trend-ico">
              <Icon name={dir === "down" ? "down" : "up"} size={16} />
            </span>
            <span>
              <strong>
                {pct > 0 ? "+" : ""}
                {pct.toFixed(1).replace(".", ",")}%
              </strong>
              <small>{label}</small>
            </span>
          </li>
        );
      })}
      <li className="trend-src">
        <Icon name="shield" size={14} /> Dati OMI Agenzia delle Entrate
      </li>
    </ul>
  );
}
