import Link from "next/link";
import type { ReactNode } from "react";
import { AdminLogout } from "@/components/admin/AdminLogin";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { fmtPhone } from "@/lib/area";

// Area admin: barra scura a sinistra (Lead, Clienti Premium, Esci), contenuto largo a destra.
export type AdminSection = "lead" | "clienti";

const NAV: { id: AdminSection; href: string; icon: string; label: string }[] = [
  { id: "lead", href: "/admin/lead", icon: "users", label: "Lead" },
  { id: "clienti", href: "/admin/clienti", icon: "star", label: "Clienti Premium" },
];

export function AdminShell({ section, phone, children }: { section: AdminSection; phone: string; children: ReactNode }) {
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link href="/admin/lead" className="adm-logo" aria-label="Ediligo admin">
          <Logo light />
          <span className="adm-badge">Admin</span>
        </Link>
        <nav className="adm-nav" aria-label="Sezioni admin">
          {NAV.map((n) => (
            <Link key={n.id} href={n.href} className="adm-link" aria-current={section === n.id ? "page" : undefined}>
              <Icon name={n.icon} size={18} /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="adm-foot">
          <span>{fmtPhone(phone)}</span>
          <AdminLogout />
        </div>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
