import Image from "next/image";
import Link from "next/link";
import { CodiceInput } from "@/components/CodiceInput";
import { Confronto } from "@/components/Confronto";
import { Icon } from "@/components/Icon";
import { AppPromo } from "@/components/AppPromo";
import { MappaMilano } from "@/components/MappaMilano";
import { SidePromo } from "@/components/SidePromo";
import { Fascicolo } from "@/components/Fascicolo";
import { SavingsReceipt } from "@/components/SavingsReceipt";
import { Sigillo } from "@/components/Sigillo";
import { Timeline, type Step } from "@/components/Timeline";
import { Footer, TopBar } from "@/components/Site";
import { agencyRate, euro, quotaAcquirente, unico, vatRate } from "@/lib/site";

// Variante B della home, più semplice: una sola azione, la consulenza gratuita.
// La variante A (con la valutazione) è in app/v1/page.tsx e resta online per i test A/B.

const CONSULENZA = { href: "/consulenza", label: "Consulenza gratuita", short: "Consulenza" };

// Il percorso della home B: i cinque passi, dal sopralluogo al notaio. Milano e tutta la Città metropolitana.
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
    text: "Controlliamo planimetria, visura catastale, conformità urbanistica e APE (l'attestato energetico). Se manca qualcosa, lo sai prima delle visite.",
    when: "Dopo il sopralluogo",
    who: "Tecnico e AI",
    you: "Carichi i documenti",
    src: "/immagini/team/team-04-progetto-architetto.jpg",
    alt: "Planimetria su un tavolo da lavoro",
  },
  {
    title: "Metti in vendita la tua casa",
    text: "Pubblichi tu sui principali portali, come Immobiliare.it, Idealista e Subito, con il marchio Ediligo «Documentazione verificata».",
    when: "Finché serve",
    who: "L'app",
    you: "Pubblichi e fai vedere casa",
    src: "/immagini/annunci/annunci-03-soggiorno-luminoso.jpg",
    alt: "Soggiorno pronto per le foto",
  },
  {
    title: "Crea la proposta d'acquisto",
    text: "Arriva un'offerta? Prepari la proposta nell'app, un passaggio alla volta, su un modello controllato da un avvocato.",
    when: "All'offerta",
    who: "L'app",
    you: "Decidi tu il prezzo",
    src: "/immagini/team/team-06-firma-contratto.jpg",
    alt: "Firma di una proposta d'acquisto",
  },
  {
    title: "Invia i documenti al notaio",
    text: "Tutta la documentazione è raccolta e pronta per il notaio scelto da chi compra.",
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
    title: `${euro(quotaAcquirente)} fissi, niente provvigione`,
    text: `Chi compra li paga solo quando firma il preliminare. Su una casa da 400.000 € sono circa ${euro(Math.round(400000 * agencyRate * (1 + vatRate)) - quotaAcquirente)} in meno di un'agenzia.`,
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
    a: "A Milano e in tutti i 133 comuni della Città metropolitana: i nostri tecnici vengono a fare il sopralluogo e conoscono Comuni e Catasto. Se la tua casa è altrove, lasciaci comunque il contatto: ti avvisiamo quando arriviamo anche lì.",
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
    a: "Meglio saperlo adesso che davanti al notaio. Il controllo dei documenti ti dice cosa non torna; ti diciamo quale servizio extra serve e quanto costa, con un preventivo scritto prima di iniziare. Decidi tu.",
  },
  {
    q: "Quanto costa?",
    a: `Anticipi ${euro(unico.price)} una volta sola, IVA inclusa. Quando chi compra firma il preliminare paga ${euro(quotaAcquirente)} a Ediligo, e i tuoi ${euro(unico.price)} ti vengono restituiti. Niente provvigione e niente abbonamento. Se la tua casa ha bisogno di un professionista (geometra, certificatore, avvocato) te lo diciamo prima, con un preventivo scritto.`,
  },
  {
    q: "E se la casa non si vende?",
    a: `I ${euro(unico.price)} tornano solo quando chi compra firma il preliminare. Se non si arriva al preliminare restano a copertura del lavoro fatto: sopralluogo, controllo dei documenti, annuncio.`,
  },
];

