import Link from "next/link";
import { Icon } from "@/components/Icon";
import { InstallButton } from "@/components/InstallApp";
import { LogoMark } from "@/components/Logo";

// Home: l'invito a mettere Ediligo sul telefono. A destra una schermata Home dove "atterra" la nostra icona.
const POINTS = [
  { icon: "bolt", text: "Un tocco e sei nella tua vendita" },
  { icon: "camera", text: "Fotografi un documento e lo carichi" },
  { icon: "check", text: "Gratis, senza passare dallo store" },
];

export function AppPromo() {
  return (
    <section className="section section-tight" id="app" aria-labelledby="app-title">
      <div className="wrap">
        <div className="apromo">
          <div className="apromo-text">
            <h2 id="app-title">La tua casa, tra le tue app.</h2>
            <p className="sub">Metti l&apos;icona di Ediligo sul telefono e segui la vendita da dove sei, come con qualsiasi altra app.</p>
            <ul>
              {POINTS.map((p) => (
                <li key={p.text}>
                  <Icon name={p.icon} size={20} /> {p.text}
                </li>
              ))}
            </ul>
            <InstallButton className="btn btn-blue btn-lg" />
            <Link href="/app" className="apromo-more">
              Come funziona l&apos;app <Icon name="arrow" size={16} />
            </Link>
          </div>
          <div className="apromo-stage" aria-hidden="true">
            <HomeScreenPhone />
          </div>
        </div>
      </div>
    </section>
  );
}

// La schermata Home di un telefono, con la nostra icona tra le altre app.
export function HomeScreenPhone() {
  return (
    <div className="apromo-phone">
      <div className="apromo-screen">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="apromo-wall" src="/immagini/telefono/sfondo.jpg" alt="" width={640} height={1067} />
        <span className="apromo-time">9:41</span>
        <div className="apromo-grid">
          {Array.from({ length: 12 }, (_, i) =>
            i === 6 ? (
              <span key={i} className="apromo-app is-us">
                <LogoMark size={58} />
                <b>Ediligo</b>
              </span>
            ) : (
              <span key={i} className="apromo-app">
                <i />
                <u />
              </span>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
