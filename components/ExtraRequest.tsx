"use client";

import { openChat } from "@/components/ChatWidget";

// "Richiedi": apre la chat con il messaggio già scritto, così il preventivo parte da lì.
export function ExtraRequest({ name }: { name: string }) {
  return (
    <button type="button" className="btn btn-soft btn-sm" onClick={() => openChat(`Ciao, vorrei un preventivo per: ${name}.`)}>
      Richiedi
    </button>
  );
}
