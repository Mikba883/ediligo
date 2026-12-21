import { NextResponse } from "next/server";
import { getAccount, getProperty, setPackage, type PackageId } from "@/lib/accounts";
import { sessionPhone } from "@/lib/session";
import { packages } from "@/lib/site";

// Sblocca un pacchetto sulla casa, a prezzo intero. Il pagamento online (Stripe) non c'è ancora:
// il pacchetto si attiva subito e resta "da saldare" finché non lo incassiamo.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  if (!account) return NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { pack?: string } | null;
  const pack = body?.pack;
  // C'è un solo piano a pagamento, Premium (pacchetto "base"). L'Assistito ("completo") non si attiva più:
  // resta valido solo per chi l'aveva già.
  if (pack === "completo") return NextResponse.json({ error: "Questo piano non c'è più: passa alla Vendita Completa." }, { status: 400 });
  if (pack !== "base") return NextResponse.json({ error: "Pacchetto non valido." }, { status: 400 });

  const property = await getProperty(account.id, (await params).id);
  if (!property) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });
  if (property.package === pack || property.package === "completo") return NextResponse.json({ ok: true, pack: property.package });

  const price = packages.find((p) => p.id === pack)!.price;
  const ok = await setPackage(account.id, property.id, pack satisfies PackageId, price);
  return ok
    ? NextResponse.json({ ok: true, pack })
    : NextResponse.json({ error: "Non riusciamo ad attivare il piano. Riprova tra poco." }, { status: 502 });
}
