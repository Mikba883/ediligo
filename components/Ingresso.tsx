"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccountLogin } from "@/components/AccountLogin";
import { BuyerSignup } from "@/components/BuyerSignup";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { isKnown } from "@/lib/ingresso";

// L'ingresso nell'app, una scelta per schermata:
// 1. hai già un account (login con SMS) o sei nuovo? Chi è già entrato da questo dispositivo parte dal login;
// 2. se sei nuovo: vendi (questionario della consulenza) o compri (modulo qui sotto). L'account nasce lì.
// Se il numero del login non ha un account, dopo il codice si passa da soli al punto 2.
type View = "scelta" | "login" | "nuovo" | "compra";

export function Ingresso({ off, buyer }: { off: boolean; buyer: boolean }) {
  const [view, setView] = useState<View>("scelta");
  const [unknown, setUnknown] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (isKnown()) setView("login");
  }, []);
  useEffect(() => {
    if (moved.current) {
      window.scrollTo(0, 0);
      title.current?.focus();
    }
  }, [view]);

  const go = (v: View, notFound = false) => {
    moved.current = true;
    setUnknown(notFound);
    setView(v);
  };

  if (off)
    return (
      <Frame>
        <h1>La tua area</h1>
        <p className="sub">Le aree riservate non sono ancora attive. Riprova tra poco.</p>
      </Frame>
    );

  if (view === "login")
    return (
      <Frame onBack={() => go("scelta")}>
        <AccountLogin onNew={(verified) => go("nuovo", verified)} />
      </Frame>
    );

  if (view === "nuovo")
    return (
      <Frame onBack={() => go("scelta")}>
        <h1 ref={title} tabIndex={-1}>
          Cosa vuoi fare?
        </h1>
        <p className="sub">
          {unknown ? "Questo numero non ha ancora un account: lo creiamo adesso. " : ""}Potrai fare anche l&apos;altra cosa quando vuoi, con lo
          stesso account.
        </p>
        <div className="ing-list">
          <Link href="/consulenza" className="ing-opt">
            <Ico name="home" />
            <span>
              <strong>Vendere casa</strong>
              <small>Qualche domanda sulla casa, poi sei dentro</small>
            </span>
            <Icon name="chevron" size={20} />
          </Link>
          <button type="button" className="ing-opt" onClick={() => go("compra")}>
            <Ico name="bag" />
            <span>
              <strong>Comprare casa</strong>
              <small>Ci dici cosa cerchi, un minuto</small>
            </span>
            <Icon name="chevron" size={20} />
          </button>
        </div>
      </Frame>
    );

  if (view === "compra")
    return (
      <Frame wide onBack={() => go("nuovo")}>
        <h1 ref={title} tabIndex={-1}>
          Che casa cerchi?
        </h1>
        <p className="sub">Il proprietario vede queste risposte solo quando gli chiedi una visita.</p>
        <div className="ing-form">
          <BuyerSignup mode="signup" onExists={() => go("login")} />
        </div>
      </Frame>
    );

  return (
    <Frame>
      <h1 ref={title} tabIndex={-1}>
        Entra in Ediligo
      </h1>
      <p className="sub">
        {buyer ? "Le case che hai visto e le tue richieste di visita, in un posto solo." : "La tua casa, i documenti e le visite, in un posto solo."}
      </p>
      <div className="ing-list">
        <button type="button" className="ing-opt is-main" onClick={() => go("login")}>
          <Ico name="user" />
          <span>
            <strong>Ho già un account</strong>
            <small>Entri con il cellulare, senza password</small>
          </span>
          <Icon name="chevron" size={20} />
        </button>
        <button type="button" className="ing-opt" onClick={() => go("nuovo")}>
          <Ico name="plus" />
          <span>
            <strong>Crea un account</strong>
            <small>Gratis, per vendere o comprare</small>
          </span>
          <Icon name="chevron" size={20} />
        </button>
      </div>
    </Frame>
  );
}

function Ico({ name }: { name: string }) {
  return (
    <span className="ing-opt-ico" aria-hidden="true">
      <Icon name={name} size={24} />
    </span>
  );
}

function Frame({ children, onBack, wide }: { children: ReactNode; onBack?: () => void; wide?: boolean }) {
  return (
    <div className="ing">
      <header className="ing-top">
        {onBack && (
          <button type="button" className="ing-back" aria-label="Indietro" onClick={onBack}>
            <Icon name="back" size={20} />
          </button>
        )}
        <Link href="/" className="logo" aria-label="Ediligo, torna al sito">
          <Logo />
        </Link>
      </header>
      <main id="contenuto" className={`ing-body${wide ? " is-wide" : ""}`}>
        {children}
      </main>
    </div>
  );
}
