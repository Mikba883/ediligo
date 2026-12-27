import { Ingresso } from "@/components/Ingresso";
import type { Vista } from "@/lib/ingresso";

// Area riservata senza sessione. Senza vista (Accedi dal sito) si chiede prima: vuoi vendere o comprare casa?
export function AreaLogin({ off, vista }: { off: boolean; vista?: Vista }) {
  return <Ingresso off={off} vista={vista} />;
}
