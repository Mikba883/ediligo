import { NextResponse } from "next/server";
import { patchHouse } from "@/lib/accounts";
import { adminPhone } from "@/lib/admin";

// L'admin assegna alla casa l'architetto (o lo studio) del sopralluogo e il numero da mettere nell'annuncio.
const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await adminPhone())) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const nome = s(b.nome, 120);
  const patch: Record<string, unknown> = {
    architetto: nome
      ? { nome, studio: s(b.studio, 120) || null, telefono: s(b.telefono, 40) || null, email: s(b.email, 120) || null, assegnato_at: new Date().toISOString() }
      : null,
    telefono_annuncio: s(b.telefono_annuncio, 40) || null,
  };
  const saved = await patchHouse(null, (await params).id, patch);
  return saved ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Non salvato. Riprova." }, { status: 502 });
}
