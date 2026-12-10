import { AdminShell } from "@/components/admin/AdminShell";
import { LeadTable, type LeadRow } from "@/components/admin/LeadTable";
import { requireAdmin } from "@/lib/admin";
import { loadContacts, noteCounts } from "@/lib/admin-db";
import { lastChats } from "@/lib/chat-db";

export const dynamic = "force-dynamic";

export default async function AdminLead() {
  const phone = await requireAdmin();
  const [contacts, notes, chats] = await Promise.all([loadContacts(), noteCounts(), lastChats()]);
  const rows: LeadRow[] = contacts.map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    created_at: c.created_at,
    premium: c.premium,
    plan: c.plan,
    address: c.address,
    tag: c.tag,
    recall_at: c.recall_at,
    notes: notes.get(c.id) ?? 0,
    // Aspetta risposta: l'ultimo messaggio è del cliente, o la chat è passata a un operatore.
    chat: chats.has(c.id) ? (["user", "system"].includes(chats.get(c.id)!.role) ? "attesa" : "si") : null,
  }));
  return (
    <AdminShell section="lead" phone={phone}>
      <header className="adm-head">
        <h1>Lead</h1>
        <p>Tutti quelli che si sono iscritti. Clicca una riga per aprire la scheda: chat, chiamata, note. Il tag si cambia anche da qui.</p>
      </header>
      <LeadTable rows={rows} />
    </AdminShell>
  );
}
