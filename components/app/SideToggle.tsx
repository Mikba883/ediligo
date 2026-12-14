"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";

// Sul computer il menu a sinistra si chiude (restano solo le icone) e il contenuto si allarga.
// La scelta resta salvata nel browser. Lo script SIDE_SCRIPT la applica prima che la pagina si veda.
const KEY = "ediligo:menu";
export const SIDE_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="mini")document.documentElement.dataset.side="mini"}catch(e){}`;

export function SideToggle() {
  const [mini, setMini] = useState(false);
  useEffect(() => setMini(document.documentElement.dataset.side === "mini"), []);
  function toggle() {
    const next = !mini;
    setMini(next);
    if (next) document.documentElement.dataset.side = "mini";
    else delete document.documentElement.dataset.side;
    try {
      localStorage.setItem(KEY, next ? "mini" : "open");
    } catch {}
  }
  return (
    <button
      type="button"
      className="app-side-toggle"
      onClick={toggle}
      aria-label={mini ? "Apri il menu" : "Chiudi il menu"}
      aria-expanded={!mini}
      title={mini ? "Apri il menu" : "Chiudi il menu"}
    >
      <Icon name="back" size={18} />
    </button>
  );
}
