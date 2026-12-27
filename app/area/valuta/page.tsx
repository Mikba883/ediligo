import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { Icon } from "@/components/Icon";
import { isPremium } from "@/lib/area";
import { houseName, loadCasa, valueText } from "@/lib/casa-data";
import { cities } from "@/lib/valuation";
import type { Property } from "@/lib/accounts";
import { comuneOf } from "@/lib/vendita";

// Tab "Valuta": il valore delle tue case. La valutazione è quella di /valuta: qui si salva sulla casa che hai già.

export const metadata: Metadata = {
  title: "Quanto vale la tua casa — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

// L'indirizzo si precompila solo se la città è tra quelle con i prezzi di zona: altrove la stima partirebbe da Milano.
const valutaHref = (p: Property) => {
  const comune = comuneOf(p)?.toLowerCase();
  const ok = p.address && (p.address.toLowerCase().includes("milano") || cities.some((c) => c.name.toLowerCase() === comune));
  return `/valuta?casa=${p.id}${ok ? `&indirizzo=${encodeURIComponent(p.address!)}` : ""}`;
};

export default async function ValutaArea({ searchParams }: { searchParams: Promise<{ fatta?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="vendi" />;

  return (
    <AppShell d={d} tab="valuta">
      <div className="app-hello">
        <h1>Quanto vale la tua casa</h1>
        <p>Una stima gratis dai prezzi della tua zona, in 2 minuti.</p>
      </div>

      <ul className="val-list">
        {d.properties.map((p) => {
          const value = valueText(p);
          const has = value !== "—";
          const report = d.reports.find((r) => r.property_id === p.id && r.status === "done" && r.report);
          return (
            <li key={p.id} className={`val-card${has ? " is-done" : ""}`}>
              <span className="val-casa">
                <Icon name="home" size={16} /> {houseName(p)}
              </span>
              {has ? (
                <>
                  {sp.fatta === p.id && (
                    <span className="val-ok" role="status">
                      <Icon name="check" size={15} stroke={3} /> Valutazione salvata
                    </span>
                  )}
                  <strong className="val-num">{value}</strong>
                  <small>È una stima dai prezzi di zona, non una perizia.</small>
                  <span className="val-azioni">
                    <Link href={report ? `/casa/report/${report.id}` : `/report?casa=${p.id}`} className="btn btn-blue">
                      {report ? "Apri il report" : "Aggiungi le foto e affina la stima"}
                    </Link>
                    <Link href={valutaHref(p)} className="btn btn-soft">
                      Rifai
                    </Link>
                    {!isPremium(p) && (
                      <Link href={`/area/offerta?c=${p.id}`} className="btn btn-soft">
                        Prenota la visita dell&apos;architetto
                      </Link>
                    )}
                  </span>
                </>
              ) : (
                <>
                  <strong className="val-num is-off">Non ancora valutata</strong>
                  <small>Ti chiediamo metri quadri, piano e stato della casa.</small>
                  <span className="val-azioni">
                    <Link href={valutaHref(p)} className="btn btn-blue">
                      Valuta questa casa
                    </Link>
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <Link href="/valuta?casa=nuova" className="prop-row prop-row-add">
        <span className="prop-row-img prop-add-ico" aria-hidden="true">
          <Icon name="plus" size={22} stroke={2.5} />
        </span>
        <span className="prop-row-text">
          <strong>{d.properties.length ? "Valuta un'altra casa" : "Valuta la tua casa"}</strong>
          <small>La aggiungiamo ai tuoi immobili.</small>
        </span>
        <Icon name="chevron" size={18} />
      </Link>
    </AppShell>
  );
}
