import Image from "next/image";
import Link from "next/link";
import { BookButton } from "@/components/app/BookButton";
import { ChatLink } from "@/components/app/ChatLink";
import { Icon } from "@/components/Icon";
import { euro, unico } from "@/lib/site";
import { OFFERTA_IMG } from "@/lib/vendita";

// La pagina di prenotazione, in ordine di domanda: cosa prenoto, per quale casa, quanto costa e quando pago,
// cosa succede dopo, cosa è compreso e cosa no. Sul telefono prezzo e bottone restano sempre in basso.
const AFTER: { title: string; text: string }[] = [
  { title: "Prenoti adesso", text: "La tua area si sblocca subito. Online non paghi niente." },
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
}: {
  propertyId: string;
  house: string;
  next: string;
  skip?: { href: string; label: string };
}) {
  const price = euro(unico.price);
  return (
    <div className="offer">
      <header className="offer-head">
        <span className="offer-photo">
          <Image src={OFFERTA_IMG} alt="" fill sizes="(min-width: 1000px) 640px, 100vw" priority />
        </span>
        <h1>Prenota la visita dell&apos;architetto</h1>
        <p>Un solo prezzo per tutta la vendita, dal sopralluogo al notaio.</p>
      </header>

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
            <strong>Oggi non paghi niente.</strong> Prenoti, poi ti contattiamo noi per il saldo.
          </span>
        </p>
        <div className="offer-side-cta">
          <BookButton propertyId={propertyId} next={next} className="btn btn-blue btn-lg offer-cta">
            Prenota a {price} <Icon name="arrow" size={18} />
          </BookButton>
        </div>
      </section>

      <div className="offer-more">
        <section aria-labelledby="h-dopo">
          <h2 id="h-dopo" className="app-h2">
            Cosa succede dopo
          </h2>
          <ol className="offer-after">
            {AFTER.map((x, i) => (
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
            I {euro(unico.price)} li anticipi tu: ti tornano quando chi compra firma il preliminare. {unico.excluded}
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
          <small>oggi non paghi</small>
        </span>
        <BookButton propertyId={propertyId} next={next} className="btn btn-blue">
          Prenota ora <Icon name="arrow" size={18} />
        </BookButton>
      </div>
    </div>
  );
}
