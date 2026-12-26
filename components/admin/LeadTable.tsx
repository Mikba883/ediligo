"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { TAG_LABEL } from "@/lib/admin-labels";

// Elenco dei contatti. Filtri: testo, tag (tendina a scelta multipla), piano, date di registrazione, da richiamare.
// Il tag si cambia dalla tabella; cliccando la riga si apre la scheda.
type Tag = keyof typeof TAG_LABEL;
export type LeadRow = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  created_at: string;
  premium: boolean;
  plan: string;
  address: string | null;
  tag: Tag;
  recall_at: string | null;
  notes: number;
  chat: "attesa" | "si" | null;
};

const TAGS = Object.keys(TAG_LABEL) as Tag[];
const dmy = (d: string) => new Date(d).toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "2-digit" });
const phoneTxt = (p: string) => p.replace(/^\+39(\d{3})(\d{3})(\d+)$/, "$1 $2 $3");

function TagFilter({ value, onChange, counts }: { value: Tag[]; onChange: (v: Tag[]) => void; counts: Record<Tag, number> }) {
  const ref = useRef<HTMLDetailsElement>(null);
  // Si chiude cliccando fuori.
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  const label = !value.length ? "Tutti i tag" : value.length === 1 ? TAG_LABEL[value[0]] : `${value.length} tag`;
  return (
    <details className="adm-multi" ref={ref}>
      <summary>
        {label} <Icon name="down" size={14} />
      </summary>
      <div className="adm-multi-menu">
        {TAGS.map((t) => (
          <label key={t}>
            <input
              type="checkbox"
              checked={value.includes(t)}
              onChange={(e) => onChange(e.target.checked ? [...value, t] : value.filter((x) => x !== t))}
            />
            <span className={`adm-tag tag-${t}`}>{TAG_LABEL[t]}</span>
            <b>{counts[t]}</b>
          </label>
        ))}
        {value.length > 0 && (
          <button type="button" className="adm-textbtn" onClick={() => onChange([])}>
            Tutti i tag
          </button>
        )}
      </div>
    </details>
  );
}

export function LeadTable({ rows: initial }: { rows: LeadRow[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [text, setText] = useState("");
  const [tags, setTags] = useState<Tag[]>([]);
  const [plan, setPlan] = useState("tutti");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [recall, setRecall] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setRows(initial), [initial]);

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const due = (r: LeadRow) => Boolean(r.recall_at && new Date(r.recall_at) <= endOfToday);

  const shown = rows.filter((r) => {
    if (tags.length && !tags.includes(r.tag)) return false;
    if (plan === "premium" && !r.premium) return false;
    const pro = r.plan === "Professionista";
    if (plan === "free" && (r.premium || pro)) return false;
    if (plan === "pro" && !pro) return false;
    if (from && r.created_at.slice(0, 10) < from) return false;
    if (to && r.created_at.slice(0, 10) > to) return false;
    if (recall && !due(r)) return false;
    const t = text.trim().toLowerCase().replace(/\s/g, "");
    if (t && ![r.name, r.phone, r.email, r.address].join(" ").toLowerCase().replace(/\s/g, "").includes(t)) return false;
    return true;
  });
  const counts = Object.fromEntries(TAGS.map((t) => [t, rows.filter((r) => r.tag === t).length])) as Record<Tag, number>;
  const filtered = text || tags.length || plan !== "tutti" || from || to || recall;

  async function setTag(id: string, tag: Tag) {
    const prev = rows.find((r) => r.id === id)?.tag;
    setRows((all) => all.map((r) => (r.id === id ? { ...r, tag } : r)));
    setError("");
    const res = await fetch(`/api/admin/contatti/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tag }),
    }).catch(() => null);
    if (!res?.ok) {
      setRows((all) => all.map((r) => (r.id === id && prev ? { ...r, tag: prev } : r)));
      setError("Tag non salvato. Riprova.");
    }
  }

  // Click sulla riga = apri la scheda, tranne su link, tendine e bottoni.
  const open = (e: React.MouseEvent, id: string) => {
    if ((e.target as HTMLElement).closest("a, select, button, input, label")) return;
    if (e.metaKey || e.ctrlKey) window.open(`/admin/lead/${id}`, "_blank");
    else router.push(`/admin/lead/${id}`);
  };

  return (
    <div className="adm-stack">
      <div className="adm-filters">
        <label className="adm-search">
          <Icon name="target" size={16} />
          <input placeholder="Cerca nome, telefono, email, indirizzo" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="adm-filter">
          <span>Tag</span>
          <TagFilter value={tags} onChange={setTags} counts={counts} />
        </div>
        <label>
          Piano
          <select value={plan} onChange={(e) => setPlan(e.target.value)}>
            <option value="tutti">Tutti</option>
            <option value="premium">Premium</option>
            <option value="free">Free</option>
            <option value="pro">Professionisti</option>
          </select>
        </label>
        <label>
          Registrato dal
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          al
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="adm-check">
          <input type="checkbox" checked={recall} onChange={(e) => setRecall(e.target.checked)} />
          Da richiamare oggi ({rows.filter(due).length})
        </label>
        {filtered && (
          <button
            type="button"
            className="adm-textbtn"
            onClick={() => {
              setText("");
              setTags([]);
              setPlan("tutti");
              setFrom("");
              setTo("");
              setRecall(false);
            }}
          >
            Azzera filtri
          </button>
        )}
      </div>

      <p className="adm-count">
        {shown.length} {shown.length === 1 ? "contatto" : "contatti"}
        {error && <span className="err"> · {error}</span>}
      </p>

      <div className="adm-table-wrap">
        <table className="adm-table adm-table-click">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefono</th>
              <th>Email</th>
              <th>Registrato</th>
              <th>Piano</th>
              <th>Tag</th>
              <th>Chat</th>
              <th>Richiamare</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} onClick={(e) => open(e, r.id)}>
                <td>
                  <span className="adm-name">{r.name}</span>
                  {r.address && <small className="adm-sub">{r.address}</small>}
                </td>
                <td>{r.phone ? <a href={`tel:${r.phone}`}>{phoneTxt(r.phone)}</a> : "—"}</td>
                <td className="adm-ellipsis">{r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : "—"}</td>
                <td>{dmy(r.created_at)}</td>
                <td>
                  <span className={`adm-plan ${r.premium ? "is-premium" : ""}`}>{r.plan}</span>
                </td>
                <td>
                  {r.premium ? (
                    <span className="adm-tag tag-win" title="È Premium: Win in automatico">
                      Win
                    </span>
                  ) : (
                    <select
                      className={`adm-tag-select tag-${r.tag}`}
                      value={r.tag}
                      aria-label={`Tag di ${r.name}`}
                      onChange={(e) => setTag(r.id, e.target.value as Tag)}
                    >
                      {TAGS.map((t) => (
                        <option key={t} value={t}>
                          {TAG_LABEL[t]}
                        </option>
                      ))}
                    </select>
                  )}
                  {r.notes > 0 && <small className="adm-sub">{r.notes} note</small>}
                </td>
                <td>
                  {r.chat === "attesa" ? (
                    <span className="adm-wait">
                      <Icon name="chat" size={14} /> Aspetta risposta
                    </span>
                  ) : r.chat ? (
                    <span className="adm-sub">Sì</span>
                  ) : (
                    ""
                  )}
                </td>
                <td>{r.recall_at ? <span className={due(r) ? "adm-wait" : ""}>{dmy(r.recall_at)}</span> : ""}</td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={8} className="adm-empty">
                  Nessun contatto con questi filtri.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
