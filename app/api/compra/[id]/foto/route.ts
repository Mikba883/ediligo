import { getAccount } from "@/lib/accounts";
import { getListing } from "@/lib/compratori";
import { casaPath, fotoResponse } from "@/lib/foto";
import { sessionPhone } from "@/lib/session";

// La foto di una casa in vendita, per chi compra ed è dentro l'app.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const phone = await sessionPhone();
  if (!phone || !(await getAccount(phone))) return new Response(null, { status: 401 });
  const p = await getListing((await params).id);
  return p ? fotoResponse(casaPath(p.account_id, p.id)) : new Response(null, { status: 404 });
}
