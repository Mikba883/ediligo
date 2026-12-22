import type { MetadataRoute } from "next";

// L'app installabile: icona sulla schermata Home, a tutto schermo, si apre sull'area cliente.
// Icone: npm run build-icone. Questo file, /sw.js, /offline.html e /icone restano aperti anche a sito chiuso (proxy.ts).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/area",
    name: "Ediligo",
    short_name: "Ediligo",
    description: "La vendita della tua casa, passo per passo: documenti, annuncio, visite e proposta.",
    lang: "it",
    start_url: "/area",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icone/icona-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icone/icona-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icone/icona-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
