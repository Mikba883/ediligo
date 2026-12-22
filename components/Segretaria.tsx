import { Icon } from "@/components/Icon";

// Home: la segretaria virtuale. Chi è interessato chiama il numero Ediligo, chi vende riceve la richiesta già pronta.
// Il servizio telefonico non è ancora attivo: quando parte, togliere "In arrivo" (qui e in Timeline / lib/phases.ts).
const POINTS = [
  { icon: "lock", title: "Il tuo numero resta privato", text: "Nell'annuncio c'è il numero Ediligo. Il tuo lo dai solo tu, a chi vuoi." },
  { icon: "users", title: "Niente perditempo", text: "Chiede budget, mutuo e tempi prima di passarti la richiesta." },
  { icon: "check", title: "Decidi tu chi richiamare", text: "Trovi nell'app nome, contatti e riassunto. La visita la confermi tu." },
];

export function Segretaria() {
  return (
    <section className="section section-tight" id="segretaria" aria-labelledby="segr-title">
      <div className="wrap">
        <div className="segr">
          <div className="segr-text">
            <span className="segr-tag">In arrivo</span>
            <h2 id="segr-title">
              <span>La tua segretaria virtuale.</span> <span>Il tuo numero resta privato.</span>
            </h2>
            <p className="sub">Chi è interessato chiama Ediligo, non te. Risponde lei e ti manda solo richieste complete.</p>
            <ul>
              {POINTS.map((p) => (
                <li key={p.title}>
                  <span className="segr-ico" aria-hidden="true">
                    <Icon name={p.icon} size={20} />
                  </span>
                  <span>
                    <strong>{p.title}</strong>
                    {p.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="segr-stage" role="img" aria-label="Esempio: la segretaria virtuale risponde a una chiamata e manda la richiesta a chi vende">
            <div className="segr-call" aria-hidden="true">
              <p className="segr-line is-ai">Ciao, sono la segretaria virtuale di Ediligo. Per quale casa chiami?</p>
              <p className="segr-line">Quella in via dei Tigli.</p>
              <p className="segr-line is-ai">Perfetto. Compri con un mutuo?</p>
              <p className="segr-line">Sì, già approvato.</p>
            </div>
            <div className="segr-note" aria-hidden="true">
              <small>Nuova richiesta per la tua casa</small>
              <strong>Luca vuole vederla sabato</strong>
              <span className="segr-chips">
                <i>350–500 mila €</i>
                <i>Mutuo approvato</i>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
