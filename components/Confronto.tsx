import { Icon } from "./Icon";
import { StickyTop } from "./StickyTop";
import { agencyRate, euro, quotaAcquirente, unico, vatRate } from "@/lib/site";

// Tabella di confronto della home: agenzia, fai da te, Ediligo. Perché è fatta così: docs/studio-confronto.md
const PRICE = 400000;
const agency = Math.round(PRICE * agencyRate * (1 + vatRate));

type Mark = "si" | "no" | "forse";
type Cell = { m?: Mark; t: string; big?: string };
// short: il nome della riga su telefono, dove si vedono solo i segni.
type Row = { label: string; short?: string; note?: string; cells: [Cell, Cell, Cell]; total?: boolean };

const ROWS: Row[] = [
  {
    label: "Quanto paghi tu",
    short: "Paghi tu",
    note: `casa da ${euro(PRICE)}`,
    cells: [
      { big: euro(agency), t: "provvigione 3% + IVA" },
      { t: "" },
      { big: euro(0), t: `anticipi ${euro(unico.price)}, poi ti tornano` },
    ],
  },
  {
    label: "Quanto paga chi compra",
    short: "Paga chi compra",
    cells: [
      { big: euro(agency), t: "di solito, 3% + IVA" },
      { t: "" },
      { big: euro(quotaAcquirente), t: "fissi, al preliminare" },
    ],
  },
  {
    label: "Sopralluogo di un tecnico",
    short: "Un tecnico viene a casa",
    cells: [
      { m: "forse", t: "Dipende dall'agenzia" },
      { m: "no", t: "Nessuno" },
      { m: "si", t: "Architetto o tecnico" },
    ],
  },
  {
    label: "Documenti controllati prima delle visite",
    short: "Documenti controllati",
    note: "planimetria, visura, conformità, APE",
    cells: [
      { m: "forse", t: "Dipende dall'agenzia" },
      { m: "no", t: "A tuo rischio" },
      { m: "si", t: "Tutti, da un tecnico" },
    ],
  },
  {
    label: "Annuncio sui portali",
    cells: [
      { m: "si", t: "Lo pubblica l'agenzia" },
      { m: "si", t: "Lo fai tu, da solo" },
      { m: "si", t: "Lo fai tu, con il sigillo Ediligo" },
    ],
  },
  {
    label: "Proposta d'acquisto",
    short: "Proposta già pronta",
    cells: [
      { m: "si", t: "Modulo dell'agenzia" },
      { m: "no", t: "Da scrivere da solo" },
      { m: "si", t: "Guidata, su modello controllato da un avvocato" },
    ],
  },
  {
    label: "Documenti pronti per il notaio",
    short: "Pronti per il notaio",
    cells: [
      { m: "si", t: "Sì" },
      { m: "no", t: "Li raccogli tu" },
      { m: "si", t: "Sì, già in ordine" },
    ],
  },
  {
    label: "Decidi tu prezzo e visite",
    short: "Decidi tu prezzo e visite",
    cells: [
      { m: "forse", t: "L'agenzia fa da filtro" },
      { m: "si", t: "Tu" },
      { m: "si", t: "Tu" },
    ],
  },
  {
    label: "Totale",
    short: "Totale in due",
    note: "venditore + acquirente",
    total: true,
    cells: [
      { big: euro(agency * 2), t: "" },
      { t: "" },
      { big: euro(quotaAcquirente), t: "tutto controllato" },
    ],
  },
];

const COLS = [
  { name: "Agenzia", short: "Agenzia", sub: "tradizionale" },
  { name: "Da privato", short: "Da solo", sub: "senza Ediligo" },
  { name: "Con Ediligo", short: "Ediligo", sub: "da privato, con noi" },
];

const markIcon = { si: "check", no: "close", forse: "tilde" } as const;
const markLabel = { si: "Sì", no: "No", forse: "Dipende" } as const;

// Due testi, uno per il computer e uno per il telefono: se ne vede (e legge) sempre uno solo.
function Both({ long, short }: { long: string; short?: string }) {
  if (!short || short === long) return long;
  return (
    <>
      <span className="cmp-long">{long}</span>
      <span className="cmp-short">{short}</span>
    </>
  );
}

export function Confronto() {
  return (
    <div className="cmp-wrap">
      <StickyTop />
      <table className="cmp">
        <caption className="sr-only">Confronto tra agenzia, vendita da privato senza Ediligo e con Ediligo</caption>
        <thead>
          <tr>
            <td className="cmp-corner" />
            {COLS.map((c, i) => (
              <th key={c.name} scope="col" className={i === 2 ? "cmp-us" : undefined}>
                {i === 2 && <span className="cmp-best">Consigliato</span>}
                <strong>
                  <Both long={c.name} short={c.short} />
                </strong>
                <span>{c.sub}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.label} className={r.total ? "cmp-total" : undefined}>
              <th scope="row">
                <Both long={r.label} short={r.short} />
                {r.note && <small>{r.note}</small>}
              </th>
              {r.cells.map((c, i) => (
                <td key={i} className={i === 2 ? "cmp-us" : undefined}>
                  {c.big ? (
                    <span className="cmp-big">{c.big}</span>
                  ) : (
                    c.m && (
                      <span className={`cmp-mark is-${c.m}`}>
                        <Icon name={markIcon[c.m]} size={14} stroke={3} />
                        <span className="sr-only">{markLabel[c.m]}: </span>
                      </span>
                    )
                  )}
                  {c.t && <span className="cmp-text">{c.t}</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="cmp-key" aria-hidden="true">
        {(["si", "forse", "no"] as const).map((m) => (
          <li key={m}>
            <span className={`cmp-mark is-${m}`}>
              <Icon name={markIcon[m]} size={12} stroke={3} />
            </span>
            {markLabel[m]}
          </li>
        ))}
      </ul>
      <p className="small muted cmp-foot">
        Esempio su una casa da 400.000 €. Provvigione indicativa: a Milano un&apos;agenzia chiede di solito il 3% + IVA a chi vende e a chi compra. Con Ediligo
        anticipi {euro(unico.price)}, che ti tornano quando chi compra firma il preliminare. Il pacchetto non comprende notaio, imposte ed eventuali pratiche da sistemare, sempre su preventivo.
      </p>
    </div>
  );
}
