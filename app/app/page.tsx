import type { Metadata } from "next";
import { HomeScreenPhone } from "@/components/AppPromo";
import { InstallButton, InstallGuide } from "@/components/InstallApp";
import { Footer, TopBar } from "@/components/Site";

// "Scarica l'app": la pagina da mandare a chi vuole Ediligo sul telefono. È la web app (vedi README, "App sul telefono").
// Le schermate in public/immagini/telefono/app-*.jpg sono quelle vere dell'area, con una casa di esempio.

export const metadata: Metadata = {
  title: "Scarica l'app Ediligo sul telefono — Ediligo",
  description: "Documenti, annuncio, visite e proposta della tua casa in un'app. Gratis, per iPhone e Android, senza passare dallo store.",
};

const SHOTS = [
  { img: "casa", bg: "var(--mint)", title: "La tua casa, passo per passo", text: "Sai sempre a che punto sei e qual è la prossima cosa da fare." },
  { img: "documenti", bg: "var(--butter)", title: "I documenti con una foto", text: "Li fotografi e li carichi. L'app ti dice cosa manca." },
  { img: "visite", bg: "var(--peach)", title: "Chi è interessato alla tua casa", text: "Budget, mutuo e tempi di chi chiede la visita, prima di richiamarlo." },
];

const FAQS = [
  { q: "Quanto costa?", a: "Niente. Scaricare l'app e creare l'account è gratis. Se ti serve il Supporto Completo lo scegli dopo, dentro l'app." },
  {
    q: "Perché non la trovo su App Store o Google Play?",
    a: "Perché si scarica direttamente da qui. L'icona finisce tra le altre app, si apre a tutto schermo e non devi mai aggiornarla a mano.",
  },
  { q: "Ho già un account: ritrovo tutto?", a: "Sì. Entri con il tuo numero di cellulare e il codice che ti arriva via SMS, e trovi la tua casa come l'hai lasciata." },
  { q: "Come la tolgo?", a: "Come qualsiasi altra app: tieni premuta l'icona e scegli di rimuoverla. Il tuo account resta." },
];

export default function AppPage() {
  return (
    <>
      <TopBar account="/area" cta={{ href: "/area", label: "Entra", short: "Entra" }} />
      <main id="contenuto">
        <section className="appg-hero">
          <div className="wrap">
            <div className="apromo">
              <div className="apromo-text">
                <h1>Scarica l&apos;app Ediligo.</h1>
                <p className="sub">La vendita della tua casa in tasca: documenti, annuncio, visite e proposta.</p>
                <InstallButton className="btn btn-blue btn-lg" label="Scarica l'app" />
                <p className="appg-free">Gratis, per iPhone e Android.</p>
              </div>
              <div className="apromo-stage" aria-hidden="true">
                <HomeScreenPhone />
              </div>
            </div>
          </div>
        </section>

        <section className="section section-tight" aria-labelledby="come-title">
          <div className="wrap appg-how">
            <div>
              <h2 id="come-title">Sul telefono in meno di un minuto.</h2>
              <p className="sub">Non passa dallo store: aggiungi l&apos;icona dal browser e la trovi tra le tue app.</p>
            </div>
            <InstallGuide />
          </div>
        </section>

        <section className="section section-tight" aria-labelledby="dentro-title">
          <div className="wrap">
            <div className="head">
              <h2 id="dentro-title">Cosa ci trovi dentro.</h2>
            </div>
            <ul className="appg-shots">
              {SHOTS.map((s) => (
                <li key={s.img}>
                  <div className="appg-shot" style={{ background: s.bg }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/immagini/telefono/app-${s.img}.jpg`} alt={`Schermata dell'app: ${s.title}`} width={780} height={1500} loading="lazy" />
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section section-tight" aria-labelledby="faq-title">
          <div className="wrap faq-grid">
            <div>
              <h2 id="faq-title">Prima di scaricarla.</h2>
            </div>
            <div className="faq">
              {FAQS.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
