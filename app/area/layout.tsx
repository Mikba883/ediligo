import type { Viewport } from "next";
import type { ReactNode } from "react";

// viewport-fit=cover: nell'app installata i tab in basso tengono conto della barra dell'iPhone (env(safe-area-inset-*)).
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function AreaLayout({ children }: { children: ReactNode }) {
  return children;
}
