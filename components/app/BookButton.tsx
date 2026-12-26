"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { attivaPiano, useRitorno } from "@/components/app/attiva";
import { Caricamento } from "@/components/Caricamento";

// "Prenota": con il pagamento online (online) porta a Stripe, che poi riporta al sopralluogo.
// Senza, attiva subito Premium sulla casa e porta al sopralluogo: per il saldo ti contattiamo noi.
export function BookButton({
  propertyId,
  next,
  online,
  className,
  children,
}: {
  propertyId: string;
  next: string;
  online: boolean;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy">("idle");
  const [error, setError] = useState("");
  useRitorno(() => setState("idle"));

  async function book() {
    setState("busy");
    setError("");
    const r = await attivaPiano(propertyId);
    if (r.stato === "via") return;
    if (r.stato === "errore") {
      setError(r.testo);
      return setState("idle");
    }
    router.push(next);
    router.refresh();
  }

  return (
    <>
      {state === "busy" && (
        <Caricamento
          title={online ? "Apriamo il pagamento" : "Prenotiamo la visita"}
          lines={
            online
              ? ["Ti portiamo sulla pagina sicura di Stripe…"]
              : ["Registriamo la prenotazione…", "Attiviamo il Supporto Completo…", "Apriamo il tuo primo passo…"]
          }
        />
      )}
      <button type="button" className={className} onClick={book} disabled={state === "busy"}>
        {state === "busy" ? (online ? "Un attimo…" : "Prenotazione…") : children}
      </button>
      {error && (
        <p className="small app-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
