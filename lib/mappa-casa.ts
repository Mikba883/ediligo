import { patchHouse, type Property } from "@/lib/accounts";

// La mappa stilizzata della casa: si vede finché il proprietario non carica una foto.
// Si disegna una volta sola con i dati aperti di OpenStreetMap (indirizzo da Nominatim, strade e palazzi da Overpass)
// e resta in properties.house.mappa come forme già pronte: poi non si chiama più nessuno.
// - casa: 340 m intorno, con palazzi, nomi delle vie e segnaposto. Solo per il proprietario.
// - zona: 1,4 km, senza segnaposto e NON centrata sulla casa. Per chi compra: l'indirizzo non si deve capire.
// Attribuzione obbligatoria dove si vede grande: © OpenStreetMap.

const W = 900;
const H = 600;
const CASA_M = 340;
const ZONA_M = 1400;
const VERSION = 1;
const HOUR = 36e5;
// Server pubblici e gratuiti: se il primo non risponde si prova l'altro. Con tanti immobili serve un servizio a pagamento.
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const UA = { "User-Agent": "house-map/1.0" };

type Pt = { lat: number; lon: number };
type Label = [name: string, x: number, y: number, angle: number];
type Disegno = { verde: string; acqua: string; palazzi: string; casa: string; strade: [width: number, path: string][]; nomi: Label[] };
type Mappa = { v: number; per: string; at: string; ok: boolean; why?: "indirizzo" | "servizio"; casa?: Disegno; zona?: Disegno };

export type Element = {
  type: string;
  tags?: Record<string, string>;
  geometry?: (Pt | null)[];
  members?: { type: string; role: string; geometry?: (Pt | null)[] }[];
};

// ---------- Dove si trova ----------

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

async function findPoint(address: string, city: string): Promise<Pt | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({ q: address, format: "jsonv2", addressdetails: "1", limit: "3", countrycodes: "it", "accept-language": "it" }).toString();
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(`indirizzi ${res.status}`);
  const hits = (await res.json()) as { lat: string; lon: string; address?: Record<string, string> }[];
  // Il comune deve essere quello giusto e la via deve esistere: meglio nessuna mappa che il posto sbagliato.
  const hit = hits.find(({ address: a = {} }) => {
    const place = [a.city, a.town, a.village, a.municipality].some((x) => x && norm(x) === norm(city));
    return place && (a.road || a.pedestrian || a.square);
  });
  return hit ? { lat: Number(hit.lat), lon: Number(hit.lon) } : null;
}

// ---------- Il disegno ----------

const M_LAT = 111_320;
const box = (c: Pt, metres: number) => {
  const dLat = (metres * H) / W / 2 / M_LAT;
  const dLon = metres / 2 / (M_LAT * Math.cos((c.lat * Math.PI) / 180));
  return [c.lat - dLat, c.lon - dLon, c.lat + dLat, c.lon + dLon].map((n) => n.toFixed(5)).join(",");
};

// Per la zona il centro si sposta su una griglia di circa 450 m: case vicine hanno la stessa mappa.
const zoneCentre = (c: Pt): Pt => ({ lat: Math.round(c.lat / 0.004) * 0.004, lon: Math.round(c.lon / 0.0056) * 0.0056 });

const ROADS: Record<string, number> = {
  motorway: 20, trunk: 18, primary: 16, secondary: 14, tertiary: 12,
  unclassified: 9, residential: 9, living_street: 8, pedestrian: 8,
};
const roadClass = (t: Record<string, string>) => (t.highway ?? "").replace(/_link$/, "");

async function fetchElements(at: Pt): Promise<Element[]> {
  const near = box(at, CASA_M * 1.1);
  const wide = box(zoneCentre(at), ZONA_M);
  const query = `[out:json][timeout:12];(way[building](${near});relation[building](${near});way[highway~"^(${Object.keys(ROADS).join("|")})(_link)?$"](${wide});way[leisure~"^(park|garden|pitch)$"](${wide});relation[leisure=park](${wide});way[landuse~"^(grass|forest|recreation_ground|cemetery)$"](${wide});way[natural~"^(water|wood)$"](${wide});way[waterway~"^(river|canal)$"](${wide}););out geom;`;
  let last: unknown;
  for (const url of OVERPASS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(13_000),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`mappa ${res.status}`);
      const data = (await res.json()) as { elements?: Element[]; remark?: string };
      // "remark" = il server si è fermato a metà: la mappa avrebbe dei buchi.
      if (data.remark || !data.elements?.length) throw new Error("mappa incompleta");
      return data.elements;
    } catch (err) {
      last = err;
    }
  }
  throw last;
}

