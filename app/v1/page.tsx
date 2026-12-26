import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PhoneHero } from "@/components/PhoneHero";
import { SlideCta } from "@/components/SlideCta";
import { SidePromo } from "@/components/SidePromo";
import { Timeline } from "@/components/Timeline";
import { CommissionCalc } from "@/components/CommissionCalc";
import { Footer, TopBar } from "@/components/Site";
import { agencyRate, euro, packages, upgradeEuro, vatRate } from "@/lib/site";

const faqs = [
  {
    q: "Ediligo è un'agenzia?",
    a: "No. Non cerchiamo acquirenti al posto tuo, non trattiamo il prezzo e non prendiamo percentuali. Ti diamo un'app e dei professionisti, a prezzo fisso. La vendita resta tua.",
  },
  {
    q: "Quanto costa?",
    a: "Un prezzo fisso, pagato una volta sola: niente provvigione e niente abbonamento. Chi compra casa non paga niente a Ediligo.",
  },
  {
    q: "La valutazione è affidabile?",
    a: "Partiamo dalle quotazioni OMI dell'Agenzia delle Entrate per la tua zona e le correggiamo con le caratteristiche della casa. Ti mostriamo ogni passaggio. È una stima, non una perizia: se ti serve una perizia firmata, la fa un tecnico del network.",
  },
  {
    q: "E se i documenti non sono in regola?",
    a: "Meglio saperlo adesso che davanti al notaio. Il geometra ti spiega cosa non torna e quanto costa sistemarlo, con un preventivo scritto. Decidi tu.",
  },
  {
    q: "Le foto con l'AI non ingannano chi compra?",
    a: "Miglioriamo luce, colori e prospettiva. L'arredo virtuale è sempre dichiarato nell'annuncio. Non nascondiamo difetti e non cambiamo le misure: chi visita trova la casa delle foto.",
  },
  {
    q: "Devo dare a qualcuno le chiavi di casa?",
    a: "No. Le visite le fai tu, quando vuoi tu. È in arrivo la segretaria virtuale: risponde al posto tuo e ti manda le richieste, così il tuo numero resta privato.",
  },
];

const portals = [
  // Versioni monocromatiche, tutte dello stesso colore; altezza scelta perché pesino uguale a colpo d'occhio
  { name: "Immobiliare.it", src: "/immagini/loghi/logo-immobiliare-it-mono.png", w: 423, h: 70, show: 24 },
  { name: "Idealista", src: "/immagini/loghi/logo-idealista-mono.png", w: 580, h: 108, show: 25 },
  { name: "Casa.it", src: "/immagini/loghi/logo-casa-it-mono.png", w: 430, h: 145, show: 34 },
  { name: "Subito", src: "/immagini/loghi/logo-subito-mono.png", w: 658, h: 156, show: 29 },
];

const pros = [
  {
    title: "Geometra",
    text: "Controlla che la casa corrisponda alle carte e, se serve, sistema le pratiche in Comune.",
    src: "/immagini/team/team-03-ingegnere-cantiere.jpg",
    alt: "Tecnico con il casco in un cantiere",
  },
  {
    title: "Certificatore APE",
    text: "Sopralluogo e attestato energetico, fissati da noi. Nel piano Assistito.",
    src: "/immagini/team/team-05-ingegneri-sopralluogo.jpg",
    alt: "Due tecnici durante un sopralluogo",
  },
  {
    title: "Avvocato",
    text: "Rilegge proposta e compromesso prima che tu firmi. Niente sorprese dal notaio.",
    src: "/immagini/team/team-06-firma-contratto.jpg",
    alt: "Firma di un contratto su una scrivania",
  },
];


// Variante A (la home di prima, con la valutazione): resta online per i test A/B.
export const metadata: Metadata = { robots: { index: false } };

