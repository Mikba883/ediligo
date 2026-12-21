import { NextResponse } from "next/server";
import { getAccount, getProperty, patchHouse } from "@/lib/accounts";
import { writeAnnuncio } from "@/lib/ai-annuncio";
import { isPremium } from "@/lib/area";
import { QUESTIONS, type Answers } from "@/lib/consulenza";
import { listDocs, type DocFacts } from "@/lib/documents";
import { sessionPhone } from "@/lib/session";
import { annuncioOf, codiceOf, comuneOf, ensureCodice, telefonoOf, type Annuncio, type AnnuncioInput } from "@/lib/vendita";

// Passo 3: l'AI scrive l'annuncio con i dati del venditore e quelli letti dai documenti, e lo salva nella casa.

const num = (v: unknown, max: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(/\./g, "").replace(",", ".")) : NaN;
  return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n) : null;
};
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  if (!account) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });
  const p = await getProperty(account.id, (await params).id);
  if (!p) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });
  if (!isPremium(p)) return NextResponse.json({ error: "L'annuncio è compreso nella Vendita Completa." }, { status: 403 });

  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const input: AnnuncioInput = {
    prezzo: num(b.prezzo, 50_000_000),
    mq: num(b.mq, 5000),
    locali: num(b.locali, 30),
    bagni: num(b.bagni, 20),
    piano: text(b.piano, 40) || null,
    spese: num(b.spese, 10_000),
    plus: Array.isArray(b.plus) ? b.plus.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 40)).slice(0, 20) : [],
    note: text(b.note, 1500),
  };
  if (!input.prezzo) return NextResponse.json({ error: "Scrivi il prezzo di vendita." }, { status: 400 });

  const docs = await listDocs(account.id, p.id);
  const ape = docs.find((d) => d.kind === "ape")?.check?.fatti as DocFacts["ape"] | undefined;
  const survey = (p.house?.survey ?? null) as Answers | null;
  const tipo = QUESTIONS.find((q) => q.id === "tipo")?.options.find((o) => o.v === survey?.tipo)?.label ?? null;
  const codice = codiceOf(p) ?? (await ensureCodice(account.id, p));
  const prev = annuncioOf(p);

  const out = await writeAnnuncio({
    ...input,
    indirizzo: p.address?.split(",")[0]?.replace(/\s*\d+\w?\s*$/, "") ?? null,
    comune: comuneOf(p),
    tipo,
    classe: ape?.classe ?? null,
    codice,
    telefono: telefonoOf(p),
    precedente: b.rigenera === true && prev ? `${prev.titolo}\n\n${prev.testo}` : null,
  });
  if (!out) return NextResponse.json({ error: "Non riusciamo a scrivere l'annuncio adesso. Riprova tra poco." }, { status: 502 });

  const annuncio: Annuncio = { ...input, ...out, generato_at: new Date().toISOString(), versioni: (prev?.versioni ?? 0) + 1 };
  const saved = await patchHouse(account.id, p.id, { annuncio });
  if (!saved) return NextResponse.json({ error: "Annuncio scritto ma non salvato. Riprova tra poco." }, { status: 502 });
  return NextResponse.json({ ok: true, annuncio, codice });
}
