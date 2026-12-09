import type { Metadata } from "next";
import Link from "next/link";
import { CasaGate } from "@/components/CasaGate";
import { CasaShell } from "@/components/CasaShell";
import { Icon } from "@/components/Icon";
import { day, houseName, loadCasa, nextPlan, planOf, valueText, withHouse } from "@/lib/casa-data";
import { euro } from "@/lib/site";
import { PHASES, stateLabel } from "@/lib/phases";

export const metadata: Metadata = {
  title: "La mia casa — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const timingText: Record<string, string> = {
  subito: "Vuoi vendere il prima possibile",
  "3-mesi": "Vuoi vendere entro 3 mesi",
  "6-mesi": "Vuoi vendere tra 6 mesi o più",
  curiosita: "Per ora vuoi solo sapere quanto vale",
};

export default async function CasaPage({ searchParams }: { searchParams: Promise<{ c?: string; benvenuto?: string; salvata?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa(sp.c);
  if (d === "off" || !d) return <CasaGate off={d === "off"} />;

  const first = d.account.name ? d.account.name.split(" ")[0] : null;
  const p = d.active;
  const prog = d.prog;
  const link = (href: string) => withHouse(href, d);
  const plan = planOf(p);
  const next = nextPlan(p);
  const done = (id: string) => d.reports.find((r) => r.property_id === id && r.status === "done" && r.report);

  return (
    <CasaShell d={d} section="home">
      <div className="casa-hello">
        <h1>{first ? `Ciao ${first}.` : "Ciao."}</h1>
        <p className="sub">Ecco a che punto sei. Riprendi da qui quando vuoi.</p>
      </div>

      {sp.salvata && !sp.benvenuto && (
        <section className="welcome" role="status">
          <span className="welcome-ico" aria-hidden="true">
            <Icon name="check" size={22} stroke={3} />
          </span>
          <div>
            <strong>Valutazione salvata.</strong>
            <p className="small">La trovi qui sotto, insieme alle altre case. Il prossimo passo è il report completo, gratis.</p>
          </div>
        </section>
      )}

      {sp.benvenuto && (
        <section className="welcome" role="status">
          <span className="welcome-ico" aria-hidden="true">
            <Icon name="check" size={22} stroke={3} />
          </span>
          <div>
            <strong>Il tuo account gratuito è pronto.</strong>
            <p className="small">
              Questa è la tua area riservata: la valutazione è salvata qui. Per entrare un altro giorno basta il tuo
              cellulare, niente password. Il prossimo passo è il report completo, gratis.
            </p>
          </div>
        </section>
      )}

      {!p || !prog ? (
        <div className="home-empty">
          <p>Non hai ancora case salvate. Parti dalla valutazione: è gratis e ci vogliono 2 minuti.</p>
          <Link href="/valuta" className="btn btn-blue">
            Valuta casa gratis
          </Link>
        </div>
      ) : (
        <>
          <section className="casa-hero" aria-label="La tua casa">
            <div>
              <span className="casa-hero-label">{houseName(p)}</span>
              <strong className="casa-hero-value">{valueText(p)}</strong>
              <span className="casa-hero-sub">
                Valore stimato
                {typeof p.valuation?.timing === "string" && timingText[p.valuation.timing]
                  ? ` · ${timingText[p.valuation.timing]}`
                  : ""}
              </span>
            </div>
            <div
              className="casa-ring"
              style={{ ["--p" as string]: `${(prog.done / 7) * 100}%` }}
              role="img"
              aria-label={`${prog.done} fasi su 7 completate`}
            >
              <span>
                <b>{prog.done}</b>/7
              </span>
            </div>
          </section>

          <nav className="casa-quick" aria-label="Azioni rapide">
            <Link href={prog.report ? `/casa/report/${prog.report.id}` : `/report?casa=${p.id}`}>
              <span>
                <Icon name="spark" size={22} />
              </span>
              {prog.report ? "Il report" : "Report AI"}
            </Link>
            <Link href={link("/casa/fase/documenti")}>
              <span>
                <Icon name="doc" size={22} />
              </span>
              Documenti
            </Link>
            <Link href="/valuta">
              <span>
                <Icon name="home" size={22} />
              </span>
              Nuova casa
            </Link>
            <Link href={link("/casa/piani")}>
              <span>
                <Icon name="euro" size={22} />
              </span>
              Piani
            </Link>
          </nav>

          <section className="next-step" aria-labelledby="next-title">
            <span className="next-step-eyebrow">Il prossimo passo</span>
            {!prog.report ? (
              <>
                <h2 id="next-title">Ricevi il report completo</h2>
                <p>
                  Gratis con il tuo account: case simili a confronto, mercato del quartiere, prezzo d&apos;annuncio,
                  strategia e quanto ti resta in tasca. Ci vogliono 2 minuti.
                </p>
                <Link href={`/report?casa=${p.id}`} className="btn btn-blue">
                  Fai il report completo <Icon name="arrow" size={18} />
                </Link>
              </>
            ) : next && !p.package ? (
              <>
                <h2 id="next-title">Passa al piano {next.plan.name}</h2>
                <p>
                  Il valore c&apos;è e il report pure. Con il piano {next.plan.name} sblocchi documenti, annuncio, visite,
                  proposta e rogito: {euro(next.price)} una volta sola, nessuna provvigione.
                </p>
                <Link href={link("/casa/piani")} className="btn btn-blue">
                  Scopri cosa sblocchi <Icon name="arrow" size={18} />
                </Link>
              </>
            ) : (
              <>
                <h2 id="next-title">Metti in regola i documenti</h2>
                <p>
                  Il tuo piano è attivo. Ora controlliamo visura, planimetria e conformità prima di pubblicare
                  l&apos;annuncio.
                </p>
                <Link href={link("/casa/fase/documenti")} className="btn btn-blue">
                  Vedi cosa serve <Icon name="arrow" size={18} />
                </Link>
              </>
            )}
          </section>

          <section className="casa-path" aria-labelledby="path-title">
            <h2 id="path-title">Il percorso</h2>
            <ol>
              {PHASES.map((ph, i) => {
                const st = prog.states[ph.id];
                return (
                  <li key={ph.id}>
                    <Link href={link(`/casa/fase/${ph.id}`)} className={`path-item ${st}`}>
                      <i className={`phase-dot ${st}`} aria-hidden="true" />
                      <span className="path-name">
                        <small>Fase {i + 1}</small>
                        {ph.title}
                      </span>
                      <span className={`state-pill ${st}`}>{stateLabel[st]}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className={`plan-strip plan-${plan.id}`} aria-label="Il tuo piano">
            <div>
              <span className="side-house-label">Il tuo piano</span>
              <strong>{plan.name}</strong>
              <span className="small">{plan.id === "gratis" ? "Valutazione e report completo, gratis." : plan.summary}</span>
            </div>
            {next && (
              <Link href={link("/casa/piani")} className="btn btn-ink">
                Passa al piano {next.plan.name}
              </Link>
            )}
          </section>

          <section className="phase-box" aria-labelledby="saved-title">
            <div className="box-head">
              <h2 id="saved-title">Le tue valutazioni</h2>
              <Link href="/valuta" className="btn btn-soft">
                + Nuova
              </Link>
            </div>
            <ul className="house-rows">
              {d.properties.map((h) => {
                const r = done(h.id);
                return (
                  <li key={h.id}>
                    <Link href={`/casa?c=${h.id}`} aria-current={h.id === p.id ? "true" : undefined}>
                      <strong>{houseName(h)}</strong>
                      <small>
                        {valueText(h)} · {day(h.created_at)} · {r ? "report pronto" : "report da fare"} · piano {planOf(h).name}
                      </small>
                    </Link>
                    {r && (
                      <Link href={`/casa/report/${r.id}`} className="btn btn-soft">
                        Report
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </CasaShell>
  );
}
