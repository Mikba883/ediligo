"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

// Banner laterale: compare dopo un po' di scorrimento. Chiuso con la X sparisce per questa visita:
// ricaricando la pagina torna, come il banner in alto.
// variant: valutazione (home A) o consulenza gratuita (home B).

export function SidePromo({
  variant = "valuta",
}: {
  variant?: "valuta" | "consulenza";
}) {
  const [show, setShow] = useState(false);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (closed) return;
    const onScroll = () => {
      // Home B: a metà pagina. Home A (valutazione): dopo il primo schermo, come prima.
      const doc = document.documentElement;
      const limit =
        variant === "consulenza"
          ? (doc.scrollHeight - window.innerHeight) * 0.5
          : window.innerHeight * 0.9;
      // Chi torna in cima ritrova il pulsante dell'apertura: lì il banner lo coprirebbe.
      if (window.scrollY > limit) setShow(true);
      else if (window.scrollY < window.innerHeight * 0.5) setShow(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [closed, variant]);

  function close() {
    setShow(false);
    setClosed(true);
  }

  if (!show) return null;
  if (variant === "consulenza")
    return (
      <aside className="side-promo" aria-label="Consulenza gratuita">
        <button
          type="button"
          className="side-promo-x"
          onClick={close}
          aria-label="Chiudi"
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
          Richiedi consulenza
        </Link>
      </aside>
    );
  return (
    <aside className="side-promo" aria-label="Valutazione gratuita">
      <button
        type="button"
        className="side-promo-x"
        onClick={close}
        aria-label="Chiudi"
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
