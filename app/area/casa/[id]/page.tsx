import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { Icon } from "@/components/Icon";
import { isPremium, planLabel } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";
import { codiceOf, comuneOf, houseState, STEPS } from "@/lib/vendita";

// La casa: i 5 passi della vendita, ognuno con il suo stato. Si tocca un passo e si apre.

export const metadata: Metadata = {
  title: "La tua casa — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function CasaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadCasa(id);
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;
  const p = d.active;
  if (!p || p.id !== id) notFound();
  const { states, current } = await houseState(d.account.id, p);
  const done = states.filter((x) => x.done).length;
  const code = codiceOf(p);

  return (
    <AppShell d={d} tab="vendi" back={{ href: "/area", label: "Torna ai tuoi immobili" }} title="La tua casa" propertyId={p.id}>
      <section className="casa-top">
        <span className={`plan-pill ${isPremium(p) ? "is-premium" : "is-free"}`}>
          {isPremium(p) && <Icon name="star" size={11} />}
          {planLabel(p)}
        </span>
        <h1>{houseName(p)}</h1>
        <p>
          <Icon name="pin" size={14} /> {comuneOf(p) ?? "Milano"}
          {code && (
            <>
              {" "}
              · codice <b>{code}</b>
            </>
          )}
        </p>
        <div className="casa-top-prog">
          <span className="casa-top-ring" style={{ ["--p" as string]: `${(done / STEPS.length) * 100}%` }}>
            <b>{done}</b>/5
          </span>
          <span>
            <small>Prossimo passo</small>
            <strong>{STEPS.find((s) => s.id === current.id)!.title}</strong>
          </span>
        </div>
      </section>

      <ol className="steps-list">
        {STEPS.map((s, i) => {
          const st = states[i];
          const now = st.id === current.id && !st.done;
          return (
            <li key={s.id}>
              <Link href={`/area/casa/${p.id}/${s.id}`} className={`step-row${st.done ? " is-done" : ""}${now ? " is-now" : ""}`}>
                <span className="step-row-ico" aria-hidden="true">
                  {st.done ? <Icon name="check" size={20} stroke={3} /> : <Icon name={s.icon} size={20} />}
                </span>
                <span className="step-row-text">
                  <small>Passo {s.n}</small>
                  <strong>{s.title}</strong>
                  <span>{st.status}</span>
                </span>
                {now && <span className="step-row-now">Ora</span>}
                <Icon name="chevron" size={18} />
              </Link>
            </li>
          );
        })}
      </ol>

      <div className="casa-foot">
        <Link href="/area/extra" className="app-link">
          <Icon name="tool" size={16} /> Servizi extra su preventivo
        </Link>
      </div>
    </AppShell>
  );
}
