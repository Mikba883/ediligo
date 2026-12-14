import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Percorso } from "@/components/Percorso";
import { PhoneApp } from "@/components/PhoneApp";
import { SidePromo } from "@/components/SidePromo";
import { SlideCta } from "@/components/SlideCta";
import { SavingsReceipt } from "@/components/SavingsReceipt";
import { Footer, TopBar } from "@/components/Site";
import { agencyRate, euro, unico, vatRate } from "@/lib/site";

// Esempio del riquadro dei prezzi: provvigione di un'agenzia su una casa da 400.000 €.
const agencyExample = Math.round(400000 * agencyRate * (1 + vatRate));

// Variante B della home, più semplice: una sola azione, la consulenza gratuita.
// La variante A (con la valutazione) è in app/v1/page.tsx e resta online per i test A/B.

const CONSULENZA = { href: "/consulenza", label: "Consulenza gratuita", short: "Consulenza" };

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
    text: "Rivede il tuo caso quando esce dal modello: eredità, più proprietari, mutuo da chiudere.",
    src: "/immagini/team/team-06-firma-contratto.jpg",
    alt: "Firma di un contratto su una scrivania",
  },
];

const faqs = [
  {
    q: "Cos'è la consulenza gratuita?",
    a: "Rispondi a qualche domanda sulla casa (2 minuti), poi ti chiamiamo noi. Ti diciamo cosa ti serve per vendere e cosa potrebbe bloccarti, e fissiamo il sopralluogo del tecnico. Non paghi niente e non ti impegni a niente.",
  },
  {
    q: "Dove lavorate?",
    a: "Per ora solo nel Comune di Milano: è lì che i nostri tecnici fanno il sopralluogo e conoscono Comune e Catasto. Se la tua casa è altrove, lasciaci comunque il contatto: ti avvisiamo quando arriviamo anche lì.",
  },
  {
    q: "Ediligo è un'agenzia?",
    a: "No. Non cerchiamo acquirenti al posto tuo, non trattiamo il prezzo e non prendiamo percentuali. Ti diamo uno strumento e, quando servono, dei professionisti con un preventivo chiaro.",
  },
  {
    q: "L'AI firma o certifica i documenti?",
    a: "No. L'AI legge, incrocia, prepara e organizza. Le firme e le certificazioni restano a notaio, geometra, certificatore e avvocato.",
  },
  {
    q: "E se i documenti non sono in regola?",
    a: "Meglio saperlo adesso che davanti al notaio. Il semaforo ti dice cosa non torna; ti diciamo quale servizio extra serve e quanto costa, con un preventivo scritto prima di iniziare. Decidi tu.",
  },
  {
    q: "Quanto costa?",
    a: `Il ${unico.title} costa ${euro(unico.price)} una volta sola: sopralluogo, verifica dei documenti, attestazione per l'annuncio, proposta d'acquisto e documenti pronti per il notaio. Niente provvigione, niente abbonamento. La consulenza è gratis. Eventuali pratiche, regolarizzazioni, nuovi APE e prestazioni tecniche aggiuntive te li preventiviamo prima, per iscritto.`,
  },
];

