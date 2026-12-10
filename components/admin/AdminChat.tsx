"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

// Chat del cliente vista dall'admin: messaggi del cliente, dell'assistente, dell'operatore.
// Si aggiorna ogni 15 secondi. Quando l'operatore scrive, l'assistente automatico tace per 24 ore.
type Row = { id: string; created_at: string; role: "user" | "bot" | "operator" | "system"; text: string };

const WHO = { user: "Cliente", bot: "Giulia (assistente)", operator: "Tu", system: "" } as const;
const when = (d: string) => new Date(d).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function AdminChat({ accountId, propertyId, initial }: { accountId: string; propertyId: string; initial: Row[] | null }) {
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
    }, 15_000);
    return () => clearInterval(t);
  }, [accountId]);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [rows]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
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

  return (
    <div className="adm-chat">
      <div className="adm-chat-list" ref={list}>
        {rows.map((m) =>
          m.role === "system" ? (
            <p key={m.id} className="adm-chat-sys">
              {m.text} · {when(m.created_at)}
            </p>
          ) : (
            <div key={m.id} className={`adm-msg is-${m.role}`}>
              <small>
                {WHO[m.role]} · {when(m.created_at)}
              </small>
              <p>{m.text}</p>
            </div>
          ),
        )}
        {!rows.length && <p className="adm-empty">Il cliente non ha ancora scritto in chat.</p>}
      </div>
      <form className="adm-chat-form" onSubmit={send}>
        <textarea
          rows={2}
          placeholder="Scrivi al cliente come operatore Ediligo"
          value={text}
          maxLength={4000}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              (e.currentTarget.form as HTMLFormElement).requestSubmit();
            }
          }}
        />
        <button className="btn btn-blue" disabled={busy || !text.trim()} aria-label="Invia">
          <Icon name="arrow" size={18} />
        </button>
      </form>
      {error && <p className="err">{error}</p>}
      <p className="adm-sub">Il cliente vede il messaggio nella chat della sua area. Dopo una tua risposta l&apos;assistente automatico tace per 24 ore.</p>
    </div>
  );
}
