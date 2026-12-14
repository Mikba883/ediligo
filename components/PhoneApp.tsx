import { Icon } from "./Icon";
import { euro, unico } from "@/lib/site";

// Il telefono con l'app (home B): la schermata iniziale, con il pacchetto e il percorso di vendita in cinque passi.
const PATH = [
  { icon: "helmet", label: "Sopralluogo" },
  { icon: "doc", label: "Verifica documenti" },
  { icon: "laptop", label: "Pubblica l'annuncio" },
  { icon: "sign", label: "Proposta d'acquisto" },
  { icon: "bank", label: "Al notaio" },
];

export function PhoneApp() {
  return (
    <div
      className="stage"
      aria-label="Anteprima dell'app Ediligo: il pacchetto vendita e il percorso dal sopralluogo al notaio"
      role="img"
    >
      <div className="phone" aria-hidden="true">
        <div className="screen pa-screen">
          <div className="pa-status">
            <span>9:41</span>
            <i className="pa-island" />
          </div>
          <div className="pa-head">
            <strong>
              Ediligo<sup>®</sup>
            </strong>
            <span>
              <Icon name="bell" size={18} />
              <Icon name="menu" size={18} />
            </span>
          </div>
          <p className="pa-title">
            Vendi casa da privato.
            <br />
            Al resto pensiamo noi.
          </p>
          <p className="pa-sub">Tutti gli strumenti per preparare e completare la vendita, senza intermediari.</p>
          <span className="pa-btn">
            <Icon name="home" size={15} />
            Inizia a vendere casa
            <Icon name="arrow" size={15} />
          </span>
          <span className="pa-btn pa-btn-soft">
            <Icon name="calendar" size={15} />
            Richiedi una consulenza gratuita
          </span>
          <div className="pa-pack">
            <Icon name="doc" size={26} />
            <div>
              <strong>{unico.title}</strong>
              <small>Verifica documenti, sopralluogo e proposta d&apos;acquisto.</small>
            </div>
            <b>{euro(unico.price)}</b>
          </div>
          <p className="pa-h">Il tuo percorso di vendita</p>
          <ol className="pa-path">
            {PATH.map((p) => (
              <li key={p.label}>
                <span>
                  <Icon name={p.icon} size={16} />
                </span>
                {p.label}
              </li>
            ))}
          </ol>
          <div className="app-tabbar">
            <span className="on">
              <Icon name="home" size={18} />
              Home
            </span>
            <span>
              <Icon name="layers" size={18} />
              Servizi
            </span>
            <span>
              <Icon name="doc" size={18} />
              La mia vendita
            </span>
            <span>
              <Icon name="user" size={18} />
              Profilo
            </span>
          </div>
        </div>
      </div>

      <div className="toast toast-1" aria-hidden="true">
        <span className="ico" style={{ background: "var(--mint)", color: "var(--mint-ink)" }}>
          <Icon name="shield" />
        </span>
        <span>
          <strong>Documentazione verificata</strong>
          Planimetria, visura, conformità e APE
        </span>
      </div>
    </div>
  );
}
