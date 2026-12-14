import type { Metadata } from "next";
import Link from "next/link";
import { DeletePropertyButton, LogoutButton } from "@/components/AccountLogin";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { Avatar } from "@/components/app/Avatar";
import { ChatLink } from "@/components/app/ChatLink";
import { PhotoUpload } from "@/components/app/PhotoUpload";
import { Icon } from "@/components/Icon";
import { fmtPhone, isPremium, planLabel } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";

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
                <DeletePropertyButton id={p.id} />
              </li>
            ))}
            {d.properties.length === 0 && (
              <li className="muted">Nessun immobile salvato.</li>
            )}
          </ul>
        </section>

        <section className="app-section">
          <h2 className="app-h2">Aiuto</h2>
          <ul className="acc-list">
            <li>
              <ChatLink className="acc-row-btn">
                <span className="acc-ico tone-annuncio">
                  <Icon name="chat" size={18} />
                </span>
                <span>
                  <strong>Scrivici in chat</strong>
                  <small>
                    Ti risponde subito l&apos;assistente, e una persona quando
                    serve
                  </small>
                </span>
              </ChatLink>
            </li>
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
