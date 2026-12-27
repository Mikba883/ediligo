import { cookies } from "next/headers";
import type { CasaData } from "@/lib/casa-data";
import { getBuyer } from "@/lib/compratori";
import { VISTA_COOKIE, type Vista } from "@/lib/ingresso";

// In che vista sei: quella scelta l'ultima volta (cookie). Senza cookie si capisce dai dati:
// chi ha una casa vende, chi ha solo il profilo di acquisto compra.
export async function vistaDi(d: CasaData): Promise<Vista> {
  const saved = (await cookies()).get(VISTA_COOKIE)?.value;
  if (saved === "vendi" || saved === "compra") return saved;
  if (d.properties.length) return "vendi";
  return (await getBuyer(d.account.id)) ? "compra" : "vendi";
}
