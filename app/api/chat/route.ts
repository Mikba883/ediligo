import { NextResponse } from "next/server";
import { getAccount, listProperties } from "@/lib/accounts";
import { chatReply, type ChatTurn } from "@/lib/ai-chat";
import { isPremium, planLabel } from "@/lib/area";
import { addChat, listChat, type ChatRow } from "@/lib/chat-db";
import { DOC_KINDS, listDocs } from "@/lib/documents";
import { saveLead } from "@/lib/leads";
import { sessionPhone } from "@/lib/session";

// Chat dell'area riservata. Solo per chi è dentro l'area (sessione).
// La conversazione si salva sul server (migrazione 0011): così l'admin la legge e può rispondere.
// Se un operatore ha scritto (o c'è stato un passaggio a un operatore) nelle ultime 24 ore, l'assistente tace e risponde la persona.
// Se l'assistente passa la conversazione a un operatore, la salviamo anche come contatto (leads).
export const maxDuration = 60;

const MAX_TURNS = 20;
const MAX_CHARS = 1000;
const HUMAN_MS = 24 * 60 * 60 * 1000;
const HANDOFF_TEXT = "Conversazione passata a un operatore: ti risponde qui o ti chiama entro un giorno lavorativo.";

async function me() {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  return account && phone ? { phone, account } : null;
}

const publicRow = (r: ChatRow) => ({ id: r.id, role: r.role, text: r.text, at: r.created_at });

export async function GET() {
  const s = await me();
  if (!s) return NextResponse.json({ error: "Accedi alla tua area." }, { status: 401 });
  const rows = await listChat(s.account.id);
  return NextResponse.json({ messages: rows ? rows.map(publicRow) : null });
}

function toTurns(rows: ChatRow[]): ChatTurn[] {
  return rows
    .filter((r) => r.role !== "system")
    .map((r) => ({
      role: r.role === "user" ? ("user" as const) : ("assistant" as const),
      text: (r.role === "operator" ? "(Risposta di un operatore Ediligo) " : "") + r.text.slice(0, MAX_CHARS),
    }))
    .slice(-MAX_TURNS);
}

const IMPORT_ROLE = { me: "user", lei: "bot", op: "operator", sistema: "system" } as const;

function importable(raw: unknown): { role: ChatRow["role"]; text: string; at: string }[] {
  if (!Array.isArray(raw)) return [];
  const now = Date.now();
  return raw
    .slice(-60)
    .filter(
      (m): m is { from: keyof typeof IMPORT_ROLE; text: string; at: number } =>
        Boolean(m) && typeof m.text === "string" && m.text.trim() !== "" && m.from in IMPORT_ROLE && typeof m.at === "number",
    )
    // Orari non nel futuro e in ordine: il saluto o la vecchia chat stanno prima del nuovo messaggio.
    .map((m, i, all) => ({
      role: IMPORT_ROLE[m.from],
      text: m.text.slice(0, MAX_CHARS),
      at: new Date(Math.min(m.at, now - (all.length - i) * 10)).toISOString(),
    }));
}

export async function POST(req: Request) {
  const s = await me();
  if (!s) return NextResponse.json({ error: "Accedi alla tua area." }, { status: 401 });
  const { phone, account } = s;

  const body = (await req.json().catch(() => null)) as { houseId?: unknown; text?: unknown; messages?: unknown; history?: unknown } | null;
  const properties = await listProperties(account.id);
  const house = properties.find((p) => p.id === body?.houseId) ?? properties[0] ?? null;
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, MAX_CHARS) : "";

  // Storia che finora era solo nel browser (o il saluto iniziale): la salviamo, ma solo se sul server non c'è ancora niente.
  const history = importable(body?.history);
  if (history.length) {
    const existing = await listChat(account.id, 1);
    if (existing && !existing.length) await addChat(account.id, house?.id ?? null, history);
    if (!text) return NextResponse.json({ ok: true });
  }

  // Con la tabella della chat: salviamo il messaggio e prendiamo la storia dal server.
  let turns: ChatTurn[] = [];
  let stored = false;
  if (text) {
    const saved = await addChat(account.id, house?.id ?? null, [{ role: "user", text }]);
    if (saved) {
      stored = true;
      const rows = (await listChat(account.id, 60)) ?? [];
      // Un operatore ha scritto, o l'assistente ha passato la conversazione a un operatore, nelle ultime 24 ore:
      // l'assistente tace e il messaggio resta per la persona.
      const human = rows.some((r) => (r.role === "operator" || r.role === "system") && Date.now() - Date.parse(r.created_at) < HUMAN_MS);
      if (human) return NextResponse.json({ reply: null, human: true });
      turns = toTurns(rows);
    }
  }
  // Senza tabella: la storia arriva dal browser, come prima.
  if (!stored) {
    const raw = Array.isArray(body?.messages) ? body.messages : [];
    turns = raw
      .filter(
        (m): m is { role: "user" | "assistant"; text: string } =>
          Boolean(m) && (m.role === "user" || m.role === "assistant") && typeof m.text === "string" && m.text.trim() !== "",
      )
      .slice(-MAX_TURNS)
      .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_CHARS) }));
  }
  if (!turns.length || turns[turns.length - 1].role !== "user") {
    return NextResponse.json({ error: "Messaggio vuoto." }, { status: 400 });
  }

  const docs = house && isPremium(house) ? await listDocs(account.id, house.id) : [];
  const context = [
    `Nome: ${account.name ?? "non indicato"}`,
    `Casa: ${house?.address ?? "nessuna casa salvata"}`,
    `Piano: ${planLabel(house)}`,
    `Documenti: ${
      isPremium(house)
        ? DOC_KINDS.map((k) => `${k.name} ${docs.find((d) => d.kind === k.id)?.status ?? "non caricato"}`).join(", ")
        : "non può ancora caricarli (piano Free)"
    }`,
  ].join("\n");

  const out = await chatReply(turns, context);

  if (stored) {
    await addChat(account.id, house?.id ?? null, [
      { role: "bot", text: out.reply },
      ...(out.handoff ? [{ role: "system" as const, text: HANDOFF_TEXT }] : []),
    ]);
  }

  if (out.handoff) {
    await saveLead(
      {
        name: account.name ?? "Cliente area",
        phone,
        phone_verified: false,
        zone: null,
        need: `Chat: risposta da un operatore${out.motivo ? ` (${out.motivo})` : ""}`,
        survey: { chat: [...turns, { role: "assistant", text: out.reply }], house: house?.id ?? null },
        privacy_consent: true,
        marketing_consent: false,
        source_page: "area-chat",
        account_id: account.id,
      },
      "chat",
    );
  }

  return NextResponse.json({ reply: out.reply, handoff: out.handoff });
}
