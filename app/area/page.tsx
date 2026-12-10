import type { Metadata } from "next";
import Link from "next/link";
import { AccountLogin, LogoutButton } from "@/components/AccountLogin";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { Icon } from "@/components/Icon";
import { Footer, TopBar } from "@/components/Site";
import { UnlockButton } from "@/components/UnlockButton";
import type { Property } from "@/lib/accounts";
import { houseName, loadCasa } from "@/lib/casa-data";
import { QUESTIONS, labelOf, primoControllo, type Answers } from "@/lib/consulenza";
import { DOC_KINDS, listDocs } from "@/lib/documents";
import type { SemaforoItem } from "@/lib/semaforo";
import { euro, unico, upgradeEuro } from "@/lib/site";

// Area riservata semplificata (home B): niente valutazione né report, solo i passi che contano.
// 1 consulenza gratuita · 2 documenti letti e incrociati (semaforo) · 3 richieste e moduli pronti · 4 professionisti.
// L'area completa della home A resta in /casa.

export const metadata: Metadata = {
  title: "La tua area — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const TOP = { cta: { href: "/consulenza", label: "Consulenza gratuita", short: "Consulenza" }, account: "/area" };
const dot = { verde: "🟢", giallo: "🟡", rosso: "🔴" } as const;
type StepState = "ok" | "now" | "locked" | "soon";
const stateText: Record<StepState, string> = { ok: "Fatto", now: "Adesso", locked: "Da sbloccare", soon: "In arrivo" };
const stateTone: Record<StepState, string> = { ok: "ok", now: "now", locked: "todo", soon: "todo" };

const fmtPhone = (p: string) => p.replace(/^\+39(\d{3})(\d{3})(\d+)$/, "+39 $1 $2 $3");

function Step({
  n,
  title,
  text,
  state,
  children,
}: {
  n: number;
  title: string;
  text: string;
  state: StepState;
  children?: React.ReactNode;
}) {
  return (
    <li className={`area-step is-${state}`}>
      <div className="area-step-head">
        <span className="area-step-n" aria-hidden="true">
          {state === "ok" ? <Icon name="check" size={16} stroke={3} /> : n}
        </span>
        <div>
          <h2>{title}</h2>
          <p className="small muted">{text}</p>
        </div>
        <span className={`state-pill ${stateTone[state]}`}>{stateText[state]}</span>
      </div>
      {children && <div className="area-step-body">{children}</div>}
    </li>
  );
}

function Lights({ items }: { items: SemaforoItem[] }) {
  const order = { rosso: 0, giallo: 1, verde: 2 };
  return (
    <ul className="semaforo-items">
      {[...items]
        .sort((a, b) => order[a.light] - order[b.light])
        .map((x) => (
          <li key={x.text}>
            <span aria-hidden="true">{dot[x.light]}</span>
            <span>
              {x.text}
              {x.who && <small> · {x.who}</small>}
            </span>
          </li>
        ))}
    </ul>
  );
}

// Un solo piano (Ediligo), che si attiva come pacchetto "completo". Chi aveva l'Essenziale (home A) paga la differenza.
function Unlock({ p }: { p: Property }) {
  const plan = unico;
  const pack = unico.id;
  const upgrade = p.package === "base";
  return (
    <div className="area-unlock">
      <UnlockButton
        propertyId={p.id}
        pack={pack}
        name={plan.name}
        price={upgrade ? upgradeEuro : plan.price}
        upgrade={upgrade}
        tone="btn-blue"
      />
      <Link href="/#prezzi" className="small">
        Cosa comprende
      </Link>
    </div>
  );
}

export default async function AreaPage({ searchParams }: { searchParams: Promise<{ c?: string; nuovo?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa(sp.c);
  if (d === "off" || !d) {
    return (
      <>
        <TopBar {...TOP} />
        <main id="contenuto" className="section wrap casa-page">
          {d === "off" ? (
            <>
              <h1>La tua area</h1>
              <p className="sub">Le aree riservate non sono ancora attive. Riprova tra poco.</p>
            </>
          ) : (
            <AccountLogin signup="consulenza" />
          )}
        </main>
        <Footer />
      </>
    );
  }

  const p = d.active;
  const survey = (p?.house?.survey ?? null) as Answers | null;
  const has = Array.isArray(survey?.documenti) ? (survey!.documenti as string[]) : [];
  const docsOn = Boolean(p && (p.package === "base" || p.package === "completo"));
  const prosOn = p?.package === "completo";
  const docs = p && docsOn ? await listDocs(d.account.id, p.id) : [];
  const planName = p?.package === "completo" ? unico.name : p?.package === "base" ? "Essenziale" : "Gratis";
  const first = primoControllo(survey ?? {});

  return (
    <>
      <TopBar {...TOP} />
      <main id="contenuto" className="section wrap area-page">
        {sp.nuovo && (
          <div className="area-welcome" role="status">
            <Icon name="check" size={20} stroke={3} />
            <p>
              <strong>Richiesta inviata.</strong> Ti chiamiamo entro un giorno lavorativo. Intanto qui trovi i passi per
              vendere.
            </p>
          </div>
        )}

        <div className="area-head">
          <div>
            <h1>Ciao{d.account.name ? ` ${d.account.name}` : ""}.</h1>
            <p className="sub">
              {p ? houseName(p) : "Nessuna casa salvata"} · piano {planName}
            </p>
          </div>
          <LogoutButton />
        </div>

        {d.properties.length > 1 && (
          <nav className="area-houses" aria-label="Le tue case">
            {d.properties.map((x) => (
              <Link key={x.id} href={`/area?c=${x.id}`} aria-current={x.id === p?.id ? "true" : undefined}>
                {houseName(x)}
              </Link>
            ))}
          </nav>
        )}

        {!p ? (
          <section className="phase-box">
            <p>Non hai ancora una casa salvata.</p>
            <Link href="/consulenza" className="btn btn-blue">
              Chiedi la consulenza gratuita
            </Link>
          </section>
        ) : (
          <ol className="area-steps">
            <Step
              n={1}
              title="Consulenza gratuita"
              text={`Ti chiamiamo al ${fmtPhone(d.phone)} e ti diciamo da dove partire.`}
              state="ok"
            >
              {first.length > 0 && (
                <div className="semaforo">
                  <strong>Primo controllo, da quello che ci hai detto</strong>
                  <Lights items={first} />
                  <p className="small muted">
                    È solo un primo sguardo: la conferma arriva dai documenti, al passo 2.
                  </p>
                </div>
              )}
              {survey && (
                <details className="area-answers">
                  <summary>Le tue risposte</summary>
                  <dl className="doc-data">
                    {QUESTIONS.filter((q) => survey[q.id] !== undefined).map((q) => {
                      const v = survey[q.id];
                      return (
                        <div key={q.id}>
                          <dt>{q.title}</dt>
                          <dd>{Array.isArray(v) ? v.map((x) => labelOf(q.id, x)).join(", ") || "—" : labelOf(q.id, v)}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </details>
              )}
            </Step>

            <Step
              n={2}
              title="Documenti: letti e incrociati"
              text="L'AI legge rogito, visura, planimetria, ipoteche, APE e pratiche del Comune, incrocia i dati e ti dà il semaforo."
              state={docsOn ? "now" : "locked"}
            >
              {docsOn ? (
                <DocumentsPanel propertyId={p.id} kinds={DOC_KINDS} initial={docs} unlocked />
              ) : (
                <>
                  <ul className="area-docs">
                    {DOC_KINDS.map((k) => (
                      <li key={k.id}>
                        <Icon name={has.includes(k.id) ? "check" : "doc"} size={16} />
                        <span>
                          <strong>{k.name}</strong>
                          {has.includes(k.id) ? " · ce l'hai già" : <small> · {k.where}</small>}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Unlock p={p} />
                </>
              )}
            </Step>

            <Step
              n={3}
              title="Richieste e moduli pronti"
              text="Li prepariamo noi con i dati già letti: tu controlli e firmi."
              state="soon"
            >
              <ul className="area-list">
                <li>Delega per il Comune e richiesta di accesso agli atti</li>
                <li>Istanza di rettifica dei dati catastali, se ci sono errori</li>
                <li>Proposta d&apos;acquisto e preliminare compilati</li>
                <li>Calcolo delle imposte del preliminare e pratica di registrazione</li>
              </ul>
            </Step>

            <Step
              n={4}
              title="I professionisti"
              text="Quando serve una firma: geometra, certificatore APE e avvocato, a prezzo fisso, con i documenti già in ordine."
              state={prosOn ? "now" : "locked"}
            >
              {prosOn ? (
                <p className="small">
                  Piano {unico.name} attivo: ti contattiamo noi per fissare geometra e certificatore. Ricevono la scheda con i
                  tuoi documenti già ordinati.
                </p>
              ) : (
                <>
                  <ul className="area-list">
                    <li>Scheda pronta per il geometra e per il certificatore APE</li>
                    <li>Geometra: controlla la casa e verifica in Comune</li>
                    <li>APE fatto da un certificatore accreditato</li>
                    <li>Avvocato che rilegge proposta e compromesso</li>
                  </ul>
                  <Unlock p={p} />
                </>
              )}
            </Step>
          </ol>
        )}

        {p && !p.paid_at && p.package && (
          <p className="small muted">
            Piano {planName} attivo: pagamento di {euro(p.package_price ?? unico.price)} da saldare, ti contattiamo noi.
          </p>
        )}
        {p && p.package !== "completo" && (
          <p className="small muted">
            {unico.name} costa {euro(unico.price)} una volta sola e comprende documenti, richieste e professionisti. Niente
            provvigione.
          </p>
        )}
      </main>
      <Footer />
    </>
  );
}
