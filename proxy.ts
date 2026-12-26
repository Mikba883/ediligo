import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, readAdminValue } from "@/lib/admin";

// Sito in arrivo: finché non apriamo, sul sito pubblico si vede solo la pagina /in-arrivo.
// Per aprire: SITO_APERTO=1 su Vercel (Production) e un nuovo deploy. SITO_APERTO=0 lo chiude ovunque (per provarlo).
// Restano aperti in sviluppo, sugli indirizzi *.vercel.app (ediligo.vercel.app e le anteprime: è il sito di prova,
// fuori da Google) e per chi è entrato da /admin/accesso.
const isTest = (req: NextRequest) => /\.vercel\.app(:\d+)?$/i.test(req.headers.get("host") ?? "");

function closed(req: NextRequest): boolean {
  if (process.env.SITO_APERTO === "1") return false;
  if (process.env.SITO_APERTO === "0") return true;
  return process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview" && !isTest(req);
}

// Quello che serve anche a sito chiuso: l'admin e gli avvisi di Stripe (firmati).
const OPEN = ["/admin", "/api/admin", "/api/pagamenti/webhook"];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!closed(req)) {
    const res = NextResponse.next();
    if (isTest(req)) res.headers.set("X-Robots-Tag", "noindex");
    return res;
  }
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
