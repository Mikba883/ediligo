import type { Property } from "@/lib/accounts";
import { mappaVersion } from "@/lib/mappa-casa";
import { annuncioOf, comuneOf } from "@/lib/vendita";

// Come chi compra vede una casa in vendita: il titolo dell'annuncio (o "Casa a …") e la foto del venditore.
export const listingTitle = (p: Property) => annuncioOf(p)?.titolo || `Casa a ${comuneOf(p) ?? "Milano"}`;

export function listingPhoto(p: Property): string | null {
  const v = typeof p.house?.foto === "string" ? p.house.foto : null;
  return v ? `/api/compra/${p.id}/foto?v=${encodeURIComponent(v)}` : null;
}

// Senza foto: la mappa della zona, senza il punto esatto.
export const listingMap = (p: Property, mini = false) =>
  `/api/compra/${p.id}/mappa?v=${encodeURIComponent(mappaVersion(p))}${mini ? "&mini" : ""}`;
