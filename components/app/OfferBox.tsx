import Image from "next/image";
import Link from "next/link";
import { BookButton } from "@/components/app/BookButton";
import { ChatLink } from "@/components/app/ChatLink";
import { Icon } from "@/components/Icon";
import { euro, quotaAcquirente, unico } from "@/lib/site";
import { payMode } from "@/lib/stripe";
import { OFFERTA_IMG } from "@/lib/vendita";

// La pagina "Diventa Premium", in ordine di domanda: cosa ho già gratis, quanto anticipo e quando mi torna,
// cosa aggiunge Premium, cosa succede dopo. Sul telefono prezzo e bottone restano sempre in basso.
const FREE = ["La stima del valore della tua casa", "La lista dei documenti che ti servono", "La consulenza al telefono con un nostro esperto"];

const INCLUDED: { icon: string; tone: string; title: string; text: string; soon?: boolean }[] = [
  { icon: "helmet", tone: "sopralluogo", title: "L'architetto a casa tua", text: "Fa il sopralluogo e controlla che la casa corrisponda ai documenti." },
  { icon: "doc", tone: "documenti", title: "I documenti, con il semaforo", text: "L'AI li legge e li confronta: verde, giallo o rosso, e sai cosa sistemare." },
  { icon: "megaphone", tone: "annuncio", title: "L'annuncio già scritto", text: "Lo prepara l'AI con i tuoi dati. Tu lo pubblichi sui portali." },
  { icon: "users", tone: "sky", title: "Chi vuole vedere la casa", text: "La tua casa ha un codice: chi compra la apre nell'app e ti chiede la visita." },
  { icon: "key", tone: "proposta", title: "Proposta e preliminare", text: "Compilati con i dati dei tuoi documenti e mandati a chi compra dall'app." },
  { icon: "sign", tone: "notaio", title: "La cartella per il notaio", text: "Tutto in un solo invio.", soon: true },
];

const after = (online: boolean): { title: string; text: string }[] => [
  online
    ? { title: "Paghi con carta", text: "Appena il pagamento è confermato, si sblocca tutta la vendita." }
    : { title: "Attivi Premium", text: "Si sblocca subito tutta la vendita. Online non paghi niente." },
  { title: "Ti chiamiamo entro 48 ore", text: "Un architetto fissa con te il giorno della visita." },
  { title: "Carichi i documenti", text: "Puoi iniziare subito, anche prima della visita." },
];

