import Image from "next/image";
import Link from "next/link";
import { BookButton } from "@/components/app/BookButton";
import { Icon } from "@/components/Icon";
import { Sigillo } from "@/components/Sigillo";
import { euro, unico } from "@/lib/site";

// L'offerta: prenota la visita dell'architetto, con tutto quello che è compreso e il prezzo.
// Si vede subito dopo il quiz e nel passo 1 di chi non è ancora Premium.
const INCLUDED: { icon: string; tone: string; title: string; text: string }[] =
  [
    {
      icon: "helmet",
      tone: "sopralluogo",
      title: "Sopralluogo dell'architetto",
      text: "Viene a casa tua e verifica l'immobile. Ti chiama entro 48 ore per fissare il giorno.",
    },
    {
      icon: "doc",
      tone: "documenti",
      title: "Verifica di tutti i documenti",
      text: "Planimetria, visura, conformità urbanistica e APE, controllati da un tecnico e dall'AI.",
    },
    {
      icon: "megaphone",
      tone: "annuncio",
      title: "Annuncio scritto dall'AI",
      text: "Pronto da copiare sui portali, con il numero Ediligo e il codice della tua casa.",
    },
    {
      icon: "shield",
      tone: "sky",
      title: "Sigillo «Documentazione verificata»",
      text: "Chi compra vede i documenti prima della visita: meno dubbi, trattative più veloci.",
    },
    {
      icon: "key",
      tone: "proposta",
      title: "Proposta d'acquisto guidata",
      text: "Su modello controllato da un avvocato, con i dati già letti dai documenti.",
    },
    {
      icon: "sign",
      tone: "notaio",
      title: "Tutto pronto per il notaio",
      text: "La documentazione in ordine, da inviare al notaio di chi compra.",
    },
  ];

export function OfferBox({
  propertyId,
  next,
  skip,
}: {
  propertyId: string;
  next: string;
  skip?: { href: string; label: string };
}) {
  return (
    <div className="offer">
      <div className="offer-main">
        <div className="offer-hero">
          <Image
            src="/immagini/team/team-05-ingegneri-sopralluogo.jpg"
            alt=""
            fill
            sizes="(min-width: 1000px) 640px, 100vw"
            className="offer-hero-img"
            priority
          />
          <div className="offer-hero-text">
            <p className="app-kicker">Il primo passo</p>
            <h1>Prenota la visita dell&apos;architetto</h1>
            <p>
              Un professionista viene a casa tua, controlla immobile e
              documenti, e da lì parte la vendita. Tutto compreso, senza
              provvigione.
            </p>
          </div>
          <span className="offer-seal" aria-hidden="true">
            <Sigillo size={96} />
          </span>
        </div>

        <ul className="offer-list">
          {INCLUDED.map((x) => (
            <li key={x.title}>
              <span className={`offer-ico tone-${x.tone}`} aria-hidden="true">
                <Icon name={x.icon} size={20} />
              </span>
              <span>
                <strong>{x.title}</strong>
                <small>{x.text}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="offer-pay">
        <div className="offer-price">
          <span>
            <strong>{euro(unico.price)}</strong>
            <small>una volta sola, IVA inclusa</small>
          </span>
          <span className="offer-save">0 € di provvigione</span>
        </div>
        <BookButton
          propertyId={propertyId}
          next={next}
          className="btn btn-blue btn-lg offer-cta"
        >
          Prenota a {euro(unico.price)} <Icon name="arrow" size={18} />
        </BookButton>
        <p className="small muted">
          Il pagamento online arriva a breve: per ora prenoti subito e ti
          contattiamo noi per il saldo. {unico.excluded}
        </p>
        {skip && (
          <Link href={skip.href} className="offer-skip">
            {skip.label}
          </Link>
        )}
      </div>
    </div>
  );
}
