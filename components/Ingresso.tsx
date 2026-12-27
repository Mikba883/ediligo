"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccountLogin } from "@/components/AccountLogin";
import { BuyerSignup } from "@/components/BuyerSignup";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { isKnown, saveVista, type Vista } from "@/lib/ingresso";

// L'ingresso nell'app, una scelta per schermata:
// 1. vuoi vendere o comprare casa? (si salta se la pagina lo dice già);
// 2. hai già un account (login con SMS) o sei nuovo? Chi è già entrato da questo dispositivo va dritto al login;
// 3. se sei nuovo: chi vende fa le domande della consulenza, chi compra il modulo qui sotto. L'account nasce lì.
// Se il numero del login non ha un account, dopo il codice si passa da soli al punto 3.
type View = "vista" | "scelta" | "login" | "nuovo";

const TESTI = {
  vendi: { title: "Vendi casa", sub: "La tua casa, i documenti e chi vuole visitarla, in un posto solo.", nuovo: "Gratis: qualche domanda sulla casa e sei dentro" },
  compra: { title: "Compra casa", sub: "Le case che hai visto e le tue visite, in un posto solo.", nuovo: "Gratis: ci dici cosa cerchi, un minuto" },
} as const;

type Props = {
  off: boolean;
  vista?: Vista;
  /** la casa da aprire appena dentro */
  codice?: string | null;
  /** si parte dalla registrazione di chi compra */
  registra?: boolean;
  /** pagina /inizia: dopo la scelta si va dritti al questionario, senza chiedere dell'account */
  inizia?: boolean;
  /** /inizia: la sessione è già aperta */
  dentro?: boolean;
};

export function Ingresso({ off, vista: fissa, codice, registra, inizia, dentro }: Props) {
  const router = useRouter();
  const [vista, setVista] = useState<Vista>(fissa ?? "vendi");
  const [view, setView] = useState<View>(registra ? "nuovo" : fissa ? "scelta" : "vista");
  const [unknown, setUnknown] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (fissa && isKnown()) setView("login");
  }, [fissa]);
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
  // La scelta si ricorda: dopo il login si apre la vista giusta.
  const scegli = (v: Vista) => {
    setVista(v);
    saveVista(v);
    if (inizia) {
      if (v === "vendi") return router.push("/consulenza");
      if (dentro) return router.push("/area/compra");
      return go("nuovo");
    }
    go(isKnown() ? "login" : "scelta");
  };
  const t = TESTI[vista];

  if (off)
    return (
      <Frame>
        <h1>La tua area</h1>
        <p className="sub">Le aree riservate non sono ancora attive. Riprova tra poco.</p>
      </Frame>
    );

  if (view === "vista")
    return (
      <Frame>
        <h1 ref={title} tabIndex={-1}>
          Vuoi vendere o comprare casa?
        </h1>
        <p className="sub">{inizia ? "Ti facciamo le domande giuste. Gratis, un paio di minuti." : "Ti apriamo la parte giusta. Puoi cambiare quando vuoi, dal tuo account."}</p>
        <div className="ing-list ing-vista">
          <button type="button" className="ing-opt" onClick={() => scegli("vendi")}>
            <Ico name="home" />
            <span>
              <strong>Voglio vendere</strong>
              <small>{inizia ? "Domande sulla tua casa, poi ti chiamiamo noi" : "La tua casa, i documenti, chi l'ha vista"}</small>
            </span>
            <Icon name="chevron" size={20} />
          </button>
          <button type="button" className="ing-opt" onClick={() => scegli("compra")}>
            <Ico name="search" />
            <span>
              <strong>Voglio comprare</strong>
              <small>{inizia ? "Domande su budget, mutuo e tempi" : "Codici, case viste, visite chieste"}</small>
            </span>
            <Icon name="chevron" size={20} />
          </button>
        </div>
      </Frame>
    );

  if (view === "login")
    return (
      <Frame onBack={() => go(fissa ? "scelta" : "vista")}>
        <AccountLogin vista={vista} onNew={(verified) => go("nuovo", verified)} />
      </Frame>
    );

  if (view === "nuovo" && vista === "compra")
    return (
      <Frame wide onBack={() => (registra ? router.push("/compra-casa") : go(inizia ? "vista" : "scelta"))}>
        <h1 ref={title} tabIndex={-1}>
          {codice ? `Registrati per vedere la casa ${codice}` : "Che casa cerchi?"}
        </h1>
        <p className="sub">
          {unknown ? "Questo numero non ha ancora un account: lo creiamo adesso. " : ""}
          {codice ? "Gratis, un minuto: appena finisci si apre la casa. " : ""}Il proprietario vede queste risposte solo quando gli
          chiedi una visita.
        </p>
        <div className="ing-form">
          <BuyerSignup
            mode="signup"
            codice={codice}
            submitLabel={codice ? "Registrati e apri la casa" : undefined}
            onExists={() => go("login")}
            onLogin={() => go("login")}
          />
        </div>
      </Frame>
    );

  if (view === "nuovo")
    return (
      <Frame onBack={() => go("scelta")}>
        <h1 ref={title} tabIndex={-1}>
          Partiamo dalla tua casa
        </h1>
        <p className="sub">
          {unknown ? "Questo numero non ha ancora un account: lo creiamo adesso. " : ""}Rispondi a qualche domanda, due minuti. Alla fine
          entri nella tua area e ti chiamiamo noi, gratis.
        </p>
        <Link href="/consulenza" className="btn btn-blue btn-lg ing-go">
          Inizia
        </Link>
      </Frame>
    );

  return (
    <Frame onBack={fissa ? undefined : () => go("vista")}>
      <h1 ref={title} tabIndex={-1}>
        {t.title}
      </h1>
      <p className="sub">{t.sub}</p>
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
            <small>{t.nuovo}</small>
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
