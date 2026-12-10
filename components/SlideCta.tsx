"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

// Interruttore da far scorrere: porta alla pagina dove si sceglie come fare la valutazione.
// Basta un clic in un punto qualsiasi: il pallino scorre da solo fino in fondo e poi apre la pagina.
// Si può ancora trascinare o attivare da tastiera: lo scorrimento è un gesto in più, non un ostacolo.
export function SlideCta({
  href = "/valuta",
  label = "Scorri e scopri quanto vale",
  dark = false,
}: {
  href?: string;
  label?: string;
  dark?: boolean;
}) {
  const router = useRouter();
  const track = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const start = useRef<{ x: number; from: number; moved: boolean } | null>(
    null,
  );
  const [x, setX] = useState(0);
  const [max, setMax] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    router.prefetch(href);
    const measure = () => {
      if (track.current && knob.current)
        setMax(track.current.clientWidth - knob.current.offsetWidth - 12);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [router, href]);

  function go() {
    if (done) return;
    setDone(true);
    setX(max);
    // Il tempo di vedere il pallino arrivare in fondo.
    window.setTimeout(() => router.push(href), 420);
  }

  return (
    <div
      className={`slide-cta${dark ? " slide-cta-dark" : ""}${done ? " done" : ""}${dragging ? " dragging" : ""}`}
      ref={track}
      onClick={(e) => {
        // Clic sulla barra (non sul pallino, che ha già il suo): stessa animazione dello scorrimento.
        if (knob.current?.contains(e.target as Node)) return;
        go();
      }}
    >
      <span
        className="slide-fill"
        style={{ width: `calc(${x}px + 3.6rem)` }}
        aria-hidden="true"
      />
      <span
        className="slide-text"
        style={{ opacity: max ? Math.max(0, 1 - (x / max) * 1.6) : 1 }}
        aria-hidden="true"
      >
        {label}
      </span>
      <button
        ref={knob}
        type="button"
        className="slide-knob"
        style={{ transform: `translateX(${x}px)` }}
        aria-label="Valuta casa gratis: scegli come partire"
        onClick={() => {
          if (!start.current?.moved) go();
        }}
        onPointerDown={(e) => {
          if (done) return;
          start.current = { x: e.clientX, from: x, moved: false };
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!start.current) return;
          const dx = e.clientX - start.current.x;
          if (Math.abs(dx) > 4) start.current.moved = true;
          setX(Math.min(max, Math.max(0, start.current.from + dx)));
        }}
        onPointerUp={() => {
          const s = start.current;
          setDragging(false);
          if (!s) return;
          if (s.moved && x > max * 0.7) go();
          else if (s.moved) setX(0);
          window.setTimeout(() => (start.current = null), 0);
        }}
        onPointerCancel={() => {
          setDragging(false);
          setX(0);
          start.current = null;
        }}
      >
        <Icon name={done ? "check" : "arrow"} size={22} stroke={2.5} />
      </button>
    </div>
  );
}
