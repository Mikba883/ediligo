import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { BuyerSignup } from "@/components/BuyerSignup";
import { BuyerDocs } from "@/components/app/BuyerDocs";
import { Icon } from "@/components/Icon";
import { loadCasa } from "@/lib/casa-data";
import { BUDGET, MUTUO, TEMPI, getBuyer, labelOf } from "@/lib/compratori";
import { docsPersonali } from "@/lib/doc-personali";

// Tab "Cosa cerchi" di chi compra: budget, mutuo, tempi e zona, più i documenti per la proposta.

export const metadata: Metadata = {
  title: "Cosa cerchi — La tua app Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function ProfiloPage() {
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="compra" />;
  const [profile, docs] = await Promise.all([getBuyer(d.account.id), docsPersonali(d.account.id)]);

  return (
    <AppShell d={d} tab="profilo">
      <div className="app-hello">
        <h1>Cosa cerchi</h1>
        <p>Il proprietario lo vede solo quando gli chiedi una visita.</p>
      </div>
      <div className="acc-body">
        <section className="app-section" id="profilo">
          <h2 className="app-h2">Il tuo profilo</h2>
          <div className="ui-card acc-card">
            {profile ? (
              <>
                <dl className="buy-profile-facts">
                  <div>
                    <dt>Budget</dt>
                    <dd>{labelOf(BUDGET, profile.budget) ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Mutuo</dt>
                    <dd>{labelOf(MUTUO, profile.mutuo) ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Quando</dt>
                    <dd>{labelOf(TEMPI, profile.tempi) ?? "—"}</dd>
                  </div>
                  {profile.zona && (
                    <div>
                      <dt>Zona</dt>
                      <dd>{profile.zona}</dd>
                    </div>
                  )}
                </dl>
                <details className="buy-edit">
                  <summary>
                    <Icon name="sign" size={15} /> Modifica
                  </summary>
                  <BuyerSignup mode="profile" initial={profile} />
                </details>
              </>
            ) : (
              <BuyerSignup mode="profile" />
            )}
          </div>
        </section>

        <section className="app-section" id="documenti">
          <h2 className="app-h2">I tuoi documenti</h2>
          <div className="ui-card acc-card">
            <p className="small muted acc-card-note">
              Per la proposta d&apos;acquisto e il notaio. Li vedi solo tu: li condividi tu, quando serve.
            </p>
            <BuyerDocs docs={docs} />
          </div>
        </section>
      </div>
    </AppShell>
  );
}
