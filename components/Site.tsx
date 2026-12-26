import Link from "next/link";
import { Logo } from "./Logo";
import { PromoBar } from "./PromoBar";
import { TopbarOver } from "./TopbarOver";

type Cta = { href: string; label: string; short?: string };
const VALUTA: Cta = { href: "/valuta", label: "Valuta casa gratis", short: "Valuta" };

// Il banner in alto: valutazione (home A) o consulenza gratuita (home B), si chiude con la X (torna ricaricando).
// Con il banner, il pulsante del menu non c'è.
type Promo = "valuta" | "consulenza";

// cta: il pulsante in alto a destra. account: dove porta "La mia casa" (area completa o area semplificata).
// promo: true (o "valuta") per il banner della valutazione, "consulenza" per quello della consulenza.
export function TopBar({
  promo = false,
  cta = VALUTA,
  account = "/casa",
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
          <Link href={`${home}#servizi`}>Servizi</Link>
          <Link href={`${home}#prezzi`}>Prezzi</Link>
          <Link href={`${home}#domande`}>Domande</Link>
          <Link href="/compra-casa" className="topnav-buy">
            Trova casa
          </Link>
          <Link href={account} className="topnav-account">
            La mia casa
          </Link>
          {!promo && (
            <Link href={cta.href} className="btn btn-ink">
              {cta.short ? (
                <>
                  <span className="cta-long">{cta.label}</span>
                  <span className="cta-short">{cta.short}</span>
                </>
              ) : (
                cta.label
              )}
            </Link>
          )}
        </nav>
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
          <Link href="/app">Scarica l&apos;app</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/brand">Studio grafico</Link>
        </nav>
      </div>
    </footer>
  );
}
