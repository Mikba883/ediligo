import { getAccount, getProperty } from "@/lib/accounts";
import { mappaResponse } from "@/lib/mappa-casa";
import { sessionPhone } from "@/lib/session";

// La mappa della casa con il segnaposto, solo per il proprietario. La prima volta si disegna (qualche secondo).
export const maxDuration = 45;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  const p = account ? await getProperty(account.id, (await params).id) : null;
  if (!account || !p) return new Response(null, { status: 404 });
  return mappaResponse(p, account.id, "casa", new URL(req.url).searchParams.has("mini"));
}
