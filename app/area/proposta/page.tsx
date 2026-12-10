import type { Metadata } from "next";
import Link from "next/link";
import { AreaLogin } from "@/components/AreaLogin";
import { AreaShell } from "@/components/AreaShell";
import { Icon } from "@/components/Icon";
import { PremiumButton } from "@/components/PremiumModal";
import { IdDocsPanel, type IdSlot } from "@/components/IdDocsPanel";
import { ProposalBuilder } from "@/components/ProposalBuilder";
import { isPremium, missingRequired, present } from "@/lib/area";
import { loadCasa, withHouse } from "@/lib/casa-data";
import { DOC_KINDS, ID_KINDS, listDocs, listIdDocs, type DocFacts, type IdKindId } from "@/lib/documents";
import { conformityIssues, fullName, ownersOf, type DraftFacts } from "@/lib/proposta";
import type { Answers } from "@/lib/consulenza";
import { semaforo } from "@/lib/semaforo";
import { cityOfZone } from "@/lib/valuation";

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
  const [docs, ids] = p && premium ? await Promise.all([listDocs(d.account.id, p.id), listIdDocs(d.account.id, p.id)]) : [[], []];
  const idBy = new Map(ids.map((x) => [x.kind, x]));
  const person = (k: IdKindId) => {
    const c = idBy.get(k)?.check;
    return c?.leggibile && c.documento_identita && fullName(c.persona) ? c.persona : null;
  };
  const missing = missingRequired(docs);
  const by = new Map(docs.map((x) => [x.kind, x]));
  const facts = <K extends keyof DocFacts>(k: K) => (by.get(k)?.check?.fatti as DocFacts[K] | undefined) ?? null;

  const house = (p?.house ?? {}) as Record<string, unknown>;
  const city =
    (typeof house.zoneId === "string" ? cityOfZone(house.zoneId) : null) ||
    (typeof house.city === "string" && house.city.trim() ? house.city.trim() : null) ||
    facts("visura")?.comune ||
    null;
  const draftFacts: DraftFacts = {
    address: p?.address ?? null,
    city,
    seller: d.account.name,
    sellers: [person("id_venditore"), person("id_venditore_2")].filter((x) => x !== null),
    buyerId: person("id_compratore"),
    planimetria: facts("planimetria"),
    visura: facts("visura"),
    provenienza: facts("provenienza"),
    ape: facts("ape"),
    ipotecaria: facts("ipotecaria"),
    pratiche: facts("pratiche"),
  };
  const v = draftFacts.visura;
  const known = [
    { label: "Indirizzo", value: p?.address ?? "—" },
    {
      label: "Dati catastali",
      value: v?.foglio || v?.particella ? `foglio ${v.foglio ?? "—"}, particella ${v.particella ?? "—"}, sub. ${v.subalterno ?? "—"}` : "— (ricarica la visura)",
    },
    { label: "Comune", value: city ?? "—" },
    { label: "Proprietari", value: String(ownersOf(draftFacts)) },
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
  // Il semaforo entra nella bozza: con problemi aperti la bozza non dichiara la conformità e li riporta.
  const light = semaforo(docs, { survey: (house.survey ?? null) as Answers | null });
  const warnings = light.items.filter((i) => i.light !== "verde");
  const owners = ownersOf(draftFacts);
  const issues = conformityIssues(draftFacts);
  const docsHref = withHouse("/area", d);
  // L'altro proprietario compare solo se i documenti dicono che sono più di uno (o se l'ha già caricato).
  const slots: IdSlot[] = ID_KINDS.filter((k) => k.id !== "id_venditore_2" || owners > 1 || idBy.has(k.id)).map((k) => {
    const x = idBy.get(k.id);
    return {
      kind: k.id,
      name: k.name,
      hint: k.hint,
      doc: x
        ? {
            id: x.id,
            filename: x.filename,
            status: x.status,
            who: x.check?.persona ? fullName(x.check.persona) || null : null,
            problems: [...(x.check && !x.check.documento_identita ? ["non sembra un documento d'identità"] : []), ...(x.check?.problemi ?? [])],
          }
        : null,
    };
  });

  return (
    <AreaShell d={d} section="proposta">
      <div className="area-title">
        <h1>Proposta e compromesso</h1>
        <p className="sub">Prima carichi i documenti obbligatori, poi la bozza si scrive da sola con i dati già letti.</p>
      </div>

      {ready ? (
        <>
          {(warnings.length > 0 || owners > 1) && (
            <section className={`prop-warn is-${light.light === "rosso" ? "rosso" : "giallo"}`}>
              <h2>
                <Icon name="alert" size={18} />{" "}
                {light.light === "rosso" ? "Il semaforo è rosso: prima di firmare, risolvi questi punti" : "Prima di firmare, tieni presente"}
              </h2>
              <ul>
                {owners > 1 && (
                  <li>
                    I documenti indicano {owners} proprietari: devono firmare tutti. Carica qui sotto il documento dell&apos;altro proprietario,
                    o scrivi a mano i suoi dati nella bozza.
                  </li>
                )}
                {issues.length > 0 && <li>La bozza non dichiara la casa conforme: riporta le difformità e l&apos;impegno a sistemarle prima del rogito.</li>}
                {warnings.map((w) => (
                  <li key={w.text}>
                    {w.text}
                    {w.who && <small> · se ne occupa: {w.who}</small>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {p && <IdDocsPanel propertyId={p.id} slots={slots} />}
          <ProposalBuilder facts={draftFacts} known={known} />
        </>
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
