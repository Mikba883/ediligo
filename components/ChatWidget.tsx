"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

// Chat dell'area riservata, stile WhatsApp: bottone tondo in basso a destra, si apre la conversazione.
// Risponde l'assistente (Giulia) tramite /api/chat; se la domanda è tecnica o non è sicura,
// passa la conversazione a un operatore. Mentre "scrive" mostra i tre puntini.
// La conversazione si salva sul server (l'admin la legge e risponde come operatore);
// ogni 20 secondi controlliamo se è arrivata una risposta. Se il server non ha ancora la tabella della chat,
// la conversazione resta solo in questo browser (localStorage), una per casa.
// Altre parti dell'area possono aprirla con un messaggio pronto: openChat("Vorrei un preventivo per…").

export const AGENT = { name: "Giulia", role: "Assistente Ediligo", photo: "/immagini/team/team-01-professionista.jpg" };

const EVENT = "ediligo:chat";
export const openChat = (text?: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: text ?? null }));

type Msg = { from: "me" | "lei" | "op" | "sistema"; text: string; at: number };
type ServerMsg = { role: "user" | "bot" | "operator" | "system"; text: string; at: string };

const FROM = { user: "me", bot: "lei", operator: "op", system: "sistema" } as const;
const fromServer = (m: ServerMsg): Msg => ({ from: FROM[m.role], text: m.text, at: Date.parse(m.at) });
const POLL_MS = 20_000;

const hhmm = (t: number) => new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function hello(name: string | null): Msg {
  return {
    from: "lei",
    at: Date.now(),
    text: `Ciao${name ? ` ${name.split(" ")[0]}` : ""}! Sono ${AGENT.name} di Ediligo. Scrivimi qui per qualunque dubbio su documenti, piano o vendita: ti rispondo subito, e se serve ti passo a un collega esperto.`,
  };
}

