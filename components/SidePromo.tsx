"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

// Banner laterale: compare dopo un po' di scorrimento. Chiuso con la X non torna più (resta salvato nel browser).
// variant: valutazione (home A) o consulenza gratuita (home B). Ognuna ha la sua chiave: chiuderne una non nasconde l'altra.
const KEYS = {
  valuta: "ediligo-banner-chiuso",
  consulenza: "ediligo-banner-consulenza-chiuso",
};

export function SidePromo({
  variant = "valuta",
}: {
  variant?: "valuta" | "consulenza";
}) {
  const KEY = KEYS[variant];
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
    } catch {
      return;
    }
    const onScroll = () => {
      // Home B: a metà pagina. Home A (valutazione): dopo il primo schermo, come prima.
      const doc = document.documentElement;
      const limit =
        variant === "consulenza"
          ? (doc.scrollHeight - window.innerHeight) * 0.5
          : window.innerHeight * 0.9;
      if (window.scrollY > limit) {
        setShow(true);
        window.removeEventListener("scroll", onScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [KEY, variant]);

  function close() {
    setShow(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  }

  if (!show) return null;
  if (variant === "consulenza")
    return (
      <aside className="side-promo" aria-label="Consulenza gratuita">
        <button
          type="button"
          className="side-promo-x"
          onClick={close}
          aria-label="Chiudi e non mostrare più"
        >
          <Icon name="close" size={18} />
        </button>
        <div className="side-promo-media">
          <Image
            src="/immagini/team/team-01-professionista.jpg"
            alt=""
            fill
            sizes="300px"
          />
          <span className="side-promo-value">
            <small>Consulenza</small>
            Gratis, ti chiamiamo noi
          </span>
        </div>
        <p className="side-promo-title">
          Vuoi vendere casa? <span>Parliamone gratis.</span>
        </p>
        <div className="side-promo-row">
          <span>
            Provvigione
            <br />
            sulla vendita
          </span>
          <strong>0%</strong>
          <small>con un&apos;agenzia di solito 3% + IVA</small>
        </div>
        <Link
          href="/consulenza"
          className="btn btn-blue side-promo-btn"
          onClick={close}
        >
          Richiedi la consulenza gratuita
        </Link>
      </aside>
    );
  return (
    <aside className="side-promo" aria-label="Valutazione gratuita">
      <button
        type="button"
        className="side-promo-x"
        onClick={close}
        aria-label="Chiudi e non mostrare più"
      >
        <Icon name="close" size={18} />
      </button>
      <div className="side-promo-media">
        <Image
          src="/immagini/annunci/annunci-02-soggiorno.jpg"
          alt=""
          fill
          sizes="300px"
        />
        <span className="side-promo-value">
          <small>Valore stimato</small>
          440–470 mila €
        </span>
      </div>
      <p className="side-promo-title">
        Quanto vale casa tua? <span>Scoprilo gratis.</span>
      </p>
      <div className="side-promo-row">
        <span>
          Provvigione
          <br />
          sulla vendita
        </span>
        <strong>0%</strong>
        <small>con un&apos;agenzia di solito 3% + IVA</small>
      </div>
      <Link
        href="/valuta"
        className="btn btn-blue side-promo-btn"
        onClick={close}
      >
        Valuta casa gratis
      </Link>
    </aside>
  );
}
