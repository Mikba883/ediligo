import { NextResponse } from "next/server";
import { getAccount, getProperty, setPackage, type PackageId } from "@/lib/accounts";
import { startAdvance } from "@/lib/payments";
import { sessionPhone } from "@/lib/session";
import { packages } from "@/lib/site";
import { payMode } from "@/lib/stripe";

// Sblocca un pacchetto sulla casa, a prezzo intero. Con Stripe acceso risponde con la pagina dove pagare e il pacchetto
// si attiva a incasso confermato. Senza Stripe si attiva subito e resta "da saldare" finché non lo incassiamo.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  if (!account) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { pack?: string } | null;
  const pack = body?.pack;
  // C'è un solo piano a pagamento, Premium (pacchetto "base"). L'Assistito ("completo") non si attiva più:
  // resta valido solo per chi l'aveva già.
  if (pack === "completo") return NextResponse.json({ error: "Questo piano non c'è più: passa al Supporto Completo." }, { status: 400 });
  if (pack !== "base") return NextResponse.json({ error: "Pacchetto non valido." }, { status: 400 });

  const property = await getProperty(account.id, (await params).id);
  if (!property) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });
  if (property.package === "completo" || property.paid_at) return NextResponse.json({ ok: true, pack: property.package });

  const mode = payMode();
  if (mode === "bloccato")
    return NextResponse.json({ error: "In questo momento non si può pagare online. Scrivici in chat e ci pensiamo noi." }, { status: 503 });
  if (mode !== "off") {
    const start = await startAdvance(account.id, property, new URL(req.url).origin);
    return start
      ? NextResponse.json({ ok: true, ...start })
      : NextResponse.json({ error: "Non riusciamo ad aprire il pagamento. Riprova tra poco: non ti abbiamo addebitato niente ora." }, { status: 502 });
  }
  if (property.package === pack) return NextResponse.json({ ok: true, pack });

  const price = packages.find((p) => p.id === pack)!.price;
  const ok = await setPackage(account.id, property.id, pack satisfies PackageId, price);
  return ok
    ? NextResponse.json({ ok: true, pack })
    : NextResponse.json({ error: "Non riusciamo ad attivare il piano. Riprova tra poco." }, { status: 502 });
}
