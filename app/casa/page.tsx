import type { Metadata } from "next";
import Link from "next/link";
import { CasaGate } from "@/components/CasaGate";
import { CasaShell } from "@/components/CasaShell";
import { Icon } from "@/components/Icon";
import { day, houseName, loadCasa, nextPlan, planOf, valueText, withHouse } from "@/lib/casa-data";
import { PHASES, covers, type PhaseId } from "@/lib/phases";
import { agencyRate, euro, packages, vatRate } from "@/lib/site";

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

// Ogni servizio ha la sua tinta, come le "app nell'app" di Satispay e i servizi di Uber.
const tint: Record<PhaseId, string> = {
  valutazione: "sky",
  documenti: "lilac",
  ape: "butter",
  annuncio: "peach",
  visite: "mint",
  proposta: "rose",
  rogito: "sky",
};

const months = (a: number, b: number) => (a === b ? `${a} mesi` : `${a}–${b} mesi`);

// Panoramica dell'area riservata. Struttura presa dalle app che si usano ogni giorno (vedi docs/ux-area-cliente.md):
// 1. il numero che conta in alto, come il saldo di Satispay;
// 2. una sola card "dove sei adesso" con il passo successivo, come il viaggio in corso di Uber;
// 3. i servizi in una griglia di tessere, quelli da sbloccare con il lucchetto e il piano, come "Servizi" di Uber;
// 4. l'attività in ordine di tempo, come i movimenti di Satispay.
export default async function CasaPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string; benvenuto?: string; salvata?: string }>;
}) {
  const sp = await searchParams;
  const d = await loadCasa(sp.c);
  if (d === "off" || !d) return <CasaGate off={d === "off"} />;

  const first = d.account.name ? d.account.name.split(" ")[0] : null;
  const p = d.active;
  const prog = d.prog;
  const link = (href: string) => withHouse(href, d);
  const plan = planOf(p);
  const next = nextPlan(p);
  const reportOf = (id: string) => d.reports.find((r) => r.property_id === id && r.status === "done" && r.report);

  const greeting = (
    <div className="casa-hello">
      <h1>{first ? `Ciao ${first}.` : "Ciao."}</h1>
      <p className="sub">{p ? "Ecco a che punto sei con la vendita." : "Benvenuto nella tua area riservata."}</p>
    </div>
  );

  if (!p || !prog) {
    return (
      <CasaShell d={d} section="home">
        {greeting}
        <div className="home-empty">
          <p>Non hai ancora case salvate. Parti dalla valutazione: è gratis e ci vogliono 2 minuti.</p>
          <Link href="/valuta" className="btn btn-blue">
            Valuta casa gratis
          </Link>
        </div>
      </CasaShell>
    );
  }

  const report = prog.report?.report ?? null;
  const mid = typeof p.valuation?.low === "number" && typeof p.valuation?.high === "number" ? (p.valuation.low + p.valuation.high) / 2 : null;
  const agency = mid ? Math.round((mid * agencyRate * (1 + vatRate)) / 100) * 100 : null;
  const currentIndex = PHASES.findIndex((ph) => ph.id === prog.current);
  const current = PHASES[currentIndex];

  // Il passo successivo, uno solo.
  const step = !prog.report
    ? {
        eyebrow: "Adesso",
        title: "Ricevi il report completo",
        text: "Gratis con il tuo account: case simili a confronto, mercato del quartiere, prezzo d'annuncio, strategia e quanto ti resta in tasca.",
        cta: "Fai il report",
        href: `/report?casa=${p.id}`,
      }
    : !p.package && next
      ? {
          eyebrow: "Prossimo passo",
          title: `Sblocca il percorso con il piano ${next.plan.name}`,
          text: `Documenti, annuncio, visite, proposta e rogito. ${euro(next.price)} una volta sola${agency ? `, invece di circa ${euro(agency)} di agenzia` : ""}.`,
          cta: "Scopri cosa sblocchi",
          href: link("/casa/piani"),
        }
      : {
          eyebrow: "Adesso",
          title: current.title,
          text: current.text,
          cta: "Vai alla fase",
          href: link(`/casa/fase/${current.id}`),
        };

  // Attività recenti, la più nuova in alto.
  const activity = [
    { when: d.account.created_at, icon: "user", text: "Account creato", href: "/casa/profilo" },
    { when: p.created_at, icon: "home", text: `Valutazione salvata · ${valueText(p)}`, href: link("/casa/fase/valutazione") },
    ...d.reports
      .filter((r) => r.property_id === p.id && r.status === "done" && r.report)
      .map((r) => ({ when: r.created_at, icon: "spark", text: "Report completo pronto", href: `/casa/report/${r.id}` })),
    ...(p.package && p.package_at
      ? [
          {
            when: p.package_at,
            icon: "check",
            text: `Piano ${plan.name} attivato${p.paid_at ? "" : " · pagamento da saldare"}`,
            href: link("/casa/piani"),
          },
        ]
      : []),
  ]
    .sort((a, b) => b.when.localeCompare(a.when))
    .slice(0, 6);

  return (
    <CasaShell d={d} section="home">
      {greeting}

      {(sp.benvenuto || sp.salvata) && (
        <section className="welcome" role="status">
          <span className="welcome-ico" aria-hidden="true">
            <Icon name="check" size={22} stroke={3} />
          </span>
          <div>
            <strong>{sp.benvenuto ? "Il tuo account gratuito è pronto." : "Valutazione salvata."}</strong>
            <p className="small">
              {sp.benvenuto
                ? "Questa è la tua area riservata: la valutazione è salvata qui. Per tornare basta il cellulare, niente password."
                : "La trovi qui, insieme alle altre case."}{" "}
              {prog.report ? "Qui sotto trovi il prossimo passo." : "Il prossimo passo è il report completo, gratis."}
            </p>
          </div>
        </section>
      )}

      {/* 1. Il numero che conta, come il saldo di Satispay */}
      <section className="balance" aria-label="Valore della tua casa">
        <div className="balance-top">
          <span className="balance-house">
            <Icon name="pin" size={16} /> {houseName(p)}
          </span>
          <span className={`balance-plan plan-${plan.id}`}>Piano {plan.name}</span>
        </div>
        <span className="balance-label">Valore stimato</span>
        <strong className="balance-value">{valueText(p)}</strong>
        <div className="balance-chips">
          {report && <span>Annuncio consigliato {euro(report.prezzo.prezzo_annuncio_consigliato)}</span>}
          {report && <span>Vendita in {months(report.tempo_di_vendita.mesi_min, report.tempo_di_vendita.mesi_max)}</span>}
          {!report && typeof p.valuation?.timing === "string" && timingText[p.valuation.timing] && <span>{timingText[p.valuation.timing]}</span>}
          <span>Aggiornato il {day(prog.report?.created_at ?? p.created_at)}</span>
        </div>
        <nav className="balance-actions" aria-label="Azioni rapide">
          <Link href={prog.report ? `/casa/report/${prog.report.id}` : `/report?casa=${p.id}`}>
            <span>
              <Icon name="spark" size={22} />
            </span>
            {prog.report ? "Report" : "Fai il report"}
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
      </section>

      {/* 2. Dove sei adesso, come il viaggio in corso su Uber */}
      <section className="trip" aria-labelledby="trip-title">
        <div className="trip-head">
          <span className="trip-eyebrow">{step.eyebrow}</span>
          <span className="trip-count">
            {prog.done} di 7 fasi
          </span>
        </div>
        <h2 id="trip-title">{step.title}</h2>
        <p>{step.text}</p>
        <ol className="trip-steps" aria-label="Le 7 fasi">
          {PHASES.map((ph, i) => {
            const st = prog.states[ph.id];
            return (
              <li key={ph.id} className={`${st} ${i === currentIndex ? "is-here" : ""}`}>
                <Link href={link(`/casa/fase/${ph.id}`)} title={`${ph.title}`}>
                  <i aria-hidden="true">{st === "ok" ? <Icon name="check" size={12} stroke={3} /> : st === "locked" ? <Icon name="lock" size={11} /> : null}</i>
                  <span>{ph.short}</span>
                </Link>
              </li>
            );
          })}
        </ol>
        <Link href={step.href} className="btn btn-blue trip-cta">
          {step.cta} <Icon name="arrow" size={18} />
        </Link>
      </section>

      {/* 3. I servizi, come la pagina Servizi di Uber: tutti visibili, quelli da sbloccare con il lucchetto */}
      <section className="services-wrap" aria-labelledby="services-title">
        <div className="box-head">
          <h2 id="services-title">I tuoi servizi</h2>
          <Link href={link("/casa/piani")} className="small">
            Confronta i piani
          </Link>
        </div>
        <ul className="services">
          {PHASES.slice(1).map((ph) => {
            const st = prog.states[ph.id];
            const open = covers(p.package, ph);
            const need = packages.find((x) => x.id === ph.pack)!;
            return (
              <li key={ph.id}>
                <Link href={link(`/casa/fase/${ph.id}`)} className={`service tint-${tint[ph.id]} ${open ? "" : "is-locked"}`}>
                  <span className="service-ico" aria-hidden="true">
                    <Icon name={ph.icon} size={22} />
                  </span>
                  <strong>{ph.short}</strong>
                  <small>{ph.who}</small>
                  <span className={`service-state ${open ? (st === "ok" ? "ok" : "in") : "lock"}`}>
                    {open ? (
                      st === "ok" ? "Fatto" : st === "now" ? "Adesso" : "Incluso"
                    ) : (
                      <>
                        <Icon name="lock" size={12} /> {need.name}
                      </>
                    )}
                  </span>
                  {ph.soon && <em className="service-soon">In arrivo</em>}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Il passo di piano, come Uber One: il risparmio in grande, un solo pulsante */}
      {next && prog.report && (
        <section className={`upsell plan-${next.plan.id}`} aria-labelledby="upsell-title">
          <div>
            <span className="upsell-eyebrow">Piano {next.plan.name}</span>
            <h2 id="upsell-title">
              {next.upgrade
                ? "APE, geometra, avvocato e una persona al tuo fianco."
                : agency
                  ? `Risparmi circa ${euro(agency - next.price)} rispetto all'agenzia.`
                  : "Vendi da privato, con tutto quello che fa un'agenzia."}
            </h2>
            <p className="small">
              {next.upgrade ? `Paghi solo la differenza: ${euro(next.price)}.` : `${euro(next.price)} una volta sola, nessuna provvigione.`}
            </p>
          </div>
          <Link href={link("/casa/piani")} className="btn btn-ink">
            Passa al piano {next.plan.name}
          </Link>
        </section>
      )}

      <div className="home-two">
        {/* 4. Attività, come i movimenti di Satispay */}
        <section className="phase-box" aria-labelledby="activity-title">
          <h2 id="activity-title">Attività</h2>
          <ul className="activity">
            {activity.map((a, i) => (
              <li key={i}>
                <Link href={a.href}>
                  <span className="activity-ico" aria-hidden="true">
                    <Icon name={a.icon} size={18} />
                  </span>
                  <span>
                    <strong>{a.text}</strong>
                    <small>{day(a.when)}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="phase-box" aria-labelledby="saved-title">
          <div className="box-head">
            <h2 id="saved-title">Le tue case</h2>
            <Link href="/valuta" className="btn btn-soft">
              + Nuova
            </Link>
          </div>
          <ul className="house-rows">
            {d.properties.map((h) => {
              const r = reportOf(h.id);
              return (
                <li key={h.id} className={h.id === p.id ? "is-active" : undefined}>
                  <Link href={`/casa?c=${h.id}`} aria-current={h.id === p.id ? "true" : undefined}>
                    <strong>{houseName(h)}</strong>
                    <small>
                      {valueText(h)} · {r ? "report pronto" : "report da fare"} · piano {planOf(h).name}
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
      </div>
    </CasaShell>
  );
}
