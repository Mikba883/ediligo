import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SlideCta } from "@/components/SlideCta";
import { CommissionCalc } from "@/components/CommissionCalc";
import { Footer, TopBar } from "@/components/Site";
import { euro, packages, upgradeEuro } from "@/lib/site";

// Variante B della home, più semplice: una sola azione, la consulenza gratuita.
// La variante A (con la valutazione) è in app/v1/page.tsx e resta online per i test A/B.

const CONSULENZA = { href: "/consulenza", label: "Consulenza gratuita", short: "Consulenza" };

const does = [
  {
    icon: "doc",
    title: "Legge i documenti",
    text: "Rogito o successione, visura, planimetria, ipoteche, APE e pratiche del Comune: ne estrae i dati che contano.",
  },
  {
    icon: "target",
    title: "Li incrocia",
    text: "Confronta intestatari, ipoteche, planimetria e progetto approvato, e ti dà il semaforo.",
  },
  {
    icon: "list",
    title: "Prepara le richieste",
    text: "Delega per il Comune, accesso agli atti, rettifica catastale, proposta e preliminare già compilati.",
  },
  {
    icon: "calendar",
    title: "Organizza",
    text: "Documenti in ordine e schede pronte per geometra, certificatore e notaio. Tu sai sempre cosa viene dopo.",
  },
];

const lights = [
  {
    light: "verde",
    dot: "🟢",
    title: "Tutto torna",
    text: "Intestatari giusti, nessuna ipoteca, APE valido. Puoi andare avanti.",
  },
  {
    light: "giallo",
    dot: "🟡",
    title: "Da gestire",
    text: "Mutuo da chiudere, eredità da controllare, casa comprata da meno di 5 anni, APE vicino alla scadenza. Ti diciamo cosa fare.",
  },
  {
    light: "rosso",
    dot: "🔴",
    title: "Serve un professionista",
    text: "Intestatario diverso dal venditore, planimetria diversa dalla casa, lavori senza pratica. Ti mettiamo in contatto con chi lo sistema.",
  },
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
    text: "Sopralluogo e attestato energetico, fissati da noi.",
    src: "/immagini/team/team-05-ingegneri-sopralluogo.jpg",
    alt: "Due tecnici durante un sopralluogo",
  },
  {
    title: "Avvocato",
    text: "Rilegge proposta e compromesso prima che tu firmi.",
    src: "/immagini/team/team-06-firma-contratto.jpg",
    alt: "Firma di un contratto su una scrivania",
  },
];

const faqs = [
  {
    q: "Cos'è la consulenza gratuita?",
    a: "Rispondi a qualche domanda sulla casa (2 minuti), poi ti chiamiamo noi. Ti diciamo cosa ti serve per vendere e cosa potrebbe bloccarti. Non paghi niente e non ti impegni a niente.",
  },
  {
    q: "Ediligo è un'agenzia?",
    a: "No. Non cerchiamo acquirenti al posto tuo, non trattiamo il prezzo e non prendiamo percentuali. Ti diamo uno strumento e dei professionisti, a prezzo fisso.",
  },
  {
    q: "L'AI firma o certifica i documenti?",
    a: "No. L'AI legge, incrocia, prepara e organizza. Le firme e le certificazioni restano a notaio, geometra, certificatore e avvocato.",
  },
  {
    q: "E se i documenti non sono in regola?",
    a: "Meglio saperlo adesso che davanti al notaio. Il semaforo ti dice cosa non torna; il geometra ti spiega quanto costa sistemarlo, con un preventivo scritto. Decidi tu.",
  },
  {
    q: "Chi paga?",
    a: "Solo tu, e solo il piano che scegli. La consulenza è gratis, chi compra non paga niente a Ediligo.",
  },
];

