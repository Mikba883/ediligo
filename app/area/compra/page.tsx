import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { InstallInvite } from "@/components/InstallApp";
import { Icon } from "@/components/Icon";
import { day, loadCasa } from "@/lib/casa-data";
import { buyerHistory, findByCodice, getBuyer, normCodice } from "@/lib/compratori";
import { listingPhoto, listingTitle } from "@/lib/listing";
import { euro } from "@/lib/site";
import { annuncioOf, comuneOf } from "@/lib/vendita";

// Tab "Compra": il codice dell'annuncio e le case che hai aperto, con le richieste di visita. Profilo e documenti stanno nell'Account.

export const metadata: Metadata = {
  title: "Compra — La tua app Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function CompraPage({ searchParams }: { searchParams: Promise<{ codice?: string; benvenuto?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} signup="compra" />;

  // Un codice cercato: se la casa c'è, si apre la sua scheda.
  const asked = typeof sp.codice === "string" && sp.codice.trim() ? sp.codice.trim().slice(0, 12) : null;
  const codice = normCodice(asked);
  const found = codice ? await findByCodice(codice) : null;
  if (found) redirect(`/area/compra/casa/${found.id}`);

  const [profile, history] = await Promise.all([getBuyer(d.account.id), buyerHistory(d.account.id)]);
  const first = d.account.name?.split(" ")[0];
  const asks = history.filter((h) => h.v.visit_requested_at).length;

  return (
    <AppShell d={d} tab="compra">
      <div className="app-hello">
        <h1>{first ? `${first}, che casa cerchi?` : "Che casa cerchi?"}</h1>
        <p>Compra dal proprietario, con i documenti già controllati.</p>
      </div>

      {sp.benvenuto && (
        <div className="area-welcome" role="status">
          <Icon name="check" size={20} stroke={3} />
          <p>
            <strong>Benvenuto!</strong> Inserisci il codice di un annuncio Ediligo per vedere la casa e chiedere la visita.
          </p>
        </div>
      )}

      {!profile && (
        <Link href="/area/account#profilo" className="buy-nudge">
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
                <small>Scrivi il codice che trovi nell&apos;annuncio, per esempio ED-4K7P.</small>
              </label>
              <span className="buy-code-row">
                <input
                  id="buy-code"
                  name="codice"
                  className="ann-plate"
                  placeholder="ED-____"
                  defaultValue={asked ?? ""}
                  autoCapitalize="characters"
                  autoComplete="off"
                  maxLength={8}
                />
                <button className="btn btn-blue">
                  <Icon name="search" size={16} /> Cerca
                </button>
              </span>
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
                Le case che hai visto
              </h2>
              {asks > 0 && <span className="app-h2-note">{asks === 1 ? "1 visita chiesta" : `${asks} visite chieste`}</span>}
            </div>
            {history.length ? (
              <ul className="buy-history">
                {history.map(({ v, p }) => {
                  const a = annuncioOf(p);
                  const foto = listingPhoto(p);
                  return (
                    <li key={v.id}>
                      <Link href={`/area/compra/casa/${p.id}`} className="buy-hcard">
                        <span className="buy-hcard-img">
                          {foto ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={foto} alt="" />
                          ) : (
                            <Image src="/immagini/annunci/annunci-02-soggiorno.jpg" alt="" fill sizes="120px" />
                          )}
                        </span>
                        <span className="buy-hcard-text">
                          <strong>{listingTitle(p)}</strong>
                          <small>
                            <Icon name="pin" size={13} /> {comuneOf(p) ?? "Milano"}
                            {a?.prezzo ? ` · ${euro(a.prezzo)}` : ""}
                            {a?.mq ? ` · ${a.mq} m²` : ""}
                          </small>
                          {v.visit_requested_at ? (
                            <span className="buy-tag is-asked">
                              <Icon name="calendar" size={12} /> Visita chiesta il {day(v.visit_requested_at)}
                            </span>
                          ) : (
                            <span className="buy-tag">Vista il {day(v.viewed_at)}</span>
                          )}
                        </span>
                        <Icon name="chevron" size={18} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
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
