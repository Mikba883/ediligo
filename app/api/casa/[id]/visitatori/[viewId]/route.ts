import { NextResponse } from "next/server";
import { getAccount, getProperty } from "@/lib/accounts";
import { SELLER_STATUS, updateVisitor, type SellerStatus } from "@/lib/compratori";
import { sessionPhone } from "@/lib/session";

// Il venditore aggiorna un visitatore: a che punto è, un voto da 1 a 5 e le sue note. Le vede solo lui.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; viewId: string }> }) {
  const { id, viewId } = await params;
  const phone = await sessionPhone();
  const me = phone ? await getAccount(phone) : null;
  const p = me ? await getProperty(me.id, id) : null;
  if (!p) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });

  const body = (await req.json().catch(() => null)) as { status?: unknown; rating?: unknown; feedback?: unknown } | null;
  if (!body) return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
  const patch: { seller_status?: SellerStatus; seller_rating?: number | null; seller_feedback?: string | null } = {};
  if (body.status !== undefined) {
    const s = SELLER_STATUS.find((x) => x.id === body.status);
    if (!s) return NextResponse.json({ error: "Stato non valido." }, { status: 400 });
    patch.seller_status = s.id;
  }
  if (body.rating !== undefined) {
    const r = body.rating === null ? null : Number(body.rating);
    if (r !== null && !(Number.isInteger(r) && r >= 1 && r <= 5)) return NextResponse.json({ error: "Voto non valido." }, { status: 400 });
    patch.seller_rating = r;
  }
  if (body.feedback !== undefined) patch.seller_feedback = typeof body.feedback === "string" ? body.feedback.trim().slice(0, 1000) || null : null;

  if (!(await updateVisitor(p.id, viewId, patch)))
    return NextResponse.json({ error: "Non riusciamo a salvare. Riprova tra poco." }, { status: 502 });
  return NextResponse.json({ ok: true });
}
