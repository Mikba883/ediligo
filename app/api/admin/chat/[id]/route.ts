import { NextResponse } from "next/server";
import { adminPhone } from "@/lib/admin";
import { addChat, listChat } from "@/lib/chat-db";

// Chat di un cliente (id = account): l'admin la legge e risponde come operatore.
// Dopo una risposta dell'operatore, l'assistente automatico tace per 24 ore.
const UUID = /^[0-9a-f-]{36}$/;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await adminPhone())) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Id non valido." }, { status: 400 });
  return NextResponse.json({ messages: await listChat(id, 500) });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await adminPhone())) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { text?: unknown; propertyId?: unknown };
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 4000) : "";
  if (!UUID.test(id) || !text) return NextResponse.json({ error: "Messaggio vuoto." }, { status: 400 });
  const propertyId = typeof body.propertyId === "string" && UUID.test(body.propertyId) ? body.propertyId : null;
  const rows = await addChat(id, propertyId, [{ role: "operator", text }]);
  return rows
    ? NextResponse.json({ ok: true, message: rows[0] })
    : NextResponse.json({ error: "Messaggio non inviato: hai applicato la migrazione 0011?" }, { status: 502 });
}
