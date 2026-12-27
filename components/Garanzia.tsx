import { Icon } from "@/components/Icon";
import { Sigillo } from "@/components/Sigillo";
import { agencyRate, euro, quotaAcquirente, vatRate } from "@/lib/site";

// La garanzia del sigillo "Documentazione verificata": sta nella home e in "Trova casa", con un titolo per chi legge.

// Cosa ci guadagna chi compra una casa con il sigillo Ediligo.
const buyer = [
  {
    icon: "percent",
    title: `${euro(quotaAcquirente)} fissi, niente provvigione`,
    text: `Chi compra li paga solo quando firma il preliminare. Su una casa da 400.000 € sono circa ${euro(Math.round(400000 * agencyRate * (1 + vatRate)) - quotaAcquirente)} in meno di un'agenzia.`,
  },
  {
    icon: "shield",
    title: "Zero sorprese",
    text: "Planimetria, visura catastale, conformità urbanistica e APE controllati da un tecnico prima delle visite.",
  },
  {
    icon: "user",
    title: "Proprietario verificato",
    text: "Controlliamo intestatari e ipoteche: sai con chi tratti e cosa compri.",
  },
  {
    icon: "doc",
    title: "Tutto pronto per il notaio",
    text: "Documenti già in ordine per il tuo notaio e per la banca del mutuo. Si arriva al rogito più in fretta.",
  },
];

export function Garanzia({ title, sub }: { title: string; sub: string }) {
  return (
    <section className="section garanzia" aria-labelledby="garanzia-title">
      <div className="wrap garanzia-grid">
        <div className="garanzia-seal">
          <Sigillo size={260} />
        </div>
        <div>
          <h2 id="garanzia-title">{title}</h2>
          <p className="sub">{sub}</p>
          <ul className="garanzia-list">
            {buyer.map((b) => (
              <li key={b.title}>
                <span className="garanzia-ico" aria-hidden="true">
                  <Icon name={b.icon} size={22} />
                </span>
                <div>
                  <strong>{b.title}</strong>
                  <p>{b.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="small garanzia-note">
            Il sigillo attesta i controlli fatti da Ediligo prima della pubblicazione. Non sostituisce le verifiche del notaio.
          </p>
        </div>
      </div>
    </section>
  );
}
