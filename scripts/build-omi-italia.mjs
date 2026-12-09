// Converte l'export OMI dei comuni capoluogo (un semestre) nel file usato per le città fuori Milano.
//
// Uso:  node scripts/build-omi-italia.mjs data/omi-raw/OMI_capoluoghi_2026-1.csv
//
// Milano resta in data/zone-milano.json (con confini e storico). Per le altre città:
// per ogni zona le "Abitazioni civili" (o, se mancano, "di tipo economico") in stato NORMALE e OTTIMO,
// più una zona "Tutta la città" con la mediana delle zone, per chi non sa in che zona è la casa.

import { readFileSync, writeFileSync } from "node:fs";

const [csvPath = "data/omi-raw/OMI_capoluoghi_2026-1.csv"] = process.argv.slice(2);
const lines = readFileSync(csvPath, "utf8").split(/\r?\n/).filter((l) => l.trim());
const header = lines[0].split(";");
const rows = lines.slice(1).map((l) => {
  const c = l.split(";");
  return Object.fromEntries(header.map((h, i) => [h.trim(), (c[i] ?? "").trim()]));
});
const num = (s) => Number(String(s).replace(",", "."));
const period = `${rows[0].Anno}/${rows[0].Semestre}`;

// Nomi come li scrive OpenStreetMap, dove diversi dal titolo dell'OMI.
const NAMES = {
  FORLI: "Forlì",
  "REGGIO DI CALABRIA": "Reggio Calabria",
  "REGGIO NELL'EMILIA": "Reggio Emilia",
  "TORTOLI'": "Tortolì",
  "L'AQUILA": "L'Aquila",
  "LA SPEZIA": "La Spezia",
};
const titleCase = (s) =>
  s
    .toLowerCase()
    .replace(/`/g, "'")
    .replace(/\s*-\s*microzona\s*\d+/i, "")
    .replace(/\s+/g, " ")
    .replace(/\s*-\s*/g, " - ")
    .replace(/(^|[\s'(\-,./])([a-zàèéìòù])/g, (_, p, c) => p + c.toUpperCase())
    .trim();
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const round50 = (n) => Math.round(n / 50) * 50;

const res = rows.filter((r) => r.Destinazione === "Residenziale" && r.Comune !== "MILANO");
const cities = [];
for (const comune of [...new Set(res.map((r) => r.Comune))]) {
  const cr = res.filter((r) => r.Comune === comune);
  const prov = cr[0].Prov;
  const code = cr[0].Comune_amm; // codice catastale: unico anche dove una provincia ha più capoluoghi
  const name = NAMES[comune] ?? titleCase(comune);
  const zones = [];
  for (const zona of [...new Set(cr.map((r) => r.Zona))]) {
    const zr = cr.filter((r) => r.Zona === zona);
    const tip = zr.some((r) => r.Descr_Tipologia === "Abitazioni civili") ? "Abitazioni civili" : "Abitazioni di tipo economico";
    const normale = zr.find((r) => r.Descr_Tipologia === tip && r.Stato === "NORMALE");
    const ottimo = zr.find((r) => r.Descr_Tipologia === tip && r.Stato === "OTTIMO");
    const base = normale ?? ottimo;
    if (!base || !num(base.Compr_min)) continue;
    zones.push({
      id: `${code}-${zona}`,
      name: titleCase(base.Zona_Descr),
      areas: `Zona OMI ${zona}, fascia ${base.Fascia_descr}`,
      fascia: base.Fascia,
      min: num(base.Compr_min),
      max: num(base.Compr_max),
      ottimoMin: ottimo ? num(ottimo.Compr_min) : null,
      ottimoMax: ottimo ? num(ottimo.Compr_max) : null,
      city: name,
    });
  }
  if (!zones.length) continue;
  // "Tutta la città": mediana delle zone urbane (centro, semicentro, periferia); se mancano, di tutte.
  const urban = zones.filter((z) => ["B", "C", "D"].includes(z.fascia));
  const pool = urban.length ? urban : zones;
  zones.unshift({
    id: `${code}-tutta`,
    name: "Tutta la città (non so la zona)",
    areas: `Mediana delle ${pool.length} zone OMI di ${name}`,
    fascia: "",
    min: round50(median(pool.map((z) => z.min))),
    max: round50(median(pool.map((z) => z.max))),
    ottimoMin: null,
    ottimoMax: null,
    city: name,
  });
  cities.push({ code, prov, name, region: titleCase(cr[0].Regione), zones });
}
cities.sort((a, b) => a.name.localeCompare(b.name, "it"));

const out = {
  source: "Agenzia delle Entrate - Osservatorio del Mercato Immobiliare",
  note: "Comuni capoluogo, abitazioni civili (o di tipo economico), stato normale e ottimo, €/m² di superficie commerciale.",
  period,
  cities,
};
writeFileSync("data/zone-italia.json", JSON.stringify(out) + "\n");
console.log(`${cities.length} città, ${cities.reduce((n, c) => n + c.zones.length, 0)} zone, semestre ${period}`);
