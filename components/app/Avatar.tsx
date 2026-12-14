"use client";

import { useEffect, useState } from "react";
import { initials } from "@/lib/area";

// Foto profilo, se c'è; altrimenti le iniziali. Dopo un caricamento si aggiorna da sola (evento sul window).
export const FOTO_EVENT = "ediligo:foto";

export function Avatar({ name, className }: { name: string | null; className?: string }) {
  const [v, setV] = useState(0);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const on = () => {
      setOk(true);
      setV(Date.now());
    };
    window.addEventListener(FOTO_EVENT, on);
    return () => window.removeEventListener(FOTO_EVENT, on);
  }, []);
  return (
    <span className={`avatar-img ${className ?? ""}`}>
      {ok ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/foto/profilo${v ? `?v=${v}` : ""}`} alt="" onError={() => setOk(false)} />
      ) : (
        initials(name)
      )}
    </span>
  );
}
