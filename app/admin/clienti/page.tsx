import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { Icon } from "@/components/Icon";
import { requireAdmin } from "@/lib/admin";
import { adminDocsCount, loadClients } from "@/lib/admin-db";
import { fmtPhone } from "@/lib/area";
import { lastChats } from "@/lib/chat-db";
import { DOC_KINDS } from "@/lib/documents";

export const dynamic = "force-dynamic";

const dmy = (d: string) => new Date(d).toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "2-digit" });
const ago = (d: string) => {
  const m = Math.round((Date.now() - Date.parse(d)) / 60000);
  if (m < 60) return `${Math.max(1, m)} min fa`;
  if (m < 1440) return `${Math.round(m / 60)} h fa`;
  return dmy(d);
};

export default async function AdminClienti() {
  const phone = await requireAdmin();
  const [clients, chats, docs] = await Promise.all([loadClients(), lastChats(), adminDocsCount()]);
  return (
    <AdminShell section="clienti" phone={phone}>
      <header className="adm-head">
        <h1>Clienti Premium</h1>
        <p>Chi ha attivato il piano. Apri un cliente per vedere i documenti e rispondere in chat.</p>
      </header>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Telefono</th>
              <th>Premium dal</th>
              <th>Pagamento</th>
              <th>Documenti</th>
              <th>Chat</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(({ property: p, account: a, email }) => {
              const last = chats.get(a.id);
              const waiting = last && (last.role === "user" || last.role === "system");
              return (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/clienti/${p.id}`} className="adm-name">
                      {a.name || "Senza nome"}
                    </Link>
                    <small className="adm-sub">{p.address ?? "—"}</small>
                    {email && <small className="adm-sub">{email}</small>}
                  </td>
                  <td>
                    <a href={`tel:${a.phone}`}>{fmtPhone(a.phone)}</a>
                  </td>
                  <td>{dmy(p.package_at ?? p.created_at)}</td>
                  <td>{p.paid_at ? <span className="adm-tag tag-win">Pagato</span> : <span className="adm-tag tag-da_ricontattare">Da incassare</span>}</td>
                  <td>
                    {docs.get(p.id) ?? 0}/{DOC_KINDS.length}
                  </td>
                  <td>
                    {last ? (
                      <span className={waiting ? "adm-wait" : "adm-sub"}>
                        {waiting && <Icon name="chat" size={14} />} {waiting ? "Aspetta risposta · " : ""}
                        {ago(last.created_at)}
                      </span>
                    ) : (
                      <span className="adm-sub">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {!clients.length && (
              <tr>
                <td colSpan={6} className="adm-empty">
                  Ancora nessun cliente Premium.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
