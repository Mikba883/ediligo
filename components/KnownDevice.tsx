"use client";

import { useEffect } from "react";
import { markKnown } from "@/lib/ingresso";

// Dentro l'app: ricorda che da questo dispositivo si è già entrati, così a sessione scaduta si apre subito il login.
export function KnownDevice() {
  useEffect(() => {
    markKnown();
  }, []);
  return null;
}
