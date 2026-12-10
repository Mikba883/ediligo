import Link from "next/link";
import type { ReactNode } from "react";
import { LogoutButton } from "@/components/AccountLogin";
import { ChatWidget } from "@/components/ChatWidget";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { PremiumButton, PremiumModal } from "@/components/PremiumModal";
import { fmtPhone, initials, isPremium, planLabel } from "@/lib/area";
import { houseName, withHouse, type CasaData } from "@/lib/casa-data";

// Area riservata della home B, come un'app: niente menu del sito.
// Computer: menu a sinistra con le 3 sezioni, chi sei, il piano e "Esci".
// Telefono: barra in alto con il profilo, barra in basso con le 3 sezioni.
// La sessione dura 60 giorni: resti dentro finché non esci.
export type AreaSection = "documenti" | "proposta" | "extra";

const NAV: { id: AreaSection; href: string; icon: string; label: string; short: string }[] = [
  { id: "documenti", href: "/area", icon: "doc", label: "Documenti", short: "Documenti" },
  { id: "proposta", href: "/area/proposta", icon: "key", label: "Proposta e compromesso", short: "Proposta" },
  { id: "extra", href: "/area/extra", icon: "tool", label: "Servizi extra", short: "Extra" },
];

function Avatar({ name, size = "md" }: { name: string | null | undefined; size?: "md" | "sm" }) {
  return (
    <span className={`avatar avatar-${size}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export function AreaShell({ d, section, children }: { d: CasaData; section: AreaSection; children: ReactNode }) {
  const p = d.active;
  const premium = isPremium(p);
  const link = (href: string) => withHouse(href, d);
  const name = d.account.name || "Il tuo profilo";
  const planPill = p ? (
    <span className={`plan-pill ${premium ? "is-premium" : "is-free"}`} title={`Piano ${planLabel(p)}`}>
      {premium && <Icon name="star" size={11} />}
      {planLabel(p)}
    </span>
  ) : null;

  return (
    <div className="casa-app area-app">
      <a className="skip" href="#contenuto">
        Vai al contenuto
      </a>
      <aside className="casa-side" aria-label="Menu dell'area riservata">
        <Link href="/" className="logo side-logo" aria-label="Ediligo, torna al sito">
          <Logo />
        </Link>

        {p && d.properties.length > 1 ? (
          <details className="side-house">
            <summary>
              <span className="side-house-top">
                <span className="side-house-label">Casa attiva · cambia</span>
                {planPill}
              </span>
              <strong>{houseName(p)}</strong>
            </summary>
            <ul>
              {d.properties.map((x) => (
                <li key={x.id}>
                  <Link href={`${NAV.find((n) => n.id === section)!.href}?c=${x.id}`} aria-current={x.id === p.id ? "true" : undefined}>
                    {houseName(x)}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ) : p ? (
          <div className="side-house">
            <span className="side-house-top">
              <span className="side-house-label">La tua casa</span>
              {planPill}
            </span>
            <strong>{houseName(p)}</strong>
            {!premium && (
              <PremiumButton className="side-plan-cta">
                Passa a Premium <Icon name="arrow" size={14} />
              </PremiumButton>
            )}
          </div>
        ) : null}

        <nav className="side-nav" aria-label="Sezioni">
          {NAV.filter((n) => n.id !== "extra").map((n) => (
            <Link key={n.id} href={link(n.href)} className="side-link" aria-current={section === n.id ? "page" : undefined}>
              <Icon name={n.icon} size={18} /> {n.label}
            </Link>
          ))}
        </nav>

        {/* Servizi extra sotto il piano: sono quello che si aggiunge al piano, se serve. */}
        <nav className="side-nav" aria-label="Oltre il piano">
          {NAV.filter((n) => n.id === "extra").map((n) => (
            <Link key={n.id} href={link(n.href)} className="side-link" aria-current={section === n.id ? "page" : undefined}>
              <Icon name={n.icon} size={18} /> {n.label}
            </Link>
          ))}
        </nav>

        <div className="side-foot">
          <LogoutButton className="side-link side-logout" to="/">
            <Icon name="back" size={18} /> Esci
          </LogoutButton>
        </div>
      </aside>

      <div className="casa-main">
        <header className="casa-mobile-top">
          <Link href="/" className="logo" aria-label="Ediligo, torna al sito">
            <Logo />
          </Link>
          <details className="area-me">
            <summary aria-label="Il tuo profilo">
              <Avatar name={d.account.name} size="sm" />
            </summary>
            <div className="area-me-menu">
              <strong>{name}</strong>
              <small>{fmtPhone(d.phone)}</small>
              <small>
                Piano {planLabel(p)}
                {p ? ` · ${houseName(p)}` : ""}
              </small>
              {!premium && p && <PremiumButton className="btn btn-blue btn-sm">Passa a Premium</PremiumButton>}
              <LogoutButton className="btn btn-soft btn-sm" to="/">
                Esci
              </LogoutButton>
            </div>
          </details>
        </header>
        <main id="contenuto" className="casa-content">
          {children}
        </main>
      </div>

      <nav className="casa-tabbar area-tabbar" aria-label="Sezioni">
        {NAV.map((n) => (
          <Link key={n.id} href={link(n.href)} aria-current={section === n.id ? "page" : undefined}>
            <Icon name={n.icon} size={22} />
            {n.short}
          </Link>
        ))}
      </nav>

      <PremiumModal propertyId={p?.id ?? null} />
      <ChatWidget userName={d.account.name} houseId={p?.id ?? null} />
    </div>
  );
}
