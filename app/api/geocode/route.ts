import { NextResponse } from "next/server";
import { omiZoneAt } from "@/lib/zone-confini";
import { DEFAULT_CITY, cities } from "@/lib/valuation";

// Ricerca di un indirizzo in un comune capoluogo (Milano di default) con OpenStreetMap (Nominatim).
// Regole d'uso di Nominatim: al massimo 1 richiesta al secondo, niente autocompletamento,
// User-Agent identificativo, attribuzione "© OpenStreetMap". Per la produzione va sostituito
// con un servizio a pagamento (Google, Mapbox) o con un'istanza propria.

type Hit = {
  label: string;
  street: string;
  houseNumber: string | null;
  quarter: string | null;
  postcode: string | null;
  lat: number;
  lng: number;
  omiZone: string | null; // zona OMI ufficiale che contiene l'indirizzo
  city: string;
};

const cache = new Map<string, Hit | null>();
let lastCall = 0;

// Rettangolo che contiene il Comune di Milano
const VIEWBOX = "9.04,45.54,9.28,45.38";

// Confronto dei nomi di città senza accenti, apostrofi e maiuscole ("Forlì" = "forli", "Bolzano - Bozen" ~ "Bolzano").
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
const sameCity = (osm: string | undefined, city: string) => {
  if (!osm) return false;
  const a = norm(osm);
  const b = norm(city);
  return a === b || a.startsWith(b) || b.startsWith(a);
};

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const q = params.get("q")?.trim() ?? "";
  const cityParam = params.get("city")?.trim() || DEFAULT_CITY;
  const city = cities.find((c) => c.name === cityParam)?.name;
  if (!city) return NextResponse.json({ error: "Per ora Ediligo copre i comuni capoluogo di provincia." }, { status: 400 });
  const isMilano = city === DEFAULT_CITY;
  if (q.length < 4 || q.length > 160) {
    return NextResponse.json({ error: "Scrivi via e numero civico." }, { status: 400 });
  }
  const key = `${city}|${q.toLowerCase()}`;
  if (cache.has(key)) return respond(cache.get(key)!, city);

  // Prima ricerca libera; se non trova, ricerca per via (strutturata), poi senza civico.
  const street = q.replace(new RegExp(`,?\\s*${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i"), "");
  const variants: Record<string, string>[] = [
    { q: `${street}, ${city}` },
    { street, city },
    { street: street.replace(/\b\d+\w?\b/g, "").trim(), city },
    { q: `${street.replace(/montenapoleone/i, "Monte Napoleone").replace(/\b\d+\w?\b/g, "").trim()}, ${city}` },
  ];

  let data: Array<{ lat: string; lon: string; address?: Record<string, string> }> = [];
  for (const v of variants) {
    const wait = lastCall + 1100 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.search = new URLSearchParams({
      ...v,
      format: "jsonv2",
      addressdetails: "1",
      limit: "3",
      countrycodes: "it",
      ...(isMilano ? { viewbox: VIEWBOX, bounded: "1" } : {}),
      "accept-language": "it",
    }).toString();
    let res: Response;
    try {
      res = await fetch(url, { headers: { "User-Agent": "Ediligo-prototipo/0.1 (valutazione immobili)" } });
    } catch {
      return NextResponse.json({ error: "Servizio indirizzi non raggiungibile. Riprova tra poco." }, { status: 502 });
    }
    if (!res.ok) {
      return NextResponse.json({ error: "Servizio indirizzi non disponibile. Riprova tra poco." }, { status: 502 });
    }
    const found = (await res.json()) as typeof data;
    data = found.filter((d) => {
      const a = d.address ?? {};
      return (sameCity(a.city, city) || sameCity(a.town, city) || sameCity(a.village, city)) && (a.road || a.pedestrian || a.square);
    });
    if (data.length) break;
  }

  const first = data[0];
  const a = first?.address ?? {};
  const road = a.road ?? a.pedestrian ?? a.square;
  // Se l'utente ha scritto un civico ma la ricerca è caduta sulla via, teniamo il civico scritto.
  const typedNumber = q.match(/\b(\d+\w?)\b/)?.[1] ?? null;

  const hit: Hit | null =
    first && road
      ? {
          label:
            [road, a.house_number ?? typedNumber].filter(Boolean).join(", ") + `, ${a.postcode ? a.postcode + " " : ""}${city}`,
          street: road,
          houseNumber: a.house_number ?? typedNumber,
          quarter: a.quarter ?? a.neighbourhood ?? a.suburb ?? null,
          postcode: a.postcode ?? null,
          lat: Number(first.lat),
          lng: Number(first.lon),
          // Confini delle zone OMI: per ora solo Milano. Nelle altre città la zona la sceglie chi valuta.
          omiZone: isMilano ? omiZoneAt(Number(first.lat), Number(first.lon)) : null,
          city,
        }
      : null;

  cache.set(key, hit);
  return respond(hit, city);
}

function respond(hit: Hit | null, city: string) {
  if (!hit) {
    return NextResponse.json({ error: `Non troviamo questo indirizzo nel Comune di ${city}. Controlla via, civico e città.` }, { status: 404 });
  }
  return NextResponse.json(hit);
}
