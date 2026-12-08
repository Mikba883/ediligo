import Link from "next/link";
import { Logo } from "./Logo";

export function TopBar({ promo = false }: { promo?: boolean }) {
  return (
    <header className={`topbar${promo ? " with-promo" : ""}`}>
      <a className="skip" href="#contenuto">
        Vai al contenuto
      </a>
      {promo && (
        <div className="promo-bar">
          <div className="wrap promo-bar-in">
            <span className="promo-chip" aria-hidden="true">
              <span>Valore</span>
              <strong>440–470k</strong>
            </span>
            <p>
              <strong>Quanto vale casa tua?</strong> <span className="promo-sub">Valutazione gratis in 2 minuti, </span>
              <span className="promo-sub">provvigione </span>
              <span className="promo-zero">0%</span>
            </p>
            <Link href="/valuta" className="btn btn-blue promo-btn">
              Scoprilo ora
            </Link>
          </div>
        </div>
      )}
      <div className="wrap">
        <Link href="/" className="logo" aria-label="Ediligo, home">
          <Logo />
        </Link>
        <nav className="topnav" aria-label="Principale">
          <Link href="/#servizi">Servizi</Link>
          <Link href="/#prezzi">Prezzi</Link>
          <Link href="/#domande">Domande</Link>
          <Link href="/casa" className="topnav-account">
            La mia casa
          </Link>
          {!promo && (
            <Link href="/valuta" className="btn btn-ink">
              Valuta casa gratis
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
          <Link href="/valuta">Valuta casa</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/brand">Studio grafico</Link>
        </nav>
      </div>
    </footer>
  );
}
