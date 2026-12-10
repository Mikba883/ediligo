import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PhoneHero } from "@/components/PhoneHero";
import { SidePromo } from "@/components/SidePromo";
import { SlideCta } from "@/components/SlideCta";
import { SavingsReceipt } from "@/components/SavingsReceipt";
import { Timeline, type Step } from "@/components/Timeline";
import { Footer, TopBar } from "@/components/Site";
import { agencyRate, euro, extras, unico, vatRate } from "@/lib/site";

// Variante B della home, più semplice: una sola azione, la consulenza gratuita.
// La variante A (con la valutazione) è in app/v1/page.tsx e resta online per i test A/B.

const CONSULENZA = { href: "/consulenza", label: "Consulenza gratuita", short: "Consulenza" };

// Il percorso della home B: dalla consulenza gratuita al rogito, senza la valutazione.
const steps: Step[] = [
  {
    title: "Consulenza gratuita",
    text: "Rispondi a qualche domanda sulla casa e ti chiamiamo noi. Ti diciamo cosa serve per vendere e cosa potrebbe bloccarti.",
    when: "2 minuti",
    who: "Ediligo",
    you: "Rispondi a qualche domanda",
    src: "/immagini/annunci/annunci-02-soggiorno.jpg",
    alt: "Soggiorno luminoso",
  },
  {
    title: "Documenti e semaforo",
    text: "Carichi rogito, visura, planimetria, ipoteche, APE e pratiche del Comune. L'AI li legge, incrocia i dati e ti dà il semaforo.",
    when: "1–2 settimane",
    who: "L'AI e il geometra",
    you: "Carichi i documenti",
    src: "/immagini/team/team-04-progetto-architetto.jpg",
    alt: "Planimetria su un tavolo da lavoro",
  },
  {
    title: "Richieste già pronte",
    text: "Delega per il Comune, accesso agli atti e, se servono, la rettifica dei dati catastali: compilate con i dati già letti.",
    when: "Pochi minuti",
    who: "L'app",
    you: "Controlli e firmi",
    src: "/immagini/team/team-01-professionista.jpg",
    alt: "Professionista al lavoro",
  },
  {
    title: "APE e sopralluogo",
    text: "Se l'APE manca o scade, il certificatore viene a casa con la scheda e i documenti già in ordine.",
    when: "1 settimana",
    who: "Certificatore",
    you: "Apri la porta",
    src: "/immagini/team/team-05-ingegneri-sopralluogo.jpg",
    alt: "Tecnici durante un sopralluogo",
  },
  {
    title: "Annuncio e visite",
    text: "Pubblichi tu, come privato, sui portali. Fai vedere casa quando vuoi tu.",
    when: "Finché serve",
    who: "L'app",
    you: "Pubblichi e fai vedere casa",
    src: "/immagini/annunci/annunci-03-soggiorno-luminoso.jpg",
    alt: "Soggiorno pronto per le foto",
  },
  {
    title: "Proposta e preliminare",
    text: "Proposta d'acquisto e preliminare preparati su modelli controllati da un avvocato, imposte calcolate e registrazione pronta. Poi il fascicolo per il notaio.",
    when: "2–4 settimane",
    who: "L'app",
    you: "Decidi tu il prezzo",
    src: "/immagini/team/team-06-firma-contratto.jpg",
    alt: "Firma di un contratto",
  },
  {
    title: "Rogito e chiavi",
    text: "Documenti in ordine per il notaio, niente sorprese all'ultimo. Consegni le chiavi e la provvigione resta a te.",
    when: "Il giorno del rogito",
    who: "Notaio",
    you: "Firmi e incassi",
    src: "/immagini/team/team-07-firma-rogito.jpg",
    alt: "Firma dal notaio",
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
    text: "Rivede il tuo caso quando esce dal modello: eredità, più proprietari, mutuo da chiudere.",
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
    q: "Chi paga?",
    a: `Solo tu: ${euro(unico.price)} una volta sola, IVA inclusa, per il piano ${unico.name}. Gli extra solo se servono, con preventivo. La consulenza è gratis e chi compra non paga niente a Ediligo.`,
  },
];

export default function Home() {
  return (
    <>
      <TopBar promo="consulenza" account="/area" />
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
            <PhoneHero />
          </div>
        </section>

        <section className="section" id="servizi" aria-labelledby="servizi-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="servizi-title">Tutto quello che fa un&apos;agenzia. Tranne la provvigione.</h2>
              <p className="sub">
                Sette passi dalla consulenza al rogito: cosa succede, quanto ci vuole, chi ti aiuta e cosa fai tu. L&apos;AI
                legge, incrocia, prepara e organizza; firme e certificati restano ai professionisti.
              </p>
            </div>
            <Timeline steps={steps} />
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
              <h2 id="prezzi-title">Un piano. Gli extra solo se servono.</h2>
              <p className="sub">La consulenza è gratis. Poi un solo piano, pagato una volta sola. Niente provvigione.</p>
            </div>
            <div className="plan">
              <div className="plan-price">
                <p className="plan-name">{unico.name}</p>
                <div className="plan-amount">{euro(unico.price)}</div>
                <p className="plan-once">una volta sola · IVA inclusa</p>
                <p className="plan-summary">{unico.summary}</p>
                <ul className="plan-vs">
                  <li>
                    <span>Agenzia, casa da 400.000 €</span>
                    <s>{euro(Math.round(400000 * agencyRate * (1 + vatRate)))}</s>
                  </li>
                  <li>
                    <span>Con Ediligo</span>
                    <strong>{euro(unico.price)}</strong>
                  </li>
                </ul>
                <Link href={CONSULENZA.href} className="btn btn-white">
                  Parti dalla consulenza gratuita
                </Link>
                <p className="plan-free">
                  <Icon name="check" size={14} stroke={3} /> Prima ti chiamiamo, gratis. Decidi dopo.
                </p>
              </div>
              <div className="plan-groups">
                {unico.groups.map((g) => (
                  <div key={g.title} className="plan-group">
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
                ))}
              </div>
            </div>
            <p className="small muted plan-excluded">{unico.excluded}</p>

            <div className="extras" id="extra">
              <div className="extras-head">
                <h3>Servizi extra</h3>
                <p>
                  Su preventivo, non compresi nel piano. Si aggiungono all&apos;{unico.name} quando servono: Ediligo li fa fare a
                  un professionista incaricato.
                </p>
              </div>
              <table className="extras-table">
                <thead>
                  <tr>
                    <th scope="col">Servizio</th>
                    <th scope="col">Quando serve</th>
                    <th scope="col">Prezzo indicativo</th>
                  </tr>
                </thead>
                <tbody>
                  {extras.map((x) => (
                    <tr key={x.name}>
                      <th scope="row">{x.name}</th>
                      <td>{x.when}</td>
                      <td className="extras-price">{x.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="small muted extras-note">
                Prezzi indicativi. Prima di iniziare ricevi sempre un preventivo scritto.
              </p>
            </div>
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
      <SidePromo variant="consulenza" />
    </>
  );
}
