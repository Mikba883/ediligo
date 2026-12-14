import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { isPremium, planLabel } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";
import { comuneOf, houseState, STEPS } from "@/lib/vendita";

// Tab "Vendi": in alto le schede dei tuoi immobili (quello della consulenza c'è già, con l'indirizzo),
// sotto "Aggiungi un immobile". Tocchi la scheda e si aprono i 5 passi della vendita.

export const metadata: Metadata = {
  title: "Vendi — La tua app Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function VendiPage({ searchParams }: { searchParams: Promise<{ nuovo?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;

  const first = d.account.name?.split(" ")[0];
  const cards = await Promise.all(d.properties.map(async (p) => ({ p, s: await houseState(d.account.id, p) })));

  return (
    <AppShell d={d} tab="vendi">
      <div className="app-hello">
        <p className="app-kicker">Vendi casa</p>
        <h1>Ciao{first ? `, ${first}` : ""}</h1>
      </div>

      {sp.nuovo && (
        <div className="area-welcome" role="status">
          <Icon name="check" size={20} stroke={3} />
          <p>
            <strong>Benvenuto!</strong> Ti richiamiamo nel giro di 48 ore. Intanto tocca la tua casa per vedere i passi della vendita.
          </p>
        </div>
      )}

      <section aria-labelledby="h-immobili">
        <h2 id="h-immobili" className="app-h2">
          I tuoi immobili
        </h2>
        <ul className="house-cards">
          {cards.map(({ p, s }) => {
            const step = STEPS.find((x) => x.id === s.current.id)!;
            const done = s.states.filter((x) => x.done).length;
            return (
              <li key={p.id}>
                <Link href={`/area/casa/${p.id}`} className="house-card">
                  <span className="house-card-top">
                    <span className="house-card-mark" aria-hidden="true">
                      <LogoMark size={44} />
                    </span>
                    <span className={`plan-pill ${isPremium(p) ? "is-premium" : "is-free"}`}>
                      {isPremium(p) && <Icon name="star" size={11} />}
                      {planLabel(p)}
                    </span>
                  </span>
                  <strong className="house-card-name">{houseName(p)}</strong>
                  <span className="house-card-city">
                    <Icon name="pin" size={14} /> {comuneOf(p) ?? "Milano"}
                  </span>
                  <span className="house-card-bar" aria-hidden="true">
                    {s.states.map((x) => (
                      <i key={x.id} className={x.done ? "is-done" : x.id === s.current.id ? "is-now" : ""} />
                    ))}
                  </span>
                  <span className="house-card-next">
                    <span>
                      <small>
                        Passo {step.n} di 5 · {done} fatti
                      </small>
                      <b>{step.title}</b>
                    </span>
                    <span className="house-card-go" aria-hidden="true">
                      <Icon name="arrow" size={18} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
          <li>
            <Link href="/consulenza" className="house-add">
              <span className="house-add-ico" aria-hidden="true">
                <Icon name="plus" size={22} stroke={2.5} />
              </span>
              <span>
                <strong>{cards.length ? "Aggiungi un altro immobile" : "Aggiungi il tuo immobile"}</strong>
                <small>Due minuti di domande, poi lo trovi qui.</small>
              </span>
            </Link>
          </li>
        </ul>
      </section>

      <section aria-labelledby="h-servizi" className="app-section">
        <h2 id="h-servizi" className="app-h2">
          Altro per la tua vendita
        </h2>
        <div className="app-tiles">
          <Link href="/area/extra" className="app-tile">
            <Icon name="tool" size={22} />
            <strong>Servizi extra</strong>
            <small>APE, planimetria, pratiche</small>
          </Link>
          <Link href="/area/compra" className="app-tile">
            <Icon name="bag" size={22} />
            <strong>Vuoi comprare?</strong>
            <small>Vedi i documenti con il codice</small>
          </Link>
        </div>
      </section>
    </AppShell>
  );
}
