import { NextResponse } from "next/server";
import { saveLostCall } from "@/lib/leads";
import { isSegretaria, parseLost } from "@/lib/segretaria";

// Chi chiama non trova la casa: il contatto e quello che cerca arrivano a noi, tra i lead dell'admin.
export async function POST(req: Request) {
  if (!isSegretaria(req)) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const no = (messaggio: string) => NextResponse.json({ ok: false, messaggio });
  const call = parseLost(((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>);
  if (typeof call === "string") return no(call);
  if (!(await saveLostCall(call))) return no("Contatto non salvato. Scusati e invita a riprovare più tardi.");
  return NextResponse.json({ ok: true, messaggio: "Contatto passato a Ediligo." });
}
