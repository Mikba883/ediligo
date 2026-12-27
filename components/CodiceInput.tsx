"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";

// Il codice dell'annuncio, facile da scrivere: "ED-" c'è già, restano quattro caselle grandi.
// Sotto c'è un solo campo vero, trasparente: così incolla, cancella e tastiera del telefono funzionano da soli.
const clean = (v: string) => {
  const s = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
  // Chi scrive o incolla anche "ED-" non sbaglia: lo togliamo noi.
  return (s.startsWith("ED") && s.length > 4 ? s.slice(2) : s).slice(0, 4);
};

export function CodiceInput({ id, initial, label }: { id: string; initial?: string | null; label: string }) {
  const [value, setValue] = useState(() => clean(initial ?? ""));
  const input = useRef<HTMLInputElement>(null);
  const [focus, setFocus] = useState(false);
  const full = value.length === 4;
  const toEnd = () => {
    const el = input.current;
    el?.setSelectionRange(el.value.length, el.value.length);
  };
  return (
    <div className="codice">
      <div className={`codice-campo${focus ? " is-focus" : ""}`}>
        <span className="codice-ed" aria-hidden="true">
          ED-
        </span>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`codice-box${value[i] ? " is-full" : ""}${focus && i === Math.min(value.length, 3) ? " is-now" : ""}`}
          >
            {value[i] ?? ""}
          </span>
        ))}
        <input
          ref={input}
          id={id}
          name="codice"
          aria-label={label}
          value={value}
          onChange={(e) => setValue(clean(e.target.value))}
          onFocus={() => {
            setFocus(true);
            toEnd();
          }}
          onClick={toEnd}
          onBlur={() => setFocus(false)}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          required
          minLength={4}
          title="Quattro lettere o numeri"
        />
      </div>
      <button className={`btn btn-lg codice-btn ${full ? "is-ready" : ""}`}>
        <Icon name="search" size={18} /> Apri la casa
      </button>
    </div>
  );
}
