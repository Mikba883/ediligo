import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { VisitRequest } from "@/components/app/VisitRequest";
import { Icon } from "@/components/Icon";
import { day, loadCasa } from "@/lib/casa-data";
import { buyerDocs, getBuyer, getListing, recordView, type BuyerDocs, type BuyerDocState } from "@/lib/compratori";
import { listingMap, listingPhoto, listingTitle } from "@/lib/listing";
import { mappaMissing } from "@/lib/mappa-casa";
import { euro, quotaAcquirente } from "@/lib/site";
import { annuncioOf, codiceOf, comuneOf, telefonoOf } from "@/lib/vendita";

// Una casa in vendita, come la vede chi compra: foto, annuncio, numeri, semaforo dei documenti e "Chiedi di vederla".
// Niente indirizzo preciso e niente file: quelli arrivano dopo, dal proprietario.

export const metadata: Metadata = {
  title: "Casa in vendita — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const DOC_STATE: Record<BuyerDocState, { label: string; cls: string; icon: string }> = {
  in_regola: { label: "Nessun problema", cls: "is-ok", icon: "check" },
  da_chiarire: { label: "Da chiarire", cls: "is-wait", icon: "alert" },
  problema: { label: "Problema", cls: "is-bad", icon: "alert" },
  in_controllo: { label: "In controllo", cls: "is-off", icon: "clock" },
  da_ricaricare: { label: "Non leggibile", cls: "is-off", icon: "doc" },
  manca: { label: "Manca", cls: "is-off", icon: "doc" },
};

function semaforoTesti({ luce, docs, altro }: BuyerDocs): { title: string; text: string } {
  const mancano = docs.filter((x) => x.required && (x.state === "manca" || x.state === "da_ricaricare")).length;
  const manca = mancano ? ` ${mancano === 1 ? "Manca anche un documento obbligatorio" : `Mancano anche ${mancano} documenti obbligatori`}.` : "";
  const extra = altro ? " Non riguarda un singolo documento, ma la storia della casa o i proprietari." : "";
  if (luce === "rosso")
    return { title: "C'è un problema da risolvere", text: `Prima di firmare fattelo spiegare dal proprietario e fallo controllare a un professionista.${manca}${extra}` };
  if (luce === "giallo")
    return { title: "Ci sono cose da chiarire", text: `Chiedi al proprietario cosa va sistemato prima di fare una proposta.${manca}${extra}` };
  if (luce === "verde") return { title: "I documenti obbligatori tornano", text: "Li abbiamo letti e confrontati tra loro: non sono usciti problemi." };
  if (mancano) return { title: "Documenti non ancora completi", text: `${mancano === 1 ? "Manca un documento obbligatorio" : `Mancano ${mancano} documenti obbligatori`}: non possiamo ancora dire se è tutto a posto.` };
  return { title: "Controllo in corso", text: "I documenti ci sono, ma non sono ancora stati letti tutti: non possiamo ancora dire se è tutto a posto." };
}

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
  const sema = semaforoTesti(docs);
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
            <div className={`sema is-${docs.luce} sale-sema`}>
              <div className="sema-top">
                <div className="sema-pole" role="img" aria-label={`Semaforo: ${docs.luce}`}>
                  <span className="sema-lamp lamp-rosso" />
                  <span className="sema-lamp lamp-giallo" />
                  <span className="sema-lamp lamp-verde" />
                </div>
                <div className="sema-body">
                  <span className="sema-eyebrow">Documenti della casa</span>
                  <h2 id="h-docs">{sema.title}</h2>
                  <p>{sema.text}</p>
                </div>
              </div>
            </div>
            <ul className="sale-docs-list">
              {docs.docs.map((x) => {
                const s = DOC_STATE[x.state];
                return (
                  <li key={x.id} className={s.cls}>
                    <span className="sale-doc-ico" aria-hidden="true">
                      <Icon name={s.icon} size={14} stroke={s.cls === "is-ok" ? 3 : 2} />
                    </span>
                    <span>
                      {x.name}
                      {!x.required && <small> · facoltativo</small>}
                    </span>
                    <b>{s.label}</b>
                  </li>
                );
              })}
            </ul>
            <p className="small muted">
              È un controllo automatico: l&apos;AI legge i documenti caricati dal proprietario e li confronta. Non è una certificazione. Prima di
              firmare falli verificare a un notaio e a un tecnico: i documenti completi te li dà il proprietario.
            </p>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
