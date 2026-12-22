"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { promptInstall, useInstall, type Device, type InstallState } from "@/lib/install";

// "Metti Ediligo sul telefono": il bottone (home), la riga nell'Account e l'invito dopo il login.
// Dove il browser lo permette si apre la sua finestra "Installa"; altrimenti un foglio con i passaggi.

const SEEN = "ediligo_invito_app";
const AGAIN_MS = 30 * 24 * 60 * 60 * 1000;

export function InstallButton({ className, label = "Metti Ediligo sul telefono" }: { className?: string; label?: string }) {
  const s = useInstall();
  const [open, setOpen] = useState(false);
  if (s.installed)
    return (
      <Link href="/area" className={className}>
        Apri la tua app <Icon name="arrow" size={18} />
      </Link>
    );
  return (
    <>
      <button type="button" className={className} onClick={() => start(s, () => setOpen(true))}>
        <Icon name="mobile" size={20} /> {label}
      </button>
      {open && <InstallSheet s={s} onClose={() => setOpen(false)} />}
    </>
  );
}

export function InstallRow() {
  const s = useInstall();
  const [open, setOpen] = useState(false);
  if (s.installed) return null;
  return (
    <li>
      <button type="button" className="acc-row-btn" onClick={() => start(s, () => setOpen(true))}>
        <LogoMark size={40} />
        <span>
          <strong>Metti Ediligo sul telefono</strong>
          <small>L&apos;icona accanto alle altre app</small>
        </span>
      </button>
      {open && <InstallSheet s={s} onClose={() => setOpen(false)} />}
    </li>
  );
}

// Dopo il login, solo sul telefono e non più di una volta al mese.
export function InstallInvite() {
  const s = useInstall();
  const [open, setOpen] = useState(false);
  const phone = (s.device === "ios" || s.device === "android") && !s.installed && !s.inApp;

  useEffect(() => {
    if (!phone) return;
    const t = setTimeout(() => {
      // Se c'è già qualcosa di aperto (chat, pagamento) non lo copriamo.
      if (document.querySelector(".pm-backdrop, .chat-panel, .inst-backdrop")) return;
      try {
        if (Date.now() - Number(localStorage.getItem(SEEN) ?? 0) < AGAIN_MS) return;
        localStorage.setItem(SEEN, String(Date.now()));
      } catch {
        return; // senza memoria lo mostreremmo a ogni pagina
      }
      setOpen(true);
    }, 1800);
    return () => clearTimeout(t);
  }, [phone]);

  if (!open || s.installed) return null;
  return <InstallSheet s={s} invite onClose={() => setOpen(false)} />;
}

async function start(s: InstallState, showSteps: () => void) {
  // Sul computer proponiamo prima il telefono (codice QR).
  if (s.device === "desktop" || (await promptInstall()) === "none") showSteps();
}

