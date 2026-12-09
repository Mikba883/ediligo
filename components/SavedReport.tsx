"use client";

import { useEffect, useRef } from "react";
import type { Report } from "@/lib/report-schema";
import { type House, ReportView, printReport } from "./ReportFlow";

// Con ?scarica=1 (il pulsante "Scarica il report" dell'area riservata) si apre subito il salvataggio in PDF.
export function SavedReport({
  report,
  house,
  date,
  download,
}: {
  report: Report;
  house: House;
  date: string;
  download?: boolean;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!download) return;
    const t = window.setTimeout(() => printReport(house.address), 600);
    return () => window.clearTimeout(t);
  }, [download, house.address]);
  return (
    <ReportView
      report={report}
      house={house}
      date={new Date(date)}
      titleRef={titleRef}
    />
  );
}