export default function HomeValutazione() {
  return (
    <>
      <TopBar promo home="/v1" account="/casa" />
      <main id="contenuto">
        {/* Apertura: poche parole, un gesto */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1>
                Vendi casa da privato.
                <span className="soft">Senza stress</span>
              </h1>
              <p className="sub">Valutazione, documenti, annuncio e visite in un&apos;app. La provvigione resta a te.</p>
              <div className="hero-slide">
                <SlideCta />
                <p className="hero-alt">
                  Gratis, in 2 minuti. Parti da dove vuoi: <Link href="/valuta?da=link">link dell&apos;annuncio</Link>,{" "}
                  <Link href="/valuta?da=documenti">visura</Link> o <Link href="/valuta">qualche domanda</Link>.
                </p>
              </div>
            </div>
            <PhoneHero />
          </div>
        </section>

        {/* Portali */}
        <section className="portals" aria-labelledby="portali-title">
          <div className="wrap portals-row">
            <p id="portali-title">Pubblichi tu, come privato, dove cercano tutti</p>
            <ul>
              {portals.map((p) => (
                <li key={p.name}>
                  <Image src={p.src} alt={p.name} width={p.w} height={p.h} style={{ height: p.show }} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Servizi: il percorso in 7 passi */}
        <section className="section" id="servizi" aria-labelledby="servizi-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="servizi-title">Tutto quello che fa un&apos;agenzia. Tranne la provvigione</h2>
              <p className="sub">Sette passi dalla valutazione al rogito: cosa succede, quanto ci vuole, chi ti aiuta e cosa fai tu.</p>
            </div>
            <Timeline />
          </div>
        </section>

        {/* Professionisti */}
        <section className="section section-tight" aria-labelledby="pro-title">
          <div className="wrap">
            <div className="head">
              <h2 id="pro-title">E quando serve una firma, un professionista</h2>
              <p className="sub">Sempre a prezzo fisso. Nessuna sorpresa.</p>
            </div>
            <div className="pros">
              {pros.map((p) => (
                <article key={p.title} className="pro">
                  <div className="pro-media">
                    <Image src={p.src} alt={p.alt} fill sizes="(max-width: 760px) 100vw, 380px" />
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Numeri */}
        <section className="section section-tight" aria-label="Ediligo in numeri">
          <div className="wrap">
            <dl className="numbers">
              <div>
                <dt>di provvigione sulla vendita</dt>
                <dd>0%</dd>
              </div>
              <div>
                <dt>per sapere quanto vale</dt>
                <dd>2 minuti</dd>
              </div>
              <div>
                <dt>che ti restano in tasca su una casa da 450.000 € rispetto all&apos;agenzia</dt>
                <dd>{euro(Math.round((450000 * agencyRate * (1 + vatRate) - packages.find((p) => p.id === "base")!.price) / 500) * 500)}</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Calcolo della provvigione */}
        <section className="section section-tight" aria-label="Calcolo della provvigione">
          <div className="wrap">
            <CommissionCalc />
          </div>
        </section>

        {/* Prezzi */}
        <section className="section section-tight" id="prezzi" aria-labelledby="prezzi-title">
          <div className="wrap">
            <div className="head">
              <h2 id="prezzi-title">Un prezzo fisso. Niente percentuali</h2>
              <p className="sub">
                Valuti casa gratis. Scegli un piano solo quando ti serve, e lo paghi una volta sola.
              </p>
            </div>
            <div className="prices">
              {packages.map((p) => (
                <div key={p.id} className={`price-card${p.id === "completo" ? " hot" : ""}`}>
                  {p.id === "completo" && <span className="pill">Consigliato</span>}
                  <h3>{p.name}</h3>
                  <div className="amount">{p.price === 0 ? "Gratis" : euro(p.price)}</div>
                  <p style={{ opacity: 0.85 }}>{p.summary}</p>
                  <ul>
                    {p.includes.map((i) => (
                      <li key={i}>
                        <span className="tick">
                          <Icon name="check" size={13} stroke={3} />
                        </span>
                        {i}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={p.id === "gratis" ? "/valuta" : `/valuta?pacchetto=${p.id}`}
                    className={`btn ${p.id === "completo" ? "btn-white" : "btn-ink"}`}
                  >
                    {p.id === "gratis" ? "Valuta casa gratis" : `Inizia con ${p.name}`}
                  </Link>
                </div>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: "1rem" }}>
              Hai già l&apos;Essenziale? Passi all&apos;Assistito pagando solo la differenza: {euro(upgradeEuro)}. Prezzi IVA
              inclusa. Sanatorie e casi particolari (mutuo da chiudere, eredità, edilizia convenzionata…) hanno un preventivo a parte, sempre a prezzo fisso.
            </p>
          </div>
        </section>

        {/* Domande */}
        <section className="section section-tight" id="domande" aria-labelledby="faq-title">
          <div className="wrap faq-grid">
            <div>
              <h2 id="faq-title">Le domande che ci fanno tutti</h2>
            </div>
            <div className="faq">
              {faqs.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Chiusura */}
        <section className="section section-tight">
          <div className="wrap">
            <div className="closing closing-photo">
              <Image src="/immagini/team/team-09-consegna-chiavi.jpg" alt="" fill sizes="(max-width: 1200px) 100vw, 1180px" className="closing-bg" />
              <div className="closing-inner">
                <h2>Quanto vale casa tua? Scoprilo in 2 minuti</h2>
                <p className="sub">Link dell&apos;annuncio, visura o qualche domanda: scegli tu da dove partire.</p>
                <div className="closing-form">
                  <SlideCta dark />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <SidePromo />
    </>
  );
}
