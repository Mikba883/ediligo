import Link from "next/link";
import type { ReactNode } from "react";
import { ConfermaNumero } from "@/components/app/ConfermaNumero";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import {
  houseName,
  nextPlan,
  planOf,
  withHouse,
  type CasaData,
} from "@/lib/casa-data";
import { euro } from "@/lib/site";
import {
  PHASES,
  stateLabel,
  type PhaseId,
  type PhaseState,
} from "@/lib/phases";

// L'area cliente: menu laterale su computer (come Satispay Business), barra in basso su telefono (come l'app).
// Le voci sono le stesse: panoramica, le fasi, profilo.
export type CasaSection = "home" | PhaseId | "profilo" | "piani";

// Ogni fase ha la sua icona; quando è fatta diventa una spunta.
function PhaseIcon({ state, icon }: { state: PhaseState; icon: string }) {
  return (
    <i className={`phase-ico ${state}`} aria-hidden="true">
      <Icon
        name={state === "ok" ? "check" : icon}
        size={16}
        stroke={state === "ok" ? 3 : 2}
      />
    </i>
  );
}

function HouseSwitcher({ d }: { d: CasaData }) {
  if (!d.active) return null;
  if (d.properties.length < 2) {
    return (
      <div className="side-house">
        <span className="side-house-label">La tua casa</span>
        <strong>{houseName(d.active)}</strong>
      </div>
    );
  }
  return (
    <details className="side-house">
      <summary>
        <span className="side-house-label">Casa attiva · cambia</span>
        <strong>{houseName(d.active)}</strong>
      </summary>
      <ul>
        {d.properties.map((p) => (
          <li key={p.id}>
            <Link
              href={`/casa?c=${p.id}`}
              aria-current={p.id === d.active?.id ? "true" : undefined}
            >
              {houseName(p)}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

// Il piano della casa attiva, sempre visibile nel menu, con il passo successivo (come "Passa a Premium" nelle app).
function PlanBadge({
  d,
  link,
}: {
  d: CasaData;
  link: (href: string) => string;
}) {
  const plan = planOf(d.active);
  const next = nextPlan(d.active);
  return (
    <div className={`side-plan plan-${plan.id}`}>
      <span className="side-house-label">Il tuo piano</span>
      <strong>{plan.name}</strong>
      {next && (
        <Link href={link("/casa/piani")} className="side-plan-cta">
          Passa al piano {next.plan.name} · {next.upgrade ? "+" : ""}
          {euro(next.price)}
        </Link>
      )}
    </div>
  );
}

export function CasaShell({
  d,
  section,
  children,
}: {
  d: CasaData;
  section: CasaSection;
  children: ReactNode;
}) {
  const states = d.prog?.states;
  const current = d.prog?.current ?? "valutazione";
  const link = (href: string) => withHouse(href, d);
  const done = d.prog?.done ?? 0;

  return (
    <div className="casa-app">
      <a className="skip" href="#contenuto">
        Vai al contenuto
      </a>
      <ConfermaNumero />
      <aside className="casa-side" aria-label="Menu dell'area cliente">
        <Link
          href="/"
          className="logo side-logo"
          aria-label="Ediligo, torna al sito"
        >
          <Logo />
        </Link>
        <HouseSwitcher d={d} />

        <nav className="side-nav">
          <Link
            href={link("/casa")}
            className="side-link"
            aria-current={section === "home" ? "page" : undefined}
          >
            <Icon name="home" size={18} /> Panoramica
          </Link>

          <p className="side-title">
            Il percorso{" "}
            <span>
              {done} di {PHASES.length}
            </span>
          </p>
          <div className="side-progress" aria-hidden="true">
            <span style={{ width: `${(done / PHASES.length) * 100}%` }} />
          </div>
          <ol className="side-phases">
            {PHASES.map((ph) => {
              const st = states?.[ph.id] ?? "todo";
              return (
                <li key={ph.id}>
                  <Link
                    href={link(`/casa/fase/${ph.id}`)}
                    className={`side-link phase ${st}`}
                    aria-current={section === ph.id ? "page" : undefined}
                  >
                    <PhaseIcon state={st} icon={ph.icon} />
                    <span className="phase-name">{ph.short}</span>
                    <span className="sr-only">: {stateLabel[st]}</span>
                    {st === "locked" && <Icon name="lock" size={14} />}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>

        {d.active && <PlanBadge d={d} link={link} />}

        <div className="side-foot">
          <Link
            href={link("/casa/piani")}
            className="side-link"
            aria-current={section === "piani" ? "page" : undefined}
          >
            <Icon name="euro" size={18} /> Piani
          </Link>
          <Link
            href="/casa/profilo"
            className="side-link"
            aria-current={section === "profilo" ? "page" : undefined}
          >
            <Icon name="user" size={18} />{" "}
            {d.account.name ? d.account.name.split(" ")[0] : "Profilo"}
          </Link>
        </div>
      </aside>

      <div className="casa-main">
        <header className="casa-mobile-top">
          <Link href="/" className="logo" aria-label="Ediligo, torna al sito">
            <Logo />
          </Link>
          {d.active && (
            <span className="casa-mobile-house">{houseName(d.active)}</span>
          )}
        </header>
        <main id="contenuto" className="casa-content">
          {children}
        </main>
      </div>

      <nav className="casa-tabbar" aria-label="Menu dell'area cliente">
        <Link
          href={link("/casa")}
          aria-current={section === "home" ? "page" : undefined}
        >
          <Icon name="home" size={22} />
          Home
        </Link>
        <Link
          href={link(`/casa/fase/${current}`)}
          aria-current={
            section !== "home" && section !== "profilo" && section !== "piani"
              ? "page"
              : undefined
          }
        >
          <Icon name="arrow" size={22} />
          Percorso
        </Link>
        <Link
          href={link("/casa/piani")}
          aria-current={section === "piani" ? "page" : undefined}
        >
          <Icon name="euro" size={22} />
          Piani
        </Link>
        <Link
          href="/casa/profilo"
          aria-current={section === "profilo" ? "page" : undefined}
        >
          <Icon name="user" size={22} />
          Profilo
        </Link>
      </nav>
    </div>
  );
}
