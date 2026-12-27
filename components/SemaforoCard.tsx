import { Icon } from "@/components/Icon";
import { present } from "@/lib/area";
import type { DocKind, DocStatus } from "@/lib/documents";
import type { Semaforo } from "@/lib/semaforo";

// Il semaforo dei documenti, pensato come il widget di un'app (studio in docs/studio-semaforo.md):
// 1. un semaforo vero, con la luce accesa che "respira": si capisce lo stato in mezzo secondo;
// 2. una frase che parla come una persona ("Si può vendere, ma prima 2 cose da sistemare");
// 3. la barra a segmenti: un segmento per documento, colorato dal suo stato;
// 4. la prossima mossa, una sola, con chi se ne occupa;
// 5. sotto, l'elenco completo dei controlli, rossi prima.

type Light = "rosso" | "giallo" | "verde" | "spento";
type DocRow = { kind: string; status: DocStatus };

const segTone = (st: DocStatus | undefined) =>
  !st
    ? "empty"
    : st === "ok"
      ? "ok"
      : st === "attenzione"
        ? "warn"
        : st === "illeggibile" || st === "errore"
          ? "bad"
          : st === "caricato"
            ? "done"
            : "busy";

// Il nome del documento con l'articolo giusto, per "Carica …".
const THE: Record<string, string> = {
  provenienza: "il rogito (o la successione)",
  visura: "la visura catastale",
  planimetria: "la planimetria catastale",
  ipotecaria: "l'ispezione ipotecaria",
  ape: "l'APE",
  pratiche: "le pratiche del Comune",
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function SemaforoCard({
  light: s,
  docs,
  kinds,
  locked,
}: {
  light: Semaforo;
  docs: DocRow[];
  kinds: DocKind[];
  locked: boolean;
}) {
  const by = new Map(docs.map((d) => [d.kind, d.status]));
  const req = kinds.filter((k) => k.required);
  const reqIn = req.filter((k) => present(by.get(k.id))).length;
  const loaded = kinds.filter((k) => present(by.get(k.id))).length;
  const reds = s.items.filter((x) => x.light === "rosso");
  const yellows = s.items.filter((x) => x.light === "giallo");
  const greens = s.items.filter((x) => x.light === "verde");
  const missingReq = req.filter((k) => !present(by.get(k.id)));

  // Salvati ma non ancora letti (lettura AI spenta): non si sa se tornano, quindi niente verde.
  const unread = kinds.filter((k) => by.get(k.id) === "caricato").length;

  // La luce: rosso e giallo contano anche a documenti incompleti; il verde solo con tutti gli obbligatori, letti.
  const light: Light = reds.length ? "rosso" : yellows.length ? "giallo" : missingReq.length || unread ? "spento" : "verde";

  const title = locked
    ? "Il semaforo si accende con i tuoi documenti"
    : light === "rosso"
      ? `Fermati un attimo: ${plural(reds.length, "cosa", "cose")} da risolvere prima di vendere`
      : light === "giallo"
        ? `Si può vendere, ma prima ${plural(yellows.length, "cosa da sistemare", "cose da sistemare")}`
        : light === "verde"
          ? "Via libera: i documenti tornano"
          : loaded === 0
            ? "Partiamo: carica il primo documento"
            : !missingReq.length
              ? "Documenti ricevuti: ora vanno controllati"
              : `Ci siamo quasi: ${plural(missingReq.length, "documento obbligatorio", "documenti obbligatori")} da caricare`;

  const next = locked
    ? { text: "Passa al Supporto Completo e carica il rogito: è il primo che chiede il notaio.", who: null }
    : reds[0]
      ? { text: reds[0].text, who: reds[0].who ?? null }
      : yellows[0]
        ? { text: yellows[0].text, who: yellows[0].who ?? null }
        : missingReq[0]
          ? { text: `Carica ${THE[missingReq[0].id]}.`, who: null }
          : unread
            ? { text: "Li controlliamo noi: il semaforo si accende quando sono stati letti.", who: null }
            : { text: "Vai alla proposta: i dati sono pronti per la bozza.", who: null };

  const sorted = [...reds, ...yellows, ...greens];

  return (
    <section className={`sema is-${light}${locked ? " is-locked" : ""}`} aria-labelledby="sema-title">
      <div className="sema-top">
        <div className="sema-pole" role="img" aria-label={`Semaforo: ${light === "spento" ? "spento" : light}`}>
          <span className="sema-lamp lamp-rosso" />
          <span className="sema-lamp lamp-giallo" />
          <span className="sema-lamp lamp-verde" />
        </div>

        <div className="sema-body">
          <span className="sema-eyebrow">Stato dei documenti</span>
          <h2 id="sema-title">{title}</h2>

          <div className="sema-segs" aria-hidden="true">
            {kinds.map((k) => (
              <span key={k.id} className={`seg seg-${segTone(by.get(k.id))}${k.required ? "" : " seg-opt"}`} title={k.name} />
            ))}
          </div>
          <p className="sema-count">
            <strong>
              {reqIn}/{req.length}
            </strong>{" "}
            obbligatori · {loaded}/{kinds.length} caricati
            {!locked && s.items.length > 0 && (
              <span className="sema-chips">
                {reds.length > 0 && <span className="chip chip-rosso">{reds.length}</span>}
                {yellows.length > 0 && <span className="chip chip-giallo">{yellows.length}</span>}
                {greens.length > 0 && <span className="chip chip-verde">{greens.length}</span>}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="sema-next">
        <span className="sema-next-ico" aria-hidden="true">
          <Icon name={light === "verde" ? "check" : "arrow"} size={16} stroke={2.5} />
        </span>
        <span>
          <small>Prossima mossa</small>
          {next.text}
          {next.who && <em> · se ne occupa: {next.who}</em>}
        </span>
      </div>

      {!locked && sorted.length > 0 && (
        <details className="sema-list" open={sorted.length <= 4}>
          <summary>Tutti i controlli ({sorted.length})</summary>
          <ul>
            {sorted.map((x) => (
              <li key={x.text} className={`is-${x.light}`}>
                <span className="dot" aria-hidden="true" />
                <span>
                  {x.text}
                  {x.who && <small> · {x.who}</small>}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="sema-foot">L&apos;AI legge e incrocia i dati, non certifica: la conferma resta a notaio, geometra e certificatore.</p>
    </section>
  );
}
