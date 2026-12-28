import Link from "next/link";
import type { ReactNode } from "react";
import { ChatWidget } from "@/components/ChatWidget";
import { Icon } from "@/components/Icon";
import { KnownDevice } from "@/components/KnownDevice";
import { Logo } from "@/components/Logo";
import { TopbarOver } from "@/components/TopbarOver";
import { ConfermaNumero } from "@/components/app/ConfermaNumero";
import { PremiumModal } from "@/components/PremiumModal";
import { Avatar } from "@/components/app/Avatar";
import { StepsBar, type StepsNav } from "@/components/app/StepsBar";
import { SIDE_SCRIPT, SideToggle } from "@/components/app/SideToggle";
import { payOnline } from "@/lib/stripe";
import type { CasaData } from "@/lib/casa-data";
import { VISTA_HOME, type Vista } from "@/lib/ingresso";

// L'app dopo il login, come un'app del telefono: barra in alto (indietro o logo, titolo, profilo) e tab in basso.
// Le viste sono due, ognuna con il suo menu: chi vende e chi compra. Si cambia vista da Account.
// Sul computer le tab diventano un menu a sinistra.
type VendiTab = "vendi" | "interessati" | "valuta";
type CompraTab = "compra" | "viste" | "proposte";
export type AppTab = VendiTab | CompraTab | "account";
type Tab = { id: AppTab; href: string; icon: string; label: string };

const ACCOUNT: Tab = { id: "account", href: "/area/account", icon: "user", label: "Account" };
const TABS: Record<Vista, Tab[]> = {
  vendi: [
    { id: "vendi", href: VISTA_HOME.vendi, icon: "home", label: "La tua casa" },
    { id: "interessati", href: "/area/interessati", icon: "users", label: "Chi l'ha vista" },
    { id: "valuta", href: "/area/valuta", icon: "euro", label: "Valuta" },
    ACCOUNT,
  ],
  compra: [
    { id: "compra", href: VISTA_HOME.compra, icon: "search", label: "Cerca" },
    { id: "viste", href: "/area/compra/viste", icon: "home", label: "Case viste" },
    { id: "proposte", href: "/area/compra/proposte", icon: "sign", label: "Proposte" },
    ACCOUNT,
  ],
};

export function AppShell({
  d,
  tab,
  vista: vistaProp,
  title,
  back,
  propertyId,
  steps,
  cover,
  children,
}: {
  d: CasaData;
  tab: AppTab;
  /** serve solo in Account, che è in tutte e due le viste: le altre tab dicono già quale è */
  vista?: Vista;
  title?: string;
  back?: { href: string; label: string };
  propertyId?: string | null;
  /** dentro un immobile: sul telefono i 5 passi prendono il posto delle tab */
  steps?: StepsNav;
  /** la pagina apre con una foto a tutta larghezza: la barra in alto ci sta sopra */
  cover?: boolean;
  children: ReactNode;
}) {
  const vista: Vista = vistaProp ?? (TABS.compra.some((t) => t.id === tab && t.id !== "account") ? "compra" : "vendi");
  const pid = propertyId === undefined ? (d.active?.id ?? null) : propertyId;
  return (
    <div className={`app${steps ? " has-steps" : ""}${cover ? " has-cover" : ""}`}>
      <script dangerouslySetInnerHTML={{ __html: SIDE_SCRIPT }} />
      <a className="skip" href="#contenuto">
        Vai al contenuto
      </a>
      <header className="app-top">
        {back ? (
          <Link href={back.href} className="app-back" aria-label={back.label}>
            <Icon name="back" size={20} />
          </Link>
        ) : (
          <Link href="/" className="logo app-logo" aria-label="Ediligo, torna al sito">
            <Logo />
          </Link>
        )}
        {cover && <TopbarOver bar=".app-top" photo=".casa-top-photo" />}
        {title && <span className="app-top-title">{title}</span>}
        <Link href="/area/account" className="app-me" aria-label="Il tuo account">
          <Avatar name={d.account.name} />
        </Link>
      </header>

      <main id="contenuto" className="app-main">
        {children}
      </main>

      <nav className="app-tabs" aria-label="Sezioni dell'app">
        <div className="app-side-head">
          <Link href="/" className="logo app-side-logo" aria-label="Ediligo, torna al sito">
            <Logo />
          </Link>
          <SideToggle />
        </div>
        {TABS[vista].map((t) => (
          <Link key={t.id} href={t.href} className="app-tab" title={t.label} aria-current={tab === t.id ? "page" : undefined}>
            <span className="app-tab-ico">
              <Icon name={t.icon} size={22} />
            </span>
            <span className="app-tab-label">{t.label}</span>
          </Link>
        ))}
        <Link href="/area/account" className="app-side-me">
          <Avatar name={d.account.name} />
          <span>
            <strong>{d.account.name || "Il tuo profilo"}</strong>
            <small>{vista === "vendi" ? "Vendo casa" : "Compro casa"}</small>
          </span>
        </Link>
      </nav>

      {steps && <StepsBar nav={steps} />}

      <KnownDevice vista={vista} />
      <PremiumModal propertyId={pid} online={payOnline()} />
      <ConfermaNumero />
      <ChatWidget userName={d.account.name} houseId={pid} />
    </div>
  );
}