export function OfferBox({
  propertyId,
  house,
  next,
  skip,
  esito,
}: {
  propertyId: string;
  house: string;
  next: string;
  skip?: { href: string; label: string };
  esito?: string; // ritorno da Stripe senza un pagamento confermato: "annullato" o "attesa"
}) {
  const price = euro(unico.price);
  const mode = payMode();
  const online = mode !== "off";
  return (
    <div className="offer">
      <header className="offer-head">
        <span className="offer-photo">
          <Image src={OFFERTA_IMG} alt="" fill sizes="(min-width: 1000px) 640px, 100vw" priority />
        </span>
        <h1>Diventa Premium</h1>
        <p>Vendi {house} senza agenzia, con un architetto e tutti gli strumenti dalla tua parte. Zero provvigione.</p>

        <section className="offer-free" aria-labelledby="h-gratis">
          <h2 id="h-gratis">
            Gratis <small>ce l&apos;hai già</small>
          </h2>
          <ul>
            {FREE.map((x) => (
              <li key={x}>
                <Icon name="check" size={15} stroke={3} /> {x}
              </li>
            ))}
          </ul>
        </section>
      </header>

      {online && (esito === "annullato" || esito === "attesa") && (
        <p className="offer-esito" role="status">
          {esito === "annullato"
            ? "Non hai pagato: nessun addebito. Quando vuoi, riprendi da qui."
            : "Stiamo aspettando la conferma del pagamento. Se hai già pagato non rifarlo: ricarica la pagina tra un minuto o scrivici in chat."}
        </p>
      )}

      <section className="offer-pay" aria-labelledby="h-premium">
        <h2 id="h-premium" className="offer-plan">
          Premium <small>{unico.name}</small>
        </h2>
        <dl className="offer-sum">
          <div>
            <dt>Anticipi, una volta sola</dt>
            <dd>{price}</dd>
          </div>
          <div>
            <dt>Ti tornano quando chi compra firma il preliminare</dt>
            <dd className="is-back">−{price}</dd>
          </div>
          <div>
            <dt>Provvigione sulla vendita</dt>
            <dd>{euro(0)}</dd>
          </div>
          <div className="offer-total">
            <dt>
              Alla fine ti costa <small>se arrivi al preliminare</small>
            </dt>
            <dd>{euro(0)}</dd>
          </div>
        </dl>
        <p className="offer-if">Se non si arriva al preliminare, i {price} restano a Ediligo per il lavoro fatto.</p>
        <p className="offer-when">
          <Icon name="clock" size={18} />
          <span>
            {online ? (
              <>
                <strong>Paghi adesso, con carta.</strong> Sulla pagina sicura di Stripe: i dati della carta non passano da noi.
                {mode === "prova" && " Siamo in prova: nessun addebito vero."}
              </>
            ) : (
              <>
                <strong>Oggi non paghi niente.</strong> Attivi Premium e ti contattiamo noi per i {price}.
              </>
            )}
          </span>
        </p>
        <div className="offer-side-cta">
          <BookButton propertyId={propertyId} next={next} online={online} className="btn btn-blue btn-lg offer-cta">
            {online ? `Diventa Premium, ${price}` : "Diventa Premium"} <Icon name="arrow" size={18} />
          </BookButton>
        </div>
      </section>

      <div className="offer-more">
        <section aria-labelledby="h-soldi">
          <h2 id="h-soldi" className="app-h2">
            Perché li anticipi e poi ti tornano
          </h2>
          <ol className="offer-after">
            {[
              { title: `Tu anticipi ${price}`, text: "Coprono il lavoro che facciamo subito: architetto, documenti e annuncio." },
              { title: "Trovi chi compra", text: "Vi accordate tra voi, senza intermediari, e preparate la proposta nell'app." },
              {
                title: `Alla firma del preliminare ti ridiamo i ${price}`,
                text: `In quel momento chi compra paga a Ediligo la sua quota fissa di ${euro(quotaAcquirente)}: il servizio lo copre quella.`,
              },
            ].map((x, i) => (
              <li key={x.title}>
                <b aria-hidden="true">{i + 1}</b>
                <span>
                  <strong>{x.title}</strong>
                  <small>{x.text}</small>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="h-compreso">
          <h2 id="h-compreso" className="app-h2">
            Cosa aggiunge Premium
          </h2>
          <ul className="offer-list">
            {INCLUDED.map((x) => (
              <li key={x.title}>
                <span className={`offer-ico tone-${x.tone}`} aria-hidden="true">
                  <Icon name={x.icon} size={18} />
                </span>
                <span>
                  <strong>
                    {x.title}
                    {x.soon && <em>in arrivo</em>}
                  </strong>
                  <small>{x.text}</small>
                </span>
              </li>
            ))}
          </ul>
          <p className="small muted">{unico.excluded}</p>
        </section>

        <section aria-labelledby="h-dopo">
          <h2 id="h-dopo" className="app-h2">
            Cosa succede appena lo attivi
          </h2>
          <ol className="offer-after">
            {after(online).map((x, i) => (
              <li key={x.title}>
                <b aria-hidden="true">{i + 1}</b>
                <span>
                  <strong>{x.title}</strong>
                  <small>{x.text}</small>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <ChatLink className="btn btn-soft offer-chat">
          <Icon name="chat" size={16} /> Hai un dubbio? Scrivici in chat
        </ChatLink>

        {skip && (
          <Link href={skip.href} className="offer-skip">
            {skip.label}
          </Link>
        )}
      </div>

      <div className="offer-bar">
        <span>
          <strong>{price}</strong>
          <small>{online ? "ti tornano al preliminare" : "oggi non paghi"}</small>
        </span>
        <BookButton propertyId={propertyId} next={next} online={online} className="btn btn-blue">
          Diventa Premium <Icon name="arrow" size={18} />
        </BookButton>
      </div>
    </div>
  );
}
