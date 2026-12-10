import { AdminShell } from "@/components/admin/AdminShell";
import { LeadTable, type LeadRow } from "@/components/admin/LeadTable";
import { requireAdmin } from "@/lib/admin";
import { loadContacts, noteCounts } from "@/lib/admin-db";

export const dynamic = "force-dynamic";

export default async function AdminLead() {
  const phone = await requireAdmin();
  const [contacts, notes] = await Promise.all([loadContacts(), noteCounts()]);
  const rows: LeadRow[] = contacts.map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    created_at: c.created_at,
    source: c.source,
    premium: c.premium,
    plan: c.plan,
    address: c.address,
    tag: c.tag,
    recall_at: c.recall_at,
    notes: notes.get(c.id) ?? 0,
  }));
  return (
    <AdminShell section="lead" phone={phone}>
      <header className="adm-head">
        <h1>Lead</h1>
        <p>Tutti quelli che si sono iscritti. Apri un contatto per chiamarlo, scrivergli, lasciare note e cambiare il tag.</p>
      </header>
      <LeadTable rows={rows} />
    </AdminShell>
  );
}
