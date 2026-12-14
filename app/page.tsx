import Image from "next/image";
import Link from "next/link";
import { Confronto } from "@/components/Confronto";
import { Icon } from "@/components/Icon";
import { MappaMilano } from "@/components/MappaMilano";
import { PhoneHero } from "@/components/PhoneHero";
import { SidePromo } from "@/components/SidePromo";
import { SlideCta } from "@/components/SlideCta";
import { SavingsReceipt } from "@/components/SavingsReceipt";
import { Sigillo } from "@/components/Sigillo";
import { Timeline, type Step } from "@/components/Timeline";
import { Footer, TopBar } from "@/components/Site";
import { agencyRate, euro, unico, vatRate } from "@/lib/site";

// Variante B della home, più semplice: una sola azione, la consulenza gratuita.
// La variante A (con la valutazione) è in app/v1/page.tsx e resta online per i test A/B.

const CONSULENZA = { href: "/consulenza", label: "Consulenza gratuita", short: "Consulenza" };

// Il percorso della home B: i cinque passi, dal sopralluogo al notaio. Per ora solo nel Comune di Milano.
const steps: Step[] = [
  {
    title: "Prenota il sopralluogo",
    text: "Un architetto o un tecnico viene a casa e verifica il tuo immobile.",
    when: "1–2 settimane",
    who: "Architetto o tecnico",
    you: "Apri la porta",
    src: "/immagini/team/team-05-ingegneri-sopralluogo.jpg",
    alt: "Tecnici durante un sopralluogo",
  },
  {
    title: "Verifica della documentazione",
    text: "Controlliamo tutta la documentazione necessaria: planimetria, visura catastale, conformità urbanistica e APE (Attestato di Prestazione Energetica).",
    when: "Dopo il sopralluogo",
    who: "Tecnico e AI",
    you: "Carichi i documenti",
    src: "/immagini/team/team-04-progetto-architetto.jpg",
    alt: "Planimetria su un tavolo da lavoro",
  },
  {
    title: "Metti in vendita la tua casa",
    text: "Pubblichi tu la casa sui principali portali immobiliari (Immobiliare.it, Idealista, Subito) con l'attestazione «Documentazione verificata Ediligo».",
    when: "Finché serve",
    who: "L'app",
    you: "Pubblichi e fai vedere casa",
    src: "/immagini/annunci/annunci-03-soggiorno-luminoso.jpg",
    alt: "Soggiorno pronto per le foto",
  },
  {
    title: "Crea la proposta d'acquisto",
    text: "Generi la proposta d'acquisto in modo semplice, guidato e professionale.",
    when: "All'offerta",
    who: "L'app",
    you: "Decidi tu il prezzo",
    src: "/immagini/team/team-06-firma-contratto.jpg",
    alt: "Firma di una proposta d'acquisto",
  },
  {
    title: "Invia i documenti al notaio",
    text: "Tutta la documentazione è raccolta e pronta da inviare al notaio di fiducia dell'acquirente.",
    when: "Prima del rogito",
    who: "Notaio",
    you: "Firmi e incassi",
    src: "/immagini/team/team-08-notaio-firma.jpg",
    alt: "Firma dal notaio",
  },
];

const portals = [
  // Versioni monocromatiche, tutte dello stesso colore; altezza scelta perché pesino uguale a colpo d'occhio
  { name: "Immobiliare.it", src: "/immagini/loghi/logo-immobiliare-it-mono.png", w: 423, h: 70, show: 24 },
  { name: "Idealista", src: "/immagini/loghi/logo-idealista-mono.png", w: 580, h: 108, show: 25 },
  { name: "Casa.it", src: "/immagini/loghi/logo-casa-it-mono.png", w: 430, h: 145, show: 34 },
  { name: "Subito", src: "/immagini/loghi/logo-subito-mono.png", w: 658, h: 156, show: 29 },
];

