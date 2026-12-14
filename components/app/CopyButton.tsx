"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";

// Copia il testo così com'è (righe vuote tra i paragrafi comprese), pronto da incollare sui portali.
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function CopyButton({ text, label = "Copia", className = "copy-btn" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        }
      }}
    >
      <Icon name={done ? "check" : "copy"} size={16} stroke={done ? 3 : 2} />
      <span aria-live="polite">{done ? "Copiato" : label}</span>
    </button>
  );
}
