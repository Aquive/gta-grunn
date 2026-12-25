// Muurkleur meten op een referentiefoto i.p.v. op het oog (docs/panden.md "Kleur kiezen").
//   node scripts/fotokleur.mjs <foto.jpg> x,y,w,h [x,y,w,h ...] [--zon | --bewolkt]
// Per vak (pixels in de foto, alleen muur: geen ramen, lijsten, bomen, schaduw van luifels) het lineaire gemiddelde
// (voegen inbegrepen), de "steen" (donkerste 70 %) en de voeg (lichtste 10 %), en de hex voor het bakscript:
//   --zon (zonbeschenen muur): hexUitFoto — de hex die in de spelzon (zomer 12:00) de fotokleur teruggeeft;
//   --bewolkt (standaard): het fotogemiddelde zelf (geschat: bewolkt licht ≈ de hex zonder zon; niet fotometrisch).
// Kleur alleen beoordelen in het referentielicht: &date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0.
// Vereist ImageMagick (`magick`).
import { execFileSync } from 'node:child_process';
import { hexUitFoto, renderHex, oklab, srgbToLin, linToSrgb, srgbToHex } from '../src/lib/kleurmeting.js';

const args = process.argv.slice(2);
const zon = args.includes('--zon');
const [file, ...crops] = args.filter((a) => !a.startsWith('--'));
if (!file || !crops.length) { console.error('gebruik: node scripts/fotokleur.mjs <foto.jpg> x,y,w,h [...] [--zon|--bewolkt]'); process.exit(1); }
const hexOf = (lin) => srgbToHex(lin.map(linToSrgb));
const fmt = (lin) => { const o = oklab(lin); return `${hexOf(lin)} (L ${o.L.toFixed(2)} C ${o.C.toFixed(3)} h ${o.h.toFixed(0)})`; };
const mean = (a) => [0, 1, 2].map((k) => a.reduce((s, p) => s + p[k], 0) / a.length);
for (const c of crops) {
  const [x, y, w, h] = c.split(',').map(Number);
  const buf = execFileSync('magick', [file, '-crop', `${w}x${h}+${x}+${y}`, '+repage', '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 28 });
  const px = [];
  for (let i = 0; i + 2 < buf.length; i += 3) px.push([srgbToLin(buf[i] / 255), srgbToLin(buf[i + 1] / 255), srgbToLin(buf[i + 2] / 255)]);
  const byL = px.map((p) => [p, 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
  const gem = mean(px);
  const advies = zon ? hexUitFoto(hexOf(gem)).hex : hexOf(gem);
  console.log(`vak ${c}: gemiddeld ${fmt(gem)}`);
  console.log(`  steen ${fmt(mean(byL.slice(0, Math.floor(byL.length * 0.7))))}  voeg ${fmt(mean(byL.slice(Math.floor(byL.length * 0.9))))}`);
  console.log(`  hex voor het bakscript (${zon ? 'zonfoto' : 'bewolkte foto'}): ${advies}  → in de spelzon ${renderHex(advies)}`);
}
