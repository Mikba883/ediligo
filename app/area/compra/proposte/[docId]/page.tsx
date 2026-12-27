import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { FirmaUpload } from "@/components/app/FirmaUpload";
import { PropPaper } from "@/components/PropPaper";
import { day, loadCasa } from "@/lib/casa-data";
import { NOMI, ricevuta } from "@/lib/proposte";
import { euro, quotaAcquirente } from "@/lib/site";

// Una proposta (o un preliminare) ricevuta: si legge, si stampa, si firma a mano e si rimanda la copia firmata.

export const metadata: Metadata = {
  title: "Da firmare — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function PropostaRicevuta({ params }: { params: Promise<{ docId: string }> }) {
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="compra" />;
  const x = await ricevuta(d.account.id, (await params).docId);
  if (!x) notFound();
  const da = x.c.seller ?? "chi vende";

  return (
    <AppShell d={d} tab="proposte" back={{ href: "/area/compra/proposte", label: "Torna alle proposte" }}>
      <div className="prop">
        <div className="app-hello prop-actions-intro">
          <h1>{NOMI[x.kind]}</h1>
          <p>
            {x.c.address ? `${x.c.address}. ` : ""}Da {da}, {day(x.sent_at)}.
          </p>
        </div>
        <section className="ui-card firma-card">
          {x.firmata_at ? (
            <p>
              <strong>Hai mandato la copia firmata il {day(x.firmata_at)}.</strong> Ora tocca a {da}: dopo la sua firma fatti dare
              la copia con tutte le firme.
            </p>
          ) : (
            <>
              <h2 className="app-h2">Come si firma</h2>
              <ol>
                {x.kind === "proposta" && x.c.draft.signs && (
                  <li>
                    <strong>Attenzione:</strong> se {da} accetta, la proposta è già un contratto che vi impegna entrambi.
                  </li>
                )}
                <li>Leggi tutto con calma e fallo controllare al tuo notaio. Se qualcosa non torna, parlane con {da} prima di firmare.</li>
                <li>Stampa, completa a penna gli spazi vuoti e firma.</li>
                <li>Carica qui la copia firmata, in un solo file: un PDF, o una foto se è una pagina.</li>
              </ol>
            </>
          )}
          <FirmaUpload id={x.id} firmata={x.firmata_at} />
          {(x.kind === "preliminare" || x.c.draft.signs) && (
            <p className="small muted">
              {x.kind === "preliminare" ? "Con la firma del preliminare" : "Se la proposta è accettata"} paghi {euro(quotaAcquirente)} fissi a Ediligo, e nessuna provvigione.
            </p>
          )}
          {!x.firmata_at && (
            <p className="small muted">
              Prepara anche <Link href="/area/account#documenti">i tuoi documenti</Link>: servono al notaio.
            </p>
          )}
        </section>
        <PropPaper draft={x.c.draft} kind={x.kind} city={x.c.city} stamp="Da far controllare al notaio prima della firma" />
      </div>
    </AppShell>
  );
}
