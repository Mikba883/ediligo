import { NextResponse } from "next/server";
import { saveLead } from "@/lib/leads";
import { normalizeItalianMobile } from "@/lib/otp";
import { FONTE_PRO, isProfessione } from "@/lib/professionisti";

// Candidature dei professionisti. Finiscono tra i contatti dell'admin, con il piano "Professionista".
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?\d{8,15}$/;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
  // Campo nascosto: lo compilano solo i programmi automatici.
  if (body.sito) return NextResponse.json({ ok: true });

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = str(body.name, 120);
  const studio = str(body.studio, 120);
  const zona = str(body.zona, 80);
  const note = str(body.note, 600);
  const email = str(body.email, 200);
  const raw = str(body.phone, 30).replace(/[\s.\-()/]/g, "");
  // Gli studi lasciano spesso un fisso: va bene anche quello.
  const phone = normalizeItalianMobile(raw) ?? (PHONE.test(raw) ? raw : null);

  if (!isProfessione(body.professione)) return NextResponse.json({ error: "Scegli la tua professione." }, { status: 400 });
  if (name.length < 2) return NextResponse.json({ error: "Scrivi nome e cognome." }, { status: 400 });
  if (!phone) return NextResponse.json({ error: "Il numero di telefono non sembra giusto." }, { status: 400 });
  if (!EMAIL.test(email)) return NextResponse.json({ error: "L'email non sembra giusta." }, { status: 400 });
  if (zona.length < 2) return NextResponse.json({ error: "Scrivi in quali comuni lavori." }, { status: 400 });
  if (body.privacyConsent !== true) return NextResponse.json({ error: "Serve il consenso privacy." }, { status: 400 });

  const saved = await saveLead(
    {
      name,
      phone,
      email,
      zone: zona,
      need: `Professionista: ${body.professione}`,
      survey: { professione: body.professione, studio, zona, note },
      privacy_consent: true,
      marketing_consent: false,
      source_page: FONTE_PRO,
    },
    "professionisti",
  );
  return saved
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Non riusciamo a salvare la richiesta. Riprova tra poco." }, { status: 502 });
}
