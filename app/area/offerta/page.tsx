import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { OfferBox } from "@/components/app/OfferBox";
import { isPremium } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";

// Subito dopo il quiz: l'offerta per prenotare la visita dell'architetto, con i servizi, il prezzo e il bottone.

export const metadata: Metadata = {
  title: "Prenota la visita dell'architetto — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function OffertaPage({ searchParams }: { searchParams: Promise<{ c?: string; pagamento?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa(sp.c);
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="vendi" />;
  const p = d.active;
  if (!p) redirect("/area");
  if (isPremium(p)) redirect(`/area/casa/${p.id}/sopralluogo`);

  return (
    <AppShell d={d} tab="vendi" back={{ href: "/area", label: "Torna ai tuoi immobili" }} title="Prenota la visita" propertyId={p.id}>
      <OfferBox propertyId={p.id} house={houseName(p)} esito={sp.pagamento} next={`/area/casa/${p.id}/sopralluogo?prenotato=1`} skip={{ href: "/area?nuovo=1", label: "Non ora, vai alla mia app" }} />
    </AppShell>
  );
}
