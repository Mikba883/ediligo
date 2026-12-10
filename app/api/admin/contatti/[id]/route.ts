import { NextResponse } from "next/server";
import { adminPhone } from "@/lib/admin";
import { addNote, isTag, setCrm } from "@/lib/admin-db";

// Aggiorna un contatto del CRM: tag, data per richiamare, oppure aggiunge una nota interna.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await adminPhone();
  if (!admin) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { tag?: unknown; recall_at?: unknown; note?: unknown };

  if (typeof body.note === "string") {
    const text = body.note.trim();
    if (!text) return NextResponse.json({ error: "La nota è vuota." }, { status: 400 });
    return (await addNote(id, text, admin))
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: "Nota non salvata: hai applicato la migrazione 0011?" }, { status: 502 });
  }

  const fields: { tag?: "da_lavorare" | "da_ricontattare" | "win" | "lost"; recall_at?: string | null } = {};
  if (body.tag !== undefined) {
    if (!isTag(body.tag)) return NextResponse.json({ error: "Tag non valido." }, { status: 400 });
    fields.tag = body.tag;
  }
  if (body.recall_at !== undefined) {
    const d = typeof body.recall_at === "string" && body.recall_at ? new Date(body.recall_at) : null;
    if (d && Number.isNaN(d.getTime())) return NextResponse.json({ error: "Data non valida." }, { status: 400 });
    fields.recall_at = d ? d.toISOString() : null;
  }
  return (await setCrm(id, fields))
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Non salvato: hai applicato la migrazione 0011?" }, { status: 502 });
}
