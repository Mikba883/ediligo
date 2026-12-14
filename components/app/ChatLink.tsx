"use client";

import type { ReactNode } from "react";
import { openChat } from "@/components/ChatWidget";

// Apre la chat di supporto, con un messaggio già scritto se serve.
export function ChatLink({ text, className, children }: { text?: string; className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => openChat(text)}>
      {children}
    </button>
  );
}
