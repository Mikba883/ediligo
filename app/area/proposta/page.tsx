import type { Metadata } from "next";
import Link from "next/link";
import { AreaLogin } from "@/components/AreaLogin";
import { AreaShell } from "@/components/AreaShell";
import { Icon } from "@/components/Icon";
import { PremiumButton } from "@/components/PremiumModal";
import { ProposalBuilder } from "@/components/ProposalBuilder";
import { isPremium, missingRequired, present } from "@/lib/area";
import { loadCasa, withHouse } from "@/lib/casa-data";
import { DOC_KINDS, listDocs, type DocFacts } from "@/lib/documents";
import type { DraftFacts } from "@/lib/proposta";

// Area riservata, sezione 2: Proposta e compromesso.
// Si sblocca quando ci sono i documenti obbligatori: prima carichi, poi la bozza si precompila con i dati letti.

export const metadata: Metadata = {
  title: "Proposta e compromesso — La tua area Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function PropostaPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa(sp.c);
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;

  const p = d.active;
  const premium = isPremium(p);
  const docs = p && premium ? await listDocs(d.account.id, p.id) : [];
  const missing = missingRequired(docs);
  const by = new Map(docs.map((x) => [x.kind, x]));
  const facts = <K extends keyof DocFacts>(k: K) => (by.get(k)?.check?.fatti as DocFacts[K] | undefined) ?? null;

  const draftFacts: DraftFacts = {
    address: p?.address ?? null,
    seller: d.account.name,
    visura: facts("visura"),
    provenienza: facts("provenienza"),
    ape: facts("ape"),
    ipotecaria: facts("ipotecaria"),
    pratiche: facts("pratiche"),
  };
  const v = draftFacts.visura;
  const known = [
    { label: "Indirizzo", value: p?.address ?? "—" },
    { label: "Categoria catastale", value: v?.categoria ? `${v.categoria}${v.classe ? `, classe ${v.classe}` : ""}` : "—" },
    { label: "Superficie", value: v?.superficie_mq ? `${v.superficie_mq} m²` : "—" },
    { label: "Rendita", value: v?.rendita_euro ? `${v.rendita_euro.toLocaleString("it-IT")} €` : "—" },
    { label: "Provenienza", value: draftFacts.provenienza?.tipo ?? "—" },
    { label: "APE", value: draftFacts.ape?.classe ? `classe ${draftFacts.ape.classe}` : "—" },
    {
      label: "Ipoteche",
      value:
        draftFacts.ipotecaria?.ipoteche_attive === undefined || draftFacts.ipotecaria?.ipoteche_attive === null
          ? "—"
          : draftFacts.ipotecaria.ipoteche_attive === 0
            ? "nessuna"
            : `${draftFacts.ipotecaria.ipoteche_attive} da cancellare`,
    },
  ];

  const ready = Boolean(p && premium && missing.length === 0);
  const docsHref = withHouse("/area", d);

  return (
    <AreaShell d={d} section="proposta">
      <div className="area-title">
        <h1>Proposta e compromesso</h1>
        <p className="sub">Prima carichi i documenti obbligatori, poi la bozza si scrive da sola con i dati già letti.</p>
      </div>

      {ready ? (
        <ProposalBuilder facts={draftFacts} known={known} />
      ) : (
        <section className="phase-box prop-locked">
          <span className="prop-lock-ico" aria-hidden="true">
            <Icon name="lock" size={26} />
          </span>
          <h2>{premium ? "Mancano dei documenti obbligatori" : "Si sblocca con Premium e i documenti"}</h2>
          <p className="muted">
            Per scrivere proposta e compromesso servono i dati della casa: li leggiamo dai documenti, così non devi ricopiarli e
            non ci sono errori.
          </p>
          <ul className="prop-checklist">
            {DOC_KINDS.filter((k) => k.required).map((k) => {
              const ok = present(by.get(k.id)?.status);
              return (
                <li key={k.id} className={ok ? "is-ok" : ""}>
                  <span aria-hidden="true">{ok ? <Icon name="check" size={14} stroke={3} /> : null}</span>
                  {k.name}
                  <small>{ok ? "caricato" : "da caricare"}</small>
                </li>
              );
            })}
          </ul>
          {premium ? (
            <Link href={docsHref} className="btn btn-blue">
              Carica i documenti <Icon name="arrow" size={16} />
            </Link>
          ) : (
            <PremiumButton className="btn btn-blue" reason="Proposta e compromesso sono compresi in Premium">
              Passa a Premium <Icon name="arrow" size={16} />
            </PremiumButton>
          )}
        </section>
      )}
    </AreaShell>
  );
}
