"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "./Icon";

// Il banner in alto: si chiude con la X, ma solo per questa visita: ricaricando la pagina torna.
export function PromoBar({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="promo-bar">
      <div className="wrap promo-bar-in">
        {children}
        <button type="button" className="promo-x" onClick={() => setOpen(false)} aria-label="Chiudi il banner">
          <Icon name="close" size={16} />
        </button>
      </div>
    </div>
  );
}
