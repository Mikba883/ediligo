"use client";

import { useRef } from "react";
import type { Report } from "@/lib/report-schema";
import { type House, ReportView } from "./ReportFlow";

export function SavedReport({ report, house, date }: { report: Report; house: House; date: string }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  return <ReportView report={report} house={house} date={new Date(date)} titleRef={titleRef} />;
}
