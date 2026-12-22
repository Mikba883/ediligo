// Icone dell'app installabile (public/icone) dal logo in app/icon.svg. Serve Playwright con Chromium.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const svg = readFileSync("app/icon.svg", "utf8");
const pieno = svg.replace('rx="10"', 'rx="0"');

const browser = await chromium.launch();
for (const [file, size, src] of [
  ["icona-192", 192, svg],
  ["icona-512", 512, svg],
  // Android ritaglia l'icona come vuole (cerchio, goccia): qui il verde arriva fino al bordo.
  ["icona-maskable-512", 512, pieno],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${src}`);
  await page.screenshot({ path: `public/icone/${file}.png`, omitBackground: true });
}
await browser.close();
