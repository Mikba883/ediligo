import { getAccount, getProperty } from "@/lib/accounts";
import { getVisit } from "@/lib/compratori";
import { fotoResponse, profiloPath } from "@/lib/foto";
import { sessionPhone } from "@/lib/session";

// La foto profilo di chi ha chiesto di vedere la tua casa (solo per il proprietario, solo dopo la richiesta).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; viewId: string }> }) {
  const { id, viewId } = await params;
  const phone = await sessionPhone();
  const me = phone ? await getAccount(phone) : null;
  const p = me ? await getProperty(me.id, id) : null;
  const v = p ? await getVisit(p.id, viewId) : null;
  return v ? fotoResponse(profiloPath(v.buyer_id)) : new Response(null, { status: 404 });
}
