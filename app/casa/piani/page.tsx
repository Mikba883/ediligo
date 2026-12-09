import type { Metadata } from "next";
import Link from "next/link";
import { CasaGate } from "@/components/CasaGate";
import { CasaShell } from "@/components/CasaShell";
import { Icon } from "@/components/Icon";
import { UnlockButton } from "@/components/UnlockButton";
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
  const mid =
    typeof p?.valuation?.low === "number" && typeof p?.valuation?.high === "number" ? (p.valuation.low + p.valuation.high) / 2 : null;
  const agency = mid ? Math.round((mid * agencyRate * (1 + vatRate)) / 100) * 100 : null;

  return (
    <CasaShell d={d} section="piani">
      <div className="casa-hello">
        <h1>Scegli il tuo piano.</h1>
        <p className="sub">
          Prezzo fisso, una volta sola. {p ? `Per ${houseName(p)}` : ""}
          {agency ? `: con un'agenzia pagheresti circa ${euro(agency)} di provvigione.` : "."}
        </p>
      </div>

      <div className="plans">
        {packages.map((pk) => {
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
                {pk.includes.map((x) => (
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
          Il piano vale per la casa attiva: {houseName(p)} ({valueText(p)}). Il pagamento online arriva a breve: per ora
          il piano si attiva subito e ti contattiamo noi per il pagamento.
        </p>
      )}
    </CasaShell>
  );
}
