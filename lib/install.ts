"use client";

import { useEffect, useState } from "react";
import { INSTALL_EVENT as CHANGE } from "@/lib/install-script";

// Installare l'app dal browser. Android e computer (Chrome, Edge): il browser offre l'evento beforeinstallprompt.
// iPhone: Apple non lo permette, quindi mostriamo i passaggi. Dentro Instagram o Facebook non si può: va aperto il browser.

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global {
  interface Window {
    __installPrompt?: PromptEvent | null;
  }
}

export type Device = "ios" | "android" | "desktop";
export type InstallState = {
  /** null finché non siamo nel browser */
  device: Device | null;
  /** aperta dall'icona, o appena installata */
  installed: boolean;
  /** il browser può mostrare la sua finestra "Installa" */
  canPrompt: boolean;
  /** browser interno di un social: da qui non si installa */
  inApp: boolean;
};

export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

function read(): InstallState {
  const ua = navigator.userAgent;
  // L'iPad si presenta come un Mac, ma con il touch.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return {
    device: ios ? "ios" : /Android/.test(ua) ? "android" : "desktop",
    installed: isStandalone(),
    canPrompt: Boolean(window.__installPrompt),
    inApp: /FBAN|FBAV|Instagram|LinkedInApp|musical_ly|BytedanceWebview|TikTok|; wv\)/i.test(ua),
  };
}

export function useInstall(): InstallState {
  const [s, setS] = useState<InstallState>({ device: null, installed: false, canPrompt: false, inApp: false });
  useEffect(() => {
    const update = () => setS((old) => ({ ...read(), installed: old.installed || isStandalone() }));
    const done = () => {
      window.__installPrompt = null;
      setS({ ...read(), installed: true });
    };
    update();
    window.addEventListener(CHANGE, update);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener(CHANGE, update);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  return s;
}

// Apre la finestra del browser. L'evento vale una volta sola: dopo, si passa alle istruzioni a mano.
export async function promptInstall(): Promise<"accepted" | "dismissed" | "none"> {
  const e = window.__installPrompt;
  if (!e) return "none";
  window.__installPrompt = null;
  try {
    await e.prompt();
    return (await e.userChoice).outcome;
  } catch {
    return "none";
  } finally {
    window.dispatchEvent(new Event(CHANGE));
  }
}
