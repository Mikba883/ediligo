// Disegna la mappa di Milano e della Città metropolitana per la home: public/mappa/milano.svg
// e data/mappa-milano.json (dimensioni e posizioni delle etichette, in percentuale).
//
// Fonti (in data/geo-raw/):
// - comuni-citta-metropolitana-milano.geojson: confini ISTAT dei 133 comuni, da openpolis/geojson-italy (CC BY 4.0)
// - strade-principali-milano.geojson: autostrade e tangenziali da Natural Earth 10m roads (pubblico dominio)
// - ../zone-milano-confini.json: le 42 zone OMI del Comune di Milano (CC BY 4.0)
//
// Uso: node scripts/build-mappa.mjs
import { readFileSync, writeFileSync } from "node:fs";

const comuni = JSON.parse(readFileSync("data/geo-raw/comuni-citta-metropolitana-milano.geojson", "utf8"));
const strade = JSON.parse(readFileSync("data/geo-raw/strade-principali-milano.geojson", "utf8"));
const zone = JSON.parse(readFileSync("data/zone-milano-confini.json", "utf8"));

const rings = (g) => (g.type === "Polygon" ? g.coordinates : g.coordinates.flat());
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
for (const f of comuni.features)
  for (const r of rings(f.geometry))
    for (const [x, y] of r) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }

const PAD = 0.03;
minX -= PAD; maxX += PAD; minY -= PAD; maxY += PAD;
const k = Math.cos(((minY + maxY) / 2) * (Math.PI / 180));
const W = 1000;
const scale = W / ((maxX - minX) * k);
const H = Math.round((maxY - minY) * scale);
const P = ([lon, lat]) => [(lon - minX) * k * scale, (maxY - lat) * scale];

// Percorso SVG con i punti troppo vicini tolti (la mappa resta leggera).
function path(points, close, min = 0.9) {
  const out = [];
  let last = null;
  points.forEach((pt, i) => {
    const [x, y] = P(pt);
    if (last && i < points.length - 1 && Math.hypot(x - last[0], y - last[1]) < min) return;
    out.push(`${out.length ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
    last = [x, y];
  });
  return out.join("") + (close ? "Z" : "");
}

const milano = comuni.features.find((f) => f.properties.name === "Milano");
const altri = comuni.features.filter((f) => f !== milano);
const dComuni = altri.map((f) => rings(f.geometry).map((r) => path(r, true)).join("")).join("");
const dMilano = rings(milano.geometry).map((r) => path(r, true, 0.5)).join("");
const dZone = zone.zones.map((z) => z.polys.flat().map((r) => path(r, true, 0.5)).join("")).join("");
const dStrade = strade.features
  .flatMap((f) => f.geometry.coordinates)
  .map((l) => path(l, false, 1.5))
  .join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
<filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<clipPath id="area"><path d="${dComuni}${dMilano}"/></clipPath>
<radialGradient id="city" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#0f5a47"/><stop offset="1" stop-color="#0b3f34"/></radialGradient>
</defs>
<path d="${dComuni}" fill="#0b3a31" stroke="#00e784" stroke-opacity="0.5" stroke-width="1" stroke-linejoin="round" filter="url(#soft)"/>
<path d="${dMilano}" fill="url(#city)"/>
<path d="${dZone}" fill="none" stroke="#00e784" stroke-opacity="0.55" stroke-width="0.8" stroke-linejoin="round" filter="url(#soft)"/>
<g clip-path="url(#area)"><path d="${dStrade}" fill="none" stroke="#00e784" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/></g>
<path d="${dMilano}" fill="none" stroke="#00e784" stroke-width="3" stroke-linejoin="round" filter="url(#glow)"/>
</svg>
`;
writeFileSync("public/mappa/milano.svg", svg);

// Etichette: comuni principali (al centro del loro confine) e qualche quartiere di Milano.
const centro = (f) => {
  let sx = 0, sy = 0, n = 0;
  for (const r of rings(f.geometry).slice(0, 1)) for (const p of r) { sx += p[0]; sy += p[1]; n++; }
  return [sx / n, sy / n];
};
const pct = ([lon, lat]) => {
  const [x, y] = P([lon, lat]);
  return [+((x / W) * 100).toFixed(2), +((y / H) * 100).toFixed(2)];
};
const TOWNS = ["Rho", "Legnano", "Magenta", "Abbiategrasso", "Sesto San Giovanni", "Cinisello Balsamo", "San Donato Milanese", "Melzo", "Rozzano", "Melegnano", "Gorgonzola", "Bollate"];
const towns = Object.fromEntries(TOWNS.map((n) => [n, pct(centro(comuni.features.find((f) => f.properties.name === n)))]));
const places = {
  Milano: pct([9.19, 45.462]),
  Navigli: pct([9.175, 45.452]),
  "Città Studi": pct([9.227, 45.478]),
  Isola: pct([9.19, 45.488]),
};
writeFileSync("data/mappa-milano.json", JSON.stringify({ width: W, height: H, towns, places }, null, 2) + "\n");
console.log(`public/mappa/milano.svg ${W}x${H}, ${(svg.length / 1024).toFixed(0)} KB`);
