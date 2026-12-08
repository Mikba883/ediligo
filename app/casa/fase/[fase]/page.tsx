import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CasaGate } from "@/components/CasaGate";
import { CasaShell } from "@/components/CasaShell";
import { PhaseChips } from "@/components/PhaseChips";
import { Icon } from "@/components/Icon";
import { day, loadCasa, valueText, withHouse } from "@/lib/casa-data";
import { PHASES, isPhase, stateLabel } from "@/lib/phases";
import { euro, packages } from "@/lib/site";

export const metadata: Metadata = { title: "Il percorso — Ediligo", robots: { index: false } };
export const dynamic = "force-dynamic";

// I documenti che servono per vendere. Per ora mostriamo la lista; il caricamento arriva con il pacchetto.
const DOCS = [
  { name: "Visura catastale", why: "Dice chi è il proprietario e com'è accatastata la casa." },
  { name: "Planimetria catastale", why: "Deve corrispondere a com'è la casa oggi." },
  { name: "Atto di provenienza", why: "Il rogito o la successione con cui hai avuto la casa." },
  { name: "Conformità urbanistica", why: "I lavori fatti devono essere stati dichiarati in Comune." },
  { name: "APE", why: "Attestato energetico: serve già per pubblicare l'annuncio." },
  { name: "Spese e regolamento di condominio", why: "Chi compra chiede quanto si spende e se ci sono lavori in arrivo." },
];

export default async function FasePage({
  params,
  searchParams,
}: {
  params: Promise<{ fase: string }>;
  searchParams: Promise<{ c?: string }>;
}) {
  const { fase } = await params;
  if (!isPhase(fase)) notFound();
  const d = await loadCasa((await searchParams).c);
  if (d === "off" || !d) return <CasaGate off={d === "off"} />;

  const i = PHASES.findIndex((p) => p.id === fase);
  const ph = PHASES[i];
  const st = d.prog?.states[fase] ?? "todo";
  const p = d.active;
  const pack = packages.find((x) => x.id === ph.pack)!;
  const prev = PHASES[i - 1];
  const next = PHASES[i + 1];
  const link = (href: string) => withHouse(href, d);
  const reports = p ? d.reports.filter((r) => r.property_id === p.id && r.status === "done" && r.report) : [];

  return (
    <CasaShell d={d} section={fase}>
      <PhaseChips states={d.prog?.states ?? null} section={fase} query={link("")} />

      <header className="phase-head">
        <span className="phase-eyebrow">
          Fase {i + 1} di 7 <span className={`state-pill ${st}`}>{stateLabel[st]}</span>
          {ph.soon && <span className="state-pill soon">In arrivo</span>}
        </span>
        <h1>{ph.title}</h1>
        <p className="sub">{ph.text}</p>
      </header>

      <dl className="phase-facts">
        <div>
          <dt>Chi lo fa</dt>
          <dd>{ph.who}</dd>
        </div>
        <div>
          <dt>Cosa fai tu</dt>
          <dd>{ph.you}</dd>
        </div>
        <div>
          <dt>Quanto dura</dt>
          <dd>{ph.when}</dd>
        </div>
      </dl>

      {fase === "valutazione" &&
        (p ? (
          <section className="phase-box">
            <div className="phase-value">
              <span className="muted small">Valore stimato · salvato il {day(p.created_at)}</span>
              <strong>{valueText(p)}</strong>
            </div>
            <div className="phase-actions">
              {reports[0] ? (
                <>
                  <Link href={`/casa/report/${reports[0].id}`} className="btn btn-blue">
                    Apri il report
                  </Link>
                  <Link href={`/report?casa=${p.id}`} className="btn btn-soft">
                    Rifai il report
                  </Link>
                </>
              ) : (
                <Link href={`/report?casa=${p.id}`} className="btn btn-blue">
                  Fai il report con l&apos;AI <Icon name="arrow" size={18} />
                </Link>
              )}
              <Link href="/valuta" className="btn btn-soft">
                Rifai la valutazione
              </Link>
            </div>
            {reports.length > 1 && (
              <p className="small muted">
                Report precedenti:{" "}
                {reports.slice(1).map((r, n) => (
                  <span key={r.id}>
                    {n > 0 && ", "}
                    <Link href={`/casa/report/${r.id}`}>{day(r.created_at)}</Link>
                  </span>
                ))}
              </p>
            )}
          </section>
        ) : (
          <section className="phase-box">
            <p>Non hai ancora una casa salvata.</p>
            <Link href="/valuta" className="btn btn-blue">
              Valuta casa gratis
            </Link>
          </section>
        ))}

      {fase === "documenti" && (
        <section className="phase-box" aria-labelledby="docs-title">
          <h2 id="docs-title">Cosa ti serve</h2>
          <ul className="need-docs">
            {DOCS.map((doc) => (
              <li key={doc.name}>
                <Icon name="doc" size={20} />
                <span>
                  <strong>{doc.name}</strong>
                  <small>{doc.why}</small>
                </span>
                <span className="state-pill todo">Da verificare</span>
              </li>
            ))}
          </ul>
          <p className="small muted">
            Con il pacchetto carichi qui i documenti: l&apos;AI li controlla e ti dice cosa manca. Restano salvati e
            puoi aggiungerli anche in giorni diversi.
          </p>
        </section>
      )}

      {fase !== "valutazione" && (
        <section className={`phase-unlock ${st === "locked" ? "is-next" : ""}`}>
          <Icon name="lock" size={22} />
          <div>
            <strong>
              Inclusa nel pacchetto {pack.name}
              {pack.price > 0 && ` · ${euro(pack.price)}`}
            </strong>
            <p className="small">
              {ph.pack === "completo"
                ? "Con il pacchetto Annuncio ti diciamo se il tuo APE è ancora valido. Se va rifatto, passi al Completo pagando solo la differenza."
                : "Prezzo fisso, nessuna provvigione. Lo scegli quando vuoi: la valutazione resta salvata."}
            </p>
          </div>
          <Link href="/#prezzi" className="btn btn-ink">
            Vedi i pacchetti
          </Link>
        </section>
      )}

      <nav className="phase-pager" aria-label="Fase precedente e successiva">
        {prev ? (
          <Link href={link(`/casa/fase/${prev.id}`)}>
            <Icon name="back" size={18} />
            <span>
              <small>Fase {i}</small>
              {prev.short}
            </span>
          </Link>
        ) : (
          <Link href={link("/casa")}>
            <Icon name="back" size={18} />
            <span>
              <small>Torna a</small>Panoramica
            </span>
          </Link>
        )}
        {next && (
          <Link href={link(`/casa/fase/${next.id}`)} className="next">
            <span>
              <small>Fase {i + 2}</small>
              {next.short}
            </span>
            <Icon name="arrow" size={18} />
          </Link>
        )}
      </nav>
    </CasaShell>
  );
}