export function ChatWidget({ userName, houseId }: { userName: string | null; houseId: string | null }) {
  const key = `ediligo-chat-${houseId ?? "nessuna"}`;
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const busy = useRef(false);

  // null finché non sappiamo; true = conversazione sul server; false = solo nel browser.
  const [server, setServer] = useState<boolean | null>(null);
  const seen = useRef(0);
  // Messaggi mostrati ma non ancora sul server (il saluto iniziale): partono con il primo messaggio.
  const pending = useRef<Msg[] | null>(null);

  // Carica la conversazione: dal server se c'è, altrimenti da questo browser.
  // Alla prima visita c'è il saluto (non salvato) e il pallino rosso sul bottone.
  useEffect(() => {
    let stop = false;
    async function load(first: boolean) {
      if (busy.current) return;
      const data = (await fetch("/api/chat", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)) as { messages: ServerMsg[] | null } | null;
      if (stop || busy.current) return;
      if (data?.messages) {
        const rows = data.messages.map(fromServer);
        if (first) setServer(true);
        if (!first && rows.length > seen.current && rows.slice(seen.current).some((m) => m.from === "op")) {
          if (!document.querySelector(".chat-panel")) setUnread(true);
        }
        if (first && !rows.length) {
          // Niente sul server: se questo browser ha una vecchia chat, la portiamo sul server (così la vede anche l'operatore).
          let old: Msg[] | null = null;
          try {
            old = JSON.parse(localStorage.getItem(key) ?? "null") as Msg[] | null;
          } catch {}
          if (old?.length) {
            seen.current = old.length;
            setMsgs(old);
            pending.current = null;
            await fetch("/api/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ houseId, history: old }),
            }).catch(() => null);
            localStorage.removeItem(key);
            return;
          }
          // Il saluto si salva insieme al primo messaggio del cliente.
          const h = hello(userName);
          pending.current = [h];
          seen.current = 0;
          setMsgs([h]);
          setUnread(true);
          return;
        }
        if (first || rows.length !== seen.current) {
          seen.current = rows.length;
          if (rows.length) pending.current = null;
          setMsgs(rows.length ? rows : [hello(userName)]);
        }
        return;
      }
      if (!first) return;
      setServer(false);
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Msg[] | null;
        if (saved?.length) return setMsgs(saved);
      } catch {}
      setMsgs([hello(userName)]);
      setUnread(true);
    }
    load(true);
    const t = setInterval(() => load(false), POLL_MS);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [key, userName, houseId]);

  useEffect(() => {
    if (msgs.length && server === false) localStorage.setItem(key, JSON.stringify(msgs.slice(-60)));
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, key, server]);

  useEffect(() => {
    if (open) {
      setUnread(false);
      setTimeout(() => input.current?.focus(), 50);
    }
  }, [open]);

  async function send(raw: string) {
    const t = raw.trim().slice(0, 1000);
    if (!t || busy.current) return;
    busy.current = true;
    setText("");
    const mine: Msg = { from: "me", text: t, at: Date.now() };
    const history = [...msgs, mine];
    setMsgs(history);

    await wait(500 + Math.random() * 500); // "visualizzato", poi inizia a scrivere
    setTyping(true);
    const started = Date.now();
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        houseId,
        text: t,
        history: pending.current ?? undefined,
        messages: history.filter((m) => m.from !== "sistema").map((m) => ({ role: m.from === "me" ? "user" : "assistant", text: m.text })),
      }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { reply?: string | null; handoff?: boolean; human?: boolean } | null;
    // Sta seguendo un operatore: l'assistente non risponde, il messaggio resta per la persona.
    if (data?.human) {
      setTyping(false);
      seen.current += 1 + (pending.current?.length ?? 0);
      pending.current = null;
      busy.current = false;
      return;
    }
    const reply =
      data?.reply ?? "Scusa, ho avuto un problema di connessione. Ti passo a un collega, che ti risponde qui al più presto.";
    const handoff = data?.handoff ?? true;

    // Tempo di scrittura credibile: più lunga la risposta, più tempo, entro 1,2–4,5 secondi.
    const typingMs = Math.min(4500, Math.max(1200, reply.length * 28));
    await wait(Math.max(0, typingMs - (Date.now() - started)));
    setTyping(false);
    const next: Msg[] = [{ from: "lei", text: reply, at: Date.now() }];
    if (handoff) {
      next.push({
        from: "sistema",
        at: Date.now(),
        text: "Conversazione passata a un operatore: ti risponde qui o ti chiama entro un giorno lavorativo.",
      });
    }
    setMsgs((all) => [...all, ...next]);
    seen.current += 1 + next.length + (pending.current?.length ?? 0);
    pending.current = null;
    if (!document.querySelector(".chat-panel")) setUnread(true);
    busy.current = false;
  }

  // Aperta da un'altra parte dell'area, eventualmente con un messaggio già scritto.
  useEffect(() => {
    const on = (e: Event) => {
      setOpen(true);
      const t = (e as CustomEvent<string | null>).detail;
      if (t) setText(t);
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);

  return (
    <>
      {open && (
        <section className="chat-panel" role="dialog" aria-label={`Chat con ${AGENT.name}`}>
          <header className="chat-head">
            <img src={AGENT.photo} alt="" className="chat-avatar" width={40} height={40} />
            <span className="chat-who">
              <strong>{AGENT.name}</strong>
              <small>{typing ? "sta scrivendo…" : `${AGENT.role} · online`}</small>
            </span>
            <button type="button" className="chat-x" aria-label="Chiudi la chat" onClick={() => setOpen(false)}>
              <Icon name="close" size={18} />
            </button>
          </header>

          <div className="chat-list" ref={list} aria-live="polite">
            <p className="chat-day">Oggi</p>
            {msgs.map((m, i) =>
              m.from === "sistema" ? (
                <p key={i} className="chat-system">
                  <Icon name="users" size={14} /> {m.text}
                </p>
              ) : (
                <div key={i} className={`chat-msg ${m.from === "me" ? "is-me" : "is-her"}${m.from === "op" ? " is-op" : ""}`}>
                  {m.from === "op" && <span className="chat-op">Operatore Ediligo</span>}
                  <p>{m.text}</p>
                  <time>
                    {hhmm(m.at)}
                    {m.from === "me" && <span className="chat-ticks" aria-label="letto">✓✓</span>}
                  </time>
                </div>
              ),
            )}
            {typing && (
              <div className="chat-msg is-her chat-typing" aria-label={`${AGENT.name} sta scrivendo`}>
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          <form
            className="chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <textarea
              ref={input}
              rows={text.length > 38 ? 3 : 1}
              value={text}
              maxLength={1000}
              placeholder="Scrivi un messaggio"
              aria-label="Messaggio"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(text);
                }
              }}
            />
            <button type="submit" className="chat-send" aria-label="Invia" disabled={!text.trim()}>
              <Icon name="arrow" size={20} />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`chat-fab${open ? " is-open" : ""}`}
        aria-label={open ? "Chiudi la chat" : `Scrivi a ${AGENT.name}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <Icon name="close" size={26} /> : <Icon name="chat" size={26} />}
        {unread && !open && <span className="chat-badge">1</span>}
      </button>
    </>
  );
}
