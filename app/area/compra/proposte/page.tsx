import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { Icon } from "@/components/Icon";
import { day, loadCasa } from "@/lib/casa-data";
import { NOMI, ricevute, type Inviata } from "@/lib/proposte";
import { euro } from "@/lib/site";

// Tab "Proposte" di chi compra: le proposte e i preliminari che chi vende gli ha mandato, da firmare e firmati.

export const metadata: Metadata = {
  title: "Proposte ricevute — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

function Lista({ list }: { list: Inviata[] }) {
  return (
    <ul className="buy-history">
      {list.map((x) => (
        <li key={x.id}>
          <Link href={`/area/compra/proposte/${x.id}`} className="buy-hcard prop-card">
            <span className="prop-card-ico" aria-hidden="true">
              <Icon name={x.firmata_at ? "check" : "sign"} size={22} />
            </span>
            <span className="buy-hcard-text">
              <strong>{NOMI[x.kind]}</strong>
              <small>
                {x.c.address ?? "La casa che hai visto"}
                {x.c.price ? ` · ${euro(x.c.price)}` : ""}
              </small>
              <span className={`buy-tag${x.firmata_at ? "" : " is-asked"}`}>
                {x.firmata_at ? `Copia firmata: ${day(x.firmata_at)}` : `Arrivo: ${day(x.sent_at)}`}
              </span>
            </span>
            <Icon name="chevron" size={18} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function PropostePage() {
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="compra" />;
  const all = await ricevute(d.account.id);
  const todo = all.filter((x) => !x.firmata_at);
  const done = all.filter((x) => x.firmata_at);

  return (
    <AppShell d={d} tab="proposte">
      <div className="app-hello">
        <h1>Proposte ricevute</h1>
        <p>Quando chi vende ti sceglie, qui trovi la proposta e il preliminare da firmare.</p>
      </div>
      {todo.length > 0 && (
        <section aria-labelledby="h-todo">
          <h2 id="h-todo" className="app-h2">
            Da firmare
          </h2>
          <Lista list={todo} />
        </section>
      )}
      {done.length > 0 && (
        <section className={todo.length ? "app-section" : undefined} aria-labelledby="h-done">
          <h2 id="h-done" className="app-h2">
            Già firmate da te
          </h2>
          <Lista list={done} />
        </section>
      )}
      {!all.length && (
        <div className="buy-empty">
          <span className="buy-empty-ico" aria-hidden="true">
            <Icon name="sign" size={22} />
          </span>
          <p>
            <strong>Ancora nessuna proposta.</strong> Dopo la visita, se vi accordate, chi vende te la manda qui. Intanto puoi preparare{" "}
            <Link href="/area/account#documenti">i tuoi documenti</Link>.
          </p>
        </div>
      )}
    </AppShell>
  );
}
