import { getAccount } from "@/lib/accounts";
import { getListing } from "@/lib/compratori";
import { mappaResponse } from "@/lib/mappa-casa";
import { sessionPhone } from "@/lib/session";

// La zona di una casa in vendita, per chi compra: niente segnaposto e centro spostato, l'indirizzo resta riservato.
export const maxDuration = 45;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const phone = await sessionPhone();
  if (!phone || !(await getAccount(phone))) return new Response(null, { status: 401 });
  const p = await getListing((await params).id);
  if (!p) return new Response(null, { status: 404 });
  return mappaResponse(p, p.account_id, "zona", new URL(req.url).searchParams.has("mini"));
}
