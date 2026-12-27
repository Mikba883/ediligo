import type { Draft, DraftKind } from "@/lib/proposta";

// Il foglio della proposta o del preliminare: lo vedono chi vende mentre lo scrive e chi compra quando lo riceve.
export function PropPaper({ draft, kind, city, stamp }: { draft: Draft; kind: DraftKind; city: string | null; stamp: string }) {
  return (
    <article className="prop-paper" aria-label={draft.title}>
      <p className="prop-stamp">{stamp}</p>
      <h2>{draft.title}</h2>
      <p className="prop-sub">{draft.subtitle}</p>
      <ol>
        {draft.clauses.map((c) => (
          <li key={c.title}>
            <strong>{c.title}.</strong> {c.text}
            {c.points && (
              <ul>
                {c.points.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      {draft.signs ? (
        draft.signs.map((s, i) => (
          <div className="prop-sign is-one" key={i}>
            {s.text && <p>{s.text}</p>}
            <span>{city ?? "________"}, il ________</span>
            <span>{s.who}</span>
          </div>
        ))
      ) : (
        <div className="prop-sign">
          <span>{city ?? "________"}, il ________</span>
          <span>{kind === "proposta" ? "La parte acquirente" : "La parte venditrice"}</span>
          <span>{kind === "proposta" ? "Per accettazione, la parte venditrice" : "La parte acquirente"}</span>
        </div>
      )}
    </article>
  );
}
