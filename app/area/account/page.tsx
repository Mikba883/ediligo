import type { Metadata } from "next";
import Link from "next/link";
import { DeletePropertyButton, LogoutButton } from "@/components/AccountLogin";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { BookButton } from "@/components/app/BookButton";
import { Avatar } from "@/components/app/Avatar";
import { PhotoUpload } from "@/components/app/PhotoUpload";
import { InstallRow } from "@/components/InstallApp";
import { Icon } from "@/components/Icon";
import { fmtPhone, isPremium, planLabel } from "@/lib/area";
import { day, houseName, loadCasa } from "@/lib/casa-data";
import { BuyerSignup } from "@/components/BuyerSignup";
import { BuyerDocs } from "@/components/app/BuyerDocs";
import { BUDGET, MUTUO, TEMPI, getBuyer, labelOf } from "@/lib/compratori";
import { ID_DOCS, listIdentita } from "@/lib/identita";
import { euro, unico } from "@/lib/site";
import { payOnline } from "@/lib/stripe";

// Tab "Account": chi sei, i tuoi immobili con il piano, aiuto ed esci.

export const metadata: Metadata = {
  title: "Account — La tua app Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;
  const since = new Date(d.account.created_at).toLocaleDateString("it-IT", {
    timeZone: "Europe/Rome",
    month: "long",
    year: "numeric",
  });
  const [profile, files] = await Promise.all([getBuyer(d.account.id), listIdentita(d.account.id)]);
  const docs = ID_DOCS.map((x) => {
    const f = files.find((y) => y.kind === x.id);
    return { id: x.id, name: x.name, hint: x.hint, required: x.required, at: f?.updated_at ? day(f.updated_at) : null };
  });

  return (
    <AppShell d={d} tab="account">
      <section className="acc-head">
        <span className="acc-photo">
          <Avatar name={d.account.name} className="acc-avatar" />
          <PhotoUpload
            url="/api/foto/profilo"
            max={600}
            className="acc-cam"
            label="Cambia la foto profilo"
          >
            <Icon name="camera" size={16} />
          </PhotoUpload>
        </span>
        <h1>{d.account.name || "Il tuo profilo"}</h1>
        <p>
          {fmtPhone(d.phone)} · con Ediligo da {since}
        </p>
      </section>

      <div className="acc-body">
        <section className="app-section">
          <h2 className="app-h2">I tuoi immobili</h2>
          <ul className="acc-list">
            {d.properties.map((p) => (
              <li key={p.id}>
                <Link href={`/area/casa/${p.id}`}>
                  <span className="acc-ico tone-sopralluogo">
                    <Icon name="home" size={18} />
                  </span>
                  <span>
                    <strong>{houseName(p)}</strong>
                    <small>
                      Piano {planLabel(p)}
                      {isPremium(p) && !p.paid_at
                        ? " · pagamento da completare"
                        : ""}
                    </small>
                  </span>
                </Link>
                {payOnline() && p.package === "base" && !p.paid_at && (
                  <BookButton propertyId={p.id} next="/area/account" online className="btn btn-blue btn-sm">
                    Paga {euro(p.package_price ?? unico.price)}
                  </BookButton>
                )}
                <DeletePropertyButton id={p.id} />
              </li>
            ))}
            {d.properties.length === 0 && (
              <li className="muted">Nessun immobile salvato.</li>
            )}
          </ul>
        </section>

        <section className="app-section" id="profilo">
          <h2 className="app-h2">Cosa cerchi</h2>
          <div className="ui-card acc-card">
            <p className="small muted acc-card-note">Se compri casa: lo vede il proprietario quando chiedi una visita.</p>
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

        <section className="app-section">
          <h2 className="app-h2">Aiuto</h2>
          <ul className="acc-list">
            <InstallRow />
            <li>
              <Link href="/area/extra">
                <span className="acc-ico tone-notaio">
                  <Icon name="tool" size={18} />
                </span>
                <span>
                  <strong>Servizi extra</strong>
                  <small>APE, planimetria, pratiche: su preventivo</small>
                </span>
              </Link>
            </li>
            <li>
              <Link href="/privacy">
                <span className="acc-ico tone-proposta">
                  <Icon name="shield" size={18} />
                </span>
                <span>
                  <strong>Privacy</strong>
                  <small>Come usiamo i tuoi dati</small>
                </span>
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <LogoutButton className="btn btn-soft acc-logout" to="/">
        Esci
      </LogoutButton>
    </AppShell>
  );
}
