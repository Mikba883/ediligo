"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";

// Chat dell'area riservata, stile WhatsApp: bottone tondo in basso a destra, si apre la conversazione.
// Risponde l'assistente virtuale (Supporto Ediligo) tramite /api/chat; se la domanda è tecnica o non è sicura,
// passa la conversazione a un operatore. Mentre "scrive" mostra i tre puntini.
// La conversazione si salva sul server (l'admin la legge e risponde come operatore);
// ogni 15 secondi (e quando torni sulla pagina) controlliamo se è arrivata una risposta: se è di un operatore
// e la chat è chiusa, compaiono il pallino con il numero, un'anteprima sopra il bottone e il numero nel titolo della scheda. Se il server non ha ancora la tabella della chat,
// la conversazione resta solo in questo browser (localStorage), una per casa.
// Altre parti dell'area possono aprirla con un messaggio pronto: openChat("Vorrei un preventivo per…").

// Il nome è quello del servizio, non di una persona. Il saluto va dritto al punto: che risponde un'AI lo dice, in piccolo,
// la riga sotto il nome. Quella riga resta: chi scrive deve poterlo sapere (AI Act, articolo 50).
export const AGENT = { name: "Supporto Ediligo", role: "Assistente AI" };

const EVENT = "ediligo:chat";
export const openChat = (text?: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: text ?? null }));

type Msg = { from: "me" | "lei" | "op" | "sistema"; text: string; at: number };
type ServerMsg = { role: "user" | "bot" | "operator" | "system"; text: string; at: string };

const FROM = { user: "me", bot: "lei", operator: "op", system: "sistema" } as const;
const fromServer = (m: ServerMsg): Msg => ({ from: FROM[m.role], text: m.text, at: Date.parse(m.at) });
const POLL_MS = 15_000;
const HUMAN_MS = 24 * 60 * 60 * 1000;
// Fino a quando il cliente ha letto le risposte degli operatori (orario dell'ultima letta), in questo browser.
const READ_KEY = "ediligo-chat-letto";
const lastRead = () => Number(localStorage.getItem(READ_KEY) ?? 0) || 0;

const hhmm = (t: number) => new Date(t).toLocaleTimeString("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const buying = () => window.location.pathname.startsWith("/area/compra");

function hello(name: string | null): Msg {
  const ciao = `Ciao${name ? ` ${name.split(" ")[0]}` : ""}! 👋`;
  return {
    from: "lei",
    at: Date.now(),
    text: buying()
      ? `${ciao} Hai trovato una casa che ti piace? Chiedimi come funziona la visita, i documenti o la proposta.`
      : `${ciao} A che punto sei con la vendita? Chiedimi pure di documenti, costi o visite: ti rispondo subito.`,
  };
}

// Domande pronte sotto il saluto: un tocco e partono.
const QUICK = {
  vendi: ["Quali documenti mi servono?", "Quanto costa Ediligo?", "Da dove comincio?"],
  compra: ["Come chiedo una visita?", "Pago una provvigione?", "Dove trovo il codice?"],
};

export function ChatWidget({ userName, houseId }: { userName: string | null; houseId: string | null }) {
  const key = `ediligo-chat-${houseId ?? "nessuna"}`;
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(0);
  // Ultima risposta di un operatore non ancora letta: la mostriamo in anteprima sopra il bottone.
  const [alert, setAlert] = useState<Msg | null>(null);
  const isOpen = useRef(false);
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
        // Risposte degli operatori arrivate dopo l'ultima lettura (anche mentre il cliente non era sulla pagina).
        const fresh = rows.filter((m) => m.from === "op" && m.at > lastRead());
        if (fresh.length) {
          if (isOpen.current) localStorage.setItem(READ_KEY, String(fresh[fresh.length - 1].at));
          else {
            setUnread(fresh.length);
            setAlert(fresh[fresh.length - 1]);
          }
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
          setUnread(1);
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
      setUnread(1);
    }
    load(true);
    const t = setInterval(() => load(false), POLL_MS);
    const back = () => document.visibilityState === "visible" && load(false);
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, [key, userName, houseId]);

  useEffect(() => {
    if (msgs.length && server === false) localStorage.setItem(key, JSON.stringify(msgs.slice(-60)));
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, key, server]);

  useEffect(() => {
    isOpen.current = open;
    if (open) {
      setUnread(0);
      setAlert(null);
      const ops = msgs.filter((m) => m.from === "op");
      if (ops.length && server) localStorage.setItem(READ_KEY, String(ops[ops.length - 1].at));
      setTimeout(() => input.current?.focus(), 50);
    }
  }, [open, msgs, server]);

  // Numero di messaggi non letti nel titolo della scheda, come fanno le app di messaggi.
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = unread && alert ? `(${unread}) ${base}` : base;
  }, [unread, alert]);

  // Dopo un passaggio a un operatore (o una sua risposta) nelle ultime 24 ore risponde la persona, non l'assistente.
  const human = msgs.some((m) => (m.from === "op" || m.from === "sistema") && Date.now() - m.at < HUMAN_MS);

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
    if (!isOpen.current) setUnread(1);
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
        <section className="chat-panel" role="dialog" aria-label={`Chat con il ${AGENT.name}`}>
          <header className="chat-head">
            <span className="chat-avatar" aria-hidden="true">
              <LogoMark size={40} />
            </span>
            <span className="chat-who">
              <strong>{AGENT.name}</strong>
              <small>{typing ? "sta scrivendo…" : human ? "Ti risponde un operatore Ediligo" : `${AGENT.role} · online`}</small>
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
            {msgs.length === 1 && msgs[0].from === "lei" && !typing && (
              <div className="chat-quick">
                {QUICK[buying() ? "compra" : "vendi"].map((q) => (
                  <button key={q} type="button" onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
            )}
            {typing && (
              <div className="chat-msg is-her chat-typing" aria-label="Sta scrivendo">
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

      {alert && !open && (
        <button type="button" className="chat-toast" onClick={() => setOpen(true)}>
          <strong>Nuovo messaggio dall&apos;operatore</strong>
          <span>{alert.text.length > 90 ? `${alert.text.slice(0, 90)}…` : alert.text}</span>
        </button>
      )}

      <button
        type="button"
        className={`chat-fab${open ? " is-open" : ""}`}
        aria-label={open ? "Chiudi la chat" : `Scrivi al ${AGENT.name}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <Icon name="close" size={26} /> : <Icon name="chat" size={26} />}
        {unread > 0 && !open && <span className="chat-badge">{unread}</span>}
      </button>
    </>
  );
}
