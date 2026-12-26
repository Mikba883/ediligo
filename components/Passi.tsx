import Image from "next/image";
import type { Step } from "@/components/Timeline";

// Home: i cinque passi della vendita, ognuno con la sua foto. Sul telefono si scorrono di lato, sul computer stanno in fila.
export function Passi({ steps }: { steps: Step[] }) {
  return (
    <ol className="passi" tabIndex={0} aria-label="I cinque passi della vendita">
      {steps.map((s, i) => (
        <li key={s.title}>
          <div className="passi-photo">
            <Image src={s.src} alt={s.alt} fill sizes="(max-width: 999px) 78vw, 230px" />
          </div>
          <h3>
            {i + 1}. {s.title}
          </h3>
          <p>{s.text}</p>
          <dl>
            <div>
              <dt>Quando</dt>
              <dd>{s.when}</dd>
            </div>
            <div>
              <dt>Chi ti aiuta</dt>
              <dd>{s.who}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ol>
  );
}
