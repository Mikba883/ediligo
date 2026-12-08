import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { SavedReport } from "@/components/SavedReport";
import type { House } from "@/components/ReportFlow";
import { getReport } from "@/lib/accounts";
import { sessionPhone } from "@/lib/session";

export const metadata: Metadata = { title: "Il report di casa tua — Ediligo", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SavedReportPage({ params }: { params: Promise<{ id: string }> }) {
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
          <SavedReport report={row.report} house={row.input as unknown as House} date={row.created_at} />
        </div>
      </main>
    </div>
  );
}
