"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TAG_LABEL } from "@/lib/admin-labels";

// Lato destro della scheda contatto: tag, data per richiamare e note interne.
type Tag = keyof typeof TAG_LABEL;
type Note = { id: string; created_at: string; text: string; author: string | null };

const when = (d: string) =>
  new Date(d).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function ContactPanel({
  id,
  tag,
  premium,
  recallAt,
  notes,
}: {
  id: string;
  tag: Tag;
  premium: boolean;
  recallAt: string | null;
  notes: Note[];
}) {
  const router = useRouter();
  const [current, setCurrent] = useState<Tag>(tag);
  const [recall, setRecall] = useState(recallAt ? recallAt.slice(0, 10) : "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  async function save(body: Record<string, unknown>, ok: string) {
    setBusy(true);
    setError("");
    setSaved("");
    const res = await fetch(`/api/admin/contatti/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    const json = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res?.ok) {
      setError(json?.error ?? "Non salvato.");
      return false;
    }
    setSaved(ok);
    router.refresh();
    return true;
  }

  return (
    <div className="adm-stack">
      <section className="adm-card">
        <h2>Tag</h2>
        {premium && <p className="adm-sub">È Premium: risulta Win in automatico.</p>}
        <div className="adm-tags" role="group" aria-label="Tag del contatto">
          {(Object.keys(TAG_LABEL) as Tag[]).map((t) => (
            <button
              key={t}
              type="button"
              className={`adm-tag-btn tag-${t}`}
              aria-pressed={current === t}
              disabled={busy || premium}
              onClick={async () => {
                const prev = current;
                setCurrent(t);
                if (!(await save({ tag: t }, "Tag salvato."))) setCurrent(prev);
              }}
            >
              {TAG_LABEL[t]}
            </button>
          ))}
        </div>
        <label className="adm-field">
          Da richiamare il
          <span className="adm-row">
            <input type="date" value={recall} onChange={(e) => setRecall(e.target.value)} />
            <button
              type="button"
              className="btn btn-sm"
              disabled={busy}
              onClick={() =>
                save({ recall_at: recall ? `${recall}T09:00:00` : null, ...(recall && current === "da_lavorare" ? { tag: "da_ricontattare" } : {}) }, recall ? "Promemoria salvato." : "Promemoria tolto.").then(
                  (ok) => ok && recall && current === "da_lavorare" && setCurrent("da_ricontattare"),
                )
              }
            >
              Salva
            </button>
            {recallAt && (
              <button type="button" className="adm-textbtn" disabled={busy} onClick={() => (setRecall(""), save({ recall_at: null }, "Promemoria tolto."))}>
                Togli
              </button>
            )}
          </span>
        </label>
        {saved && <p className="adm-ok">{saved}</p>}
        {error && <p className="err">{error}</p>}
      </section>

      <section className="adm-card">
        <h2>Note interne</h2>
        <p className="adm-sub">Le vedi solo tu e gli altri admin, mai il cliente.</p>
        <form
          className="adm-note-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (note.trim() && (await save({ note }, "Nota aggiunta."))) setNote("");
          }}
        >
          <textarea rows={3} placeholder="Es. Chiamato, richiamare dopo le 18. Vuole vendere entro marzo." value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn-blue btn-sm" disabled={busy || !note.trim()}>
            Aggiungi nota
          </button>
        </form>
        <ul className="adm-notes">
          {notes.map((n) => (
            <li key={n.id}>
              <p>{n.text}</p>
              <time>{when(n.created_at)}</time>
            </li>
          ))}
          {!notes.length && <li className="adm-empty">Ancora nessuna nota.</li>}
        </ul>
      </section>
    </div>
  );
}
