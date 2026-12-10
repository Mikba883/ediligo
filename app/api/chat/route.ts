import { NextResponse } from "next/server";
import { getAccount, listProperties } from "@/lib/accounts";
import { chatReply, type ChatTurn } from "@/lib/ai-chat";
import { isPremium, planLabel } from "@/lib/area";
import { DOC_KINDS, listDocs } from "@/lib/documents";
import { saveLead } from "@/lib/leads";
import { sessionPhone } from "@/lib/session";

// Chat dell'area riservata. Solo per chi è dentro l'area (sessione).
// Se l'assistente passa la conversazione a un operatore, la salviamo come contatto (leads) con tutta la chat.
export const maxDuration = 60;

const MAX_TURNS = 20;
const MAX_CHARS = 1000;

export async function POST(req: Request) {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  if (!account || !phone) return NextResponse.json({ error: "Accedi alla tua area." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { houseId?: unknown; messages?: unknown } | null;
  const raw = Array.isArray(body?.messages) ? body.messages : [];
  const turns: ChatTurn[] = raw
    .filter(
      (m): m is { role: "user" | "assistant"; text: string } =>
        Boolean(m) && (m.role === "user" || m.role === "assistant") && typeof m.text === "string" && m.text.trim() !== "",
    )
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_CHARS) }));
  if (!turns.length || turns[turns.length - 1].role !== "user") {
    return NextResponse.json({ error: "Messaggio vuoto." }, { status: 400 });
  }

  const properties = await listProperties(account.id);
  const house = properties.find((p) => p.id === body?.houseId) ?? properties[0] ?? null;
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
