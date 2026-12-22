"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";

// Il percorso con Ediligo, dalla valutazione al rogito.
// La linea si riempie mentre scorri; ogni passo si accende quando la linea lo raggiunge.
export type Step = {
  title: string;
  text: string;
  when: string;
  who: string;
  you: string;
  src: string;
  alt: string;
  soon?: boolean;
};

const STEPS: Step[] = [
  {
    title: "Scopri quanto vale",
    text: "Incolli il link dell'annuncio, carichi la visura o rispondi a qualche domanda. Vedi subito il valore e il prezzo giusto per l'annuncio.",
    when: "2 minuti",
    who: "L'app",
    you: "Rispondi a poche domande",
    src: "/immagini/annunci/annunci-02-soggiorno.jpg",
    alt: "Soggiorno luminoso",
  },
  {
    title: "Documenti in regola",
    text: "Visura, planimetria e conformità: ti diciamo cosa manca prima che lo scopra chi compra. Se serve, il geometra va in Comune.",
    when: "1–2 settimane",
    who: "Geometra",
    you: "Carichi i documenti",
    src: "/immagini/team/team-04-progetto-architetto.jpg",
    alt: "Planimetria su un tavolo da lavoro",
  },
  {
    title: "APE e sopralluogo",
    text: "Il certificatore viene a casa e rilascia l'attestato energetico, obbligatorio per pubblicare l'annuncio.",
    when: "1 settimana",
    who: "Certificatore",
    you: "Apri la porta",
    src: "/immagini/team/team-05-ingegneri-sopralluogo.jpg",
    alt: "Tecnici durante un sopralluogo",
  },
  {
    title: "Annuncio e foto",
    text: "Testo scritto dall'AI, foto con luce e colori sistemati, prezzo consigliato. Lo pubblichi tu, come privato, sui portali.",
    when: "2–3 giorni",
    who: "L'app",
    you: "Pubblichi l'annuncio",
    src: "/immagini/annunci/annunci-03-soggiorno-luminoso.jpg",
    alt: "Soggiorno pronto per le foto",
  },
  {
    title: "Visite con chi è serio",
    text: "La segretaria virtuale risponde al posto tuo e chiede budget e mutuo. Il tuo numero resta privato.",
    when: "Finché serve",
    who: "Segretaria virtuale",
    you: "Fai vedere casa",
    src: "/immagini/team/team-10-coppia-nuova-casa.jpg",
    alt: "Coppia nella casa nuova",
    soon: true,
  },
  {
    title: "Proposta e compromesso",
    text: "Ti diciamo se l'offerta è buona e fin dove trattare. L'avvocato rilegge proposta e compromesso prima che tu firmi.",
    when: "2–4 settimane",
    who: "Avvocato",
    you: "Decidi tu il prezzo",
    src: "/immagini/team/team-06-firma-contratto.jpg",
    alt: "Firma di un contratto",
  },
  {
    title: "Rogito e chiavi",
    text: "Checklist dei documenti per il notaio, niente sorprese all'ultimo. Consegni le chiavi e la provvigione resta a te.",
    when: "Il giorno del rogito",
    who: "Notaio",
    you: "Firmi e incassi",
    src: "/immagini/team/team-07-firma-rogito.jpg",
    alt: "Firma dal notaio",
  },
];

// Colore di ogni passo: dal verde acceso (#00E784) al verde foresta (#00493E) man mano che si scende.
const FROM = [0x00, 0xe7, 0x84];
const TO = [0x00, 0x49, 0x3e];
function shade(i: number, n: number) {
  const t = n > 1 ? i / (n - 1) : 0;
  const c = FROM.map((f, k) => Math.round(f + (TO[k] - f) * t));
  return { color: `rgb(${c.join(",")})`, ink: t > 0.45 ? "#ffffff" : "#00493e" };
}

// steps: i passi da mostrare. Senza, quelli della home A (dalla valutazione al rogito).
export function Timeline({ steps = STEPS }: { steps?: Step[] } = {}) {
  const list = useRef<HTMLOListElement>(null);
  const [fill, setFill] = useState(0);
  const [lit, setLit] = useState(-1);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setFill(1);
      setLit(steps.length - 1);
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const anchor = window.innerHeight * 0.6;
      const p = Math.min(1, Math.max(0, (anchor - r.top) / r.height));
      setFill(p);
      const dots = el.querySelectorAll<HTMLElement>(".tl-dot");
      let last = -1;
      dots.forEach((d, i) => {
        if (d.getBoundingClientRect().top < anchor) last = i;
      });
      setLit(last);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [steps.length]);

  return (
    <ol className="tl" ref={list}>
      <span className="tl-line" aria-hidden="true">
        <span style={{ clipPath: `inset(0 0 ${((1 - fill) * 100).toFixed(2)}% 0)` }} />
      </span>
      {steps.map((s, i) => (
        <li
          key={s.title}
          className={`tl-step${i <= lit ? " on" : ""}${i % 2 ? " right" : ""}`}
          style={{ "--tl-c": shade(i, steps.length).color, "--tl-ink": shade(i, steps.length).ink } as CSSProperties}
        >
          <span className="tl-dot" aria-hidden="true">
            {i + 1}
          </span>
          <div className="tl-card">
            <div className="tl-media">
              <Image src={s.src} alt={s.alt} fill sizes="(max-width: 760px) 90vw, 420px" />
              <span className="tl-when">{s.when}</span>
            </div>
            <div className="tl-body">
              <h3>
                {s.title}
                {s.soon && <span className="feature-tag">In arrivo</span>}
              </h3>
              <p>{s.text}</p>
              <dl className="tl-meta">
                <div>
                  <dt>Chi ti aiuta</dt>
                  <dd>{s.who}</dd>
                </div>
                <div>
                  <dt>Tu</dt>
                  <dd>{s.you}</dd>
                </div>
              </dl>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
