import Link from "next/link";
import { Logo } from "./Logo";
import { PromoBar } from "./PromoBar";
import { TopMenu } from "./TopMenu";
import { TopbarOver } from "./TopbarOver";

type Cta = { href: string; label: string; short?: string };
const INIZIA: Cta = { href: "/consulenza", label: "Inizia" };

// Il banner in alto: valutazione (home A) o consulenza gratuita (home B), si chiude con la X (torna ricaricando).
type Promo = "valuta" | "consulenza";

// cta: il pulsante verde in alto a destra, "Inizia" se non si dice altro. account: dove porta "Accedi" (area completa o semplificata).
// promo: true (o "valuta") per il banner della valutazione, "consulenza" per quello della consulenza.
// Sul telefono restano "Trova casa", il pulsante e il menu con tutto il resto.
export function TopBar({
  promo = false,
  cta,
  account = "/area",
  home = "/",
  over = false,
}: {
  promo?: boolean | Promo;
  cta?: Cta;
  account?: string;
  home?: string;
  /** la barra sta sopra la foto finché sei in cima alla pagina */
  over?: boolean;
}) {
  const banner: Promo | null = promo === true ? "valuta" : promo || null;
  const go: Cta = cta ?? (banner === "valuta" ? { href: "/valuta", label: "Inizia" } : INIZIA);
  const links = [
    { href: `${home}#servizi`, label: "Servizi" },
    { href: `${home}#prezzi`, label: "Prezzi" },
    { href: `${home}#domande`, label: "Domande" },
    { href: "/compra-casa", label: "Trova casa" },
    { href: "/professionisti", label: "Professionisti" },
    { href: account, label: "Accedi" },
  ];
  return (
    <header className={`topbar${promo ? " with-promo" : ""}${over ? " is-over" : ""}`}>
      {over && <TopbarOver bar=".topbar" />}
      <a className="skip" href="#contenuto">
        Vai al contenuto
      </a>
      {banner === "consulenza" && (
        <PromoBar>
          <span className="promo-chip" aria-hidden="true">
            <span>Consulenza</span>
            <strong>Gratis</strong>
          </span>
          {/* Sul telefono: una riga sola e un bottone che dice cosa fai. */}
          <p className="promo-short">
            Provvigione <strong>0%</strong>
          </p>
          <p className="promo-long">
            <strong>Vuoi vendere casa da privato?</strong>{" "}
            <span className="promo-sub">Consulenza gratuita, ti chiamiamo noi. </span>
            <span className="promo-sub">Provvigione </span>
            <span className="promo-zero">0%</span>
          </p>
          <Link href="/consulenza" className="btn btn-blue promo-btn">
            <span className="promo-long">Richiedi la consulenza</span>
            <span className="promo-short">Vendi da privato</span>
          </Link>
        </PromoBar>
      )}
      {banner === "valuta" && (
        <PromoBar>
          <span className="promo-chip" aria-hidden="true">
            <span>Valore</span>
            <strong>440–470k</strong>
          </span>
          <p className="promo-short">Quanto vale casa tua?</p>
          <p className="promo-long">
            <strong>Quanto vale casa tua?</strong> <span className="promo-sub">Valutazione gratis in 2 minuti, </span>
            <span className="promo-sub">provvigione </span>
            <span className="promo-zero">0%</span>
          </p>
          <Link href="/valuta" className="btn btn-blue promo-btn">
            Scoprilo ora
          </Link>
        </PromoBar>
      )}
      <div className="wrap">
        <Link href="/" className="logo" aria-label="Ediligo, home">
          <Logo />
        </Link>
        <nav className="topnav" aria-label="Principale">
          {links.map((l) => (
            <Link key={l.label} href={l.href} className={l.href === "/compra-casa" ? "topnav-buy" : undefined}>
              {l.label}
            </Link>
          ))}
          <Link href={go.href} className="btn">
            {go.short ? (
              <>
                <span className="cta-long">{go.label}</span>
                <span className="cta-short">{go.short}</span>
              </>
            ) : (
              go.label
            )}
          </Link>
        </nav>
        <TopMenu links={links} />
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div style={{ maxWidth: 440 }}>
          <Logo />
          <p style={{ marginTop: "0.9rem" }}>
            L&apos;app per vendere casa da privato a Milano. Ediligo non è un&apos;agenzia immobiliare: non tratta al
            posto tuo e non prende percentuali sulla vendita.
          </p>
        </div>
        <nav aria-label="Link utili">
          <Link href="/compra-casa">Trova casa</Link>
          <Link href="/valuta">Valuta casa</Link>
          <Link href="/professionisti">Professionisti</Link>
          <Link href="/area">Accedi</Link>
          <Link href="/app">Scarica l&apos;app</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/brand">Studio grafico</Link>
        </nav>
      </div>
    </footer>
  );
}
