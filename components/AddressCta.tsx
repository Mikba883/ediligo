"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { parseListingUrl } from "@/lib/valuation";

type Way = "indirizzo" | "link" | "documenti";

const ways: { id: Way; label: string; icon: string }[] = [
  { id: "indirizzo", label: "Indirizzo", icon: "pin" },
  { id: "link", label: "Link dell'annuncio", icon: "link" },
  { id: "documenti", label: "Visura o planimetria", icon: "doc" },
];

// La CTA principale: tre modi di partire, gli stessi della valutazione.
export function AddressCta({ id, dark = false }: { id: string; dark?: boolean }) {
  const router = useRouter();
  const [way, setWay] = useState<Way>("indirizzo");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function choose(w: Way) {
    setWay(w);
    setValue("");
    setError("");
  }

  function submit() {
    const v = value.trim();
    if (way === "indirizzo") {
      if (v.length < 4) return setError("Scrivi via e numero civico.");
      if (!/\d/.test(v)) return setError("Aggiungi il numero civico.");
      return router.push(`/valuta?indirizzo=${encodeURIComponent(v)}`);
    }
    const parsed = parseListingUrl(v);
    if (!parsed.ok) return setError(parsed.error);
    router.push(`/valuta?da=link&url=${encodeURIComponent(parsed.url)}`);
  }

  const hint = {
    indirizzo: "Gratis, in 2 minuti, senza impegno. Sei domande veloci.",
    link: "Leggiamo noi metri, piano, stato e foto da Immobiliare.it, Idealista, Casa.it, Subito o Wikicasa.",
    documenti: "PDF o foto col telefono. Prendiamo i metri ufficiali e ti segnaliamo cosa controllare.",
  }[way];

  return (
    <div className={`addr-cta${dark ? " addr-cta-dark" : ""}`}>
      <div className="ways" role="tablist" aria-label="Come vuoi partire">
        {ways.map((w) => (
          <button
            key={w.id}
            type="button"
            role="tab"
            id={`${id}-tab-${w.id}`}
            aria-selected={way === w.id}
            aria-controls={`${id}-panel`}
            className="way"
            onClick={() => choose(w.id)}
          >
            <Icon name={w.icon} size={16} />
            {w.label}
          </button>
        ))}
      </div>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${way}`}>
        {way === "documenti" ? (
          <Link href="/valuta?da=documenti" className="addr-row addr-docs">
            <span className="addr-pin" aria-hidden="true">
              <Icon name="doc" size={22} />
            </span>
            <span className="addr-docs-text">Visura catastale, planimetria o APE</span>
            <span className="btn btn-blue addr-btn">Carica i documenti</span>
          </Link>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label htmlFor={id} className="sr-only">
              {way === "indirizzo" ? "Indirizzo della casa a Milano" : "Link del tuo annuncio"}
            </label>
            <div className="addr-row">
              <span className="addr-pin" aria-hidden="true">
                <Icon name={way === "indirizzo" ? "pin" : "link"} size={22} />
              </span>
              <input
                id={id}
                key={way}
                className="addr-input"
                autoComplete={way === "indirizzo" ? "street-address" : "url"}
                inputMode={way === "link" ? "url" : undefined}
                placeholder={way === "indirizzo" ? "Via e numero civico, Milano" : "https://www.immobiliare.it/annunci/…"}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError("");
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-err` : `${id}-hint`}
              />
              <button type="submit" className="btn btn-blue addr-btn">
                {way === "indirizzo" ? "Scopri quanto vale" : "Leggi l'annuncio"}
              </button>
            </div>
          </form>
        )}
        {error ? (
          <p className="err" id={`${id}-err`} role="alert">
            {error}
          </p>
        ) : (
          <p className="addr-hint" id={`${id}-hint`}>
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

// Barra fissa in basso su telefono.
// Bottone fisso in basso sul telefono: compare solo quando l'interruttore in alto o in fondo non si vede,
// così non ci sono mai due inviti uguali sullo schermo.
export function StickyCta() {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    const targets = document.querySelectorAll(".slide-cta");
    if (!targets.length) {
      setHidden(false);
      return;
    }
    const visible = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setHidden(visible.size > 0);
    });
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);
  return (
    <div className={`sticky-cta${hidden ? " is-hidden" : ""}`} aria-hidden={hidden || undefined}>
      <Link href="/valuta" className="btn btn-blue" tabIndex={hidden ? -1 : undefined}>
        Scopri quanto vale casa tua
      </Link>
    </div>
  );
}