// Cosa ci guadagna chi compra una casa con il sigillo Ediligo.
const buyer = [
  {
    icon: "percent",
    title: "Zero provvigione anche per chi compra",
    text: `Niente agenzia, quindi niente commissione: su una casa da 400.000 € sono circa ${euro(Math.round(400000 * agencyRate * (1 + vatRate)))} risparmiati.`,
  },
  {
    icon: "shield",
    title: "Zero sorprese",
    text: "Planimetria, visura catastale, conformità urbanistica e APE controllati da un tecnico prima delle visite.",
  },
  {
    icon: "user",
    title: "Proprietario verificato",
    text: "Controlliamo intestatari e ipoteche: sai con chi tratti e cosa compri.",
  },
  {
    icon: "doc",
    title: "Tutto pronto per il notaio",
    text: "Documenti già in ordine per il tuo notaio e per la banca del mutuo. Si arriva al rogito più in fretta.",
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
    a: `Un solo pacchetto, tutto incluso: ${euro(unico.price)} una volta sola, IVA inclusa. Niente provvigione, niente abbonamento, niente costi nascosti. La consulenza è gratis. Se la tua casa ha bisogno di un professionista (geometra, certificatore, avvocato) te lo diciamo prima, con un preventivo scritto.`,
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
                Vendi casa a Milano da privato.
                <span className="soft">Senza stress.</span>
              </h1>
              <p className="sub">
                Controlliamo i documenti, prepariamo le richieste e ti affianchiamo i professionisti. La provvigione resta a
                te.
              </p>
              <div className="hero-slide">
                <SlideCta href={CONSULENZA.href} label="Inizia la consulenza gratuita" />
                <p className="hero-alt">
                  Gratis. Qualche domanda sulla casa, poi ti chiamiamo noi. <Link href="/consulenza">Inizia ora</Link>
                </p>
              </div>
            </div>
            <PhoneHero />
          </div>
        </section>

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

        <section className="section" id="servizi" aria-labelledby="servizi-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="servizi-title">Tutto quello che fa un&apos;agenzia. Tranne la provvigione.</h2>
              <p className="sub">
                Dalla consulenza al rogito: dopo la chiacchierata gratuita un tecnico viene sempre a vedere la casa, poi ti seguiamo
                solo nei passaggi che servono davvero. Per ora seguiamo le case nel Comune di Milano. L&apos;AI
                legge, incrocia, prepara e organizza; firme e certificati restano ai professionisti.
              </p>
            </div>
            <Timeline steps={steps} />
          </div>
        </section>

        <section className="section section-tight" id="confronto" aria-labelledby="confronto-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="confronto-title">Agenzia, fai da te o Ediligo?</h2>
              <p className="sub">Le stesse cose, messe una accanto all&apos;altra. L&apos;esempio è una casa da 400.000 €.</p>
            </div>
            <Confronto />
          </div>
        </section>

        <section className="section garanzia" aria-labelledby="garanzia-title">
          <div className="wrap garanzia-grid">
            <div className="garanzia-seal">
              <Sigillo size={260} />
            </div>
            <div>
              <p className="eyebrow">Il sigillo Ediligo</p>
              <h2 id="garanzia-title">Una garanzia anche per chi compra.</h2>
              <p className="sub">
                Il sigillo va sull&apos;annuncio quando i documenti della casa sono stati controllati. Chi compra lo vede subito: la
                casa è a posto e chi vende è affidabile.
              </p>
              <ul className="garanzia-list">
                {buyer.map((b) => (
                  <li key={b.title}>
                    <span className="garanzia-ico" aria-hidden="true">
                      <Icon name={b.icon} size={22} />
                    </span>
                    <div>
                      <strong>{b.title}</strong>
                      <p>{b.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="small garanzia-note">
                Il sigillo attesta i controlli fatti da Ediligo prima della pubblicazione. Non sostituisce le verifiche del notaio.
              </p>
            </div>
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

        <section className="section mappa-section" id="dove" aria-labelledby="dove-title">
          <div className="wrap">
            <div className="head head-center">
              <p className="eyebrow">Dove siamo</p>
              <h2 id="dove-title">Partiamo da Milano.</h2>
              <p className="sub">
                Oggi seguiamo le case nel Comune di Milano, con tecnici che conoscono ogni quartiere, il Comune e il Catasto. Poi
                arriviamo nel resto della Città metropolitana.
              </p>
            </div>
            <MappaMilano />
            <ul className="map3d-legend">
              <li>
                <i className="is-on" /> Comune di Milano: attivo
              </li>
              <li>
                <i /> Città metropolitana: in arrivo
              </li>
            </ul>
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
              <p className="sub">Un solo pacchetto, tutto incluso, pagato una volta sola. Niente provvigione. La consulenza è gratis.</p>
            </div>
            <div className="plan">
              <div className="plan-price">
                <p className="plan-name">Tutto incluso</p>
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
                {unico.groups.slice(0, 2).map((g) => (
                  <PlanGroup key={g.title} g={g} />
                ))}
                {/* Al posto di "Annuncio e visite" (per ora non c'è): i professionisti quando servono. */}
                <div className="plan-group plan-group-alone">
                  <h3>
                    <span className="plan-ico" aria-hidden="true">
                      <Icon name="users" size={18} />
                    </span>
                    Mai da solo
                  </h3>
                  <p>
                    Se il semaforo trova qualcosa da sistemare, ti affianchiamo noi il professionista giusto: geometra, certificatore
                    APE o avvocato. Ti diciamo prima cosa serve e quanto costa, con un preventivo scritto. Decidi tu.
                  </p>
                </div>
                {unico.groups.slice(2).map((g) => (
                  <PlanGroup key={g.title} g={g} />
                ))}
              </div>
            </div>
            <p className="small muted plan-excluded">{unico.excluded}</p>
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
                  <SlideCta dark href={CONSULENZA.href} label="Inizia la consulenza gratuita" />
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
