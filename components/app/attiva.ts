"use client";

import { useEffect } from "react";

// Attiva il Supporto Completo. Con il pagamento online acceso si va sulla pagina di Stripe ("via"),
// altrimenti il piano si attiva subito ("ok"). Se non riesce torna il messaggio da mostrare.
export async function attivaPiano(propertyId: string, pack = "base"): Promise<{ stato: "via" | "ok" } | { stato: "errore"; testo: string }> {
  const res = await fetch(`/api/casa/${propertyId}/pacchetto`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pack }),
  }).catch(() => null);
  const data = (await res?.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!res?.ok) return { stato: "errore", testo: data?.error ?? "Qualcosa non ha funzionato. Riprova tra poco o scrivici in chat." };
  if (!data?.url) return { stato: "ok" };
  window.location.assign(data.url);
  return { stato: "via" };
}

// Chi torna indietro da Stripe con il tasto del telefono ritrova la pagina com'era: il bottone va sbloccato.
export function useRitorno(reset: () => void) {
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && reset();
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  });
}
