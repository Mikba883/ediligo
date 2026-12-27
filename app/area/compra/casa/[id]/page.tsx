import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { VisitRequest } from "@/components/app/VisitRequest";
import { Icon } from "@/components/Icon";
import { Sigillo } from "@/components/Sigillo";
import { REQUIRED } from "@/lib/area";
import { day, loadCasa } from "@/lib/casa-data";
import { buyerDocs, getBuyer, getListing, recordView } from "@/lib/compratori";
import { listingMap, listingPhoto, listingTitle } from "@/lib/listing";
import { mappaMissing } from "@/lib/mappa-casa";
import { euro, quotaAcquirente } from "@/lib/site";
import { annuncioOf, codiceOf, comuneOf, telefonoOf } from "@/lib/vendita";

// Una casa in vendita, come la vede chi compra: foto, annuncio, numeri, documenti controllati e "Chiedi di vederla".
// Niente indirizzo preciso e niente file: quelli arrivano dopo, dal proprietario.

export const metadata: Metadata = {
  title: "Casa in vendita — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const DOC_STATE = {
  verificato: { label: "Controllato", cls: "is-ok", icon: "check" },
  in_verifica: { label: "In controllo", cls: "is-wait", icon: "clock" },
  in_arrivo: { label: "In arrivo", cls: "is-off", icon: "doc" },
} as const;

export default async function CasaInVendita({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="compra" />;
  const back = { href: "/area/compra", label: "Torna alla ricerca" };

  const p = await getListing(id);
  if (!p)
    return (
      <AppShell d={d} tab="compra" back={back} title="Casa in vendita">
        <div className="buy-empty">
          <span className="buy-empty-ico" aria-hidden="true">
            <Icon name="search" size={22} />
          </span>
          <p>
            <strong>Questa casa non è più in vendita.</strong> Il proprietario l&apos;ha tolta o venduta.{" "}
            <Link href="/area/compra">Cerca un altro codice</Link>
          </p>
        </div>
      </AppShell>
    );

  const mine = p.account_id === d.account.id;
  const [view, docs, profile] = await Promise.all([
    mine ? Promise.resolve(null) : recordView(d.account.id, p.id),
    buyerDocs(p),
    getBuyer(d.account.id),
  ]);
  const a = annuncioOf(p);
  const foto = listingPhoto(p);
  const code = codiceOf(p);
  const tel = telefonoOf(p);
  const okDocs = docs.filter((x) => x.state === "verificato").length;
  const sealed = REQUIRED.every((k) => docs.find((x) => x.id === k)?.state === "verificato");
  const facts = [
    a?.mq ? { k: "Superficie", v: `${a.mq} m²` } : null,
    a?.locali ? { k: "Locali", v: String(a.locali) } : null,
    a?.bagni ? { k: "Bagni", v: String(a.bagni) } : null,
    a?.piano ? { k: "Piano", v: a.piano } : null,
    a?.spese ? { k: "Spese condominiali", v: `${euro(a.spese)} al mese` } : null,
  ].filter(Boolean) as { k: string; v: string }[];

  return (
    <AppShell
      d={d}
      tab={mine ? "interessati" : "viste"}
      back={mine ? { href: `/area/casa/${p.id}/visitatori`, label: "Torna a chi l'ha vista" } : back}
      title="Casa in vendita"
    >
      {mine && (
        <div className="area-welcome" role="status">
          <Icon name="user" size={20} />
          <p>
            <strong>È la tua casa.</strong> Così la vede chi la apre con il codice.{" "}
            <Link href={`/area/casa/${p.id}/visitatori`}>Vedi chi vuole visitarla</Link>
          </p>
        </div>
      )}

      <div className="sale-layout">
        <div className="sale-main">
          <div className="sale-photo">
            {foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto} alt={`Foto della casa ${code ?? ""}`} />
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={listingMap(p)} alt="Mappa della zona" />
                <span className="sale-zone">La zona: le foto arrivano dal proprietario</span>
                {!mappaMissing(p) && (
                  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="map-credit">
                    © OpenStreetMap
                  </a>
                )}
              </>
            )}
            {code && <span className="sale-code">{code}</span>}
            {sealed && (
              <span className="sale-seal" title="Documenti controllati da Ediligo">
                <Sigillo size={76} />
              </span>
            )}
          </div>

          <div className="sale-head">
            <p className="sale-where">
              <Icon name="pin" size={14} /> {comuneOf(p) ?? "Milano"}
            </p>
            <h1>{listingTitle(p)}</h1>
            {a?.prezzo ? <p className="sale-price">{euro(a.prezzo)}</p> : <p className="sale-price is-soft">Prezzo su richiesta</p>}
            <p className="sale-zero">
              <Icon name="percent" size={14} /> Nessuna provvigione: {euro(quotaAcquirente)} fissi, solo se firmi il preliminare
            </p>
          </div>

          {facts.length > 0 && (
            <dl className="sale-facts">
              {facts.map((f) => (
                <div key={f.k}>
                  <dt>{f.k}</dt>
                  <dd>{f.v}</dd>
                </div>
              ))}
            </dl>
          )}

          {a?.plus?.length ? (
            <ul className="sale-plus">
              {a.plus.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          ) : null}

          {a?.testo ? (
            <section className="ui-card sale-text" aria-labelledby="h-descr">
              <h2 id="h-descr" className="app-h2">
                Descrizione
              </h2>
              {a.testo.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </section>
          ) : (
            <p className="small muted">Il proprietario sta ancora scrivendo la descrizione.</p>
          )}
        </div>

        <aside className="sale-side">
          <section className="ui-card sale-visit" aria-labelledby="h-visita">
            <h2 id="h-visita">Ti piace?</h2>
            <p className="small muted">Chiedi di vederla: il proprietario riceve il tuo profilo e ti richiama.</p>
            {mine ? (
              <p className="small">Su questa pagina chi compra trova il pulsante per chiedere la visita.</p>
            ) : (
              <VisitRequest
                propertyId={p.id}
                askedOn={view?.visit_requested_at ? day(view.visit_requested_at) : null}
                hasProfile={Boolean(profile)}
              />
            )}
            {tel && (
              <a href={`tel:${tel.replace(/\s/g, "")}`} className="sale-tel">
                <Icon name="phone" size={16} /> Oppure chiama l&apos;annuncio: <b>{tel}</b>
              </a>
            )}
          </section>

          <section className="ui-card sale-docs" aria-labelledby="h-docs">
            <div className="sale-docs-head">
              <span className="sale-docs-ico" aria-hidden="true">
                <Icon name="shield" size={20} />
              </span>
              <span>
                <h2 id="h-docs">Documenti della casa</h2>
                <small>
                  {okDocs} di {docs.length} controllati da un tecnico Ediligo
                </small>
              </span>
            </div>
            <ul className="sale-docs-list">
              {docs.map((x) => {
                const s = DOC_STATE[x.state];
                return (
                  <li key={x.id} className={s.cls}>
                    <span className="sale-doc-ico" aria-hidden="true">
                      <Icon name={s.icon} size={14} stroke={s.cls === "is-ok" ? 3 : 2} />
                    </span>
                    <span>{x.name}</span>
                    <b>{s.label}</b>
                  </li>
                );
              })}
            </ul>
            <p className="small muted">
              I documenti completi te li dà il proprietario, per la proposta e per il notaio. Il controllo di Ediligo non sostituisce le
              verifiche del notaio.
            </p>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
