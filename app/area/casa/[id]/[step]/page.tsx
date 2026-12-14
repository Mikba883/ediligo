import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { AnnuncioEditor } from "@/components/app/AnnuncioEditor";
import { ChatLink } from "@/components/app/ChatLink";
import { CopyButton } from "@/components/app/CopyButton";
import { OfferBox } from "@/components/app/OfferBox";
import { PropostaStep } from "@/components/app/PropostaStep";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { Icon } from "@/components/Icon";
import { PremiumButton } from "@/components/PremiumModal";
import { initials, isPremium } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";
import { primoControllo, type Answers } from "@/lib/consulenza";
import { DOC_KINDS, type DocFacts, type HouseDoc } from "@/lib/documents";
import type { Property } from "@/lib/accounts";
import {
  annuncioOf,
  architettoOf,
  ensureCodice,
  houseState,
  isStep,
  STEPS,
  telefonoOf,
} from "@/lib/vendita";

// Un passo della vendita. In alto i 5 passi (si salta dove si vuole), sotto il contenuto, in fondo "indietro / avanti".

export const metadata: Metadata = {
  title: "La tua vendita — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function StepPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; step: string }>;
  searchParams: Promise<{ prenotato?: string }>;
}) {
  const { id, step } = await params;
  const sp = await searchParams;
  if (!isStep(step)) notFound();
  const d = await loadCasa(id);
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;
  const p = d.active;
  if (!p || p.id !== id) notFound();

  const { docs, states } = await houseState(d.account.id, p);
  const i = STEPS.findIndex((s) => s.id === step);
  const s = STEPS[i];
  const prev = STEPS[i - 1];
  const next = STEPS[i + 1];
  const base = `/area/casa/${p.id}`;
  const premium = isPremium(p);
  // Chi non è Premium, al passo 1, vede l'offerta intera: ha già il suo titolo.
  const offer = step === "sopralluogo" && !premium;

  return (
    <AppShell
      d={d}
      tab="vendi"
      back={{ href: base, label: "Torna alla tua casa" }}
      title={houseName(p)}
      propertyId={p.id}
    >
      <nav className="step-tabs" aria-label="I 5 passi">
        {STEPS.map((x, j) => (
          <Link
            key={x.id}
            href={`${base}/${x.id}`}
            aria-current={x.id === step ? "step" : undefined}
            className={states[j].done ? "is-done" : undefined}
          >
            <b>
              {states[j].done ? (
                <Icon name="check" size={12} stroke={3.5} />
              ) : (
                x.n
              )}
            </b>
            {x.short}
          </Link>
        ))}
      </nav>

      {!offer && (
        <header className={`step-head tone-${s.id}`}>
          <div className="step-head-text">
            <small>Passo {s.n} di 5</small>
            <h1>{s.title}</h1>
            <p>{states[i].status}</p>
          </div>
          <span className="step-head-img">
            <Image
              src={s.img}
              alt=""
              fill
              sizes="(min-width: 1000px) 320px, 40vw"
              priority
            />
          </span>
        </header>
      )}

      {step === "sopralluogo" &&
        (premium ? (
          <Sopralluogo p={p} booked={Boolean(sp.prenotato)} />
        ) : (
          <OfferBox
            propertyId={p.id}
            next={`${base}/sopralluogo?prenotato=1`}
          />
        ))}
      {step === "documenti" && <Documenti p={p} docs={docs} />}
      {step === "annuncio" && (
        <AnnuncioStep accountId={d.account.id} p={p} docs={docs} />
      )}
      {step === "proposta" && <PropostaStep d={d} />}
      {step === "notaio" && <Notaio />}

      <nav className="step-pager" aria-label="Passo precedente e successivo">
        {prev ? (
          <Link href={`${base}/${prev.id}`} className="step-pager-prev">
            <Icon name="back" size={16} /> {prev.short}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`${base}/${next.id}`} className="step-pager-next">
            {next.short} <Icon name="arrow" size={16} />
          </Link>
        )}
      </nav>
    </AppShell>
  );
}

function Locked({ what }: { what: string }) {
  return (
    <section className="ui-card app-locked">
      <span className="app-locked-ico" aria-hidden="true">
        <Icon name="lock" size={24} />
      </span>
      <h2>{what} è compreso in Premium</h2>
      <p className="muted">
        Prenota la visita dell&apos;architetto e si sblocca tutta la vendita:
        documenti, annuncio, proposta e notaio.
      </p>
      <PremiumButton
        className="btn btn-blue"
        reason={`${what}: compreso in Premium`}
      >
        Scopri Premium <Icon name="arrow" size={16} />
      </PremiumButton>
    </section>
  );
}

