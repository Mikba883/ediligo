import type { Metadata } from "next";
import Link from "next/link";
import { DeletePropertyButton, LogoutButton } from "@/components/AccountLogin";
import { CasaGate } from "@/components/CasaGate";
import { CasaShell } from "@/components/CasaShell";
import { day, houseName, loadCasa, valueText } from "@/lib/casa-data";

export const metadata: Metadata = { title: "Profilo — Ediligo", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ProfiloPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const d = await loadCasa((await searchParams).c);
  if (d === "off" || !d) return <CasaGate off={d === "off"} />;
  const masked = `${d.phone.slice(0, 6)} ••• •• ${d.phone.slice(-2)}`;
  const orphan = d.reports.filter((r) => r.status === "done" && r.report && !d.properties.some((p) => p.id === r.property_id));

  return (
    <CasaShell d={d} section="profilo">
      <div className="casa-hello">
        <h1>Profilo</h1>
        <p className="sub">Il tuo numero è il tuo account: niente password, ti mandiamo un codice quando serve.</p>
      </div>

      <section className="phase-box">
        <dl className="profile-facts">
          <div>
            <dt>Nome</dt>
            <dd>{d.account.name || "—"}</dd>
          </div>
          <div>
            <dt>Cellulare</dt>
            <dd>{masked}</dd>
          </div>
          <div>
            <dt>Cliente dal</dt>
            <dd>{day(d.account.created_at)}</dd>
          </div>
        </dl>
      </section>

      <section className="phase-box" aria-labelledby="houses-title">
        <div className="box-head">
          <h2 id="houses-title">Le tue case</h2>
          <Link href="/valuta" className="btn btn-soft">
            + Aggiungi
          </Link>
        </div>
        {d.properties.length === 0 ? (
          <p className="muted">Nessuna casa salvata.</p>
        ) : (
          <ul className="house-rows">
            {d.properties.map((p) => (
              <li key={p.id}>
                <Link href={`/casa?c=${p.id}`}>
                  <strong>{houseName(p)}</strong>
                  <small>
                    {valueText(p)} · salvata il {day(p.created_at)}
                  </small>
                </Link>
                <DeletePropertyButton id={p.id} />
              </li>
            ))}
          </ul>
        )}
        {orphan.length > 0 && (
          <>
            <h3>Altri report</h3>
            <ul className="house-rows">
              {orphan.map((r) => (
                <li key={r.id}>
                  <Link href={`/casa/report/${r.id}`}>
                    <strong>{typeof r.input?.address === "string" ? r.input.address : "Report"}</strong>
                    <small>{day(r.created_at)}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="phase-box">
        <p className="small muted">
          Resti collegato su questo dispositivo per 60 giorni. Le foto che carichi per il report non vengono salvate.{" "}
          <Link href="/privacy">Informativa privacy</Link>
        </p>
        <LogoutButton />
      </section>
    </CasaShell>
  );
}
