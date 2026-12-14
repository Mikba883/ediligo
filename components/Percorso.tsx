import Image from "next/image";
import { Icon } from "./Icon";

// I cinque passi del pacchetto vendita, dal sopralluogo al notaio (home B).
const DOCS = [
  { icon: "area", label: "Planimetria" },
  { icon: "list", label: "Visura catastale" },
  { icon: "bank", label: "Conformità urbanistica" },
  { icon: "bolt", label: "APE", note: "Attestato di Prestazione Energetica" },
];

const PORTALS = [
  { src: "/immagini/loghi/logo-immobiliare-it.png", alt: "Immobiliare.it" },
  { src: "/immagini/loghi/logo-idealista.png", alt: "Idealista" },
  { src: "/immagini/loghi/logo-subito.png", alt: "Subito" },
];

export function Percorso() {
  return (
    <ol className="perc">
      <li className="perc-step">
        <span className="perc-num">1</span>
        <h3>Prenota il sopralluogo</h3>
        <p>Un architetto o un tecnico verifica il tuo immobile.</p>
        <div className="perc-media">
          <Image src="/immagini/team/team-05-ingegneri-sopralluogo.jpg" alt="Tecnici durante un sopralluogo" fill sizes="(max-width: 900px) 90vw, 230px" />
        </div>
      </li>
      <li className="perc-step">
        <span className="perc-num">2</span>
        <h3>Verifica della documentazione</h3>
        <p>Controlliamo tutta la documentazione necessaria:</p>
        <ul className="perc-docs">
          {DOCS.map((d) => (
            <li key={d.label}>
              <span className="perc-ok">
                <Icon name="check" size={12} stroke={3} />
              </span>
              <Icon name={d.icon} size={18} />
              <span>
                {d.label}
                {d.note && <small>{d.note}</small>}
              </span>
            </li>
          ))}
        </ul>
      </li>
      <li className="perc-step">
        <span className="perc-num">3</span>
        <h3>Metti in vendita la tua casa</h3>
        <p>Pubblichi tu la casa sui principali portali immobiliari, con l&apos;attestazione Ediligo:</p>
        <div className="perc-badge">
          <Icon name="shield" size={26} />
          <span>
            Documentazione verificata <strong>Ediligo®</strong>
          </span>
        </div>
        <ul className="perc-portals">
          {PORTALS.map((p) => (
            <li key={p.alt}>
              <Image src={p.src} alt={p.alt} width={90} height={28} />
            </li>
          ))}
        </ul>
      </li>
      <li className="perc-step">
        <span className="perc-num">4</span>
        <h3>Crea la proposta d&apos;acquisto</h3>
        <p>Generi la proposta d&apos;acquisto in modo semplice, guidato e professionale.</p>
        <div className="perc-media">
          <Image src="/immagini/team/team-06-firma-contratto.jpg" alt="Firma di una proposta d'acquisto" fill sizes="(max-width: 900px) 90vw, 230px" />
        </div>
      </li>
      <li className="perc-step">
        <span className="perc-num">5</span>
        <h3>Invia i documenti al notaio</h3>
        <p>Tutta la documentazione è raccolta e pronta da inviare al notaio di fiducia dell&apos;acquirente.</p>
        <div className="perc-media">
          <Image src="/immagini/team/team-08-notaio-firma.jpg" alt="Firma dal notaio" fill sizes="(max-width: 900px) 90vw, 230px" />
        </div>
      </li>
    </ol>
  );
}
