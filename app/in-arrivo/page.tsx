import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { MappaMilano } from "@/components/MappaMilano";

// La pagina che si vede al posto del sito finché non apriamo (vedi proxy.ts).
export const metadata: Metadata = {
  title: "Ediligo — Stiamo arrivando a Milano",
  description: "Vendi casa da privato a Milano, senza agenzia e senza stress. Stiamo per aprire.",
  alternates: { canonical: "/" },
};

export default function InArrivoPage() {
  return (
    <main className="soon" id="contenuto">
      <div className="wrap soon-text">
        <Logo light />
        <p className="soon-tag">Stiamo per aprire a Milano</p>
        <h1>Vendi casa da privato. Senza stress.</h1>
        <p className="sub">
          Documenti controllati, annuncio fatto bene e professionisti veri al tuo fianco. Senza agenzia.
        </p>
      </div>
      <div className="soon-map">
        <MappaMilano />
      </div>
    </main>
  );
}
