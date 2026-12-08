import type { Metadata } from "next";
import Link from "next/link";
import { CasaGate } from "@/components/CasaGate";
import { CasaShell } from "@/components/CasaShell";
import { Icon } from "@/components/Icon";
import { houseName, loadCasa, valueText, withHouse } from "@/lib/casa-data";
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

export default async function CasaPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const d = await loadCasa((await searchParams).c);
  if (d === "off" || !d) return <CasaGate off={d === "off"} />;

  const first = d.account.name ? d.account.name.split(" ")[0] : null;
  const p = d.active;
  const prog = d.prog;
  const link = (href: string) => withHouse(href, d);

  return (
    <CasaShell d={d} section="home">
      <div className="casa-hello">
        <h1>{first ? `Ciao ${first}.` : "Ciao."}</h1>
        <p className="sub">Ecco a che punto sei. Riprendi da qui quando vuoi.</p>
      </div>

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
            <Link href="/#prezzi">
              <span>
                <Icon name="euro" size={22} />
              </span>
              Pacchetti
            </Link>
          </nav>

          <section className="next-step" aria-labelledby="next-title">
            <span className="next-step-eyebrow">Il prossimo passo</span>
            {prog.report ? (
              <>
                <h2 id="next-title">Metti in regola i documenti</h2>
                <p>
                  Il valore c&apos;è e il report pure. Ora serve controllare visura, planimetria e conformità prima di
                  pubblicare l&apos;annuncio.
                </p>
                <Link href={link("/casa/fase/documenti")} className="btn btn-blue">
                  Vedi cosa serve <Icon name="arrow" size={18} />
                </Link>
              </>
            ) : (
              <>
                <h2 id="next-title">Fai il report con l&apos;AI</h2>
                <p>Gratis: prezzo giusto per l&apos;annuncio, punti forti e cosa sistemare. Ci vogliono 2 minuti.</p>
                <Link href={`/report?casa=${p.id}`} className="btn btn-blue">
                  Fai il report <Icon name="arrow" size={18} />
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
        </>
      )}
    </CasaShell>
  );
}