function InstallSheet({ s, invite = false, onClose }: { s: InstallState; invite?: boolean; onClose: () => void }) {
  const [steps, setSteps] = useState(!invite);
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab" || !box.current) return;
      const all = box.current.querySelectorAll<HTMLElement>("button, a[href]");
      const first = all[0];
      const last = all[all.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === box.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", key);
    box.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
      before?.focus?.();
    };
  }, []);

  async function go() {
    const r = await promptInstall();
    if (r === "none") setSteps(true);
    else onClose();
  }

  return createPortal(
    <div className="inst-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="inst" role="dialog" aria-modal="true" aria-labelledby="inst-title" tabIndex={-1} ref={box}>
        <button type="button" className="pm-x" aria-label="Chiudi" onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
        <span className="inst-logo">
          <LogoMark size={76} />
        </span>
        {steps ? (
          <Steps s={s} onClose={onClose} />
        ) : (
          <>
            <h2 id="inst-title">Tieni la tua casa a portata di pollice</h2>
            <p>Metti Ediligo tra le tue app: un tocco e ritrovi documenti, annuncio e visite. È gratis e non passa dallo store.</p>
            <button type="button" className="btn btn-blue btn-lg" onClick={go}>
              {s.canPrompt ? "Installa l'app" : "Fammi vedere come"}
            </button>
            <button type="button" className="inst-later" onClick={onClose}>
              Non ora
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

function Steps({ s, onClose }: { s: InstallState; onClose: () => void }) {
  if (s.device === "desktop") return <Desktop s={s} />;
  if (s.inApp)
    return (
      <>
        <h2 id="inst-title">Prima apri Ediligo nel browser</h2>
        <p>
          Da qui il telefono non lascia aggiungere l&apos;icona. Tocca i tre puntini in alto e scegli «Apri nel browser»
          {s.device === "ios" ? " (Safari)" : " (Chrome)"}, poi riprova.
        </p>
        <button type="button" className="btn btn-blue" onClick={onClose}>
          Ho capito
        </button>
      </>
    );
  const ios = s.device === "ios";
  return (
    <>
      <h2 id="inst-title">{ios ? "Tre tocchi e ci sei" : "Due tocchi e ci sei"}</h2>
      <StepList ios={ios} />
      <p className="inst-note">La prima volta che la apri potrebbe chiederti di nuovo il codice via SMS.</p>
      <button type="button" className="btn btn-blue" onClick={onClose}>
        Ho capito
      </button>
    </>
  );
}

function StepList({ ios }: { ios: boolean }) {
  return (
    <ol className="inst-steps">
      {ios ? (
        <>
          <Step icon="share" title="Tocca Condividi">
            È nella barra del browser. Se non lo vedi, tocca prima i tre puntini.
          </Step>
          <Step icon="plus" boxed title="Scegli «Aggiungi alla schermata Home»">
            Scorri l&apos;elenco verso il basso per trovarlo.
          </Step>
          <Step icon="check" title="Tocca «Aggiungi»">
            L&apos;icona verde compare tra le tue app.
          </Step>
        </>
      ) : (
        <>
          <Step icon="dots" upright title="Apri il menu del browser">
            I tre puntini, di solito in alto a destra.
          </Step>
          <Step icon="plus" boxed title="Scegli «Aggiungi a schermata Home»">
            Su alcuni telefoni si chiama «Installa app».
          </Step>
        </>
      )}
    </ol>
  );
}

function Step({ icon, title, boxed, upright, children }: { icon: string; title: string; boxed?: boolean; upright?: boolean; children: ReactNode }) {
  return (
    <li>
      <span className={`inst-ico${boxed ? " is-boxed" : ""}${upright ? " is-upright" : ""}`} aria-hidden="true">
        <Icon name={icon} size={boxed ? 14 : 22} stroke={icon === "dots" ? 3.5 : 2} />
      </span>
      <span>
        <strong>{title}</strong>
        <small>{children}</small>
      </span>
    </li>
  );
}

// Il codice QR porta alla pagina dell'app, sullo stesso indirizzo da cui stai guardando.
function AppQr() {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    import("qrcode")
      .then((q) => q.toDataURL(`${window.location.origin}/app`, { margin: 0, width: 400, color: { dark: "#00493e", light: "#ffffff" } }))
      .then((url) => on && setQr(url))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);
  return (
    <span className="inst-qr">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && <img src={qr} alt={`Codice QR per aprire ${window.location.host} sul telefono`} width={200} height={200} />}
    </span>
  );
}

function Desktop({ s }: { s: InstallState }) {
  return (
    <>
      <h2 id="inst-title">Inquadra con il telefono</h2>
      <p>Apri la fotocamera, inquadra il codice e tocca «Scarica l&apos;app».</p>
      <AppQr />
      {s.canPrompt && (
        <button type="button" className="inst-later" onClick={() => promptInstall()}>
          Oppure installala su questo computer
        </button>
      )}
    </>
  );
}

// Pagina /app: i passaggi per iPhone, Android e computer. Si apre su quello del telefono che stai usando.
const GUIDE = [
  { id: "ios", label: "iPhone" },
  { id: "android", label: "Android" },
  { id: "desktop", label: "Computer" },
] as const;

export function InstallGuide() {
  const s = useInstall();
  const [picked, setPicked] = useState<Device | null>(null);
  const on = picked ?? s.device ?? "ios";
  return (
    <div className="appg-guide">
      <div className="appg-tabs" role="group" aria-label="Che dispositivo usi?">
        {GUIDE.map((g) => (
          <button key={g.id} type="button" aria-pressed={on === g.id} onClick={() => setPicked(g.id)}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="appg-panel" aria-live="polite">
        {on === "desktop" ? (
          <>
            <p>Apri la fotocamera del telefono e inquadra il codice: arrivi su questa pagina, pronta per scaricare l&apos;app.</p>
            <AppQr />
          </>
        ) : (
          <>
            <p>{on === "ios" ? "Apri questa pagina con Safari, poi:" : "Tocca «Scarica l'app» qui sopra. Se non parte da sola:"}</p>
            <StepList ios={on === "ios"} />
          </>
        )}
      </div>
    </div>
  );
}
