import { Ingresso } from "@/components/Ingresso";

// Area riservata senza sessione: hai già un account o ne crei uno? Vedi components/Ingresso.tsx.
export function AreaLogin({ off, signup }: { off: boolean; signup?: "compra" }) {
  return <Ingresso off={off} buyer={signup === "compra"} />;
}
