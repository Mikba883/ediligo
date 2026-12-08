"use client";

import Image from "next/image";
import { useState } from "react";

// Esempio di foto migliorata: a sinistra com'è uscita dal telefono (spenta), a destra con luce e colori sistemati.
// Il cursore lo muove l'utente.
const SRC = "/immagini/annunci/annunci-03-soggiorno-luminoso.jpg";

export function PhotoCompare() {
  const [pos, setPos] = useState(50);
  return (
    <div className="compare">
      <div className="compare-img before">
        <Image src={SRC} alt="" fill sizes="(max-width: 900px) 100vw, 600px" />
      </div>
      <div className="compare-img after" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
        <Image src={SRC} alt="Soggiorno luminoso, foto migliorata" fill sizes="(max-width: 900px) 100vw, 600px" />
      </div>
      <span className="lbl" style={{ left: "0.8rem" }}>
        Dal telefono
      </span>
      <span className="lbl" style={{ right: "0.8rem" }}>
        Pronta per l&apos;annuncio
      </span>
      <span className="handle" style={{ left: `${pos}%` }} />
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Confronta la foto prima e dopo"
      />
    </div>
  );
}
