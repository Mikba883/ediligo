import Link from "next/link";
import { Icon } from "@/components/Icon";
import { STEPS, type StepId, type StepState } from "@/lib/vendita";

// Dentro un immobile, sul telefono, la barra in basso diventa quella dei 5 passi della vendita.
// Per tornare a Vendi / Compra / Account c'è la freccia in alto. Studio: docs/studio-menu-immobile.md
export type StepsNav = { propertyId: string; open: StepId | null; states: StepState[]; current: StepId };

export function StepsBar({ nav }: { nav: StepsNav }) {
  return (
    <nav className="steps-bar" aria-label="I 5 passi della vendita">
      {STEPS.map((s, i) => {
        const done = nav.states[i].done;
        const now = !done && s.id === nav.current;
        return (
          <Link
            key={s.id}
            href={`/area/casa/${nav.propertyId}/${s.id}`}
            className={`steps-bar-item${done ? " is-done" : ""}${now ? " is-now" : ""}`}
            aria-current={nav.open === s.id ? "step" : undefined}
          >
            <span className="steps-bar-ico">
              <Icon name={s.icon} size={21} />
              {done && (
                <i aria-hidden="true">
                  <Icon name="check" size={9} stroke={4.5} />
                </i>
              )}
              {now && <i aria-hidden="true" />}
            </span>
            <span>{s.short}</span>
            {(done || now) && <span className="sr-only">{done ? "(fatto)" : "(da fare ora)"}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
