// Muurkleur meten op een referentiefoto i.p.v. op het oog (docs/panden.md "Kleur kiezen").
//   node scripts/fotokleur.mjs <foto.jpg> x,y,w,h [x,y,w,h ...] [--zon | --bewolkt] [--wb x,y,w,h]
// Per vak (pixels in de foto, alleen muur: geen ramen, lijsten, bomen, schaduw van luifels) het lineaire gemiddelde
// (voegen inbegrepen), de "steen" (donkerste 70 %) en de voeg (lichtste 10 %), en de hex voor het bakscript:
//   --zon (zonbeschenen muur): hexUitFoto — de hex die in de spelzon (zomer 12:00) de fotokleur teruggeeft;
//   --schaduw (muur van de zon af op een zonnige foto, bv. noordgevel): de hex die in LICHT.schaduw de fotokleur teruggeeft
//     (niet het fotogemiddelde nemen: dat wordt veel te donker);
//   --bewolkt (standaard): het fotogemiddelde zelf (geschat: bewolkt licht ≈ de hex zonder zon; niet fotometrisch).
// Kleur alleen beoordelen in het referentielicht: &date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0.
// --wb x,y,w,h: eerst witbalans op een vlak dat neutraal hoort te zijn (wit kozijn, grijze stoep, wolkenlucht);
// nodig bij koele Mapillary/dashcam-foto's, waar witte muren anders blauwgrijs meten.
// Vereist ImageMagick (`magick`).
import { execFileSync } from 'node:child_process';
import { hexUitFoto, renderHex, oklab, srgbToLin, linToSrgb, srgbToHex, wbGains, zonTint, LICHT } from '../src/lib/kleurmeting.js';

const args = process.argv.slice(2);
const schaduw = args.includes('--schaduw'); // muur van de zon af op een zonnige foto (noordgevel): terugrekenen in LICHT.schaduw
const zon = args.includes('--zon') || schaduw, E = schaduw ? LICHT.schaduw : LICHT.zomer;
const wbAt = args.indexOf('--wb'), wbVak = wbAt >= 0 ? args[wbAt + 1] : null;
const [file, ...crops] = args.filter((a, i) => !a.startsWith('--') && !(wbAt >= 0 && i === wbAt + 1));
if (!file || !crops.length) { console.error('gebruik: node scripts/fotokleur.mjs <foto.jpg> x,y,w,h [...] [--zon|--schaduw|--bewolkt] [--wb x,y,w,h]'); process.exit(1); }
const hexOf = (lin) => srgbToHex(lin.map(linToSrgb));
const fmt = (lin) => { const o = oklab(lin); return `${hexOf(lin)} (L ${o.L.toFixed(2)} C ${o.C.toFixed(3)} h ${o.h.toFixed(0)})`; };
const mean = (a) => [0, 1, 2].map((k) => a.reduce((s, p) => s + p[k], 0) / a.length);
const pixels = (c) => {
  const [x, y, w, h] = c.split(',').map(Number);
  const buf = execFileSync('magick', [file, '-crop', `${w}x${h}+${x}+${y}`, '+repage', '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 28 });
  const out = [];
  for (let i = 0; i + 2 < buf.length; i += 3) out.push([srgbToLin(buf[i] / 255), srgbToLin(buf[i + 1] / 255), srgbToLin(buf[i + 2] / 255)]);
  return out;
};
// bij --zon: het neutrale vak naar de tint van grijs in de spelzon (niet puur grijs), anders dubbele correctie
const gains = wbVak ? wbGains(mean(pixels(wbVak)), zon ? zonTint(E) : [1, 1, 1]) : [1, 1, 1];
if (wbVak) console.log(`witbalans op ${wbVak}: factoren ${gains.map((g) => g.toFixed(3)).join(' / ')} (R/G/B)`);
for (const c of crops) {
  const px = pixels(c).map((p) => p.map((v, k) => Math.min(1, v * gains[k])));
  const byL = px.map((p) => [p, 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
  const gem = mean(px);
  const advies = zon ? hexUitFoto(hexOf(gem), E).hex : hexOf(gem);
  console.log(`vak ${c}: gemiddeld ${fmt(gem)}`);
  console.log(`  steen ${fmt(mean(byL.slice(0, Math.floor(byL.length * 0.7))))}  voeg ${fmt(mean(byL.slice(Math.floor(byL.length * 0.9))))}`);
  const over = px.filter((p) => Math.max(...p) >= srgbToLin(250 / 255)).length / px.length;
  if (over > 0.05) console.log(`  LET OP: ${Math.round(over * 100)} % van het vak is overbelicht (kanaal ≥ 250): meting is een ondergrens, noteer 'geschat' of kies een andere foto`);
  if (advies.slice(1).match(/../g).some((h) => h === 'ff' || h === '00')) console.log(`  LET OP: de hex klemt aan 0/255 (${advies}): de foto valt buiten het bereik van het spellicht; niet gebruiken zonder 'geschat'`);
  console.log(`  hex voor het bakscript (${schaduw ? 'schaduwmuur op zonfoto' : zon ? 'zonfoto' : 'bewolkte foto'}): ${advies}  → in de spelzon ${renderHex(advies)}, in de schaduw ${renderHex(advies, LICHT.schaduw)}`);
}
