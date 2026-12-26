import { NextResponse } from "next/server";
import { adminPhone } from "@/lib/admin";
import { cancelTransfer, recordTransfer } from "@/lib/payments";

// L'admin segna un bonifico arrivato, o lo annulla se l'ha segnato per sbaglio.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const phone = await adminPhone();
  if (!phone) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const { azione } = ((await req.json().catch(() => null)) ?? {}) as { azione?: string };
  const { id } = await params;
  if (azione !== "bonifico" && azione !== "annulla") return NextResponse.json({ error: "Azione non valida." }, { status: 400 });
  const r = azione === "bonifico" ? await recordTransfer(id, phone) : await cancelTransfer(id);
  return "ok" in r ? NextResponse.json(r) : NextResponse.json({ error: r.error }, { status: r.status });
}
