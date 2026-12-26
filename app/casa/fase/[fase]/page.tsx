import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CasaGate } from "@/components/CasaGate";
import { CasaShell } from "@/components/CasaShell";
import { PhaseChips } from "@/components/PhaseChips";
import { Icon } from "@/components/Icon";
import { day, loadCasa, valueText, withHouse } from "@/lib/casa-data";
import { PHASES, PHASE_GETS, covers, isPhase, stateLabel } from "@/lib/phases";
import { euro, packages, upgradeEuro } from "@/lib/site";
import { UnlockButton } from "@/components/UnlockButton";
import { payOnline } from "@/lib/stripe";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { DOC_KINDS, listDocs } from "@/lib/documents";

export const metadata: Metadata = {
  title: "Il percorso — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function FasePage({
  params,
  searchParams,
}: {
  params: Promise<{ fase: string }>;
  searchParams: Promise<{ c?: string }>;
}) {
  const { fase } = await params;
  if (fase === "ape") redirect("/casa/fase/documenti");
  if (!isPhase(fase)) notFound();
  const d = await loadCasa((await searchParams).c);
  if (d === "off" || !d) return <CasaGate off={d === "off"} />;

  const i = PHASES.findIndex((p) => p.id === fase);
  const ph = PHASES[i];
  const st = d.prog?.states[fase] ?? "todo";
  const p = d.active;
  const pack = packages.find((x) => x.id === ph.pack)!;
  const owned = p?.package
    ? packages.find((x) => x.id === p.package)
    : undefined;
  const upgrade = p?.package === "base" && ph.pack === "completo";
  const prev = PHASES[i - 1];
  const next = PHASES[i + 1];
  const link = (href: string) => withHouse(href, d);
  const docs =
    fase === "documenti" && p && covers(p.package, ph)
      ? await listDocs(d.account.id, p.id)
      : [];
  const reports = p
    ? d.reports.filter(
        (r) => r.property_id === p.id && r.status === "done" && r.report,
      )
    : [];

  return (
    <CasaShell d={d} section={fase}>
      <PhaseChips
        states={d.prog?.states ?? null}
        section={fase}
        query={link("")}
      />

      <header className="phase-head">
        <span className="phase-eyebrow">
          Fase {i + 1} di {PHASES.length}{" "}
          <span className={`state-pill ${st}`}>{stateLabel[st]}</span>
          {ph.soon && <span className="state-pill soon">In arrivo</span>}
        </span>
        <h1>{ph.title}</h1>
        <p className="sub">{ph.text}</p>
      </header>

      <dl className="phase-facts">
        <div>
          <dt>Chi lo fa</dt>
          <dd>{ph.who}</dd>
        </div>
        <div>
          <dt>Cosa fai tu</dt>
          <dd>{ph.you}</dd>
        </div>
        <div>
          <dt>Quanto dura</dt>
          <dd>{ph.when}</dd>
        </div>
      </dl>

      {fase === "valutazione" &&
        (p ? (
          <section className="phase-box">
            <div className="phase-value">
              <span className="muted small">
                Valore stimato · salvato il {day(p.created_at)}
              </span>
              <strong>{valueText(p)}</strong>
            </div>
            <div className="phase-actions">
              {reports[0] ? (
                <>
                  <Link
                    href={`/casa/report/${reports[0].id}`}
                    className="btn btn-blue"
                  >
                    Apri il report
                  </Link>
                  <Link href={`/report?casa=${p.id}`} className="btn btn-soft">
                    Rifai il report
                  </Link>
                </>
              ) : (
                <Link href={`/report?casa=${p.id}`} className="btn btn-blue">
                  Fai il report con l&apos;AI <Icon name="arrow" size={18} />
                </Link>
              )}
              <Link href="/valuta" className="btn btn-soft">
                Rifai la valutazione
              </Link>
            </div>
            {reports.length > 1 && (
              <p className="small muted">
                Report precedenti:{" "}
                {reports.slice(1).map((r, n) => (
                  <span key={r.id}>
                    {n > 0 && ", "}
                    <Link href={`/casa/report/${r.id}`}>
                      {day(r.created_at)}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </section>
        ) : (
          <section className="phase-box">
            <p>Non hai ancora una casa salvata.</p>
            <Link href="/valuta" className="btn btn-blue">
              Valuta casa gratis
            </Link>
          </section>
        ))}

      {fase === "documenti" && (
        <DocumentsPanel
          propertyId={p?.id ?? null}
          kinds={DOC_KINDS}
          initial={docs}
          unlocked={Boolean(p && covers(p.package, ph))}
          lockedHref="/casa/piani"
        />
      )}

      {fase !== "valutazione" && p && covers(p.package, ph) && (
        <section className="phase-unlock is-active">
          <Icon name="check" size={22} />
          <div>
            <strong>
              Piano {owned!.name} attivo
              {p.package_at ? ` dal ${day(p.package_at)}` : ""}
            </strong>
            <p className="small">
              {p.paid_at
                ? "Pagato. Questa fase è compresa nel tuo piano."
                : `Questa fase è compresa nel tuo piano. Pagamento di ${euro(owned!.price)} da saldare: ti contattiamo noi.`}
            </p>
          </div>
        </section>
      )}

      {fase !== "valutazione" && !(p && covers(p.package, ph)) && (
        <section className="paywall" aria-labelledby="paywall-title">
          <div className="paywall-card">
            <span className="paywall-lock">
              <Icon name="lock" size={18} /> Fase da sbloccare
            </span>
            <h2 id="paywall-title">
              {upgrade
                ? `Passa al piano ${pack.name}`
                : `Sblocca questa fase con il piano ${pack.name}`}
            </h2>
            <ul className="paywall-list">
              {PHASE_GETS[fase].map((g) => (
                <li key={g}>
                  <Icon name="check" size={14} stroke={3} /> {g}
                </li>
              ))}
            </ul>
            <p className="paywall-price">
              <strong>{euro(upgrade ? upgradeEuro : pack.price)}</strong>{" "}
              {upgrade
                ? "di differenza, una volta sola"
                : "una volta sola · nessuna provvigione"}
            </p>
            <div className="unlock-cta">
              {p ? (
                <UnlockButton
                  propertyId={p.id}
                  pack={pack.id as "base" | "completo"}
                  name={pack.name}
                  price={upgrade ? upgradeEuro : pack.price}
                  upgrade={upgrade}
                  online={payOnline()}
                  tone="btn-blue"
                />
              ) : (
                <Link href="/valuta" className="btn btn-blue">
                  Valuta casa gratis
                </Link>
              )}
              <Link href={link("/casa/piani")} className="btn btn-soft">
                Confronta i piani
              </Link>
            </div>
            <p className="small muted">
              Con un agente pagheresti in media il 3% + IVA del prezzo di
              vendita.
            </p>
          </div>
        </section>
      )}

      <nav className="phase-pager" aria-label="Fase precedente e successiva">
        {prev ? (
          <Link href={link(`/casa/fase/${prev.id}`)}>
            <Icon name="back" size={18} />
            <span>
              <small>Fase {i}</small>
              {prev.short}
            </span>
          </Link>
        ) : (
          <Link href={link("/casa")}>
            <Icon name="back" size={18} />
            <span>
              <small>Torna a</small>Panoramica
            </span>
          </Link>
        )}
        {next && (
          <Link href={link(`/casa/fase/${next.id}`)} className="next">
            <span>
              <small>Fase {i + 2}</small>
              {next.short}
            </span>
            <Icon name="arrow" size={18} />
          </Link>
        )}
      </nav>
    </CasaShell>
  );
}
