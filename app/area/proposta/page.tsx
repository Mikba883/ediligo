import { redirect } from "next/navigation";
import { AreaLogin } from "@/components/AreaLogin";
import { loadCasa } from "@/lib/casa-data";

// Vecchio indirizzo: la proposta ora è il passo 4 della casa.
export const dynamic = "force-dynamic";

export default async function PropostaRedirect({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const d = await loadCasa((await searchParams).c);
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="vendi" />;
  redirect(d.active ? `/area/casa/${d.active.id}/proposta` : "/area");
}
