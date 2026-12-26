"use client";

import { useEffect } from "react";

// La barra in alto sta sopra la foto; quando la foto è passata diventa bianca, così non copre i testi.
// photo: la foto di apertura. Senza, basta scorrere di poco.
export function TopbarOver({ bar, photo }: { bar: string; photo?: string }) {
  useEffect(() => {
    const el = document.querySelector(bar);
    const update = () => {
      const p = photo ? document.querySelector(photo) : null;
      el?.classList.toggle("is-solid", p ? p.getBoundingClientRect().bottom < 90 : window.scrollY > 40);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [bar, photo]);
  return null;
}
