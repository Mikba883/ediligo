import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { SavedReport } from "@/components/SavedReport";
import type { House } from "@/components/ReportFlow";
import { getReport } from "@/lib/accounts";
import { sessionPhone } from "@/lib/session";

export const metadata: Metadata = {
  title: "Il report di casa tua — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function SavedReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ scarica?: string }>;
}) {
  const phone = await sessionPhone();
  if (!phone) redirect("/casa");
  const row = await getReport(phone, (await params).id);
  if (!row || row.status !== "done" || !row.report) redirect("/casa");
  return (
    <div className="flow">
      <div className="flow-top">
        <Link href="/" aria-label="Ediligo, torna alla home" className="logo">
          <Logo />
        </Link>
        <Link href="/casa" className="btn btn-soft">
          ← La mia casa
        </Link>
      </div>
      <main className="flow-body" id="contenuto">
        <div className="q report-doc">
          {!row.report.pagella && (
            <div className="welcome old-report">
              <div>
                <strong>Questo report è della versione precedente.</strong>
                <p className="small">
                  Rifallo gratis per avere la pagella della casa, i tre scenari
                  di prezzo, il quartiere, quanto ti resta in tasca, la bozza
                  dell&apos;annuncio e i documenti da preparare.
                </p>
              </div>
              <Link
                href={
                  row.property_id ? `/report?casa=${row.property_id}` : "/casa"
                }
                className="btn btn-blue"
              >
                Rifai il report
              </Link>
            </div>
          )}
          <SavedReport
            report={row.report}
            house={row.input as unknown as House}
            date={row.created_at}
            download={
              (await searchParams).scarica === "1" &&
              Boolean(row.report.pagella)
            }
          />
        </div>
      </main>
    </div>
  );
}
