"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

// Chat dell'area riservata, stile WhatsApp: bottone tondo in basso a destra, si apre la conversazione.
// Risponde l'assistente (Giulia) tramite /api/chat; se la domanda è tecnica o non è sicura,
// passa la conversazione a un operatore. Mentre "scrive" mostra i tre puntini.
// La conversazione resta salvata in questo browser (localStorage), una per casa.
// Altre parti dell'area possono aprirla con un messaggio pronto: openChat("Vorrei un preventivo per…").

export const AGENT = { name: "Giulia", role: "Assistente Ediligo", photo: "/immagini/team/team-01-professionista.jpg" };

const EVENT = "ediligo:chat";
export const openChat = (text?: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: text ?? null }));

type Msg = { from: "me" | "lei" | "sistema"; text: string; at: number };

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

  // Carica la conversazione salvata; alla prima visita c'è il saluto (e il pallino rosso sul bottone).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Msg[] | null;
      if (saved?.length) return setMsgs(saved);
    } catch {}
    setMsgs([hello(userName)]);
    setUnread(true);
  }, [key, userName]);

  useEffect(() => {
    if (msgs.length) localStorage.setItem(key, JSON.stringify(msgs.slice(-60)));
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, key]);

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
        messages: history.filter((m) => m.from !== "sistema").map((m) => ({ role: m.from === "me" ? "user" : "assistant", text: m.text })),
      }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { reply?: string; handoff?: boolean } | null;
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
                <div key={i} className={`chat-msg ${m.from === "me" ? "is-me" : "is-her"}`}>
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
