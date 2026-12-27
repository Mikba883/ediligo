import type { Metadata } from "next";
import { AreaLogin } from "@/components/AreaLogin";
import { AppShell } from "@/components/AppShell";
import { ExtraRequest } from "@/components/ExtraRequest";
import { Icon } from "@/components/Icon";
import { loadCasa } from "@/lib/casa-data";
import { extras } from "@/lib/site";

// Area riservata, sezione 3: Servizi extra. Non compresi nel piano: li fa un professionista incaricato da Ediligo,
// con un preventivo scritto prima di iniziare. "Richiedi" apre la chat con la richiesta già scritta.

export const metadata: Metadata = {
  title: "Servizi extra — La tua area Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function ExtraPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa(sp.c);
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="vendi" />;

  return (
    <AppShell d={d} tab="vendi" back={{ href: "/area", label: "Torna ai tuoi immobili" }} title="Servizi extra">
      <div className="area-title">
        <h1>Servizi extra</h1>
        <p className="sub">
          Solo se il semaforo li chiede. Li fa un professionista incaricato da Ediligo, con un preventivo scritto prima di
          iniziare.
        </p>
      </div>

      <ul className="extra-cards">
        {extras.map((x) => (
          <li key={x.name} className="extra-card">
            <span className="extra-ico" aria-hidden="true">
              <Icon name="tool" size={18} />
            </span>
            <div className="extra-text">
              <strong>{x.name}</strong>
              <small>{x.when}</small>
            </div>
            <span className="extra-price">{x.price}</span>
            <ExtraRequest name={x.name} />
          </li>
        ))}
      </ul>
      <p className="small muted">
        Prezzi indicativi. Il prezzo definitivo è nel preventivo che ricevi prima di iniziare: decidi tu se procedere.
      </p>
    </AppShell>
  );
}