function Sopralluogo({ p, booked }: { p: Property; booked: boolean }) {
  const a = architettoOf(p);
  const tel = a?.telefono?.replace(/[^\d+]/g, "");
  return (
    <>
      {booked && (
        <div className="area-welcome" role="status">
          <Icon name="check" size={20} stroke={3} />
          <p>
            <strong>Prenotato!</strong> Sei Premium.{" "}
            {a
              ? "Qui sotto trovi il tuo architetto: ti contatta lui per fissare il giorno."
              : "Ora ti assegniamo l'architetto: ti contatta lui per fissare il giorno."}
          </p>
        </div>
      )}

      <section className="arch-card" aria-label="Il tuo architetto">
        {a ? (
          <>
            <div className="arch-top">
              <span className="arch-avatar" aria-hidden="true">
                {initials(a.nome)}
              </span>
              <span>
                <small>Il tuo architetto</small>
                <strong>{a.nome}</strong>
                {a.studio && <span>{a.studio}</span>}
              </span>
            </div>
            <p className="arch-48">
              <Icon name="clock" size={16} /> Ti contatterà entro <b>48 ore</b>{" "}
              per fissare il sopralluogo.
            </p>
            <div className="arch-actions">
              {tel && (
                <a href={`tel:${tel}`} className="btn btn-blue">
                  <Icon name="phone" size={16} /> Chiama
                </a>
              )}
              {a.email && (
                <a href={`mailto:${a.email}`} className="btn btn-soft">
                  <Icon name="mail" size={16} /> Scrivi
                </a>
              )}
            </div>
            {(a.telefono || a.email) && (
              <dl className="arch-contacts">
                {a.telefono && (
                  <>
                    <dt>Telefono</dt>
                    <dd>{a.telefono}</dd>
                  </>
                )}
                {a.email && (
                  <>
                    <dt>Email</dt>
                    <dd>{a.email}</dd>
                  </>
                )}
              </dl>
            )}
          </>
        ) : (
          <>
            <div className="arch-top">
              <span className="arch-avatar is-wait" aria-hidden="true">
                <Icon name="helmet" size={24} />
              </span>
              <span>
                <small>Il tuo architetto</small>
                <strong>Lo stiamo assegnando</strong>
                <span>Un architetto o uno studio della tua zona</span>
              </span>
            </div>
            <p className="arch-48">
              <Icon name="clock" size={16} /> Appena assegnato lo vedi qui, con
              i contatti. Ti contatterà entro <b>48 ore</b> per fissare il
              sopralluogo.
            </p>
          </>
        )}
      </section>

      <section className="ui-card">
        <h2>Per la visita, tieni a portata di mano</h2>
        <ul className="app-checks">
          <li>Le chiavi di cantina, box e parti comuni</li>
          <li>
            I documenti che hai già: rogito, planimetria, APE, pratiche dei
            lavori
          </li>
          <li>
            L&apos;elenco dei lavori fatti in casa, anche piccoli, con
            l&apos;anno
          </li>
          <li>Le spese condominiali dell&apos;ultimo anno</li>
        </ul>
      </section>

      <ChatLink className="app-help" text="Ho una domanda sul sopralluogo">
        <Icon name="chat" size={18} /> Hai una domanda? Scrivici in chat
      </ChatLink>
    </>
  );
}

const dot = { verde: "🟢", giallo: "🟡", rosso: "🔴" } as const;

function Documenti({ p, docs }: { p: Property; docs: HouseDoc[] }) {
  const premium = isPremium(p);
  const survey = (p.house?.survey ?? null) as Answers | null;
  const first = premium || !survey ? [] : primoControllo(survey);
  return (
    <>
      <DocumentsPanel
        propertyId={p.id}
        kinds={DOC_KINDS}
        initial={docs}
        unlocked={premium}
        survey={survey}
      />
      {first.length > 0 && (
        <section className="phase-box area-first">
          <h2>Primo controllo, da quello che ci hai detto</h2>
          <ul className="semaforo-items">
            {first.map((x) => (
              <li key={x.text}>
                <span aria-hidden="true">{dot[x.light]}</span>
                <span>
                  {x.text}
                  {x.who && <small> · {x.who}</small>}
                </span>
              </li>
            ))}
          </ul>
          <p className="small muted">
            È solo un primo sguardo: la conferma arriva dai documenti.
          </p>
        </section>
      )}
    </>
  );
}

