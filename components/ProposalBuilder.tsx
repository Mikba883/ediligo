"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { buildDraft, cityOf, fullName, type DraftFacts, type DraftFields, type DraftKind } from "@/lib/proposta";

// Scrivi la proposta o il compromesso: scegli il documento, metti le condizioni dell'accordo,
// i dati della casa sono già letti dai documenti. La bozza si aggiorna mentre scrivi; poi la stampi o la copi.

const TABS: { id: DraftKind; label: string; hint: string }[] = [
  { id: "proposta", label: "Proposta d'acquisto", hint: "La firma chi compra: offre un prezzo, tu accetti." },
  { id: "preliminare", label: "Compromesso", hint: "Il contratto preliminare: vi impegnate entrambi fino al rogito." },
];

const inMonths = (m: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + m);
  return d.toISOString().slice(0, 10);
};
const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

// Chi ha chiesto la visita: si tocca il nome e la bozza si compila (il mutuo solo se l'ha detto nel suo profilo).
type Buyer = { id: string; name: string; status: string; mortgage: boolean | null };

export function ProposalBuilder({
  facts,
  known,
  buyers = [],
  chosen,
}: {
  facts: DraftFacts;
  known: { label: string; value: string }[];
  buyers?: Buyer[];
  chosen?: string;
}) {
  const start = buyers.find((b) => b.id === chosen);
  const [kind, setKind] = useState<DraftKind>("proposta");
  const [f, setF] = useState<DraftFields>({
    buyer: start?.name ?? fullName(facts.buyerId),
    price: "",
    deposit: "",
    deedBy: inMonths(3),
    validUntil: inDays(7),
    mortgage: start?.mortgage ?? false,
    mortgageDays: "45",
    extras: "",
  });
  const [copied, setCopied] = useState(false);
  // Documento di chi compra caricato adesso: se il nome è ancora vuoto, lo scriviamo noi.
  const idName = fullName(facts.buyerId);
  useEffect(() => {
    if (idName) setF((x) => (x.buyer.trim() ? x : { ...x, buyer: idName }));
  }, [idName]);
  const set = <K extends keyof DraftFields>(k: K, val: DraftFields[K]) => setF((x) => ({ ...x, [k]: val }));
  const draft = useMemo(() => buildDraft(kind, facts, f), [kind, facts, f]);
  const asText = () =>
    [draft.title.toUpperCase(), "", draft.subtitle, "", ...draft.clauses.map((c, i) => `${i + 1}. ${c.title}\n${c.text}\n`)].join("\n");

  return (
    <div className="prop">
      <div className="prop-tabs" role="tablist" aria-label="Che documento vuoi preparare">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={kind === t.id} className="prop-tab" onClick={() => setKind(t.id)}>
            <strong>{t.label}</strong>
            <small>{t.hint}</small>
          </button>
        ))}
      </div>

      <div className="prop-grid">
        <form className="phase-box prop-form" onSubmit={(e) => e.preventDefault()}>
          {buyers.length > 0 && (
            <div className="prop-who" role="group" aria-labelledby="h-prop-who">
              <strong id="h-prop-who">Con chi la fai?</strong>
              <div>
                {buyers.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={f.buyer.trim() === b.name.trim()}
                    onClick={() => setF((x) => ({ ...x, buyer: b.name, mortgage: b.mortgage ?? x.mortgage }))}
                  >
                    {b.name}
                    <small>{b.status}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
          <h2>Le condizioni</h2>
          <label>
            Nome e cognome di chi compra
            <input value={f.buyer} onChange={(e) => set("buyer", e.target.value)} autoComplete="off" />
            {facts.buyerId && fullName(facts.buyerId) && f.buyer.trim().toLowerCase() === fullName(facts.buyerId).toLowerCase() && (
              <small className="prop-hint">Gli altri dati (nascita, codice fiscale, residenza, documento) li prendiamo dal suo documento.</small>
            )}
          </label>
          <div className="prop-row">
            <label>
              Prezzo (€)
              <input inputMode="numeric" value={f.price} onChange={(e) => set("price", e.target.value)} placeholder="350000" />
            </label>
            <label>
              Caparra (€)
              <input inputMode="numeric" value={f.deposit} onChange={(e) => set("deposit", e.target.value)} placeholder="35000" />
            </label>
          </div>
          <div className="prop-row">
            <label>
              Rogito entro il
              <input type="date" value={f.deedBy} onChange={(e) => set("deedBy", e.target.value)} />
            </label>
            {kind === "proposta" && (
              <label>
                Proposta valida fino al
                <input type="date" value={f.validUntil} onChange={(e) => set("validUntil", e.target.value)} />
              </label>
            )}
          </div>
          <label className="prop-check">
            <input type="checkbox" checked={f.mortgage} onChange={(e) => set("mortgage", e.target.checked)} />
            Chi compra ha bisogno del mutuo
          </label>
          {f.mortgage && (
            <label>
              Giorni per avere il mutuo
              <input inputMode="numeric" value={f.mortgageDays} onChange={(e) => set("mortgageDays", e.target.value)} />
            </label>
          )}
          <label>
            Compresi nel prezzo (facoltativo)
            <textarea rows={2} value={f.extras} onChange={(e) => set("extras", e.target.value)} placeholder="Es. cucina arredata, cantina" />
          </label>

          <div className="prop-known">
            <strong>
              <Icon name="spark" size={14} /> Già letti dai tuoi documenti
            </strong>
            <dl>
              {known.map((k) => (
                <div key={k.label}>
                  <dt>{k.label}</dt>
                  <dd>{k.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </form>

        <div className="prop-preview">
          <div className="prop-actions">
            <button type="button" className="btn btn-blue btn-sm" onClick={() => window.print()}>
              <Icon name="doc" size={16} /> Stampa o salva PDF
            </button>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={async () => {
                await navigator.clipboard?.writeText(asText()).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
            >
              {copied ? "Copiato" : "Copia il testo"}
            </button>
          </div>
          <article className="prop-paper" aria-label="Bozza">
            <p className="prop-stamp">Bozza · da far controllare al notaio prima della firma</p>
            <h2>{draft.title}</h2>
            <p className="prop-sub">{draft.subtitle}</p>
            <ol>
              {draft.clauses.map((c) => (
                <li key={c.title}>
                  <strong>{c.title}.</strong> {c.text}
                </li>
              ))}
            </ol>
            <div className="prop-sign">
              <span>{cityOf(facts) ?? "________"}, il ________</span>
              <span>{kind === "proposta" ? "La parte acquirente" : "La parte venditrice"}</span>
              <span>{kind === "proposta" ? "Per accettazione, la parte venditrice" : "La parte acquirente"}</span>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
