import { NextResponse, type NextRequest } from "next/server";
import { applySession } from "@/lib/payments";
import { getSession, SESSION_ID } from "@/lib/stripe";

// Ritorno dalla pagina di Stripe. Non ci fidiamo dell'indirizzo: chiediamo a Stripe se ha incassato davvero.
export async function GET(req: NextRequest) {
  const go = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path } });
  const id = req.nextUrl.searchParams.get("s") ?? "";
  if (!SESSION_ID.test(id)) return go("/area");
  const s = await getSession(id);
  if (!s.data) return go("/area/offerta?pagamento=attesa");
  const { result, payment } = await applySession(s.data);
  const house = payment?.property_id;
  if (!house) return go("/area");
  return go(result === "pagato" ? `/area/casa/${house}/sopralluogo?prenotato=1` : `/area/offerta?c=${house}&pagamento=attesa`);
}
