import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BuyerSignup } from "@/components/BuyerSignup";
import { CodiceInput } from "@/components/CodiceInput";
import { Icon } from "@/components/Icon";
import { Sigillo } from "@/components/Sigillo";
import { Footer, TopBar } from "@/components/Site";
import { normCodice } from "@/lib/compratori";
import { sessionPhone } from "@/lib/session";
import { agencyRate, euro, quotaAcquirente, vatRate } from "@/lib/site";

// "Trova casa": la pagina per chi vuole comprare. I vantaggi di Ediligo, il codice dell'annuncio e la registrazione.
// Dopo la registrazione si entra nell'app, nella vista di chi compra.

export const metadata: Metadata = {
  title: "Trova casa a Milano dal proprietario, senza provvigione — Ediligo",
  description:
    "Compra casa a Milano e nella Città metropolitana direttamente dal proprietario: niente provvigione, documenti già controllati da un tecnico prima della visita.",
};
export const dynamic = "force-dynamic";

const saving = euro(Math.round(400000 * agencyRate * (1 + vatRate)) - quotaAcquirente);

const PERKS = [
  { icon: "percent", tone: "sky", title: "Zero provvigione", text: `Compri dal proprietario, senza agenzia. Paghi ${euro(quotaAcquirente)} fissi solo quando firmi il preliminare: su una casa da 400.000 € risparmi circa ${saving}.` },
  { icon: "shield", tone: "butter", title: "Documenti già controllati", text: "Planimetria, visura, conformità e APE li ha visti un tecnico. Lo sai prima di andare a vedere la casa." },
  { icon: "user", tone: "peach", title: "Proprietario verificato", text: "Controlliamo chi è intestatario e se ci sono ipoteche: sai con chi tratti." },
  { icon: "calendar", tone: "lilac", title: "Visita in un tocco", text: "Chiedi di vedere la casa dall'app: il proprietario riceve il tuo profilo e ti richiama." },
  { icon: "clock", tone: "rose", title: "Le tue case in un posto", text: "Ritrovi le case che hai aperto con il codice, con lo stato delle tue richieste." },
  { icon: "doc", tone: "sky", title: "Più veloce dal notaio", text: "I documenti sono già in ordine per il notaio e per la banca del mutuo." },
] as const;

const HOW = [
  { n: 1, title: "Trova il codice", text: "Negli annunci Ediligo, sui portali, c'è un codice come ED-4K7P." },
  { n: 2, title: "Aprilo nell'app", text: "Vedi la casa, il prezzo e quali documenti sono già stati controllati." },
  { n: 3, title: "Chiedi la visita", text: "Il proprietario vede il tuo profilo e ti contatta per fissare il giorno." },
];