export default function Home() {
  const paid = packages.filter((p) => p.id !== "gratis");
  return (
    <>
      <TopBar cta={CONSULENZA} account="/area" />
      <main id="contenuto">
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1>
                Vendi casa da privato.
                <span className="soft">Senza stress.</span>
              </h1>
              <p className="sub">
                Controlliamo i documenti, prepariamo le richieste e ti affianchiamo i professionisti. La provvigione resta a
                te.
              </p>
              <div className="hero-slide">
                <SlideCta href={CONSULENZA.href} label="Scorri per la consulenza gratuita" />
                <p className="hero-alt">
                  Gratis. Qualche domanda sulla casa, poi ti chiamiamo noi. <Link href="/consulenza">Inizia ora</Link>
                </p>
              </div>
            </div>
            <div className="hero-check" aria-label="Esempio di semaforo dei documenti" role="img">
              <div className="semaforo is-giallo" aria-hidden="true">
                <div className="semaforo-head">
                  <span className="semaforo-dot">🟡</span>
                  <strong>Da gestire</strong>
                </div>
                <ul className="semaforo-items">
                  <li>
                    <span>🟡</span>
                    <span>
                      C&apos;è un&apos;ipoteca: il mutuo va chiuso al rogito. <small>· Banca</small>
                    </span>
                  </li>
                  <li>
                    <span>🟢</span>
                    <span>Il venditore è tra gli intestatari.</span>
                  </li>
                  <li>
                    <span>🟢</span>
                    <span>APE valido fino al 3 marzo 2031.</span>
                  </li>
                  <li>
                    <span>🟢</span>
                    <span>Progetto approvato e planimetria corrispondono.</span>
                  </li>
                </ul>
                <p className="small muted">Letti dall&apos;AI: rogito, visura, planimetria, ipoteche, APE, pratiche.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="servizi" aria-labelledby="servizi-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="servizi-title">Quattro cose fatte bene.</h2>
              <p className="sub">
                L&apos;AI di Ediligo legge, incrocia, prepara e organizza. Non firma e non certifica nulla: quello resta ai
                professionisti.
              </p>
            </div>
            <ol className="does">
              {does.map((d, i) => (
                <li key={d.title}>
                  <span className="does-ico" aria-hidden="true">
                    <Icon name={d.icon} size={22} />
                  </span>
                  <small>{i + 1}</small>
                  <h3>{d.title}</h3>
                  <p>{d.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section section-tight" aria-labelledby="semaforo-title">
          <div className="wrap">
            <div className="head">
              <h2 id="semaforo-title">Il semaforo dei documenti.</h2>
              <p className="sub">Sai subito se puoi vendere tranquillo o cosa va sistemato prima.</p>
            </div>
            <ul className="lights">
              {lights.map((l) => (
                <li key={l.light} className={`semaforo is-${l.light}`}>
                  <div className="semaforo-head">
                    <span className="semaforo-dot" aria-hidden="true">
                      {l.dot}
                    </span>
                    <strong>{l.title}</strong>
                  </div>
                  <p>{l.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section section-tight" aria-labelledby="pro-title">
          <div className="wrap">
            <div className="head">
              <h2 id="pro-title">E quando serve una firma, un professionista.</h2>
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

        <section className="section section-tight" aria-label="Calcolo della provvigione">
          <div className="wrap">
            <CommissionCalc cta={{ href: "/consulenza", label: "Chiedi la consulenza gratuita" }} />
          </div>
        </section>

        <section className="section section-tight" id="prezzi" aria-labelledby="prezzi-title">
          <div className="wrap">
            <div className="head">
              <h2 id="prezzi-title">La consulenza è gratis. Poi un prezzo fisso.</h2>
              <p className="sub">Scegli un piano solo quando ti serve, e lo paghi una volta sola.</p>
            </div>
            <div className="prices prices-two">
              {paid.map((p) => (
                <div key={p.id} className={`price-card${p.id === "completo" ? " hot" : ""}`}>
                  {p.id === "completo" && <span className="pill">Consigliato</span>}
                  <h3>{p.name}</h3>
                  <div className="amount">{euro(p.price)}</div>
                  <p style={{ opacity: 0.85 }}>{p.summary}</p>
                  <ul>
                    {p.points.map((i) => (
                      <li key={i}>
                        <span className="tick">
                          <Icon name="check" size={13} stroke={3} />
                        </span>
                        {i}
                      </li>
                    ))}
                  </ul>
                  <Link href={CONSULENZA.href} className={`btn ${p.id === "completo" ? "btn-white" : "btn-ink"}`}>
                    Parti dalla consulenza gratuita
                  </Link>
                </div>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: "1rem" }}>
              Hai già l&apos;Essenziale? Passi all&apos;Assistito pagando solo la differenza: {euro(upgradeEuro)}. Prezzi IVA
              inclusa. Sanatorie e casi particolari hanno un preventivo a parte, sempre a prezzo fisso.
            </p>
          </div>
        </section>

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

        <section className="section section-tight">
          <div className="wrap">
            <div className="closing closing-photo">
              <Image
                src="/immagini/team/team-09-consegna-chiavi.jpg"
                alt=""
                fill
                sizes="(max-width: 1200px) 100vw, 1180px"
                className="closing-bg"
              />
              <div className="closing-inner">
                <h2>Prima di vendere, una chiacchierata gratis.</h2>
                <p className="sub">Qualche domanda sulla casa, poi ti chiamiamo noi e ti diciamo da dove partire.</p>
                <div className="closing-form">
                  <SlideCta dark href={CONSULENZA.href} label="Scorri per la consulenza gratuita" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
