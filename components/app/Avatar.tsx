"use client";

import { useEffect, useRef, useState } from "react";
import { initials } from "@/lib/area";

// Foto profilo, se c'è; altrimenti le iniziali. Dopo un caricamento si aggiorna da sola (evento sul window).
export const FOTO_EVENT = "ediligo:foto";

// src: un'altra foto (es. chi ha chiesto la visita, per il venditore), null = solo iniziali. Senza, è la tua foto profilo.
export function Avatar({ name, className, src = "/api/foto/profilo" }: { name: string | null; className?: string; src?: string | null }) {
  const [v, setV] = useState(0);
  const [ok, setOk] = useState(true);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // La foto può risultare mancante prima che React sia pronto: in quel caso onError non arriva.
    if (img.current?.complete && !img.current.naturalWidth) setOk(false);
    const on = () => {
      setOk(true);
      setV(Date.now());
    };
    window.addEventListener(FOTO_EVENT, on);
    return () => window.removeEventListener(FOTO_EVENT, on);
  }, []);
  return (
    <span className={`avatar-img ${className ?? ""}`}>
      {ok && src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} src={`${src}${v ? `${src.includes("?") ? "&" : "?"}v=${v}` : ""}`} alt="" onError={() => setOk(false)} />
      ) : (
        initials(name)
      )}
    </span>
  );
}