export default function Home() {
  return (
    <>
      <TopBar promo="consulenza" account="/area" over />
      <main id="contenuto">
        <section className="casa-hero-b">
          <div className="chb-photo">
            <Image src="/immagini/annunci/annunci-08-palazzo-milano.jpg" alt="Un palazzo di Milano con le persiane aperte" fill priority sizes="100vw" />
          </div>
          <div className="chb-sheet">
            <h1>
              Vendi casa <span className="soft">senza agenzia</span>
            </h1>
            <p className="chb-prezzo">
              <strong className="chb-gratis">Gratis*</strong> per chi vende
            </p>
            <p className="sub">Documenti controllati, proposta guidata, carte pronte per il notaio.</p>
            <Link href={CONSULENZA.href} className="btn btn-blue btn-lg">
              Inizia la consulenza gratuita
            </Link>
            <p className="chb-note">
              * Anticipi {euro(unico.price)}: ti tornano indietro quando chi compra firma il preliminare. Se non si arriva al
              preliminare, restano a Ediligo.
            </p>
          </div>
        </section>

        <section className="section" id="servizi" aria-labelledby="servizi-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="servizi-title">Cinque passi, dal sopralluogo al notaio</h2>
              <p className="sub">
                Un tecnico viene a vedere la casa, poi ti accompagniamo fino al rogito. A ogni passo sai cosa succede e chi ti aiuta.
              </p>
            </div>
            <Timeline steps={steps} />
          </div>
        </section>

        <AppPromo />

        <section className="section section-tight" id="confronto" aria-labelledby="confronto-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="confronto-title">Agenzia, fai da te o Ediligo?</h2>
              <p className="sub">Le stesse cose, messe una accanto all&apos;altra.</p>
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
              <h2 id="garanzia-title">Il marchio che fa fidare chi compra</h2>
              <p className="sub">
                «Documentazione verificata» va sull&apos;annuncio quando abbiamo controllato i documenti della casa. Chi compra lo
                vede prima della visita, e tu vendi con più sicurezza.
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

        <section className="section section-tight" aria-labelledby="pro-title">
          <div className="wrap">
            <div className="head">
              <h2 id="pro-title">Professionisti veri, solo quando servono</h2>
              <p className="sub">Geometra, certificatore e avvocato ricevono i tuoi documenti già in ordine. Il preventivo lo vedi prima di iniziare.</p>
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
            <p className="pros-join">
              Sei un professionista? <Link href="/professionisti">Entra nel team Ediligo</Link>
            </p>
          </div>
        </section>

        <section className="section mappa-section" id="dove" aria-labelledby="dove-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="dove-title">Milano e tutta la Città metropolitana</h2>
              <p className="sub">
                Seguiamo le case a Milano e nei 133 comuni della Città metropolitana, con tecnici che conoscono il territorio, i
                Comuni e il Catasto.
              </p>
            </div>
            <MappaMilano />
          </div>
        </section>

        <section className="section section-tight" id="risparmio" aria-labelledby="risparmio-title">
          <div className="wrap">
            <div className="head head-mid">
              <h2 id="risparmio-title">Quanto risparmi con Ediligo</h2>
              <p className="sub">Il conto della vendita, riga per riga.</p>
            </div>
            <SavingsReceipt cta={{ href: "/consulenza", label: "Chiedi la consulenza gratuita" }} />
          </div>
        </section>

        <Fascicolo />

        <section className="section section-tight" id="prezzi" aria-labelledby="prezzi-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="prezzi-title">Anticipi {euro(unico.price)}, poi ti tornano indietro</h2>
              <p className="sub">Un solo pacchetto, dal sopralluogo al notaio. Niente provvigione, la consulenza è gratis.</p>
            </div>
            <ol className="giro">
              <li>
                <span className="giro-when">All&apos;inizio</span>
                <strong>Tu anticipi {euro(unico.price)}</strong>
                <p>Partono il sopralluogo e il controllo dei documenti.</p>
              </li>
              <li>
                <span className="giro-when">Al preliminare</span>
                <strong>Chi compra paga {euro(quotaAcquirente)}</strong>
                <p>Una cifra fissa a Ediligo, al posto della provvigione di un&apos;agenzia.</p>
              </li>
              <li className="is-back">
                <span className="giro-when">Dopo la firma</span>
                <strong>Ti tornano {euro(unico.price)}</strong>
                <p>Alla fine Ediligo, a te che vendi, è costato {euro(0)}.</p>
              </li>
            </ol>
            <div className="plan">
              <div className="plan-price">
                <p className="plan-name">Pacchetto vendita Ediligo</p>
                <div className="plan-amount">{euro(unico.price)}</div>
                <p className="plan-once">li anticipi una volta sola, IVA inclusa</p>
                <p className="plan-summary">{unico.summary}</p>
                <ul className="plan-vs">
                  <li>
                    <span>Agenzia, casa da 400.000 €</span>
                    <s>{euro(Math.round(400000 * agencyRate * (1 + vatRate)))}</s>
                  </li>
                  <li>
                    <span>Con Ediligo, a preliminare firmato</span>
                    <strong>{euro(0)}</strong>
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
                    Se il controllo dei documenti trova qualcosa da sistemare, ti affianchiamo noi il professionista giusto: geometra, certificatore
                    APE o avvocato. Ti diciamo prima cosa serve e quanto costa, con un preventivo scritto. Decidi tu.
                  </p>
                </div>
                {unico.groups.slice(2).map((g) => (
                  <PlanGroup key={g.title} g={g} />
                ))}
              </div>
            </div>
            <p className="small muted plan-excluded">
              I {euro(unico.price)} tornano solo se si arriva alla firma del preliminare. {unico.excluded}
            </p>
          </div>
        </section>

        <section className="section section-tight" id="trova-casa" aria-labelledby="trova-title">
          <div className="wrap">
            <div className="trova">
              <div>
                <h2 id="trova-title">Cerchi casa?</h2>
                <p className="sub">Scrivi il codice che trovi nell&apos;annuncio Ediligo e apri la casa.</p>
              </div>
              <form action="/compra-casa" method="get">
                <CodiceInput id="home-codice" label="Codice dell'annuncio: quattro lettere o numeri dopo ED" />
                <Link href="/compra-casa" className="trova-link">
                  Non hai un codice? Scopri come si compra
                </Link>
              </form>
            </div>
          </div>
        </section>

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
                <h2>Vendere casa comincia con una telefonata</h2>
                <p className="sub">Rispondi a qualche domanda e ti chiamiamo noi, gratis. Ti diciamo cosa ti serve per arrivare al rogito.</p>
                <div className="closing-form">
                  <Link href={CONSULENZA.href} className="btn btn-blue btn-lg">
                    Inizia la consulenza gratuita
                  </Link>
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
