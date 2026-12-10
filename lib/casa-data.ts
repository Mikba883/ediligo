import { accountsEnabled, getAccount, listProperties, listReports, type Account, type Property, type SavedReport } from "@/lib/accounts";
import { progress, type HouseProgress } from "@/lib/phases";
import { packages, upgradeEuro, type Package } from "@/lib/site";
import { sessionPhone } from "@/lib/session";

export type CasaData = {
  phone: string;
  account: Account;
  properties: Property[];
  reports: SavedReport[];
  active: Property | null;
  prog: HouseProgress | null;
};

// Carica account, case e report della sessione. La casa attiva arriva da ?c=id, altrimenti è la più recente.
export async function loadCasa(activeId?: string): Promise<CasaData | "off" | null> {
  if (!accountsEnabled()) return "off";
  const phone = await sessionPhone();
  if (!phone) return null;
  const account = await getAccount(phone);
  if (!account) return null;
  const [properties, reports] = await Promise.all([listProperties(account.id), listReports(phone)]);
  const active = properties.find((p) => p.id === activeId) ?? properties[0] ?? null;
  return { phone, account, properties, reports, active, prog: active ? progress(active, reports) : null };
}

export const withHouse = (href: string, d: { active: Property | null; properties: Property[] }) =>
  d.active && d.properties.length > 1 && d.active.id !== d.properties[0].id ? `${href}?c=${d.active.id}` : href;

export const houseName = (p: Property) => (p.address ? p.address.split(",").slice(0, 2).join(",") : "Casa senza indirizzo");

export const k = (n: number) => `${Math.round(n / 1000).toLocaleString("it-IT")}`;
export const day = (d: string) => new Date(d).toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" });

export function valueText(p: Property) {
  const low = typeof p.valuation?.low === "number" ? p.valuation.low : null;
  const high = typeof p.valuation?.high === "number" ? p.valuation.high : null;
  return low && high ? `${k(low)}–${k(high)} mila €` : "—";
}

// Il piano della casa (Gratis se non ne ha uno) e il prossimo piano da proporre, con il prezzo da pagare.
export function planOf(p: Property | null): Package {
  return packages.find((x) => x.id === (p?.package ?? "gratis"))!;
}
export function nextPlan(p: Property | null): { plan: Package; price: number; upgrade: boolean } | null {
  if (p?.package === "completo") return null;
  if (p?.package === "base") return { plan: packages.find((x) => x.id === "completo")!, price: upgradeEuro, upgrade: true };
  const plan = packages.find((x) => x.id === "base")!;
  return { plan, price: plan.price, upgrade: false };
}
