import type { Metadata } from "next";
import { Ingresso } from "@/components/Ingresso";
import { accountsEnabled } from "@/lib/accounts";
import { sessionPhone } from "@/lib/session";

// "Inizia" dal sito. Prima domanda: vuoi vendere o comprare? Da lì cambiano il questionario e l'area che si apre alla fine.

export const metadata: Metadata = {
  title: "Inizia: vuoi vendere o comprare casa? — Ediligo",
  description: "Vendi o compra casa senza agenzia: dicci cosa vuoi fare, poi qualche domanda. Gratis.",
};
export const dynamic = "force-dynamic";

export default async function IniziaPage() {
  return <Ingresso off={!accountsEnabled()} inizia dentro={Boolean(await sessionPhone())} />;
}
