// Piccoli ricordi del browser per l'ingresso nell'app. Il cellulare resta solo per questa visita (sessionStorage),
// per non riscriverlo passando dal login alla registrazione e viceversa.
const KNOWN = "ediligo_gia_entrato";
const PHONE = "ediligo_cellulare";

const safe = <T,>(f: () => T, fallback: T): T => {
  try {
    return f();
  } catch {
    return fallback; // navigazione privata o memoria bloccata
  }
};

/** Su questo dispositivo qualcuno è già entrato (o il numero risulta registrato): la prossima volta si parte dal login. */
export const markKnown = () => safe(() => localStorage.setItem(KNOWN, "1"), undefined);
export const isKnown = () => safe(() => localStorage.getItem(KNOWN) === "1", false);

export const savePhone = (phone: string) => safe(() => sessionStorage.setItem(PHONE, phone), undefined);
export const savedPhone = () => safe(() => sessionStorage.getItem(PHONE) ?? "", "");

// La vista dell'app: chi vende e chi compra hanno due menu diversi. Il ricordo sta in un cookie, così lo legge anche il server.
export type Vista = "vendi" | "compra";
export const VISTA_COOKIE = "ediligo_vista";
export const VISTA_HOME: Record<Vista, string> = { vendi: "/area?vista=vendi", compra: "/area/compra" };
export const saveVista = (v: Vista) =>
  safe(() => {
    document.cookie = `${VISTA_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax`;
  }, undefined);
