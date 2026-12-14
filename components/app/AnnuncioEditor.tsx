"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyButton } from "@/components/app/CopyButton";
import { Icon } from "@/components/Icon";
import type { Annuncio } from "@/lib/vendita";

// Passo 3: il venditore mette prezzo e qualche dato, l'AI scrive l'annuncio.
// Poi lo copia (titolo, testo o tutto insieme) e, se non gli piace, aggiunge una nota e lo rigenera.

const PLUS = [
  "Balcone",
  "Terrazzo",
  "Giardino",
  "Box auto",
  "Posto auto",
  "Cantina",
  "Ascensore",
  "Portineria",
  "Doppia esposizione",
  "Molto luminoso",
  "Vista libera",
  "Ristrutturato",
  "Aria condizionata",
  "Riscaldamento autonomo",
  "Arredato",
  "Vicino alla metro",
];
const PIANI = ["Terra", "Rialzato", "1°", "2°", "3°", "4°", "5°", "6°", "7°", "8° o più", "Ultimo piano", "Su più piani"];

type Form = { prezzo: string; mq: string; locali: string; bagni: string; piano: string; spese: string; plus: string[]; note: string };
const s = (n: number | null | undefined) => (n ? String(n) : "");

export function AnnuncioEditor({
  propertyId,
  initial,
  prefill,
}: {
  propertyId: string;
  initial: Annuncio | null;
  prefill: { mq: number | null; locali: number | null; bagni: number | null };
}) {
  const router = useRouter();
  const [ann, setAnn] = useState<Annuncio | null>(initial);
  const [f, setF] = useState<Form>({
    prezzo: s(initial?.prezzo),
    mq: s(initial?.mq ?? prefill.mq),
    locali: s(initial?.locali ?? prefill.locali),
    bagni: s(initial?.bagni ?? prefill.bagni),
    piano: initial?.piano ?? "",
    spese: s(initial?.spese),
    plus: initial?.plus ?? [],
    note: initial?.note ?? "",
  });
  const [extra, setExtra] = useState("");
  const [editing, setEditing] = useState(!initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });
  const toggle = (x: string) => setF({ ...f, plus: f.plus.includes(x) ? f.plus.filter((y) => y !== x) : [...f.plus, x] });

  async function generate(rigenera: boolean) {
    const prezzo = Number(f.prezzo.replace(/\./g, "").replace(",", "."));
    if (!prezzo) {
      setEditing(true);
      return setError("Scrivi il prezzo di vendita.");
    }
    setBusy(true);
    setError("");
    const note = [f.note.trim(), rigenera ? extra.trim() : ""].filter(Boolean).join("\n");
    const res = await fetch(`/api/casa/${propertyId}/annuncio`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...f, prezzo, note, rigenera }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { annuncio?: Annuncio; error?: string } | null;
    setBusy(false);
    if (!res?.ok || !data?.annuncio) return setError(data?.error ?? "Non riusciamo a scrivere l'annuncio adesso. Riprova tra poco.");
    setAnn(data.annuncio);
    setF({ ...f, note });
    setExtra("");
    setEditing(false);
    router.refresh();
  }

  const all = ann ? `${ann.titolo}\n\n${ann.testo}` : "";

  return (
    <div className="ann">
      {ann && !editing && (
        <section className="ann-result" aria-labelledby="ann-h">
          <div className="ann-result-head">
            <h2 id="ann-h">Il tuo annuncio</h2>
            <small>
              Versione {ann.versioni} · {ann.testo.length.toLocaleString("it-IT")} caratteri
            </small>
          </div>

          <div className="ann-field">
            <div className="ann-field-top">
              <span>Titolo</span>
              <CopyButton text={ann.titolo} />
            </div>
            <p className="ann-title">{ann.titolo}</p>
          </div>

          <div className="ann-field">
            <div className="ann-field-top">
              <span>Descrizione</span>
              <CopyButton text={ann.testo} />
            </div>
            <div className="ann-text">{ann.testo}</div>
          </div>

          <CopyButton text={all} label="Copia titolo e descrizione" className="btn btn-blue btn-lg ann-copy-all" />

          <div className="ann-regen">
            <label htmlFor="ann-extra">
              <strong>Non ti convince?</strong> Scrivi cosa cambiare e lo riscriviamo.
            </label>
            <textarea
              id="ann-extra"
              rows={2}
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              placeholder="Es. più corto, metti in risalto il terrazzo, la cucina è stata rifatta nel 2022"
            />
            <div className="ann-regen-row">
              <button type="button" className="btn btn-soft" onClick={() => generate(true)} disabled={busy}>
                <Icon name="refresh" size={16} /> {busy ? "Scrivo…" : "Rigenera"}
              </button>
              <button type="button" className="link-btn" onClick={() => setEditing(true)}>
                Modifica i dati della casa
              </button>
            </div>
          </div>
        </section>
      )}

      {editing && (
        <form
          className="ann-form"
          onSubmit={(e) => {
            e.preventDefault();
            generate(Boolean(ann));
          }}
        >
          <h2>I dati per l&apos;annuncio</h2>
          <p className="small muted">Quello che sappiamo già dai documenti è compilato. Più dettagli dai, migliore è l&apos;annuncio.</p>

          <label className="ann-price">
            Prezzo di vendita
            <span className="ann-input-euro">
              <input value={f.prezzo} onChange={set("prezzo")} inputMode="numeric" placeholder="350.000" required />
              <b>€</b>
            </span>
          </label>

          <div className="ann-grid">
            <label>
              Metri quadri
              <input value={f.mq} onChange={set("mq")} inputMode="numeric" placeholder="85" />
            </label>
            <label>
              Locali
              <input value={f.locali} onChange={set("locali")} inputMode="numeric" placeholder="3" />
            </label>
            <label>
              Bagni
              <input value={f.bagni} onChange={set("bagni")} inputMode="numeric" placeholder="1" />
            </label>
            <label>
              Piano
              <select value={f.piano} onChange={set("piano")}>
                <option value="">—</option>
                {PIANI.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="ann-wide">
              Spese condominiali al mese
              <span className="ann-input-euro">
                <input value={f.spese} onChange={set("spese")} inputMode="numeric" placeholder="150" />
                <b>€</b>
              </span>
            </label>
          </div>

          <fieldset className="ann-plus">
            <legend>Punti forti</legend>
            <div>
              {PLUS.map((x) => (
                <button type="button" key={x} className="chip-toggle" aria-pressed={f.plus.includes(x)} onClick={() => toggle(x)}>
                  {f.plus.includes(x) && <Icon name="check" size={13} stroke={3} />}
                  {x}
                </button>
              ))}
            </div>
          </fieldset>

          <label>
            Note per l&apos;annuncio
            <textarea
              rows={3}
              value={f.note}
              onChange={set("note")}
              placeholder="Es. cucina rifatta nel 2022, a 3 minuti dalla M2, scuole e parco sotto casa, silenziosa sul cortile"
            />
          </label>

          <button className="btn btn-blue btn-lg ann-go" disabled={busy}>
            <Icon name="spark" size={18} /> {busy ? "L'AI sta scrivendo…" : ann ? "Riscrivi l'annuncio" : "Scrivi l'annuncio con l'AI"}
          </button>
          {ann && (
            <button type="button" className="link-btn" onClick={() => setEditing(false)}>
              Annulla
            </button>
          )}
        </form>
      )}

      {error && (
        <p className="app-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
