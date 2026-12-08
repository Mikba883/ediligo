import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PhoneHero } from "@/components/PhoneHero";
import { PhotoCompare } from "@/components/PhotoCompare";
import { StickyCta } from "@/components/AddressCta";
import { SlideCta } from "@/components/SlideCta";
import { CommissionCalc } from "@/components/CommissionCalc";
import { Footer, TopBar } from "@/components/Site";
import { depositEuro, euro, packages, upgradeEuro } from "@/lib/site";

const faqs = [
  {
    q: "Ediligo è un'agenzia?",
    a: "No. Non cerchiamo acquirenti al posto tuo, non trattiamo il prezzo e non prendiamo percentuali. Ti diamo un'app e dei professionisti, a prezzo fisso. La vendita resta tua.",
  },
  {
    q: "Chi paga?",
    a: "Solo tu, e solo il pacchetto che scegli. Chi compra casa non paga niente a Ediligo.",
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
    a: "No. Le visite le fai tu, quando vuoi tu. La segretaria AI ti manda solo persone già filtrate e prenota negli orari che hai scelto.",
  },
];

const portals = [
  { name: "Immobiliare.it", src: "/immagini/loghi/logo-immobiliare-it.png", w: 599, h: 314 },
  { name: "Idealista", src: "/immagini/loghi/logo-idealista.png", w: 738, h: 264 },
  { name: "Casa.it", src: "/immagini/loghi/logo-casa-it.png", w: 738, h: 210 },
  { name: "Subito", src: "/immagini/loghi/logo-subito.png", w: 738, h: 222 },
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
    text: "Sopralluogo e attestato energetico, fissati da noi. Nel pacchetto Completo.",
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

const steps = [
  {
    title: "Scopri quanto vale",
    text: "Incolli il link, carichi la visura o rispondi a qualche domanda. Il valore lo vedi subito.",
    src: "/immagini/annunci/annunci-02-soggiorno.jpg",
    alt: "Soggiorno luminoso con divano e tavolino",
  },
  {
    title: "Prepariamo tutto",
    text: "Documenti controllati, APE, annuncio e foto. Lo pubblichi tu dal tuo account, come privato.",
    src: "/immagini/annunci/annunci-04-cucina-moderna.jpg",
    alt: "Cucina moderna con isola e sgabelli",
  },
  {
    title: "Vendi alle tue condizioni",
    text: "Visite filtrate, proposta e compromesso preparati, avvocato se serve. Tu firmi e tieni la provvigione.",
    src: "/immagini/team/team-08-notaio-firma.jpg",
    alt: "Firma dal notaio",
  },
];

export default function Home() {
  return (
    <>
      <TopBar />
      <main id="contenuto">
        {/* Apertura: poche parole, un gesto */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1>
                Vendi casa da privato.
                <span className="soft">Senza stress.</span>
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
                  <Image src={p.src} alt={p.name} width={p.w} height={p.h} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Servizi: una cosa per volta, un'immagine che la racconta */}
        <section className="section" id="servizi" aria-labelledby="servizi-title">
          <div className="wrap">
            <div className="head">
              <h2 id="servizi-title">Tutto quello che fa un&apos;agenzia. Tranne la provvigione.</h2>
            </div>

            <div className="features">
              <article className="feature">
                <div className="feature-media">
                  <Image src="/immagini/annunci/annunci-09-palazzo-storico.jpg" alt="Palazzo d'epoca a Milano" fill sizes="(max-width: 900px) 100vw, 600px" />
                  <div className="float-card fc-bottom-left">
                    <span className="fc-label">Valore stimato</span>
                    <strong className="fc-big">440–470 mila €</strong>
                    <span className="fc-note">Annuncio consigliato 475 mila €</span>
                  </div>
                </div>
                <div className="feature-text">
                  <span className="feature-ico t-mint">
                    <Icon name="euro" size={22} />
                  </span>
                  <h3>Sai subito quanto vale.</h3>
                  <p>Prezzi OMI della zona, case simili in vendita e le tue foto: il valore e il prezzo giusto per l&apos;annuncio.</p>
                  <Link href="/valuta" className="feature-link">
                    Valuta casa gratis
                  </Link>
                </div>
              </article>

              <article className="feature flip">
                <div className="feature-media">
                  <Image src="/immagini/team/team-04-progetto-architetto.jpg" alt="Planimetria di un appartamento su un tavolo da lavoro" fill sizes="(max-width: 900px) 100vw, 600px" />
                  <div className="float-card fc-top-right">
                    <div className="mini-row">
                      <span>Planimetria</span>
                      <span className="dot dot-ok">Ok</span>
                    </div>
                    <div className="mini-row">
                      <span>APE</span>
                      <span className="dot dot-warn">Scaduto</span>
                    </div>
                    <div className="mini-row">
                      <span>Veranda</span>
                      <span className="dot dot-bad">Da sanare</span>
                    </div>
                  </div>
                </div>
                <div className="feature-text">
                  <span className="feature-ico t-lilac">
                    <Icon name="doc" size={22} />
                  </span>
                  <h3>Documenti in regola, prima delle visite.</h3>
                  <p>Carichi visura, planimetria e APE: ti diciamo cosa manca. Se serve, un geometra va in Comune per te.</p>
                </div>
              </article>

              <article className="feature">
                <div className="feature-media feature-compare">
                  <PhotoCompare />
                </div>
                <div className="feature-text">
                  <span className="feature-ico t-sky">
                    <Icon name="spark" size={22} />
                  </span>
                  <h3>Annuncio e foto pronti da pubblicare.</h3>
                  <p>Testo scritto dall&apos;AI, luce e colori sistemati, arredo virtuale sempre dichiarato. Sposta il cursore e guarda.</p>
                </div>
              </article>

              <article className="feature flip">
                <div className="feature-media">
                  <Image src="/immagini/team/team-10-coppia-nuova-casa.jpg" alt="Coppia seduta tra gli scatoloni nella casa nuova" fill sizes="(max-width: 900px) 100vw, 600px" />
                  <div className="float-card fc-top-left chat">
                    <span className="bubble in">Ciao, è ancora disponibile?</span>
                    <span className="bubble out">Sì! Ha già un mutuo approvato?</span>
                    <span className="bubble in">Sì, fino a 420 mila</span>
                  </div>
                  <div className="float-card fc-bottom-right fc-slot">
                    <Icon name="calendar" size={18} />
                    <span>
                      <strong>Sabato, 11:00</strong>
                      Visita confermata
                    </span>
                  </div>
                </div>
                <div className="feature-text">
                  <span className="feature-ico t-butter">
                    <Icon name="chat" size={22} />
                  </span>
                  <span className="feature-tag">In arrivo</span>
                  <h3>Visite solo con chi è serio.</h3>
                  <p>La segretaria AI risponde, chiede budget e mutuo e fissa le visite negli orari che scegli tu.</p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Professionisti */}
        <section className="section section-tight" aria-labelledby="pro-title">
          <div className="wrap">
            <div className="head">
              <h2 id="pro-title">E quando serve una firma, un professionista.</h2>
              <p className="sub">Sempre a prezzo fisso, sempre di Milano. Il costo lo sai prima.</p>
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
                <dt>di Milano con i prezzi OMI ufficiali</dt>
                <dd>42 zone</dd>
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

        {/* Come funziona */}
        <section className="section section-tight" aria-labelledby="come-title">
          <div className="wrap">
            <div className="head">
              <h2 id="come-title">Da oggi al rogito, in tre mosse.</h2>
            </div>
            <ol className="steps-photo">
              {steps.map((st) => (
                <li key={st.title}>
                  <div className="step-media">
                    <Image src={st.src} alt={st.alt} fill sizes="(max-width: 760px) 100vw, 380px" />
                  </div>
                  <h3>{st.title}</h3>
                  <p>{st.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        {/* Prezzi */}
        <section className="section section-tight" id="prezzi" aria-labelledby="prezzi-title">
          <div className="wrap">
            <div className="head">
              <h2 id="prezzi-title">Un prezzo fisso. Niente percentuali.</h2>
              <p className="sub">
                Prenoti con un acconto di {euro(depositEuro)}, rimborsabile. Paghi il resto solo quando partiamo.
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
              Hai già l&apos;Annuncio? Passi al Completo pagando solo la differenza: {euro(upgradeEuro)}. Prezzi IVA
              inclusa. Sanatorie e casi particolari (mutuo da chiudere, eredità, edilizia convenzionata…) hanno un preventivo a parte, sempre a prezzo fisso.
            </p>
          </div>
        </section>

        {/* Domande */}
        <section className="section section-tight" id="domande" aria-labelledby="faq-title">
          <div className="wrap faq-grid">
            <div>
              <h2 id="faq-title">Le domande che ci fanno tutti.</h2>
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
                <h2>Quanto vale casa tua? Scoprilo in 2 minuti.</h2>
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
      <StickyCta />
    </>
  );
}
