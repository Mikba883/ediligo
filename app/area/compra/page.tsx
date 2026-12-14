import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { Icon } from "@/components/Icon";
import { loadCasa } from "@/lib/casa-data";

// Tab "Compra" (fase 2): chi compra inserisce il codice dell'immobile e vede i documenti verificati.
// Per ora è un'anteprima di quello che arriva.

export const metadata: Metadata = {
  title: "Compra — La tua app Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function CompraPage() {
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;

  return (
    <AppShell d={d} tab="compra">
      <div className="app-hello">
        <p className="app-kicker">Compra casa</p>
        <h1>Hai visto un annuncio Ediligo?</h1>
      </div>

      <section className="ui-card buy-code">
        <label htmlFor="buy-code">Codice dell&apos;immobile</label>
        <div className="buy-code-row">
          <input id="buy-code" className="ann-plate" placeholder="ED-____" disabled />
          <button type="button" className="btn btn-blue" disabled>
            <Icon name="search" size={16} /> Cerca
          </button>
        </div>
        <p className="small muted">
          <span className="soon-pill">In arrivo</span> Inserisci il codice che trovi nell&apos;annuncio e vedi i documenti già verificati da un
          tecnico, prima della visita.
        </p>
      </section>

      <section className="app-section">
        <h2 className="app-h2">Cosa potrai fare</h2>
        <ul className="buy-perks">
          <li>
            <Icon name="shield" size={20} />
            <span>
              <strong>Vedere i documenti verificati</strong>
              <small>Planimetria, visura, conformità e APE, prima di andare a vedere la casa.</small>
            </span>
          </li>
          <li>
            <Icon name="clock" size={20} />
            <span>
              <strong>Ritrovare le case che hai visto</strong>
              <small>La cronologia dei codici che hai cercato, per riprenderli quando vuoi.</small>
            </span>
          </li>
          <li>
            <Icon name="percent" size={20} />
            <span>
              <strong>Nessuna provvigione</strong>
              <small>Compri dal proprietario: non paghi l&apos;agenzia.</small>
            </span>
          </li>
          <li>
            <Icon name="key" size={20} />
            <span>
              <strong>Proposta e documenti per il mutuo</strong>
              <small>Carichi i tuoi documenti una volta, finiscono in proposta e dal notaio.</small>
            </span>
          </li>
        </ul>
      </section>
    </AppShell>
  );
}
