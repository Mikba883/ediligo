import { NextResponse } from "next/server";
import { deleteProperty, getAccount, getProperty } from "@/lib/accounts";
import { createReportToken } from "@/lib/report-token";
import { sessionPhone } from "@/lib/session";

async function owner() {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  return phone && account ? { phone, account } : null;
}

// Dati salvati di una casa, per riprendere il report un altro giorno.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await owner();
  if (!me) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  const property = await getProperty(me.account.id, (await params).id);
  if (!property) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });
  return NextResponse.json({ property, reportToken: createReportToken(me.phone) });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await owner();
  if (!me) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  const ok = await deleteProperty(me.account.id, (await params).id);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Non riusciamo a eliminarla." }, { status: 502 });
}
