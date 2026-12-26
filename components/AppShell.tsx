import Link from "next/link";
import type { ReactNode } from "react";
import { ChatWidget } from "@/components/ChatWidget";
import { Icon } from "@/components/Icon";
import { KnownDevice } from "@/components/KnownDevice";
import { Logo } from "@/components/Logo";
import { TopbarOver } from "@/components/TopbarOver";
import { PremiumModal } from "@/components/PremiumModal";
import { Avatar } from "@/components/app/Avatar";
import { StepsBar, type StepsNav } from "@/components/app/StepsBar";
import { SIDE_SCRIPT, SideToggle } from "@/components/app/SideToggle";
import { payOnline } from "@/lib/stripe";
import type { CasaData } from "@/lib/casa-data";

// L'app dopo il login, come un'app del telefono: barra in alto (indietro o logo, titolo, profilo)
// e tre tab in basso: Vendi, Compra, Account. Sul computer le tab diventano un menu a sinistra.
export type AppTab = "vendi" | "compra" | "account";

const TABS: { id: AppTab; href: string; icon: string; label: string }[] = [
  { id: "vendi", href: "/area", icon: "home", label: "Vendi" },
  { id: "compra", href: "/area/compra", icon: "bag", label: "Compra" },
  { id: "account", href: "/area/account", icon: "user", label: "Account" },
];

export function AppShell({
  d,
  tab,
  title,
  back,
  propertyId,
  steps,
  cover,
  children,
}: {
  d: CasaData;
  tab: AppTab;
  title?: string;
  back?: { href: string; label: string };
  propertyId?: string | null;
  /** dentro un immobile: sul telefono i 5 passi prendono il posto delle tab */
  steps?: StepsNav;
  /** la pagina apre con una foto a tutta larghezza: la barra in alto ci sta sopra */
  cover?: boolean;
  children: ReactNode;
}) {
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
        {TABS.map((t) => (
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
            <small>Il tuo account</small>
          </span>
        </Link>
      </nav>

      {steps && <StepsBar nav={steps} />}

      <KnownDevice />
      <PremiumModal propertyId={pid} online={payOnline()} />
      <ChatWidget userName={d.account.name} houseId={pid} />
    </div>
  );
}
