import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { ServiceWorker } from "@/components/ServiceWorker";
import { INSTALL_SCRIPT } from "@/lib/install-script";
import "./globals.css";
import "./stile.css";

// Un carattere solo, per titoli e testi (docs/direzione-b.md).
const sans = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ediligo — Vendi casa da privato, senza stress",
  description:
    "Valutazione, documenti, annuncio, foto e visite in un'app con l'AI e professionisti veri. Vendi casa a Milano senza agenzia: la provvigione resta a te.",
  appleWebApp: { capable: true, title: "Ediligo", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={sans.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: INSTALL_SCRIPT }} />
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
