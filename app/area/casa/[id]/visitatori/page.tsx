import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { Avatar } from "@/components/app/Avatar";
import { VisitorFeedback } from "@/components/app/VisitorFeedback";
import { Icon } from "@/components/Icon";
import { fmtPhone, isPremium } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";
import { BUDGET, MUTUO, SELLER_STATUS, TEMPI, labelOf, listVisitors } from "@/lib/compratori";
import { codiceOf, houseState } from "@/lib/vendita";

// "Chi è interessato alla tua casa": le persone che hanno aperto la casa con il codice e hanno chiesto la visita.
// Per ognuna: profilo (budget, mutuo, tempi, zona), messaggio, chiama / WhatsApp / email, e il feedback del venditore.

export const metadata: Metadata = {
  title: "Chi è interessato alla tua casa — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const when = (d: string) =>
  new Date(d).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function Visitatori({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadCasa(id);
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;
  const p = d.active;
  if (!p || p.id !== id) notFound();

  const [list, { states, current }] = await Promise.all([listVisitors(p.id), houseState(d.account.id, p)]);
  const { opened, views } = list;
  // Prima chi aspetta una risposta, in fondo chi ha detto no; a pari merito, le richieste più recenti.
  const rank = (s: string) => (s === "nuovo" ? 0 : s === "non_interessato" ? 2 : 1);
  const visitors = [...list.visitors].sort((a, b) => rank(a.v.seller_status) - rank(b.v.seller_status));
  const onlySeen = Math.max(0, opened - visitors.filter((x) => !x.call).length);
  const code = codiceOf(p);
  const live = isPremium(p) && Boolean(code);
  const nuovi = visitors.filter((v) => v.v.seller_status === "nuovo").length;
  const first = (n: string | null | undefined) => n?.split(" ")[0] ?? "";

  return (
    <AppShell d={d} tab="vendi" back={{ href: `/area/casa/${p.id}`, label: "Torna alla casa" }} title="Chi è interessato" propertyId={p.id} steps={{ propertyId: p.id, open: null, states, current: current.id }}>
      <div className="app-hello">
        <p className="app-kicker">{houseName(p)}</p>
        <h1>Chi è interessato alla tua casa</h1>
      </div>

      <ul className="vis-stats">
        <li className="tone-sky">
          <b>{views}</b>
          <span>{views === 1 ? "volta vista" : "volte vista"}</span>
        </li>
        <li className="tone-lilac">
          <b>{visitors.length}</b>
          <span>{visitors.length === 1 ? "richiesta" : "richieste"} di visita</span>
        </li>
        <li className="tone-peach">
          <b>{nuovi}</b>
          <span>da contattare</span>
        </li>
      </ul>

      {!live && (
        <div className="ui-card vis-off">
          <Icon name="megaphone" size={22} />
          <p>
            <strong>Le richieste arrivano quando pubblichi l&apos;annuncio.</strong> Chi compra apre la casa con il codice che trovi nel
            passo Annuncio, e da lì ti chiede la visita.{" "}
            <Link href={`/area/casa/${p.id}/annuncio`}>Vai all&apos;annuncio</Link>
          </p>
        </div>
      )}

      {live && (
        <p className="vis-preview">
          <Icon name="search" size={15} /> Codice <b>{code}</b> ·{" "}
          <Link href={`/area/compra/casa/${p.id}`}>Guarda la casa come la vede chi compra</Link>
        </p>
      )}

      {visitors.length ? (
        <ul className="vis-list">
          {visitors.map(({ v, account, profile, idOk, call }) => {
            const name = account?.name || "Senza nome";
            const phone = account?.phone ?? null;
            const wa = phone && (!call || /^\+(393|(?!39))/.test(phone))
              ? `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Ciao ${first(account?.name)}, sono il proprietario della casa ${code ?? ""} ${call ? "per cui hai chiamato Ediligo" : "che hai visto su Ediligo"}. Quando ti andrebbe di venire a vederla?`,
                )}`
              : null;
            const mail = profile?.email
              ? `mailto:${profile.email}?subject=${encodeURIComponent(`La casa ${code ?? ""} su Ediligo`)}`
              : null;
            const status = SELLER_STATUS.find((s) => s.id === v.seller_status);
            return (
              <li key={v.id} className={`ui-card vis-card${v.seller_status === "nuovo" ? " is-new" : ""}`}>
                <div className="vis-head">
                  <Avatar name={name} src={call ? null : `/api/casa/${p.id}/visitatori/${v.id}/foto`} className="vis-avatar" />
                  <span className="vis-who">
                    <strong>{name}</strong>
                    <small>
                      {call ? "Ha telefonato" : "Visita chiesta"}: {when(v.visit_requested_at!)}
                      {v.views > 1 ? ` · ${v.views} visualizzazioni` : ""}
                    </small>
                  </span>
                  <span className={`vis-status st-${v.seller_status}`}>{status?.label}</span>
                </div>

                <ul className="vis-facts">
                  {profile?.budget && (
                    <li>
                      <Icon name="euro" size={14} /> {call ? `Budget: ${profile.budget}` : labelOf(BUDGET, profile.budget)}
                    </li>
                  )}
                  {profile?.mutuo && (
                    <li>
                      <Icon name="key" size={14} /> Mutuo: {labelOf(MUTUO, profile.mutuo)?.replace(/^Sì, /, "")}
                    </li>
                  )}
                  {profile?.tempi && (
                    <li>
                      <Icon name="clock" size={14} /> {labelOf(TEMPI, profile.tempi)}
                    </li>
                  )}
                  {profile?.zona && (
                    <li>
                      <Icon name="pin" size={14} /> {profile.zona}
                    </li>
                  )}
                  {idOk && (
                    <li className="vis-id">
                      <Icon name="shield" size={14} /> Documento d&apos;identità caricato
                    </li>
                  )}
                </ul>

                {v.visit_message && <blockquote className="vis-msg">“{v.visit_message}”</blockquote>}

                {call && (call.availability || call.offer || call.questions) && (
                  <dl className="vis-call">
                    {call.availability && (
                      <div>
                        <dt>Quando può venire</dt>
                        <dd>{call.availability}</dd>
                      </div>
                    )}
                    {call.offer && (
                      <div>
                        <dt>Ha proposto</dt>
                        <dd>{call.offer}</dd>
                      </div>
                    )}
                    {call.questions && (
                      <div>
                        <dt>Vuole sapere</dt>
                        <dd>{call.questions}</dd>
                      </div>
                    )}
                  </dl>
                )}

                <div className="vis-contacts">
                  {phone && (
                    <a href={`tel:${phone}`} className="vis-btn">
                      <Icon name="phone" size={16} /> Chiama
                      <small>{fmtPhone(phone)}</small>
                    </a>
                  )}
                  {wa && (
                    <a href={wa} className="vis-btn is-wa" target="_blank" rel="noopener noreferrer">
                      <Icon name="chat" size={16} /> WhatsApp
                    </a>
                  )}
                  {mail && (
                    <a href={mail} className="vis-btn">
                      <Icon name="mail" size={16} /> Email
                      <small>{profile!.email}</small>
                    </a>
                  )}
                </div>

                {v.seller_status !== "non_interessato" && (
                  <Link href={`/area/casa/${p.id}/proposta?con=${v.id}`} className="vis-prop">
                    <Icon name="key" size={16} /> Prepara la proposta{account?.name ? ` con ${first(account.name)}` : ""}
                    <Icon name="chevron" size={16} />
                  </Link>
                )}

                <VisitorFeedback
                  propertyId={p.id}
                  viewId={v.id}
                  status={v.seller_status}
                  rating={v.seller_rating}
                  feedback={v.seller_feedback}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="buy-empty">
          <span className="buy-empty-ico" aria-hidden="true">
            <Icon name="users" size={22} />
          </span>
          <p>
            <strong>Ancora nessuna richiesta di visita.</strong> Quando qualcuno apre la tua casa con il codice e chiede di vederla, lo
            trovi qui con il suo profilo e i contatti per richiamarlo.
          </p>
        </div>
      )}

      {onlySeen > 0 && (
        <p className="vis-seen">
          <Icon name="search" size={16} />
          <span>
            {onlySeen === 1 ? "Un'altra persona ha" : `Altre ${onlySeen} persone hanno`} guardato la casa senza chiedere la visita. Il nome e i
            contatti li vedi solo quando la chiedono.
          </span>
        </p>
      )}

      <p className="small muted vis-privacy">
        I contatti di chi compra li vedi perché ha chiesto la visita della tua casa. Usali solo per questa vendita.
      </p>
    </AppShell>
  );
}
