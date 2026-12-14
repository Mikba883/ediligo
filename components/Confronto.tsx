import { Icon } from "./Icon";
import { agencyRate, euro, unico, vatRate } from "@/lib/site";

// Tabella di confronto della home: agenzia, fai da te, Ediligo. Perché è fatta così: docs/studio-confronto.md
const PRICE = 400000;
const agency = Math.round(PRICE * agencyRate * (1 + vatRate));

type Mark = "si" | "no" | "forse";
type Cell = { m?: Mark; t: string; big?: string };
type Row = { label: string; note?: string; cells: [Cell, Cell, Cell]; total?: boolean };

const ROWS: Row[] = [
  {
    label: "Quanto paghi tu",
    note: `casa da ${euro(PRICE)}`,
    cells: [
      { big: euro(agency), t: "provvigione 3% + IVA" },
      { big: euro(0), t: "ma fai tutto da solo" },
      { big: euro(unico.price), t: "una volta sola" },
    ],
  },
  {
    label: "Quanto paga chi compra",
    cells: [
      { big: euro(agency), t: "di solito, 3% + IVA" },
      { big: euro(0), t: "niente provvigione" },
      { big: euro(0), t: "niente provvigione" },
    ],
  },
  {
    label: "Sopralluogo di un tecnico",
    cells: [
      { m: "forse", t: "Dipende dall'agenzia" },
      { m: "no", t: "Nessuno" },
      { m: "si", t: "Architetto o tecnico" },
    ],
  },
  {
    label: "Documenti controllati prima delle visite",
    note: "planimetria, visura, conformità, APE",
    cells: [
      { m: "forse", t: "Dipende dall'agenzia" },
      { m: "no", t: "A tuo rischio" },
      { m: "si", t: "Tutti, con il semaforo" },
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
    cells: [
      { m: "si", t: "Modulo dell'agenzia" },
      { m: "no", t: "Da scrivere da solo" },
      { m: "si", t: "Guidata, su modello controllato da un avvocato" },
    ],
  },
  {
    label: "Documenti pronti per il notaio",
    cells: [
      { m: "si", t: "Sì" },
      { m: "no", t: "Li raccogli tu" },
      { m: "si", t: "Sì, già in ordine" },
    ],
  },
  {
    label: "Chi decide prezzo e visite",
    cells: [
      { m: "forse", t: "L'agenzia fa da filtro" },
      { m: "si", t: "Tu" },
      { m: "si", t: "Tu" },
    ],
  },
  {
    label: "Totale provvigioni",
    note: "venditore + acquirente",
    total: true,
    cells: [
      { big: euro(agency * 2), t: "" },
      { big: euro(0), t: "e tutti i rischi a te" },
      { big: euro(unico.price), t: "tutto controllato" },
    ],
  },
];

const COLS = [
  { name: "Agenzia", sub: "tradizionale" },
  { name: "Da privato", sub: "senza Ediligo" },
  { name: "Con Ediligo", sub: "da privato, con noi" },
];

const markIcon = { si: "check", no: "close", forse: "clock" } as const;
const markLabel = { si: "Sì", no: "No", forse: "Dipende" } as const;

export function Confronto() {
  return (
    <div className="cmp-wrap">
      <table className="cmp">
        <caption className="sr-only">Confronto tra agenzia, vendita da privato senza Ediligo e con Ediligo</caption>
        <thead>
          <tr>
            <td className="cmp-corner" />
            {COLS.map((c, i) => (
              <th key={c.name} scope="col" className={i === 2 ? "cmp-us" : undefined}>
                {i === 2 && <span className="cmp-best">Consigliato</span>}
                <strong>{c.name}</strong>
                <span>{c.sub}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.label} className={r.total ? "cmp-total" : undefined}>
              <th scope="row">
                {r.label}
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
      <p className="small muted cmp-foot">
        Provvigione indicativa: a Milano un&apos;agenzia chiede di solito il 3% + IVA a chi vende e a chi compra. Il pacchetto
        Ediligo non comprende notaio, imposte ed eventuali pratiche da sistemare, sempre su preventivo.
      </p>
    </div>
  );
}