const closed = (g: Pt[]) => g.length > 3 && g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon;

function inside(p: Pt, ring: Pt[]) {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (a.lat > p.lat !== b.lat > p.lat && p.lon < ((b.lon - a.lon) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lon) yes = !yes;
  }
  return yes;
}

export function draw(elements: Element[], centre: Pt, metres: number, house: Pt | null): Disegno {
  const k = W / metres;
  const kx = M_LAT * Math.cos((centre.lat * Math.PI) / 180) * k;
  const ky = M_LAT * k;
  const xy = (p: Pt): [number, number] => [Math.round(W / 2 + (p.lon - centre.lon) * kx), Math.round(H / 2 - (p.lat - centre.lat) * ky)];
  const inFrame = (pts: [number, number][]) => {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    return Math.max(...xs) > 0 && Math.min(...xs) < W && Math.max(...ys) > 0 && Math.min(...ys) < H;
  };
  const line = (pts: [number, number][], end = "") =>
    pts.length > 1 && inFrame(pts)
      ? `M${pts.filter((p, i) => !i || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]).map((p) => p.join(" ")).join("L")}${end}`
      : "";
  const clean = (g?: (Pt | null)[]) => (g ?? []).filter((p): p is Pt => p !== null);

  const out: Disegno = { verde: "", acqua: "", palazzi: "", casa: "", strade: [], nomi: [] };
  const roads = new Map<number, string>();
  // Per ogni via il tratto dritto più lungo: lì va scritto il nome.
  const best = new Map<string, { len: number; label: Label; w: number }>();

  for (const el of elements) {
    const t = el.tags ?? {};
    const rings = el.type === "relation" ? (el.members ?? []).map((m) => clean(m.geometry)).filter(closed) : [clean(el.geometry)];
    const width = ROADS[roadClass(t)];
    if (width && el.type === "way") {
      const pts = rings[0].map(xy);
      const w = Math.round(house ? width * 2.1 : width * 0.8);
      const d = line(pts);
      if (!d) continue;
      roads.set(w, (roads.get(w) ?? "") + d);
      // In zona solo i nomi delle vie grandi.
      if (t.name && (house || width >= 12))
        for (let i = 1; i < pts.length; i++) {
          const [[x1, y1], [x2, y2]] = [pts[i - 1], pts[i]];
          const len = Math.hypot(x2 - x1, y2 - y1);
          const [x, y] = [Math.round((x1 + x2) / 2), Math.round((y1 + y2) / 2)];
          if (len < 60 || len <= (best.get(t.name)?.len ?? 0) || x < 110 || x > W - 110 || y < 60 || y > H - 60) continue;
          let a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
          if (a > 90) a -= 180;
          if (a <= -90) a += 180;
          best.set(t.name, { len, w, label: [t.name, x, y, Math.round(a)] });
        }
      continue;
    }
    if (t.building) {
      if (!house) continue;
      const d = rings.map((r) => line(r.map(xy), "Z")).join("");
      if (rings[0] && !out.casa && inside(house, rings[0])) out.casa = d;
      else out.palazzi += d;
    } else if (t.waterway) {
      const d = line(rings[0].map(xy));
      if (d) out.acqua += d;
    } else {
      // Le aiuole piccolissime non si vedono: appesantiscono e basta.
      const big = (pts: [number, number][]) => Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])) > 14;
      const d = rings
        .filter(closed)
        .map((r) => r.map(xy))
        .filter(big)
        .map((pts) => line(pts, "Z"))
        .join("");
      if (t.natural === "water") out.acqua += d;
      else out.verde += d;
    }
  }

  out.strade = [...roads].sort((a, b) => a[0] - b[0]);
  // I nomi non si toccano tra loro e non finiscono sotto il segnaposto.
  for (const { label } of [...best.values()].sort((a, b) => b.w - a.w || b.len - a.len)) {
    const [, x, y] = label;
    const free = out.nomi.every((n) => Math.hypot(n[1] - x, n[2] - y) > (house ? 120 : 150));
    if (free && !(house && Math.abs(x - W / 2) < 90 && y > H / 2 - 150 && y < H / 2 + 40)) out.nomi.push(label);
    if (out.nomi.length >= 7) break;
  }
  return out;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// mini = quadratino delle liste: più vicino e senza scritte.
