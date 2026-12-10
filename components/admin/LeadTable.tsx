"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { TAG_LABEL, sourceLabel } from "@/lib/admin-labels";

// Elenco dei contatti con filtri: testo, tag, origine, piano, data di registrazione, da richiamare.
export type LeadRow = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  created_at: string;
  source: string | null;
  premium: boolean;
  plan: string;
  address: string | null;
  tag: "da_lavorare" | "da_ricontattare" | "win" | "lost";
  recall_at: string | null;
  notes: number;
};

const dmy = (d: string) => new Date(d).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "2-digit" });
const phoneTxt = (p: string) => p.replace(/^\+39(\d{3})(\d{3})(\d+)$/, "$1 $2 $3");

export function LeadTable({ rows }: { rows: LeadRow[] }) {
  const [text, setText] = useState("");
  const [tag, setTag] = useState<string>("tutti");
  const [source, setSource] = useState("tutte");
  const [plan, setPlan] = useState("tutti");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [recall, setRecall] = useState(false);

  const sources = useMemo(() => [...new Set(rows.map((r) => r.source ?? ""))].filter(Boolean), [rows]);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const shown = rows.filter((r) => {
    if (tag !== "tutti" && r.tag !== tag) return false;
    if (source !== "tutte" && r.source !== source) return false;
    if (plan === "premium" && !r.premium) return false;
    if (plan === "free" && r.premium) return false;
    if (from && r.created_at.slice(0, 10) < from) return false;
    if (to && r.created_at.slice(0, 10) > to) return false;
    if (recall && !(r.recall_at && new Date(r.recall_at) <= endOfToday)) return false;
    const t = text.trim().toLowerCase();
    if (t) {
      const hay = [r.name, r.phone, r.email, r.address].join(" ").toLowerCase().replace(/\s/g, "");
      if (!hay.includes(t.replace(/\s/g, ""))) return false;
    }
    return true;
  });

  const count = (id: string) => rows.filter((r) => r.tag === id).length;
  const dueToday = rows.filter((r) => r.recall_at && new Date(r.recall_at) <= endOfToday).length;

  return (
    <div className="adm-stack">
      <div className="adm-chips" role="group" aria-label="Filtra per tag">
        <button type="button" className="adm-chip" aria-pressed={tag === "tutti"} onClick={() => setTag("tutti")}>
          Tutti <b>{rows.length}</b>
        </button>
        {(Object.keys(TAG_LABEL) as (keyof typeof TAG_LABEL)[]).map((id) => (
          <button key={id} type="button" className={`adm-chip tag-${id}`} aria-pressed={tag === id} onClick={() => setTag(id)}>
            {TAG_LABEL[id]} <b>{count(id)}</b>
          </button>
        ))}
        <button type="button" className="adm-chip tag-recall" aria-pressed={recall} onClick={() => setRecall((v) => !v)}>
          <Icon name="phone" size={14} /> Da richiamare oggi <b>{dueToday}</b>
        </button>
      </div>

      <div className="adm-filters">
        <label className="adm-search">
          <Icon name="target" size={16} />
          <input placeholder="Cerca nome, telefono, email, indirizzo" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <label>
          Origine
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="tutte">Tutte</option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {sourceLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Piano
          <select value={plan} onChange={(e) => setPlan(e.target.value)}>
            <option value="tutti">Tutti</option>
            <option value="premium">Premium</option>
            <option value="free">Free</option>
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
        {(text || tag !== "tutti" || source !== "tutte" || plan !== "tutti" || from || to || recall) && (
          <button
            type="button"
            className="adm-textbtn"
            onClick={() => {
              setText("");
              setTag("tutti");
              setSource("tutte");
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
      </p>

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefono</th>
              <th>Email</th>
              <th>Registrato</th>
              <th>Origine</th>
              <th>Piano</th>
              <th>Tag</th>
              <th>Richiamare</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/admin/lead/${r.id}`} className="adm-name">
                    {r.name}
                  </Link>
                  {r.address && <small className="adm-sub">{r.address}</small>}
                </td>
                <td>{r.phone ? <a href={`tel:${r.phone}`}>{phoneTxt(r.phone)}</a> : "—"}</td>
                <td className="adm-ellipsis">{r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : "—"}</td>
                <td>{dmy(r.created_at)}</td>
                <td>{sourceLabel(r.source)}</td>
                <td>
                  <span className={`adm-plan ${r.premium ? "is-premium" : ""}`}>{r.plan}</span>
                </td>
                <td>
                  <span className={`adm-tag tag-${r.tag}`}>{TAG_LABEL[r.tag]}</span>
                  {r.notes > 0 && <small className="adm-sub">{r.notes} note</small>}
                </td>
                <td>{r.recall_at ? dmy(r.recall_at) : ""}</td>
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