export default function Home() {
  return (
    <>
      <TopBar promo="consulenza" account="/area" />
      <main id="contenuto">
        <section className="hero hero-b">
          <div className="wrap hero-grid">
            <div>
              <h1>
                Vendi casa da privato. <span className="soft">Al resto pensiamo noi.</span>
              </h1>
              <p className="sub">
                Tutti gli strumenti per preparare e completare la vendita del tuo immobile, senza intermediari. Per ora nel
                Comune di Milano.
              </p>
              <div className="hero-actions">
                <Link href={CONSULENZA.href} className="btn btn-blue btn-lg hero-main">
                  <Icon name="home" size={22} />
                  Inizia a vendere casa
                  <Icon name="arrow" size={22} />
                </Link>
                <Link href={CONSULENZA.href} className="btn btn-soft btn-lg">
                  <Icon name="calendar" size={20} />
                  Richiedi una consulenza gratuita
                </Link>
              </div>
              <a href="#prezzi" className="hero-pack">
                <span className="hero-pack-ico" aria-hidden="true">
                  <Icon name="doc" size={28} />
                </span>
                <span className="hero-pack-text">
                  <strong>{unico.title}</strong>
                  Verifica documenti, sopralluogo e proposta d&apos;acquisto.
                </span>
                <span className="hero-pack-price">{euro(unico.price)}</span>
              </a>
            </div>
            <PhoneApp />
          </div>
        </section>

        <section className="section" id="servizi" aria-labelledby="servizi-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="servizi-title">Tutto quello che ti serve per arrivare al rogito, a soli {euro(unico.price)}.</h2>
              <p className="sub">
                Il servizio semplice e sicuro che ti accompagna in tutte le fasi della vendita, senza agenzia e senza
                commissioni.
              </p>
            </div>
            <Percorso />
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
              <h2 id="pro-title">Un team di professionisti a prova di click.</h2>
              <p className="sub">Geometra, certificatore e avvocato solo quando servono, con un preventivo prima di iniziare. Ricevono i tuoi documenti già in ordine.</p>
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

        <section className="section section-tight" id="risparmio" aria-labelledby="risparmio-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="risparmio-title">Quanto risparmi senza agenzia?</h2>
              <p className="sub">Il conto della vendita, riga per riga.</p>
            </div>
            <SavingsReceipt cta={{ href: "/consulenza", label: "Chiedi la consulenza gratuita" }} />
          </div>
        </section>

        <section className="section section-tight" id="prezzi" aria-labelledby="prezzi-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="prezzi-title">Quanto costa.</h2>
              <p className="sub">Un solo pacchetto, pagato una volta sola. Niente provvigione. La consulenza è gratis.</p>
            </div>
            <div className="plan">
              <div className="plan-price">
                <p className="plan-name">{unico.title}</p>
                <div className="plan-amount">{euro(unico.price)}</div>
                <p className="plan-once">una volta sola · IVA inclusa</p>
                <p className="plan-summary">{unico.summary}</p>
                <div className="plan-example">
                  <p className="plan-example-title">Esempio: casa da 400.000 €</p>
                  <ul className="plan-vs">
                    <li>
                      <span>Agenzia (3% + IVA)</span>
                      <s>{euro(agencyExample)}</s>
                    </li>
                    <li>
                      <span>Con Ediligo</span>
                      <strong>{euro(unico.price)}</strong>
                    </li>
                    <li className="plan-vs-save">
                      <span>Ti restano in tasca</span>
                      <strong>+{euro(agencyExample - unico.price)}</strong>
                    </li>
                  </ul>
                </div>
                <Link href={CONSULENZA.href} className="btn btn-white">
                  Inizia a vendere casa <Icon name="arrow" size={18} />
                </Link>
                <p className="plan-free">
                  <Icon name="check" size={14} stroke={3} /> Prima ti chiamiamo, gratis. Decidi dopo.
                </p>
              </div>
              <div className="plan-groups">
                {unico.groups.map((g) => (
                  <PlanGroup key={g.title} g={g} />
                ))}
              </div>
            </div>
            <p className="pack-note">
              <span aria-hidden="true">i</span>
              {unico.excluded}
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
                  <SlideCta dark href={CONSULENZA.href} label="Inizia a vendere casa" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <SidePromo variant="consulenza" />
    </>
  );
}

function PlanGroup({ g }: { g: (typeof unico.groups)[number] }) {
  return (
    <div className="plan-group">
      <h3>
        <span className="plan-ico" aria-hidden="true">
          <Icon name={g.icon} size={18} />
        </span>
        {g.title}
      </h3>
      <ul>
        {g.items.map((i) => (
          <li key={i}>
            <span className="tick">
              <Icon name="check" size={13} stroke={3} />
            </span>
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}
