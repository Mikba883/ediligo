import Image from "next/image";
import Link from "next/link";
import { BookButton } from "@/components/app/BookButton";
import { ChatLink } from "@/components/app/ChatLink";
import { Icon } from "@/components/Icon";
import { euro, unico } from "@/lib/site";
import { payMode } from "@/lib/stripe";
import { OFFERTA_IMG } from "@/lib/vendita";

// La pagina di prenotazione, in ordine di domanda: cosa prenoto, per quale casa, quanto costa e quando pago,
// cosa succede dopo, cosa è compreso e cosa no. Sul telefono prezzo e bottone restano sempre in basso.
const after = (online: boolean): { title: string; text: string }[] => [
  online
    ? { title: "Paghi con carta", text: "Appena il pagamento è confermato, la tua area si sblocca." }
    : { title: "Prenoti adesso", text: "La tua area si sblocca subito. Online non paghi niente." },
  { title: "Ti chiamiamo entro 48 ore", text: "Un architetto fissa con te il giorno della visita." },
  { title: "L'architetto viene a casa tua", text: "Controlla immobile e documenti, e da lì parte la vendita." },
];

const INCLUDED: { icon: string; tone: string; title: string }[] = [
  { icon: "helmet", tone: "sopralluogo", title: "Sopralluogo dell'architetto" },
  { icon: "doc", tone: "documenti", title: "Verifica di tutti i documenti" },
  { icon: "megaphone", tone: "annuncio", title: "Annuncio scritto dall'AI" },
  { icon: "shield", tone: "sky", title: "Sigillo «Documentazione verificata»" },
  { icon: "key", tone: "proposta", title: "Proposta d'acquisto guidata" },
  { icon: "sign", tone: "notaio", title: "Tutto pronto per il notaio" },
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
        <h1>Prenota la visita dell&apos;architetto</h1>
        <p>Un solo prezzo per tutta la vendita, dal sopralluogo al notaio.</p>
      </header>

      {online && (esito === "annullato" || esito === "attesa") && (
        <p className="offer-esito" role="status">
          {esito === "annullato"
            ? "Non hai pagato: nessun addebito. Quando vuoi, riprendi da qui."
            : "Stiamo aspettando la conferma del pagamento. Se hai già pagato non rifarlo: ricarica la pagina tra un minuto o scrivici in chat."}
        </p>
      )}

      <section className="offer-pay" aria-label="Riepilogo">
        <dl className="offer-sum">
          <div>
            <dt>La tua casa</dt>
            <dd>{house}</dd>
          </div>
          <div>
            <dt>Cosa prenoti</dt>
            <dd>{unico.name}</dd>
          </div>
          <div>
            <dt>Provvigione sulla vendita</dt>
            <dd>0 €</dd>
          </div>
          <div className="offer-total">
            <dt>
              Totale <small>una volta sola, IVA inclusa</small>
            </dt>
            <dd>{price}</dd>
          </div>
        </dl>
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
                <strong>Oggi non paghi niente.</strong> Prenoti, poi ti contattiamo noi per il saldo.
              </>
            )}
          </span>
        </p>
        <div className="offer-side-cta">
          <BookButton propertyId={propertyId} next={next} online={online} className="btn btn-blue btn-lg offer-cta">
            {online ? "Prenota e paga" : "Prenota a"} {price} <Icon name="arrow" size={18} />
          </BookButton>
        </div>
      </section>

      <div className="offer-more">
        <section aria-labelledby="h-dopo">
          <h2 id="h-dopo" className="app-h2">
            Cosa succede dopo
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

        <section aria-labelledby="h-compreso">
          <h2 id="h-compreso" className="app-h2">
            Cosa è compreso
          </h2>
          <ul className="offer-list">
            {INCLUDED.map((x) => (
              <li key={x.title}>
                <span className={`offer-ico tone-${x.tone}`} aria-hidden="true">
                  <Icon name={x.icon} size={18} />
                </span>
                <strong>{x.title}</strong>
              </li>
            ))}
          </ul>
          <p className="small muted">
            I {euro(unico.price)} li anticipi tu: ti tornano quando chi compra firma il preliminare. Se non si arriva al preliminare, restano a
            Ediligo. {unico.excluded}
          </p>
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
          <small>{online ? "una volta sola" : "oggi non paghi"}</small>
        </span>
        <BookButton propertyId={propertyId} next={next} online={online} className="btn btn-blue">
          {online ? "Paga ora" : "Prenota ora"} <Icon name="arrow" size={18} />
        </BookButton>
      </div>
    </div>
  );
}
