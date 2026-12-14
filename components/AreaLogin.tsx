import { AccountLogin } from "@/components/AccountLogin";
import { Footer, TopBar } from "@/components/Site";

const TOP = { cta: { href: "/consulenza", label: "Consulenza gratuita", short: "Consulenza" }, account: "/area" };

// Area riservata senza sessione: il login. Qui resta il menu del sito, perché non sei ancora dentro.
export function AreaLogin({ off, signup = "consulenza" }: { off: boolean; signup?: "consulenza" | "compra" }) {
  return (
    <>
      <TopBar {...TOP} />
      <main id="contenuto" className="section wrap casa-page">
        {off ? (
          <>
            <h1>La tua area</h1>
            <p className="sub">Le aree riservate non sono ancora attive. Riprova tra poco.</p>
          </>
        ) : (
          <AccountLogin signup={signup} />
        )}
      </main>
      <Footer />
    </>
  );
}
