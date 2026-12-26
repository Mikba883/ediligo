import type { Metadata } from "next";
import Image from "next/image";
import { ProForm } from "@/components/ProForm";
import { Footer, TopBar } from "@/components/Site";

export const metadata: Metadata = {
  title: "Professionisti: entra nel team — Ediligo",
  description: "Geometri, architetti, certificatori APE e avvocati a Milano e provincia: lascia i tuoi contatti per lavorare con Ediligo.",
};

const PUNTI = [
  { title: "Clienti che hanno bisogno di te", text: "Ti chiamiamo quando una casa in vendita richiede la tua firma o la tua verifica." },
  { title: "Documenti già raccolti", text: "Ricevi la pratica con le carte in ordine, senza rincorrere nessuno." },
  { title: "Il lavoro resta tuo", text: "Il preventivo lo prepari tu. Il cliente lo vede e decide prima di iniziare." },
];

export default function ProfessionistiPage() {
  return (
    <>
      <TopBar />
      <main id="contenuto" className="section section-tight">
        <div className="wrap pro-page">
          <div>
            <h1>Entra nel team Ediligo</h1>
            <p className="sub">
              Aiutiamo chi vende casa da privato a Milano e provincia. Cerchiamo geometri, architetti, ingegneri, certificatori
              APE e avvocati.
            </p>
            <ul className="pro-points">
              {PUNTI.map((p) => (
                <li key={p.title}>
                  <strong>{p.title}</strong>
                  <p>{p.text}</p>
                </li>
              ))}
            </ul>
            <div className="pro-page-photo">
              <Image src="/immagini/team/team-02-architetta-cantiere.jpg" alt="Architetta in un cantiere" fill sizes="(max-width: 960px) 100vw, 560px" />
            </div>
          </div>
          <ProForm />
        </div>
      </main>
      <Footer />
    </>
  );
}
