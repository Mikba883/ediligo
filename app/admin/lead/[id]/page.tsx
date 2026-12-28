import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { Pagamento } from "@/components/admin/Pagamento";
import { AdminChat } from "@/components/admin/AdminChat";
import { ContactPanel } from "@/components/admin/ContactPanel";
import { Icon } from "@/components/Icon";
import { requireAdmin } from "@/lib/admin";
import { listNotes, loadContact } from "@/lib/admin-db";
import { sourceLabel } from "@/lib/admin-labels";
import { fmtPhone } from "@/lib/area";
import { listChat } from "@/lib/chat-db";
import { MUTUO, TEMPI, labelOf as labelCompra } from "@/lib/compratori-opzioni";
import { QUESTIONS, labelOf } from "@/lib/consulenza";

import { euro, unico } from "@/lib/site";

export const dynamic = "force-dynamic";

const when = (d: string) =>
  new Date(d).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

function answersOf(survey: unknown): { q: string; a: string }[] {
  if (!survey || typeof survey !== "object") return [];
  const s = survey as Record<string, unknown>;
  // Le candidature dei professionisti hanno risposte loro.
  const pro = [
    ["professione", "Professione"],
    ["studio", "Studio"],
    ["zona", "Dove lavora"],
    ["note", "Note"],
  ].flatMap(([k, q]) => (s.professione && typeof s[k] === "string" && s[k] ? [{ q, a: s[k] as string }] : []));
  if (pro.length) return pro;
  // Chi ha chiamato la segretaria virtuale senza trovare la casa.
  if (typeof s.cerca === "string") {
    return [
      { q: "Cosa cerca", a: s.cerca },
      { q: "Budget", a: typeof s.budget === "string" ? s.budget : null },
      { q: "Mutuo", a: labelCompra(MUTUO, s.mutuo as string | null) },
      { q: "Tempi", a: labelCompra(TEMPI, s.tempi as string | null) },
    ].flatMap(({ q, a }) => (a ? [{ q, a }] : []));
  }
  return QUESTIONS.filter((q) => s[q.id] !== undefined).map((q) => {
    const v = s[q.id];
    return { q: q.title, a: (Array.isArray(v) ? v : [v]).map((x) => labelOf(q.id, String(x))).join(", ") };
  });
}

export default async function AdminContact({ params }: { params: Promise<{ id: string }> }) {
  const phone = await requireAdmin();
  const { id } = await params;
  const c = await loadContact(id);
  if (!c) notFound();
  const [notes, chat] = await Promise.all([listNotes(c.id), c.kind === "account" ? listChat(c.id, 500) : Promise.resolve(null)]);
  const survey = c.properties.find((p) => p.house?.survey)?.house?.survey ?? c.leads.find((l) => l.survey)?.survey;
  const answers = answersOf(survey);

  return (
    <AdminShell section="lead" phone={phone}>
      <Link href="/admin/lead" className="adm-back">
        <Icon name="back" size={16} /> Tutti i lead
      </Link>
      <header className="adm-head">
        <h1>{c.name}</h1>
        <p>
          Registrato il {when(c.created_at)} ·{" "}
          <span className={`adm-plan ${c.premium ? "is-premium" : ""}`}>{c.plan}</span>
        </p>
      </header>

      <div className="adm-grid">
        <div className="adm-stack">
          <section className="adm-card">
            <h2>Contatti</h2>
            <div className="adm-actions">
              {c.phone && (
                <>
                  <a className="btn btn-blue btn-sm" href={`tel:${c.phone}`}>
                    <Icon name="phone" size={16} /> Chiama {fmtPhone(c.phone)}
                  </a>
                  <a className="btn btn-sm" href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">
                    <Icon name="chat" size={16} /> WhatsApp
                  </a>
                </>
              )}
              {c.email && (
                <a className="btn btn-sm" href={`mailto:${c.email}`}>
                  <Icon name="link" size={16} /> {c.email}
                </a>
              )}
            </div>
            <dl className="adm-dl">
              <dt>Ultimo accesso</dt>
              <dd>{c.last_login_at ? when(c.last_login_at) : "—"}</dd>
              <dt>Tipo</dt>
              <dd>{c.kind === "account" ? "Ha l'area riservata" : "Solo contatto (senza area)"}</dd>
            </dl>
          </section>

          {c.kind === "account" && (
            <section className="adm-card" id="chat">
              <h2>Chat</h2>
              <AdminChat accountId={c.id} propertyId={c.properties[0]?.id ?? null} clientName={c.name} initial={chat} />
            </section>
          )}

          {c.properties.length > 0 && (
            <section className="adm-card">
              <h2>{c.properties.length === 1 ? "Casa" : "Case"}</h2>
              <ul className="adm-list">
                {c.properties.map((p) => (
                  <li key={p.id}>
                    <span>
                      <strong>{p.address ?? "Senza indirizzo"}</strong>
                      <small className="adm-sub">
                        {p.package ? `Premium dal ${new Date(p.package_at ?? p.created_at).toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}` : "Free"}
                        {p.package && !p.paid_at ? " · pagamento da incassare" : ""}
                      </small>
                    </span>
                    {!p.package && <Pagamento propertyId={p.id} azione="bonifico" importo={euro(unico.price)} />}
                    {p.package && (
                      <Link href={`/admin/clienti/${p.id}`} className="btn btn-sm">
                        Documenti e chat <Icon name="arrow" size={14} />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {answers.length > 0 && (
            <section className="adm-card">
              <h2>Risposte al questionario</h2>
              <dl className="adm-dl">
                {answers.map((x) => (
                  <div key={x.q}>
                    <dt>{x.q}</dt>
                    <dd>{x.a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className="adm-card">
            <h2>Richieste</h2>
            <ul className="adm-list">
              {c.leads.map((l) => (
                <li key={l.id}>
                  <span>
                    <strong>{l.need}</strong>
                    <small className="adm-sub">
                      {when(l.created_at)} · {sourceLabel(l.source_page)}
                      {l.marketing_consent ? " · consenso marketing" : ""}
                    </small>
                  </span>
                </li>
              ))}
              {!c.leads.length && <li className="adm-empty">Nessuna richiesta salvata.</li>}
            </ul>
          </section>
        </div>

        <ContactPanel id={c.id} tag={c.tag} premium={c.premium} recallAt={c.recall_at} notes={notes} />
      </div>
    </AdminShell>
  );
}
