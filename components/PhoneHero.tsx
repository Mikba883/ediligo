import Image from "next/image";
import { Icon } from "./Icon";

// Il telefono con l'app: la casa, il suo valore e a che punto è la vendita.
export function PhoneHero() {
  return (
    <div className="stage" aria-label="Anteprima dell'app Ediligo: valore della casa e passi della vendita" role="img">
      <div className="phone" aria-hidden="true">
        <div className="screen">
          <div className="app-photo">
            <Image src="/immagini/annunci/annunci-08-palazzo-milano.jpg" alt="" fill sizes="300px" priority />
            <div className="app-photo-meta">
              <strong>Casa tua</strong>
              <span>Via Pacini 11, 92 m²</span>
            </div>
          </div>

          <div className="app-card app-value-card">
            <div className="label">Valore di mercato</div>
            <div className="app-value">440–470 mila €</div>
            <div className="range">
              <i />
            </div>
            <div className="range-legend">
              <span>Annuncio consigliato</span>
              <strong>475 mila €</strong>
            </div>
          </div>

          <div className="app-card">
            <div className="label" style={{ marginBottom: "0.4rem" }}>
              La tua vendita
            </div>
            <ol className="app-steps">
              <li className="ok">
                <i />
                Valutazione
              </li>
              <li className="ok">
                <i />
                Documenti in regola
              </li>
              <li className="now">
                <i />
                Annuncio e foto
                <span>oggi</span>
              </li>
              <li>
                <i />
                Visite
              </li>
            </ol>
          </div>

          <div className="app-tabbar">
            <span className="on">
              <i />
              Casa
            </span>
            <span>
              <i />
              Documenti
            </span>
            <span>
              <i />
              Visite
            </span>
            <span>
              <i />
              Chat
            </span>
          </div>
        </div>
      </div>

      <div className="toast toast-1" aria-hidden="true">
        <span className="ico" style={{ background: "var(--mint)", color: "var(--mint-ink)" }}>
          <Icon name="check" />
        </span>
        <span>
          <strong>Documenti controllati</strong>
          Manca solo l&apos;APE: sopralluogo giovedì
        </span>
      </div>
      <div className="toast toast-2" aria-hidden="true">
        <span className="ico" style={{ background: "var(--lilac)", color: "var(--lilac-ink)" }}>
          <Icon name="calendar" />
        </span>
        <span>
          <strong>Visita sabato alle 11</strong>
          Giulia, mutuo già approvato
        </span>
      </div>
    </div>
  );
}
