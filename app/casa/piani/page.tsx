import type { Metadata } from "next";
import Link from "next/link";
import { CasaGate } from "@/components/CasaGate";
import { CasaShell } from "@/components/CasaShell";
import { Icon } from "@/components/Icon";
import { UnlockButton } from "@/components/UnlockButton";
import { payOnline } from "@/lib/stripe";
import { houseName, loadCasa, planOf, valueText } from "@/lib/casa-data";
import { agencyRate, euro, packages, upgradeEuro, vatRate } from "@/lib/site";

export const metadata: Metadata = { title: "I piani — Ediligo", robots: { index: false } };
export const dynamic = "force-dynamic";

const rank = { gratis: 0, base: 1, completo: 2 } as const;

// Confronto dei piani, come nelle app in abbonamento: il piano attuale evidenziato, uno consigliato, un solo pulsante per piano.
export default async function PianiPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const d = await loadCasa((await searchParams).c);
  if (d === "off" || !d) return <CasaGate off={d === "off"} />;
  const p = d.active;
  const current = planOf(p);
  // Il prezzo su cui calcolare la provvigione: quello consigliato dal report, se c'è, altrimenti la stima.
  const report = p ? d.reports.find((r) => r.property_id === p.id && r.status === "done" && r.report) : undefined;
  const fromReport = report?.report?.prezzo.prezzo_annuncio_consigliato ?? null;
  const mid =
    typeof p?.valuation?.low === "number" && typeof p?.valuation?.high === "number" ? (p.valuation.low + p.valuation.high) / 2 : null;
  const basis = fromReport ?? mid;
  const agency = basis ? Math.round((basis * agencyRate * (1 + vatRate)) / 100) * 100 : null;
  const paid = packages.filter((pk) => pk.id !== "gratis");
  const saving = (price: number) => (agency ? Math.max(0, agency - price) : null);

  return (
    <CasaShell d={d} section="piani">
      <div className="casa-hello">
        <h1>Scegli il tuo piano</h1>
        <p className="sub">Prezzo fisso, pagato una volta sola. Niente percentuali sul prezzo di vendita.</p>
      </div>

      {p && agency && (
        <section className="save-box" aria-label="Quanto risparmi">
          <p className="save-where">
            <Icon name="pin" size={16} /> {houseName(p)}
          </p>
          <p className="save-lead">
            {fromReport
              ? `Il tuo report consiglia di pubblicarla a ${euro(fromReport)}.`
              : `La stima della tua casa è ${valueText(p)}.`}{" "}
            Con un&apos;agenzia pagheresti circa <strong>{euro(agency)}</strong> di provvigione (3% + IVA).
          </p>
          <div className="save-grid">
            {paid.map((pk) => (
              <div key={pk.id} className="save-item">
                <span>Con {pk.name}</span>
                <strong>{euro(saving(pk.price)!)}</strong>
                <span className="small">in tasca a te</span>
              </div>
            ))}
          </div>
          {!fromReport && (
            <p className="small save-note">
              <Link href={`/report?casa=${p.id}`}>Crea il report completo</Link> per un calcolo sul prezzo consigliato.
            </p>
          )}
        </section>
      )}

      <div className="plans">
        {paid.map((pk) => {
          const isCurrent = pk.id === current.id;
          const below = rank[pk.id] < rank[current.id];
          const upgrade = current.id === "base" && pk.id === "completo";
          const price = upgrade ? upgradeEuro : pk.price;
          return (
            <section
              key={pk.id}
              className={`plan-card ${isCurrent ? "is-current" : ""} ${pk.id === "base" && current.id === "gratis" ? "is-best" : ""}`}
              aria-labelledby={`plan-${pk.id}`}
            >
              <div className="plan-top">
                <h2 id={`plan-${pk.id}`}>{pk.name}</h2>
                {isCurrent && <span className="state-pill ok">Il tuo piano</span>}
                {!isCurrent && pk.id === "base" && current.id === "gratis" && <span className="state-pill now">Consigliato</span>}
              </div>
              <p className="plan-price">
                <strong>{pk.price === 0 ? "0 €" : euro(pk.price)}</strong>
                {upgrade ? <span>per te {euro(upgradeEuro)}, paghi solo la differenza</span> : <span>{pk.price ? "una volta sola" : "per sempre"}</span>}
              </p>
              <p className="small">{pk.summary}</p>
              <ul className="plan-list">
                {pk.points.map((x) => (
                  <li key={x}>
                    <Icon name="check" size={14} stroke={3} /> {x}
                  </li>
                ))}
              </ul>
              <div className="plan-cta">
                {isCurrent || below ? (
                  <span className="muted small">{isCurrent ? "Attivo" : "Già compreso nel tuo piano"}</span>
                ) : p ? (
                  <UnlockButton
                    propertyId={p.id}
                    pack={pk.id as "base" | "completo"}
                    name={pk.name}
                    price={price}
                    upgrade={upgrade}
                    online={payOnline()}
                    tone={pk.id === "base" ? "btn-blue" : "btn-ink"}
                  />
                ) : (
                  <Link href="/valuta" className="btn btn-blue">
                    Valuta casa gratis
                  </Link>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {p && (
        <p className="small muted">
          Il piano vale per la casa attiva: {houseName(p)} ({valueText(p)}). {" "}
          {payOnline()
            ? "Si paga con carta sulla pagina sicura di Stripe e il piano si attiva appena il pagamento è confermato."
            : "Il pagamento online arriva a breve: per ora il piano si attiva subito e ti contattiamo noi per il pagamento."}
        </p>
      )}
    </CasaShell>
  );
}
