"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Caricamento } from "@/components/Caricamento";

// "Prenota": attiva subito Premium sulla casa (il pagamento online arriva dopo: ti contattiamo noi per il saldo)
// e porta al passo del sopralluogo, dove vedi l'architetto assegnato.
export function BookButton({ propertyId, next, className, children }: { propertyId: string; next: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");

  async function book() {
    setState("busy");
    const res = await fetch(`/api/casa/${propertyId}/pacchetto`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pack: "base" }),
    }).catch(() => null);
    if (!res?.ok) return setState("error");
    router.push(next);
    router.refresh();
  }

  return (
    <>
      {state === "busy" && (
        <Caricamento
          title="Prenotiamo la visita"
          lines={["Registriamo la prenotazione…", "Attiviamo il Supporto Completo…", "Apriamo il tuo primo passo…"]}
        />
      )}
      <button type="button" className={className} onClick={book} disabled={state === "busy"}>
        {state === "busy" ? "Prenotazione…" : children}
      </button>
      {state === "error" && (
        <p className="small app-error" role="alert">
          Non siamo riusciti a prenotare. Riprova tra poco o scrivici in chat.
        </p>
      )}
    </>
  );
}
