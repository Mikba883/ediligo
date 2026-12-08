// Passi con il nome, in alto nelle pagine della valutazione e del report: si sa sempre dove si è e cosa manca.
export type Phase = { label: string; progress: number }; // progress: 0 da fare, tra 0 e 1 in corso, 1 fatto

export function Stepper({ phases, current }: { phases: Phase[]; current: number }) {
  return (
    <ol className="stepper" aria-label="Passi">
      {phases.map((p, i) => {
        const state = p.progress >= 1 && i !== current ? "done" : i === current ? "now" : "todo";
        return (
          <li key={p.label} className={state} aria-current={i === current ? "step" : undefined}>
            <span className="stepper-bar" aria-hidden="true">
              <span style={{ width: `${Math.round(Math.min(1, Math.max(0, p.progress)) * 100)}%` }} />
            </span>
            <span className="stepper-label">
              <span className="stepper-n">{i + 1}</span>
              {p.label}
              <span className="sr-only">{state === "done" ? ", fatto" : state === "now" ? ", in corso" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