export default async function TrovaCasa({ searchParams }: { searchParams: Promise<{ codice?: string }> }) {
  const sp = await searchParams;
  const codice = normCodice(sp.codice);
  const loggedIn = Boolean(await sessionPhone());
  // Già dentro: il codice si apre direttamente nell'app.
  if (loggedIn && codice) redirect(`/area/compra?codice=${codice}`);

  return (
    <>
      <TopBar cta={{ href: "#registrati", label: "Registrati gratis", short: "Registrati" }} account="/area" />
      <main id="contenuto" className="bh">
        <section className="bh-hero">
          <div className="wrap bh-hero-grid">
            <div className="bh-hero-text">
              <h1>
                Compra casa dal proprietario. Senza provvigione
              </h1>
              <form className="bh-code" action={loggedIn ? "/area/compra" : "/compra-casa"} method="get">
                <label htmlFor="bh-codice">
                  <strong>Scrivi il codice della casa</strong>
                  <small>Lo trovi nel testo dell&apos;annuncio. ED c&apos;è già, mancano quattro caratteri.</small>
                </label>
                <CodiceInput id="bh-codice" initial={codice ?? sp.codice?.slice(0, 12)} label="Codice dell'annuncio: quattro lettere o numeri dopo ED" />
                {sp.codice && !codice && (
                  <p className="bh-code-note is-err" role="alert">
                    <Icon name="alert" size={15} /> Dopo ED servono quattro lettere o numeri. Controlla il codice e riprova.
                  </p>
                )}
                {codice && !loggedIn && (
                  <p className="bh-code-note" role="status">
                    <Icon name="lock" size={14} />
                    <span>
                      <a href="#registrati">Registrati gratis</a> per aprire la casa <strong>{codice}</strong>.
                    </span>
                  </p>
                )}
              </form>

              <p className="sub">
                Le case Ediligo a Milano e nella Città metropolitana hanno i documenti già controllati da un tecnico. Con il codice vedi tutto
                prima della visita.
              </p>

              <div className="bh-hero-cta">
                {loggedIn ? (
                  <Link href="/area/compra" className="btn btn-ink btn-lg">
                    Vai alla tua app <Icon name="arrow" size={18} />
                  </Link>
                ) : (
                  <a href="#registrati" className="btn btn-ink btn-lg">
                    Registrati gratis <Icon name="arrow" size={18} />
                  </a>
                )}
                <span className="bh-free">Cercare e visitare è gratis. Se compri, {euro(quotaAcquirente)} al preliminare.</span>
              </div>
            </div>

            <div className="bh-hero-media">
              <Image src="/immagini/team/team-10-coppia-nuova-casa.jpg" alt="Una coppia nella casa appena comprata" fill priority sizes="(min-width: 900px) 520px, 100vw" />
              <div className="bh-hero-badge">
                <Sigillo size={60} />
                <span>
                  <strong>Documenti controllati</strong>
                  <small>prima della visita</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="section section-tight" aria-labelledby="bh-perks-title">
          <div className="wrap">
            <div className="head head-center">
              <h2 id="bh-perks-title">Perché comprare con Ediligo</h2>
              <p className="sub">Tratti direttamente con chi vende. Noi controlliamo i documenti prima, così tu non scopri i problemi dal notaio.</p>
            </div>
            <ul className="bh-perks">
              {PERKS.map((p) => (
                <li key={p.title} className={`tone-${p.tone}`}>
                  <span className="bh-perk-ico" aria-hidden="true">
                    <Icon name={p.icon} size={22} />
                  </span>
                  <strong>{p.title}</strong>
                  <p>{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section section-tight bh-how-section" aria-labelledby="bh-how-title">
          <div className="wrap bh-how-grid">
            <div className="bh-how-media">
              <Image src="/immagini/annunci/annunci-03-soggiorno-luminoso.jpg" alt="Un soggiorno luminoso di una casa in vendita" fill sizes="(min-width: 900px) 480px, 100vw" />
              <span className="bh-how-plate">ED-4K7P</span>
            </div>
            <div>
              <h2 id="bh-how-title">Come funziona</h2>
              <ol className="bh-how">
                {HOW.map((h) => (
                  <li key={h.n}>
                    <span className="bh-how-n">{h.n}</span>
                    <span>
                      <strong>{h.title}</strong>
                      <small>{h.text}</small>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="section section-tight" id="registrati" aria-labelledby="bh-reg-title">
          <div className="wrap bh-reg">
            <div className="bh-reg-head">
              <h2 id="bh-reg-title">{loggedIn ? "Sei già dentro" : "Registrati gratis"}</h2>
              <p className="sub">
                {loggedIn
                  ? "Apri l'app nella vista di chi compra: lì inserisci i codici e vedi le tue case."
                  : "Un minuto. Ci dici cosa cerchi, così il proprietario sa chi sei quando chiedi una visita. Poi entri subito nell'app."}
              </p>
              <ul className="bh-reg-list">
                <li>
                  <Icon name="check" size={16} stroke={3} /> Cercare e visitare è gratis: {euro(quotaAcquirente)} solo se firmi il preliminare
                </li>
                <li>
                  <Icon name="check" size={16} stroke={3} /> I tuoi contatti vanno al proprietario solo se chiedi la visita
                </li>
                <li>
                  <Icon name="check" size={16} stroke={3} /> Niente password: entri con il cellulare
                </li>
              </ul>
            </div>
            <div className="bh-reg-card">
              {loggedIn ? (
                <Link href="/area/compra" className="btn btn-blue btn-lg bs-submit">
                  Apri la tua app <Icon name="arrow" size={18} />
                </Link>
              ) : (
                <BuyerSignup mode="signup" codice={codice} />
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
