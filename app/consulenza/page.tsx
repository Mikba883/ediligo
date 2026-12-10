import type { Metadata } from "next";
import { Consulenza } from "@/components/Consulenza";

export const metadata: Metadata = {
  title: "Consulenza gratuita — Ediligo",
  description: "Qualche domanda sulla casa che vuoi vendere, poi ti chiamiamo noi. Gratis, senza impegno.",
};

export default function ConsulenzaPage() {
  return <Consulenza />;
}