function svg(d: Disegno, opt: { pin: boolean; mini: boolean }): string {
  const view = opt.mini ? (opt.pin ? "325 145 250 250" : "200 50 500 500") : `0 0 ${W} ${H}`;
  const strokes = (color: string, extra: number) =>
    d.strade.map(([w, p]) => `<path d="${p}" stroke="${color}" stroke-width="${w + extra}"/>`).join("");
  const names = opt.mini
    ? ""
    : d.nomi
        .map(([n, x, y, a]) => `<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})" dy=".35em">${esc(n)}</text>`)
        .join("");
  const pin = opt.pin
    ? `<ellipse cx="450" cy="302" rx="22" ry="7" fill="#00231d" opacity=".25"/><path d="M450 300C424 266 402 246 402 214a48 48 0 1 1 96 0c0 32-22 52-48 86z" fill="#00493e" stroke="#fff" stroke-width="6"/><path d="M426 214l24-21 24 21v21h-48z" fill="#00e985"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="${opt.mini ? 250 : W}" height="${opt.mini ? 250 : H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#eef3f0"/><path d="${d.verde}" fill="#c9efd8" fill-rule="evenodd"/><path d="${d.acqua}" fill="#bfe0f5" stroke="#bfe0f5" stroke-width="6"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${strokes("#dbe4df", 4)}${strokes("#fff", 0)}</g><path d="${d.palazzi}" fill="#d5dfda" stroke="#c4d1cb" stroke-width="1.5" fill-rule="evenodd"/><path d="${d.casa}" fill="#00e985" stroke="#00493e" stroke-width="3" fill-rule="evenodd"/><g font-family="system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif" font-size="23" font-weight="600" text-anchor="middle" fill="#4b625b" stroke="#fff" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${names}</g>${pin}</svg>`;
}

// Senza mappa: un isolato inventato, uguale per tutti, senza nomi né segnaposto.
const VUOTO: Disegno = {
  verde: "M560 330L760 330L760 480L560 480Z",
  acqua: "",
  palazzi:
    "M130 110L320 110L320 240L130 240ZM400 110L500 110L500 240L400 240ZM580 110L770 110L770 240L580 240ZM130 330L230 330L230 480L130 480ZM290 330L480 330L480 480L290 480Z",
  casa: "",
  strade: [[26, "M-20 285L920 285M-20 60L920 60M-20 530L920 530M75 -20L75 620M360 -20L360 285M540 -20L540 620M825 -20L825 620"]],
  nomi: [],
};

// ---------- Leggere o creare la mappa ----------

const saved = (p: Property) => {
  const m = p.house?.mappa as Mappa | undefined;
  return m && m.v === VERSION && m.per === p.address ? m : null;
};

// Cambia quando la mappa cambia: serve a rinfrescare la cache del browser.
export const mappaVersion = (p: Property) => (saved(p)?.ok ? saved(p)!.at : "0");

// Mappa non riuscita: si vede l'isolato inventato, che non viene da OpenStreetMap.
export const mappaMissing = (p: Property) => saved(p)?.ok === false;

const running = new Map<string, Promise<Mappa | null>>();

export async function ensureMappa(p: Property, accountId: string): Promise<Mappa | null> {
  const old = saved(p);
  if (old?.ok) return old;
  // Non riuscita da poco: niente nuove chiamate (un'ora se il servizio era giù, un mese se l'indirizzo non si trova).
  if (old && Date.now() - Date.parse(old.at) < (old.why === "indirizzo" ? 720 : 1) * HOUR) return old;
  const now = running.get(p.id);
  if (now) return now;
  const job = create(p, accountId).finally(() => running.delete(p.id));
  running.set(p.id, job);
  return job;
}

async function create(p: Property, accountId: string): Promise<Mappa | null> {
  if (!p.address) return null;
  const base = { v: VERSION, per: p.address, at: new Date().toISOString() };
  const city = typeof p.house?.city === "string" && p.house.city.trim() ? p.house.city : (p.address.split(",").pop() ?? "").trim();
  let mappa: Mappa;
  try {
    const at = await findPoint(p.address, city);
    if (!at) mappa = { ...base, ok: false, why: "indirizzo" };
    else {
      const elements = await fetchElements(at);
      mappa = { ...base, ok: true, casa: draw(elements, at, CASA_M, at), zona: draw(elements, zoneCentre(at), ZONA_M, null) };
    }
  } catch (err) {
    console.error("Mappa della casa non creata:", err instanceof Error ? err.message : err);
    mappa = { ...base, ok: false, why: "servizio" };
  }
  await patchHouse(accountId, p.id, { mappa });
  return mappa;
}

export async function mappaResponse(p: Property, accountId: string, kind: "casa" | "zona", mini: boolean): Promise<Response> {
  const m = await ensureMappa(p, accountId);
  const d = m?.ok ? m[kind] : null;
  return new Response(svg(d ?? VUOTO, { pin: Boolean(d) && kind === "casa", mini }), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": d ? "private, max-age=86400" : "private, no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
