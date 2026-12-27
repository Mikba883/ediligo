"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { PropPaper } from "@/components/PropPaper";
import { EMPTY_FIELDS, buildDraft, cityOf, fullName, type DraftFacts, type DraftFields, type DraftKind } from "@/lib/proposta";

// Scrivi la proposta o il compromesso: scegli il documento, metti le condizioni dell'accordo,
// i dati della casa sono già letti dai documenti. La bozza si aggiorna mentre scrivi; poi la stampi o la copi.

const TABS: { id: DraftKind; label: string; hint: string }[] = [
  { id: "proposta", label: "Proposta d'acquisto", hint: "Chi compra offre un prezzo. Se tu accetti, vi impegna già entrambi." },
  { id: "preliminare", label: "Compromesso", hint: "Il contratto preliminare, più completo, se volete riscrivere gli accordi." },
];

const inMonths = (m: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + m);
  return d.toISOString().slice(0, 10);
};
const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

// Chi ha chiesto la visita: si tocca il nome e la bozza si compila (il mutuo solo se l'ha detto nel suo profilo).
type Buyer = { id: string; name: string; status: string; mortgage: boolean | null; inApp: boolean };

export function ProposalBuilder({
  propertyId,
  facts,
  known,
  buyers = [],
  chosen,
}: {
  propertyId: string;
  facts: DraftFacts;
  known: { label: string; value: string }[];
  buyers?: Buyer[];
  chosen?: string;
}) {
  const start = buyers.find((b) => b.id === chosen);
  const [kind, setKind] = useState<DraftKind>("proposta");
  const [f, setF] = useState<DraftFields>({
    ...EMPTY_FIELDS,
    buyer: start?.name ?? fullName(facts.buyerId),
    deedBy: inMonths(3),
    validUntil: inDays(7),
    mortgage: start?.mortgage ?? false,
  });
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const [whoId, setWhoId] = useState(start?.id ?? "");
  const who = buyers.find((b) => b.id === whoId);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // Documento di chi compra caricato adesso: se il nome è ancora vuoto, lo scriviamo noi.
  const idName = fullName(facts.buyerId);
  useEffect(() => {
    if (idName) setF((x) => (x.buyer.trim() ? x : { ...x, buyer: idName }));
  }, [idName]);
  const set = <K extends keyof DraftFields>(k: K, val: DraftFields[K]) => setF((x) => ({ ...x, [k]: val }));
  const draft = useMemo(() => buildDraft(kind, facts, f), [kind, facts, f]);
  const asText = () =>
    [draft.title.toUpperCase(), "", draft.subtitle, "", ...draft.clauses.map((c, i) => [`${i + 1}. ${c.title}`, c.text, ...(c.points ?? []).map((t) => `- ${t}`), ""].join("\n")), ...(draft.signs ?? []).map((s) => `${s.text ? `${s.text}\n` : ""}Data ____________  ${s.who} ____________\n`)].join("\n");

  const doc = kind === "proposta" ? "la proposta" : "il compromesso";
  async function send() {
    if (!who) return;
    if (!f.buyer.trim() || !Number(f.price.replace(/\D/g, ""))) return setMsg({ ok: false, text: "Scrivi il nome di chi compra e il prezzo." });
    const blanks = [draft.subtitle, ...draft.clauses.filter((c) => c.title !== "Note").flatMap((c) => [c.text, ...(c.points ?? [])])].join(" ").split("________").length - 1;
    if (
      !window.confirm(
        `Mandi ${doc} a ${who.name}? Vedrà il testo com'è adesso, con i tuoi dati.${blanks ? `\n\nSpazi ancora vuoti: ${blanks}. Si completano a penna prima di firmare.` : ""}`,
      )
    )
      return;
    setBusy(true);
    setMsg(null);
    const res = await fetch(`/api/casa/${propertyId}/proposte`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, viewId: who.id, fields: f }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    setBusy(false);
    if (!res?.ok) return setMsg({ ok: false, text: data?.error ?? "L'invio non è riuscito. Riprova tra poco." });
    setMsg({ ok: true, text: `Fatto: ${who.name} trova ${doc} nella sua app, in Proposte.` });
    router.refresh();
  }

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
                    aria-pressed={whoId === b.id}
                    onClick={() => {
                      setWhoId(b.id);
                      setMsg(null);
                      setF((x) => ({ ...x, buyer: b.name, mortgage: b.mortgage ?? x.mortgage }));
                    }}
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

          {kind === "proposta" && (
            <details className="prop-more">
              <summary>Altri dati della proposta</summary>
              <p className="small muted">Quello che lasci vuoto resta come spazio da completare a penna.</p>
            <label>
              Chi c&apos;è in casa oggi?
              <select value={f.use} onChange={(e) => set("use", e.target.value as DraftFields["use"])}>
                <option value="">Da completare</option>
                <option value="libera">È libera</option>
                <option value="proprietario">Ci abito io</option>
                <option value="affittata">È affittata</option>
              </select>
            </label>
              {f.use === "affittata" && (
                <div className="prop-row">
            <label>
              L&apos;affitto scade il
              <input type="date" value={f.rentUntil} onChange={(e) => set("rentUntil", e.target.value)} />
            </label>
            <label>
              Affitto in un anno (€)
              <input inputMode="numeric" value={f.rent} onChange={(e) => set("rent", e.target.value)} />
            </label>
                </div>
              )}
              <div className="prop-row">
            <label>
              Impianti a norma?
              <select value={f.plants} onChange={(e) => set("plants", e.target.value as DraftFields["plants"])}>
                <option value="">Da completare</option>
                <option value="conformi">Sì</option>
                <option value="non_conformi">No</option>
              </select>
            </label>
            <label>
              Regolamento di condominio
              <select value={f.rules} onChange={(e) => set("rules", e.target.value as DraftFields["rules"])}>
                <option value="">Da completare</option>
                <option value="allegato">Lo allego</option>
                <option value="non_allegato">Non lo allego</option>
              </select>
            </label>
              </div>
            <label>
              Spese straordinarie già decise dal condominio?
              <select value={f.works} onChange={(e) => set("works", e.target.value as DraftFields["works"])}>
                <option value="">Da completare</option>
                <option value="no">No</option>
                <option value="si">Sì</option>
              </select>
            </label>
              {f.works === "si" && (
                <label>
                  Quali, quanto e chi le paga
                  <textarea rows={2} value={f.worksText} onChange={(e) => set("worksText", e.target.value)} />
                </label>
              )}
              <div className="prop-row">
            <label>
              Altra caparra (€)
              <input inputMode="numeric" value={f.second} onChange={(e) => set("second", e.target.value)} />
            </label>
            <label>
              Da versare entro il
              <input type="date" value={f.secondBy} onChange={(e) => set("secondBy", e.target.value)} />
            </label>
              </div>
              <div className="prop-row">
            <label>
              Notaio, se già scelto
              <input value={f.notary} onChange={(e) => set("notary", e.target.value)} />
            </label>
            <label>
              Usufruttuario, se c&apos;è
              <input value={f.usufruct} onChange={(e) => set("usufruct", e.target.value)} />
            </label>
              </div>
            <label>
              PEC o indirizzo di chi compra, per l&apos;accettazione
              <input value={f.contact} onChange={(e) => set("contact", e.target.value)} />
            </label>
              <label className="prop-check">
                <input type="checkbox" checked={f.escrow} onChange={(e) => set("escrow", e.target.checked)} />
                Chi compra vuole lasciare il saldo in deposito dal notaio
              </label>
              <label>
                Note
                <textarea rows={3} value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Es. servitù, accordi particolari" />
              </label>
            </details>
          )}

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
          <div className="prop-actions prop-send">
            {who?.inApp ? (
              <button type="button" className="btn btn-blue" onClick={send} disabled={busy}>
                <Icon name="sign" size={16} /> {busy ? "Invio…" : `Manda ${doc} a ${who.name.split(" ")[0]}`}
              </button>
            ) : (
              <p className="small muted">
                {who
                  ? `${who.name} ha telefonato: per ricevere ${doc} nell'app deve prima chiedere la visita con il codice della casa.`
                  : buyers.length
                    ? `Scegli con chi la fai e gli mandi ${doc} nell'app, da firmare.`
                    : `Quando qualcuno chiede la visita dall'app, da qui gli mandi ${doc} da firmare.`}
              </p>
            )}
            {msg && (
              <p className={msg.ok ? "bs-saved" : "err"} role={msg.ok ? "status" : "alert"}>
                {msg.text}
              </p>
            )}
          </div>
          <div className="prop-actions">
            <button type="button" className="btn btn-soft btn-sm" onClick={() => window.print()}>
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
          <PropPaper draft={draft} kind={kind} city={cityOf(facts)} stamp="Bozza · da far controllare al notaio prima della firma" />
        </div>
      </div>
    </div>
  );
}
