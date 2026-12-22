"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";

// Schermata di attesa a tutto schermo: copre la pagina mentre il server lavora (nuovo account, accesso, prenotazione).
// Resta finché chi la mostra non la toglie, quindi copre anche l'apertura della pagina dopo.
// Le righe scorrono da sole e si fermano sull'ultima: raccontano cosa succede, non segnano passi finiti.
export function Caricamento({ title, lines }: { title: string; lines: string[] }) {
  const [ready, setReady] = useState(false);
  const [i, setI] = useState(0);
  const [slow, setSlow] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const last = lines.length - 1;

  useEffect(() => {
    setReady(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const step = window.setInterval(() => setI((n) => Math.min(n + 1, last)), 1600);
    const late = window.setTimeout(() => setSlow(true), 9000);
    return () => {
      document.body.style.overflow = prev;
      window.clearInterval(step);
      window.clearTimeout(late);
    };
  }, [last]);

  useEffect(() => {
    if (ready) box.current?.focus();
  }, [ready]);

  if (!ready) return null;
  return createPortal(
    <div className="wait" ref={box} tabIndex={-1} role="status" aria-label={title}>
      <span className="wait-ico" aria-hidden="true">
        <Icon name="home" size={38} />
      </span>
      <strong className="wait-title">{title}</strong>
      <p key={i} className="wait-line">
        {lines[i]}
      </p>
      <span className="wait-bar" aria-hidden="true">
        <i />
      </span>
      <small className="wait-slow">{slow ? "Ci mette un po' più del solito: non chiudere la pagina." : "Bastano pochi secondi."}</small>
    </div>,
    document.body,
  );
}
