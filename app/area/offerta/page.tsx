import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { OfferBox } from "@/components/app/OfferBox";
import { isPremium } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";

// Subito dopo il quiz: cosa è già gratis e cosa aggiunge Premium, con il prezzo anticipato e il bottone.

export const metadata: Metadata = {
  title: "Diventa Premium — Ediligo",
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
    <AppShell d={d} tab="vendi" back={{ href: "/area", label: "Torna ai tuoi immobili" }} title="Diventa Premium" propertyId={p.id}>
      <OfferBox propertyId={p.id} house={houseName(p)} esito={sp.pagamento} next={`/area/casa/${p.id}/sopralluogo?prenotato=1`} skip={{ href: "/area?nuovo=1", label: "Per ora resto con il piano gratuito" }} />
    </AppShell>
  );
}
