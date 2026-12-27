import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { Icon } from "@/components/Icon";
import { houseName, loadCasa } from "@/lib/casa-data";
import { listVisitors } from "@/lib/compratori";

// Tab "Chi l'ha vista": con una casa sola si apre subito la sua pagina, con più case scegli quale.

export const metadata: Metadata = {
  title: "Chi ha visto la tua casa — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function InteressatiPage() {
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="vendi" />;
  if (d.properties.length === 1) redirect(`/area/casa/${d.properties[0].id}/visitatori`);
  const list = await Promise.all(d.properties.map(async (p) => ({ p, v: await listVisitors(p.id) })));

  return (
    <AppShell d={d} tab="interessati">
      <div className="app-hello">
        <h1>Chi ha visto la tua casa</h1>
        <p>Quante volte l&apos;hanno aperta e chi chiede di visitarla.</p>
      </div>
      {list.length ? (
        <ul className="righe">
          {list.map(({ p, v }) => {
            const nuovi = v.visitors.filter((x) => x.v.seller_status === "nuovo").length;
            return (
              <li key={p.id}>
                <Link href={`/area/casa/${p.id}/visitatori`} className="riga">
                  <span className="riga-foto riga-ico">
                    <Icon name="users" size={22} />
                  </span>
                  <span className="riga-testo">
                    <strong>{houseName(p)}</strong>
                    <small>
                      Vista {v.views} {v.views === 1 ? "volta" : "volte"}, {v.visitors.length}{" "}
                      {v.visitors.length === 1 ? "richiesta" : "richieste"}
                      {nuovi > 0 && <b className="riga-nuovi"> · {nuovi} da contattare</b>}
                    </small>
                  </span>
                  <Icon name="chevron" size={18} />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="buy-empty">
          <span className="buy-empty-ico" aria-hidden="true">
            <Icon name="home" size={22} />
          </span>
          <p>
            <strong>Non hai ancora una casa qui.</strong> Quando la aggiungi e pubblichi l&apos;annuncio, trovi chi l&apos;ha vista.{" "}
            <Link href="/consulenza">Aggiungi la tua casa</Link>
          </p>
        </div>
      )}
    </AppShell>
  );
}
