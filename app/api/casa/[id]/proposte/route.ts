import { NextResponse, after } from "next/server";
import { getAccount, getProperty } from "@/lib/accounts";
import { isPremium, missingRequired } from "@/lib/area";
import { bozzaFacts } from "@/lib/bozza";
import { listVisitors } from "@/lib/compratori";
import { listDocs, listIdDocs } from "@/lib/documents";
import { buildDraft, cityOf, type DraftFields, type DraftKind } from "@/lib/proposta";
import { avvisa, inviate, manda } from "@/lib/proposte";
import { sessionPhone } from "@/lib/session";

// Chi vende manda la proposta o il preliminare a una persona che ha chiesto la visita.
// La bozza la riscrive il server con i dati dei documenti: dal browser arrivano solo le condizioni.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const phone = await sessionPhone();
  const me = phone ? await getAccount(phone) : null;
  const p = me ? await getProperty(me.id, (await params).id) : null;
  if (!me || !p) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });
  if (!isPremium(p)) return NextResponse.json({ error: "Per mandare la proposta serve il Supporto Completo." }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { kind?: unknown; viewId?: unknown; fields?: Record<string, unknown> } | null;
  const kind = body?.kind as DraftKind;
  if (kind !== "proposta" && kind !== "preliminare") return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
  const text = (k: keyof DraftFields, max: number) => (typeof body?.fields?.[k] === "string" ? (body.fields[k] as string).trim().slice(0, max) : "");
  const f: DraftFields = {
    buyer: text("buyer", 120),
    price: text("price", 20),
    deposit: text("deposit", 20),
    deedBy: text("deedBy", 10),
    validUntil: text("validUntil", 10),
    mortgage: body?.fields?.mortgage === true,
    mortgageDays: text("mortgageDays", 4),
    extras: text("extras", 1000),
  };
  const price = Number(f.price.replace(/\D/g, ""));
  if (!f.buyer || !price) return NextResponse.json({ error: "Scrivi il nome di chi compra e il prezzo." }, { status: 400 });

  const [docs, ids, vis, sent] = await Promise.all([listDocs(me.id, p.id), listIdDocs(me.id, p.id), listVisitors(p.id), inviate(p.id)]);
  if (missingRequired(docs).length) return NextResponse.json({ error: "Mancano dei documenti obbligatori della casa." }, { status: 400 });
  const who = vis.visitors.find((x) => x.v.id === body?.viewId && !x.call);
  if (!who?.account || who.v.seller_status === "non_interessato" || who.account.id === me.id)
    return NextResponse.json({ error: "Scegli una persona che ha chiesto la visita dall'app." }, { status: 400 });

  const facts = bozzaFacts(me, p, docs, ids);
  const buyer = who.account;
  const ok = await manda(buyer.id, p.id, kind, {
    draft: buildDraft(kind, facts, f),
    city: cityOf(facts),
    address: p.address,
    price,
    deedBy: /^\d{4}-\d{2}-\d{2}$/.test(f.deedBy) ? f.deedBy : null,
    buyer: f.buyer,
    seller: me.name,
  });
  if (!ok) return NextResponse.json({ error: "Non riusciamo a mandarla. Riprova tra poco." }, { status: 502 });
  // Al massimo un SMS ogni 10 minuti alla stessa persona.
  const quiet = sent.some((x) => x.buyer_id === buyer.id && Date.now() - Date.parse(x.sent_at) < 10 * 60_000);
  if (!quiet) after(() => avvisa(buyer.phone, kind, new URL(req.url).origin));
  return NextResponse.json({ ok: true });
}
