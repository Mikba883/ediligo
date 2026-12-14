"use client";

import { useEffect } from "react";

// Tiene aggiornata --sticky-top: dove finisce la barra in alto del sito (cambia se si chiude la striscia della promo).
// Serve a chi resta fisso sotto la barra, come le intestazioni della tabella di confronto.
export function StickyTop() {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>(".topbar");
    if (!bar) return;
    const set = () => document.documentElement.style.setProperty("--sticky-top", `${Math.round(bar.getBoundingClientRect().height)}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);
  return null;
}
