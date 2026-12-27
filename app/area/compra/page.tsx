import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { InstallInvite } from "@/components/InstallApp";
import { CodiceInput } from "@/components/CodiceInput";
import { CaseViste } from "@/components/app/CaseViste";
import { Icon } from "@/components/Icon";
import { loadCasa } from "@/lib/casa-data";
import { ricevute } from "@/lib/proposte";
import { buyerHistory, findByCodice, getBuyer, normCodice } from "@/lib/compratori";

// Tab "Cerca" (vista di chi compra): il codice dell'annuncio e le ultime case aperte. Tutte le altre stanno in "Case viste".

export const metadata: Metadata = {
  title: "Cerca casa — La tua app Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function CompraPage({ searchParams }: { searchParams: Promise<{ codice?: string; benvenuto?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="compra" codice={normCodice(sp.codice)} />;

  // Un codice cercato: se la casa c'è, si apre la sua scheda.
  const asked = typeof sp.codice === "string" && sp.codice.trim() ? sp.codice.trim().slice(0, 12) : null;
  const codice = normCodice(asked);
  const found = codice ? await findByCodice(codice) : null;
  if (found) redirect(`/area/compra/casa/${found.id}`);

  const [profile, history, proposte] = await Promise.all([getBuyer(d.account.id), buyerHistory(d.account.id), ricevute(d.account.id)]);
  const daFirmare = proposte.filter((x) => !x.firmata_at);
  const first = d.account.name?.split(" ")[0];

  return (
    <AppShell d={d} tab="compra">
      <div className="app-hello">
        <h1>{first ? `${first}, che casa cerchi?` : "Che casa cerchi?"}</h1>
        <p>Compra dal proprietario e guarda subito a che punto sono i documenti.</p>
      </div>

      {sp.benvenuto && (
        <div className="area-welcome" role="status">
          <Icon name="check" size={20} stroke={3} />
          <p>
            <strong>Benvenuto!</strong> Inserisci il codice di un annuncio Ediligo per vedere la casa e chiedere la visita.
          </p>
        </div>
      )}

      {daFirmare.length > 0 && (
        <Link href={daFirmare.length === 1 ? `/area/compra/proposte/${daFirmare[0].id}` : "/area/compra/proposte"} className="buy-nudge">
          <Icon name="sign" size={18} />
          <span>
            <strong>{daFirmare.length === 1 ? "Hai un documento da firmare" : `Hai ${daFirmare.length} documenti da firmare`}</strong>
            <small>{daFirmare[0].c.address ?? "Te l'ha mandato chi vende"}</small>
          </span>
          <Icon name="chevron" size={18} />
        </Link>
      )}

      {!profile && (
        <Link href="/area/compra/profilo" className="buy-nudge">
          <Icon name="user" size={18} />
          <span>
            <strong>Dicci cosa cerchi</strong>
            <small>Budget, mutuo e tempi: servono per chiedere le visite.</small>
          </span>
          <Icon name="chevron" size={18} />
        </Link>
      )}

      <div className="buy-layout">
        <div className="buy-main">
          <form className="buy-search" action="/area/compra" method="get">
            <span className="buy-search-img" aria-hidden="true">
              <Image src="/immagini/annunci/annunci-09-palazzo-storico.jpg" alt="" fill sizes="(min-width: 1000px) 560px, 100vw" />
            </span>
            <span className="buy-search-body">
              <label htmlFor="buy-code">
                <strong>Hai visto un annuncio Ediligo?</strong>
                <small>Scrivi i quattro caratteri del codice. Lo trovi nel testo dell&apos;annuncio.</small>
              </label>
              <CodiceInput id="buy-code" initial={asked} label="Codice dell'annuncio: quattro lettere o numeri dopo ED" />
              {asked && (
                <span className="buy-search-err" role="alert">
                  <Icon name="alert" size={15} />{" "}
                  {codice ? `Nessuna casa in vendita con il codice ${codice}. Controlla le lettere e riprova.` : "Il codice ha questa forma: ED e quattro lettere o numeri."}
                </span>
              )}
            </span>
          </form>

          <section className="app-section" aria-labelledby="h-viste">
            <div className="app-h2-row">
              <h2 id="h-viste" className="app-h2">
                Le ultime case che hai visto
              </h2>
              {history.length > 3 && (
                <Link href="/area/compra/viste" className="app-h2-note">
                  Vedi tutte
                </Link>
              )}
            </div>
            {history.length ? (
              <CaseViste list={history.slice(0, 3)} />
            ) : (
              <div className="buy-empty">
                <span className="buy-empty-ico" aria-hidden="true">
                  <Icon name="search" size={22} />
                </span>
                <p>
                  <strong>Ancora nessuna casa.</strong> Quando apri un annuncio con il codice, lo ritrovi qui con lo stato della tua
                  richiesta di visita.
                </p>
              </div>
            )}
          </section>
        </div>

      </div>

      <InstallInvite />
    </AppShell>
  );
}
