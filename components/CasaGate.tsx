import { AccountLogin } from "@/components/AccountLogin";
import { Footer, TopBar } from "@/components/Site";

// Chi non è collegato vede l'accesso con il cellulare.
export function CasaGate({ off }: { off: boolean }) {
  return (
    <>
      <TopBar account="/casa" cta={{ href: "/valuta", label: "Valuta casa gratis", short: "Valuta" }} />
      <main id="contenuto" className="section wrap casa-page">
        {off ? (
          <>
            <h1>La mia casa</h1>
            <p className="sub">Gli account non sono ancora attivi. Riprova tra poco.</p>
          </>
        ) : (
          <AccountLogin />
        )}
      </main>
      <Footer />
    </>
  );
}
