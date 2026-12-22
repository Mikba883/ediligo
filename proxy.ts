import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, readAdminValue } from "@/lib/admin";

// Sito in arrivo: finché non apriamo, sul sito pubblico si vede solo la pagina /in-arrivo.
// Per aprire: SITO_APERTO=1 su Vercel (Production) e un nuovo deploy. SITO_APERTO=0 lo chiude ovunque (per provarlo).
// Restano aperti in sviluppo e nelle anteprime di Vercel, e per chi è entrato da /admin/accesso.
function closed(): boolean {
  if (process.env.SITO_APERTO === "1") return false;
  if (process.env.SITO_APERTO === "0") return true;
  return process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview";
}

// Quello che serve anche a sito chiuso: solo l'admin.
const OPEN = ["/admin", "/api/admin"];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!closed()) return NextResponse.next();
  if (OPEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();
  if (readAdminValue(req.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Il sito non è ancora aperto." }, { status: 503 });
  }
  if (pathname === "/") return NextResponse.rewrite(new URL("/in-arrivo", req.url));
  // Temporaneo (307): i link tornano a funzionare appena apriamo.
  return NextResponse.redirect(new URL("/", req.url));
}

// Fuori: file di Next, immagini, icone e i file dell'app installabile (manifest, service worker, pagina offline).
export const config = {
  matcher: ["/((?!_next/|immagini/|mappa/|icon\\.svg|apple-icon\\.png|favicon\\.ico|icone/|manifest\\.webmanifest|sw\\.js|offline\\.html).*)"],
};
