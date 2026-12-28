import { Ingresso } from "@/components/Ingresso";
import type { Vista } from "@/lib/ingresso";

// Area riservata senza sessione. Senza vista (Accedi dal sito) si chiede prima: vuoi vendere o comprare casa?
// codice: la casa da aprire appena dentro. registra: si parte dalla registrazione.
export function AreaLogin(p: { off: boolean; vista?: Vista; codice?: string | null; registra?: boolean }) {
  return <Ingresso {...p} />;
}
