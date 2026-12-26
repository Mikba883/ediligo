import { Sigillo } from "@/components/Sigillo";

// Gli stessi cinque passi visti dalla parte del risultato: cosa ti trovi in mano alla fine di ognuno.
// Perché così e non altrimenti: docs/studio-cinque-passi.md.
const FOGLI = [
  { title: "Verifica del tecnico", text: "La casa vista di persona, confrontata con le carte", from: "Sopralluogo" },
  { title: "Documenti controllati", text: "Planimetria, visura catastale, conformità urbanistica, APE", from: "Verifica" },
  { title: "Annuncio con il marchio", text: "«Documentazione verificata», per i portali", from: "Vendita" },
  { title: "Proposta d'acquisto", text: "Compilata nell'app e pronta da firmare", from: "Offerta" },
  { title: "Cartella per il notaio", text: "Tutto insieme, in ordine", from: "Notaio" },
];

export function Fascicolo() {
  return (
    <section className="section fasc" aria-labelledby="fascicolo-title">
      <div className="wrap fasc-grid">
        <div>
          <h2 id="fascicolo-title">Cosa ti trovi in mano, passo dopo passo</h2>
          <p className="sub">Ogni passo aggiunge un foglio al fascicolo. Quando arriva il rogito, il notaio trova i documenti già in ordine.</p>
        </div>
        <div className="fasc-folder">
          <p className="fasc-tab">Fascicolo di casa tua</p>
          <ol>
            {FOGLI.map((f, i) => (
              <li key={f.title}>
                <span className="fasc-n" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="fasc-text">
                  <strong>{f.title}</strong>
                  <small>{f.text}</small>
                </span>
                <span className="fasc-from">{f.from}</span>
              </li>
            ))}
          </ol>
          <div className="fasc-end">
            <p>Pronto per il rogito</p>
            <Sigillo size={92} />
          </div>
        </div>
      </div>
    </section>
  );
}
