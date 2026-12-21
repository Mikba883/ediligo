import type { Metadata } from "next";
import { LeadForm } from "@/components/LeadForm";
import { Logo } from "@/components/Logo";
import { Skyline } from "@/components/Skyline";

// La pagina che si vede al posto del sito finché non apriamo (vedi proxy.ts).
export const metadata: Metadata = {
  title: "Ediligo — Stiamo arrivando a Milano",
  description: "Vendi casa da privato a Milano, senza agenzia e senza stress. Stiamo per aprire: lascia un contatto e ti avvisiamo.",
  alternates: { canonical: "/" },
};

export default function InArrivoPage() {
  return (
    <main className="soon" id="contenuto">
      <div className="wrap soon-grid">
        <div className="soon-text">
          <Logo light />
          <p className="soon-tag">Stiamo per aprire a Milano</p>
          <h1>Vendi casa da privato. Senza stress.</h1>
          <p className="sub">
            Documenti controllati, annuncio fatto bene e professionisti veri al tuo fianco. Senza agenzia. Stiamo finendo
            di preparare tutto.
          </p>
        </div>
        <section className="soon-card" aria-labelledby="soon-title">
          <h2 id="soon-title">Ti avvisiamo quando apriamo</h2>
          <LeadForm
            need="Avvisami all'apertura"
            sourcePage="in-arrivo"
            submitLabel="Avvisami"
            sentMessage="Fatto. Ti scriviamo appena apriamo."
          />
        </section>
      </div>
      <div className="soon-sky">
        <Skyline />
      </div>
    </main>
  );
}
