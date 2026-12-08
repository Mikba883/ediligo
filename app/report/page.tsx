import type { Metadata } from "next";
import { ReportFlow } from "@/components/ReportFlow";

export const metadata: Metadata = {
  title: "Il report di casa tua — Ediligo",
  description: "Report di valutazione con l'AI: foto, annunci simili in zona, prezzo consigliato e tempi di vendita.",
  robots: { index: false },
};

export default function ReportPage() {
  return <ReportFlow />;
}
