"use client";

import { useEffect, useRef, useState } from "react";
import { AGENT } from "@/components/ChatWidget";
import { LogoMark } from "@/components/Logo";
import { Icon } from "@/components/Icon";

// La chat del cliente vista dall'admin: la stessa conversazione, con lo stesso aspetto che vede il cliente
// (i suoi messaggi a destra in verde; l'assistente e l'operatore a sinistra), più chi ha scritto cosa.
// Si aggiorna ogni 8 secondi. Quando l'operatore scrive, l'assistente automatico tace per 24 ore.
type Row = { id: string; created_at: string; role: "user" | "bot" | "operator" | "system"; text: string };

const hhmm = (d: string) => new Date(d).toLocaleTimeString("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" });
const dayKey = (d: string) => new Date(d).toDateString();
function dayLabel(d: string) {
  const t = new Date(d);
  const today = new Date();
  const y = new Date(Date.now() - 86_400_000);
  if (t.toDateString() === today.toDateString()) return "Oggi";
  if (t.toDateString() === y.toDateString()) return "Ieri";
  return t.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long" });
}

export function AdminChat({
  accountId,
  propertyId,
  clientName,
  initial,
}: {
  accountId: string;
  propertyId: string | null;
  clientName: string;
  initial: Row[] | null;
}) {
  const [rows, setRows] = useState<Row[] | null>(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(async () => {
      const data = await fetch(`/api/admin/chat/${accountId}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (data?.messages) setRows(data.messages);
    }, 8_000);
    return () => clearInterval(t);
  }, [accountId]);

  const count = rows?.length ?? 0;
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [count]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setError("");
    const res = await fetch(`/api/admin/chat/${accountId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: t, propertyId }),
    }).catch(() => null);
    const json = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res?.ok) return setError(json?.error ?? "Messaggio non inviato.");
    setText("");
    setRows((r) => [...(r ?? []), json.message]);
  }

  if (rows === null) {
    return <p className="adm-empty">La chat salvata arriva con la migrazione 0011: applicala su Supabase.</p>;
  }

  const human = rows.some((r) => r.role === "operator" && Date.now() - Date.parse(r.created_at) < 86_400_000);

  return (
    <div className="chat-panel adm-chatbox">
      <header className="chat-head">
        <span className="chat-avatar" aria-hidden="true">
          <LogoMark size={40} />
        </span>
        <span className="chat-who">
          <strong>Chat con {clientName}</strong>
          <small>{human ? "Stai seguendo tu: l'assistente non risponde" : "Risponde l'assistente finché non scrivi tu"}</small>
        </span>
      </header>

      <div className="chat-list" ref={list} aria-live="polite">
        {!rows.length && <p className="chat-day">Il cliente non ha ancora scritto</p>}
        {rows.map((m, i) => (
          <div key={m.id} className="adm-chat-item">
            {(i === 0 || dayKey(rows[i - 1].created_at) !== dayKey(m.created_at)) && <p className="chat-day">{dayLabel(m.created_at)}</p>}
            {m.role === "system" ? (
              <p className="chat-system">
                <Icon name="users" size={14} /> {m.text}
              </p>
            ) : (
              <div className={`chat-msg ${m.role === "user" ? "is-me" : "is-her"}${m.role === "operator" ? " is-op" : ""}`}>
                <span className={`adm-who is-${m.role}`}>
                  {m.role === "user" ? clientName : m.role === "bot" ? `${AGENT.name} · assistente automatico` : "Operatore Ediligo (tu)"}
                </span>
                <p>{m.text}</p>
                <time>{hhmm(m.created_at)}</time>
              </div>
            )}
          </div>
        ))}
      </div>

      <form className="chat-form" onSubmit={send}>
        <textarea
          rows={text.length > 60 ? 3 : 1}
          value={text}
          maxLength={4000}
          placeholder="Scrivi al cliente come operatore"
          aria-label="Messaggio al cliente"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              (e.currentTarget.form as HTMLFormElement).requestSubmit();
            }
          }}
        />
        <button type="submit" className="chat-send" aria-label="Invia" disabled={busy || !text.trim()}>
          <Icon name="arrow" size={20} />
        </button>
      </form>
      {error && <p className="err adm-chat-err">{error}</p>}
    </div>
  );
}
