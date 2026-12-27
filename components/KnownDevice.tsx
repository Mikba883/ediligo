"use client";

import { useEffect } from "react";
import { markKnown, saveVista, type Vista } from "@/lib/ingresso";

// Dentro l'app: ricorda che da questo dispositivo si è già entrati (a sessione scaduta si apre subito il login)
// e in che vista sei, così Account e la prossima apertura mostrano il menu giusto.
export function KnownDevice({ vista }: { vista: Vista }) {
  useEffect(() => {
    markKnown();
    saveVista(vista);
  }, [vista]);
  return null;
}
