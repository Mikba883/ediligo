import type { Metadata } from "next";
import Link from "next/link";
import { AccountLogin, DeletePropertyButton, LogoutButton } from "@/components/AccountLogin";
import { Icon } from "@/components/Icon";
import { Footer, TopBar } from "@/components/Site";
import { accountsEnabled, getAccount, listProperties, listReports, type Property, type SavedReport } from "@/lib/accounts";
import { sessionPhone } from "@/lib/session";

export const metadata: Metadata = {
  title: "La mia casa — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const timingText: Record<string, string> = {
  subito: "Vuoi vendere il prima possibile",
  "3-mesi": "Vuoi vendere entro 3 mesi",
  "6-mesi": "Vuoi vendere tra 6 mesi o più",
  curiosita: "Per ora vuoi solo sapere quanto vale",
};
const modeText: Record<string, string> = { link: "Dal link dell'annuncio", documenti: "Dai documenti", dati: "Dalle tue risposte" };

const k = (n: number) => `${Math.round(n / 1000).toLocaleString("it-IT")}`;
const day = (d: string) => new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

function House({ p, reports }: { p: Property; reports: SavedReport[] }) {
  const low = typeof p.valuation?.low === "number" ? p.valuation.low : null;
  const high = typeof p.valuation?.high === "number" ? p.valuation.high : null;
  const sqm = typeof p.house.sqm === "number" ? p.house.sqm : null;
  const done = reports.filter((r) => r.status === "done" && r.report);
  const steps = [
    { label: "Valutazione", state: "ok" as const, note: day(p.created_at) },
    { label: "Report con l'AI", state: done.length ? ("ok" as const) : ("now" as const), note: done.length ? day(done[0].created_at) : "Da fare" },
    { label: "Documenti in regola", state: "todo" as const, note: "Con il pacchetto" },
    { label: "Annuncio e foto", state: "todo" as const, note: "Con il pacchetto" },
    { label: "Visite e proposta", state: "todo" as const, note: "Dopo l'annuncio" },
  ];
  return (
    <article className="home-card">
      <header className="home-card-head">
        <div>
          <h2>{p.address || "Casa senza indirizzo"}</h2>
          <p className="muted small">
            {[sqm ? `${sqm} m²` : null, p.mode ? modeText[p.mode] : null, `salvata il ${day(p.created_at)}`].filter(Boolean).join(" · ")}
          </p>
        </div>
        <DeletePropertyButton id={p.id} />
      </header>

      <div className="home-card-grid">
        <div className="home-value">
          <span className="muted small">Valore stimato</span>
          <strong>{low && high ? `${k(low)}–${k(high)} mila €` : "—"}</strong>
          {typeof p.valuation?.timing === "string" && timingText[p.valuation.timing] && (
            <span className="small">{timingText[p.valuation.timing]}</span>
          )}
        </div>

        <ol className="app-steps home-steps">
          {steps.map((s) => (
            <li key={s.label} className={s.state === "ok" ? "ok" : s.state === "now" ? "now" : ""}>
              <i />
              {s.label}
              <span>{s.note}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="home-actions">
        {done.length ? (
          <Link href={`/casa/report/${done[0].id}`} className="btn btn-blue">
            Apri il report
          </Link>
        ) : (
          <Link href={`/report?casa=${p.id}`} className="btn btn-blue">
            Fai il report con l&apos;AI
          </Link>
        )}
        {done.length > 0 && (
          <Link href={`/report?casa=${p.id}`} className="btn btn-soft">
            Rifai il report
          </Link>
        )}
        <Link href="/#prezzi" className="btn btn-soft">
          Scegli un pacchetto
        </Link>
      </div>
      {done.length > 1 && (
        <p className="small muted home-older">
          Report precedenti:{" "}
          {done.slice(1).map((r, i) => (
            <span key={r.id}>
              {i > 0 && ", "}
              <Link href={`/casa/report/${r.id}`}>{day(r.created_at)}</Link>
            </span>
          ))}
        </p>
      )}
    </article>
  );
}

export default async function CasaPage() {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;

  if (!accountsEnabled()) {
    return (
      <>
        <TopBar />
        <main id="contenuto" className="section wrap casa-page">
          <h1>La mia casa</h1>
          <p className="sub">Gli account non sono ancora attivi. Riprova tra poco.</p>
        </main>
        <Footer />
      </>
    );
  }

  if (!phone || !account) {
    return (
      <>
        <TopBar />
        <main id="contenuto" className="section wrap casa-page">
          <AccountLogin />
        </main>
        <Footer />
      </>
    );
  }

  const [properties, reports] = await Promise.all([listProperties(account.id), listReports(phone)]);
  const orphan = reports.filter((r) => r.status === "done" && r.report && !properties.some((p) => p.id === r.property_id));

  return (
    <>
      <TopBar />
      <main id="contenuto" className="section wrap casa-page">
        <div className="casa-head">
          <div>
            <h1>{account.name ? `Ciao ${account.name.split(" ")[0]}.` : "La mia casa"}</h1>
            <p className="sub">Qui trovi tutto quello che hai fatto: riprendi da dove eri rimasto, quando vuoi.</p>
          </div>
          <div className="casa-head-actions">
            <Link href="/valuta" className="btn btn-ink">
              <Icon name="home" size={18} /> Nuova valutazione
            </Link>
            <LogoutButton />
          </div>
        </div>

        {properties.length === 0 ? (
          <div className="home-empty">
            <p>Non hai ancora case salvate.</p>
            <Link href="/valuta" className="btn btn-blue">
              Valuta casa gratis
            </Link>
          </div>
        ) : (
          <div className="home-list">
            {properties.map((p) => (
              <House key={p.id} p={p} reports={reports.filter((r) => r.property_id === p.id)} />
            ))}
          </div>
        )}

        {orphan.length > 0 && (
          <section className="home-orphans">
            <h2>Altri report</h2>
            <ul>
              {orphan.map((r) => (
                <li key={r.id}>
                  <Link href={`/casa/report/${r.id}`}>
                    {typeof r.input?.address === "string" ? r.input.address : "Report"} · {day(r.created_at)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="small muted casa-note">
          Accedi con il tuo cellulare, senza password: resti collegato su questo dispositivo per 60 giorni. Le foto che
          carichi per il report non vengono salvate.
        </p>
      </main>
      <Footer />
    </>
  );
}
