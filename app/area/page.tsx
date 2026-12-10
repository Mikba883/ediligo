import type { Metadata } from "next";
import Link from "next/link";
import { AreaLogin } from "@/components/AreaLogin";
import { AreaShell } from "@/components/AreaShell";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { Icon } from "@/components/Icon";
import { isPremium } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";
import { primoControllo, type Answers } from "@/lib/consulenza";
import { DOC_KINDS, listDocs } from "@/lib/documents";

// Area riservata (home B), sezione 1: Documenti.
// Elenco dei documenti (obbligatori e facoltativi, con la "i" che spiega cosa sono), semaforo e caricamento.
// Free: vede tutto ma per caricare deve passare a Premium. L'area completa della home A resta in /casa.

export const metadata: Metadata = {
  title: "Documenti — La tua area Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const dot = { verde: "🟢", giallo: "🟡", rosso: "🔴" } as const;

export default async function AreaPage({ searchParams }: { searchParams: Promise<{ c?: string; nuovo?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa(sp.c);
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;

  const p = d.active;
  const premium = isPremium(p);
  const docs = p && premium ? await listDocs(d.account.id, p.id) : [];
  const survey = (p?.house?.survey ?? null) as Answers | null;
  const first = premium || !survey ? [] : primoControllo(survey);

  return (
    <AreaShell d={d} section="documenti">
      {sp.nuovo && (
        <div className="area-welcome" role="status">
          <Icon name="check" size={20} stroke={3} />
          <p>
            <strong>Benvenuto{d.account.name ? `, ${d.account.name.split(" ")[0]}` : ""}!</strong> Ti richiameremo nel giro di 48
            ore. Intanto qui vedi i documenti che servono per vendere.
          </p>
        </div>
      )}

      <div className="area-title">
        <h1>Documenti</h1>
        <p className="sub">
          {p ? houseName(p) : "Nessuna casa salvata"} · tutto quello che serve per vendere, controllato dall&apos;AI.
        </p>
      </div>

      {!p ? (
        <section className="phase-box">
          <p>Non hai ancora una casa salvata.</p>
          <Link href="/consulenza" className="btn btn-blue">
            Chiedi la consulenza gratuita
          </Link>
        </section>
      ) : (
        <>
          <DocumentsPanel propertyId={p.id} kinds={DOC_KINDS} initial={docs} unlocked={premium} survey={survey} />

          {first.length > 0 && (
            <section className="phase-box area-first">
              <h2>Primo controllo, da quello che ci hai detto</h2>
              <ul className="semaforo-items">
                {first.map((x) => (
                  <li key={x.text}>
                    <span aria-hidden="true">{dot[x.light]}</span>
                    <span>
                      {x.text}
                      {x.who && <small> · {x.who}</small>}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="small muted">È solo un primo sguardo: la conferma arriva dai documenti.</p>
            </section>
          )}
        </>
      )}
    </AreaShell>
  );
}
