"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { PHASES, type PhaseId, type PhaseState } from "@/lib/phases";

// Le fasi in fila, scorrevoli: su telefono sostituiscono il menu laterale. Quella aperta resta sempre in vista.
export function PhaseChips({
  states,
  section,
  query,
}: {
  states: Record<PhaseId, PhaseState> | null;
  section: PhaseId;
  query: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = ref.current;
    const el = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && el) nav.scrollLeft = el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2;
  }, [section]);

  return (
    <nav className="phase-chips" aria-label="Fasi" ref={ref}>
      {PHASES.map((ph, i) => {
        const st = states?.[ph.id] ?? "todo";
        return (
          <Link
            key={ph.id}
            href={`/casa/fase/${ph.id}${query}`}
            className={`phase-chip ${st}`}
            aria-current={section === ph.id ? "page" : undefined}
          >
            <i className={`phase-dot ${st}`} aria-hidden="true" /> {i + 1}. {ph.short}
          </Link>
        );
      })}
    </nav>
  );
}
