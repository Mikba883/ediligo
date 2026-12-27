import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AreaLogin } from "@/components/AreaLogin";
import { accountsEnabled } from "@/lib/accounts";
import { normCodice } from "@/lib/compratori";
import { sessionPhone } from "@/lib/session";

// Chi scrive il codice di una casa senza essere dentro arriva qui: solo la registrazione, poi si apre quella casa.

export const metadata: Metadata = { title: "Registrati per vedere la casa — Ediligo", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function RegistratiPage({ searchParams }: { searchParams: Promise<{ codice?: string }> }) {
  const codice = normCodice((await searchParams).codice);
  if (!codice) redirect("/compra-casa");
  if (await sessionPhone()) redirect(`/area/compra?codice=${codice}`);
  return <AreaLogin off={!accountsEnabled()} vista="compra" codice={codice} registra />;
}