// Dove pubblicare: i portali che contano a Milano, con i passi per la pubblicazione da privato.
const PORTALI = [
  { name: "Immobiliare.it", href: "https://www.immobiliare.it" },
  { name: "Idealista", href: "https://www.idealista.it" },
  { name: "Casa.it", href: "https://www.casa.it" },
  { name: "Subito", href: "https://www.subito.it" },
];

async function AnnuncioStep({
  accountId,
  p,
  docs,
}: {
  accountId: string;
  p: Property;
  docs: HouseDoc[];
}) {
  if (!isPremium(p)) return <Locked what="L'annuncio" />;
  const codice = await ensureCodice(accountId, p);
  const tel = telefonoOf(p);
  const fact = <K extends keyof DocFacts>(k: K) =>
    (docs.find((x) => x.kind === k)?.check?.fatti as DocFacts[K] | undefined) ??
    null;
  const prefill = {
    mq: fact("visura")?.superficie_mq ?? null,
    locali: fact("planimetria")?.locali ?? null,
    bagni: fact("planimetria")?.bagni ?? null,
  };

  return (
    <div className="ann-layout">
      <AnnuncioEditor
        propertyId={p.id}
        initial={annuncioOf(p)}
        prefill={prefill}
      />
      <aside className="ann-side">
        <section className="ann-ids" aria-label="Da mettere nell'annuncio">
          <div className="ann-id">
            <small>
              <Icon name="phone" size={14} /> Numero dell&apos;annuncio
            </small>
            {tel ? (
              <>
                <strong>{tel}</strong>
                <CopyButton text={tel} />
              </>
            ) : (
              <>
                <strong className="is-wait">In assegnazione</strong>
                <span className="small muted">
                  Te lo diamo noi: non mettere il tuo cellulare.
                </span>
              </>
            )}
            <p className="small muted">
              Risponde la segretaria Ediligo: filtra chi chiama e fissa le
              visite.
            </p>
          </div>
          <div className="ann-id">
            <small>
              <Icon name="tag" size={14} /> Codice dell&apos;immobile
            </small>
            {codice ? (
              <>
                <strong className="ann-plate">{codice}</strong>
                <CopyButton text={codice} />
              </>
            ) : (
              <strong className="is-wait">In arrivo</strong>
            )}
            <p className="small muted">
              Chi compra lo inserisce nell&apos;app Ediligo e vede i documenti
              verificati.
            </p>
          </div>
        </section>

        <section className="ui-card ann-howto" aria-labelledby="h-pubblica">
          <h2 id="h-pubblica">Come pubblicarlo</h2>
          <ol className="ann-steps">
            <li>
              Entra nel portale con un account da privato (è gratis) e tocca
              «Pubblica annuncio».
            </li>
            <li>Scegli «Vendita», il tipo di casa e l&apos;indirizzo.</li>
            <li>
              Incolla il titolo e la descrizione che hai copiato qui sopra.
            </li>
            <li>Metti prezzo, metri, locali, piano e la classe energetica.</li>
            <li>
              Carica almeno 10 foto orizzontali: prima la stanza più luminosa.
            </li>
            <li>
              Come contatto metti il <b>numero dell&apos;annuncio</b>, non il
              tuo cellulare.
            </li>
          </ol>
          <ul className="ann-portals">
            {PORTALI.map((x) => (
              <li key={x.name}>
                <a href={x.href} target="_blank" rel="noopener noreferrer">
                  {x.name} <Icon name="arrow" size={14} />
                </a>
              </li>
            ))}
          </ul>
          <ChatLink
            className="app-help"
            text="Mi aiutate a pubblicare l'annuncio?"
          >
            <Icon name="chat" size={18} /> Ti guidiamo in chat
          </ChatLink>
        </section>
      </aside>
    </div>
  );
}

function Notaio() {
  return (
    <section className="ui-card app-soon">
      <span className="app-locked-ico" aria-hidden="true">
        <Icon name="sign" size={24} />
      </span>
      <h2>In arrivo</h2>
      <p className="muted">
        Quando c&apos;è la proposta firmata, da qui mandi al notaio di chi
        compra tutta la documentazione già verificata: documenti della casa, i
        tuoi documenti d&apos;identità e la proposta. Il notaio riceve tutto in
        ordine, in un solo invio.
      </p>
      <ul className="app-checks">
        <li>Documenti della casa verificati</li>
        <li>Documenti d&apos;identità di chi vende e di chi compra</li>
        <li>Proposta d&apos;acquisto firmata</li>
      </ul>
      <ChatLink
        className="app-help"
        text="Sono quasi al rogito: come mando i documenti al notaio?"
      >
        <Icon name="chat" size={18} /> Ci sei già? Scrivici e lo facciamo
        insieme
      </ChatLink>
    </section>
  );
}
