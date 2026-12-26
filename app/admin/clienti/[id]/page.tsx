import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminChat } from "@/components/admin/AdminChat";
import { Pagamento } from "@/components/admin/Pagamento";
import { AssegnaCasa } from "@/components/admin/AssegnaCasa";
import { AdminShell } from "@/components/admin/AdminShell";
import { DocViewer, type AdminDocRow } from "@/components/admin/DocViewer";
import { Icon } from "@/components/Icon";
import { requireAdmin } from "@/lib/admin";
import { adminDocs, loadClient } from "@/lib/admin-db";
import { fmtPhone } from "@/lib/area";
import { listChat } from "@/lib/chat-db";
import { paymentsOf, type Payment } from "@/lib/payments";
import { euro, unico } from "@/lib/site";
import { DOC_KINDS, ID_KINDS, type IdCheck } from "@/lib/documents";
import { architettoOf, codiceOf, telefonoOf } from "@/lib/vendita";

// Prima i documenti della casa nell'ordine solito, poi i documenti d'identità.
const rank = (kind: string) => {
  const i = DOC_KINDS.findIndex((k) => k.id === kind);
  return i >= 0 ? i : 100 + ID_KINDS.findIndex((k) => k.id === kind);
};
const idWho = (c: IdCheck | null) => {
  const name = [c?.persona?.nome, c?.persona?.cognome].filter(Boolean).join(" ");
  return name ? `Documento di ${name}` : null;
};

const dmy = (d: string) => new Date(d).toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" });
const payLine = (x: Payment) =>
  [
    euro(x.amount_cents / 100),
    x.method === "bonifico" ? "bonifico" : x.live ? "carta" : "carta di prova, nessun soldo vero",
    `pagato il ${dmy(x.paid_at ?? x.created_at)}`,
    x.status === "rimborsato" && `rimborsato il ${dmy(x.refunded_at ?? x.created_at)}`,
  ]
    .filter(Boolean)
    .join(" · ");

export const dynamic = "force-dynamic";

export default async function AdminCliente({ params }: { params: Promise<{ id: string }> }) {
  const phone = await requireAdmin();
  const { id } = await params;
  const c = await loadClient(id);
  if (!c) notFound();
  const { property: p, account: a, email } = c;
  const [docs, chat, payments] = await Promise.all([adminDocs(p.id), listChat(a.id, 500), paymentsOf(p.id)]);
  const done = payments.filter((x) => x.status === "pagato" || x.status === "rimborsato");

  const seen = new Set<string>();
  const rows: AdminDocRow[] = docs
    .map((d) => {
      const kind = DOC_KINDS.find((k) => k.id === d.kind);
      const latest = !seen.has(d.kind);
      seen.add(d.kind);
      return {
        id: d.id,
        kind: d.kind,
        kindName: kind?.name ?? ID_KINDS.find((k) => k.id === (d.kind as string))?.name ?? d.kind,
        required: kind?.required ?? false,
        filename: d.filename,
        mime: d.mime,
        size: d.size,
        status: d.status,
        created_at: d.created_at,
        latest,
        // Documento d'identità: niente sintesi, mostriamo di chi è.
        summary: d.check?.sintesi ?? idWho(d.check as unknown as IdCheck | null),
      };
    })
    .sort((x, y) => rank(x.kind) - rank(y.kind));
  const missing = DOC_KINDS.filter((k) => !seen.has(k.id)).map((k) => ({ name: k.name, required: k.required }));

  return (
    <AdminShell section="clienti" phone={phone}>
      <Link href="/admin/clienti" className="adm-back">
        <Icon name="back" size={16} /> Tutti i clienti
      </Link>
      <header className="adm-head adm-head-row">
        <div>
          <h1>{a.name || "Senza nome"}</h1>
          <p>
            {p.address ?? "Casa senza indirizzo"} · <a href={`tel:${a.phone}`}>{fmtPhone(a.phone)}</a>
            {email && (
              <>
                {" "}
                · <a href={`mailto:${email}`}>{email}</a>
              </>
            )}
          </p>
        </div>
        <Link href={`/admin/lead/${a.id}`} className="btn btn-sm">
          Scheda CRM e note <Icon name="arrow" size={14} />
        </Link>
      </header>

      <section className="adm-card">
        <h2>
          Pagamento{" "}
          {p.paid_at ? <span className="adm-tag tag-win">Pagato</span> : <span className="adm-tag tag-da_ricontattare">Da incassare</span>}
        </h2>
        {done.length > 0 && (
          <ul className="adm-list">
            {done.map((x) => (
              <li key={x.id}>{payLine(x)}</li>
            ))}
          </ul>
        )}
        {!p.paid_at && <Pagamento propertyId={p.id} azione="bonifico" importo={euro(p.package_price ?? unico.price)} />}
        {p.paid_at && done.some((x) => x.method === "bonifico" && x.status === "pagato") && (
          <Pagamento propertyId={p.id} azione="annulla" importo="" />
        )}
      </section>

      <section className="adm-card">
        <h2>
          Sopralluogo e annuncio{" "}
          <small className="adm-sub">{codiceOf(p) ? `codice ${codiceOf(p)}` : "codice non ancora creato"}</small>
        </h2>
        <AssegnaCasa
          propertyId={p.id}
          initial={{
            nome: architettoOf(p)?.nome ?? "",
            studio: architettoOf(p)?.studio ?? "",
            telefono: architettoOf(p)?.telefono ?? "",
            email: architettoOf(p)?.email ?? "",
            telefono_annuncio: telefonoOf(p) ?? "",
          }}
        />
      </section>

      <section className="adm-card">
        <h2>
          Documenti <small className="adm-sub">{seen.size}/{DOC_KINDS.length} caricati</small>
        </h2>
        <DocViewer docs={rows} missing={missing} />
      </section>

      <section className="adm-card" id="chat">
        <h2>Chat</h2>
        <AdminChat accountId={a.id} propertyId={p.id} clientName={a.name || "Cliente"} initial={chat} />
      </section>
    </AdminShell>
  );
}
