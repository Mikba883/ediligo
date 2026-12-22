export const INSTALL_EVENT = "ediligo:install";

// In linea nell'HTML (app/layout.tsx): l'evento può arrivare prima che React sia pronto. Vedi lib/install.ts.
export const INSTALL_SCRIPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installPrompt=e;dispatchEvent(new Event("${INSTALL_EVENT}"))});`;
