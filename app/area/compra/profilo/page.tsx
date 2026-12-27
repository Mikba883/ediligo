import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { BuyerSignup } from "@/components/BuyerSignup";
import { Icon } from "@/components/Icon";
import { loadCasa } from "@/lib/casa-data";
import { BUDGET, MUTUO, TEMPI, getBuyer, labelOf } from "@/lib/compratori";

// Il profilo di chi compra (budget, mutuo, tempi, zona): si apre da Account e quando si chiede la prima visita.

export const metadata: Metadata = {
  title: "Profilo per le visite — La tua app Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function ProfiloPage() {
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="compra" />;
  const profile = await getBuyer(d.account.id);

  return (
    <AppShell d={d} tab="account" vista="compra" back={{ href: "/area/account", label: "Torna all'account" }}>
      <div className="app-hello">
        <h1>Profilo per le visite</h1>
        <p>Il proprietario lo vede solo quando gli chiedi una visita.</p>
      </div>
      <div className="acc-body">
        <section className="app-section" id="profilo">
          <h2 className="app-h2">Budget, mutuo e tempi</h2>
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
      </div>
    </AppShell>
  );
}
