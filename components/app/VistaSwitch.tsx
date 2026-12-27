"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Icon } from "@/components/Icon";
import { VISTA_HOME, saveVista, type Vista } from "@/lib/ingresso";

// Account: passa da "Vendo casa" a "Compro casa". Cambia il menu e si apre la prima pagina di quella vista.
const VISTE: { id: Vista; icon: string; label: string; text: string }[] = [
  { id: "vendi", icon: "home", label: "Vendo casa", text: "Immobili, visite, valutazione" },
  { id: "compra", icon: "search", label: "Compro casa", text: "Codici, case viste, proposte" },
];

export function VistaSwitch({ vista }: { vista: Vista }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <div className="vista-switch" role="group" aria-label="Cosa vuoi fare" aria-busy={busy}>
      {VISTE.map((v) => (
        <button
          key={v.id}
          type="button"
          aria-pressed={vista === v.id}
          disabled={busy}
          onClick={() => {
            if (v.id === vista) return;
            saveVista(v.id);
            start(() => router.push(VISTA_HOME[v.id]));
          }}
        >
          <Icon name={v.icon} size={22} />
          <strong>{v.label}</strong>
          <small>{v.text}</small>
        </button>
      ))}
    </div>
  );
}
