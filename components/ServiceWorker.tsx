"use client";

import { useEffect } from "react";

// Registra /sw.js (la pagina "Non c'è internet"). Solo in produzione, per non disturbare lo sviluppo.
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
