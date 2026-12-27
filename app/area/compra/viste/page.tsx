import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { CaseViste } from "@/components/app/CaseViste";
import { Icon } from "@/components/Icon";
import { loadCasa } from "@/lib/casa-data";
import { buyerHistory } from "@/lib/compratori";

// Tab "Case viste" di chi compra: prima le visite chieste, poi le case solo guardate.

export const metadata: Metadata = {
  title: "Le case che hai visto — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function VistePage() {
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="compra" />;
  const all = await buyerHistory(d.account.id);
  const asked = all.filter((x) => x.v.visit_requested_at);
  const seen = all.filter((x) => !x.v.visit_requested_at);

  return (
    <AppShell d={d} tab="viste">
      <div className="app-hello">
        <h1>Le case che hai visto</h1>
        <p>Le ritrovi qui, con le visite che hai chiesto.</p>
      </div>
      {asked.length > 0 && (
        <section aria-labelledby="h-chieste">
          <h2 id="h-chieste" className="app-h2">
            Visite chieste
          </h2>
          <CaseViste list={asked} />
        </section>
      )}
      {seen.length > 0 && (
        <section className={asked.length ? "app-section" : undefined} aria-labelledby="h-viste">
          <h2 id="h-viste" className="app-h2">
            Visita da chiedere
          </h2>
          <CaseViste list={seen} />
        </section>
      )}
      {!all.length && (
        <div className="buy-empty">
          <span className="buy-empty-ico" aria-hidden="true">
            <Icon name="search" size={22} />
          </span>
          <p>
            <strong>Ancora nessuna casa.</strong> Quando apri un annuncio con il codice, lo ritrovi qui.{" "}
            <Link href="/area/compra">Inserisci un codice</Link>
          </p>
        </div>
      )}
    </AppShell>
  );
}
