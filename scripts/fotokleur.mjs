// Muurkleur meten op een referentiefoto i.p.v. op het oog (docs/panden.md "Kleur kiezen").
//   node scripts/fotokleur.mjs <foto.jpg> x,y,w,h [x,y,w,h ...] [--zon | --schaduw | --bewolkt] [--wit x,y,w,h | --wb x,y,w,h]
// Per vak (pixels in de foto, alleen muur: geen ramen, lijsten, bomen, schaduw van luifels) het lineaire gemiddelde
// (voegen inbegrepen), de "steen" (donkerste 70 %) en de voeg (lichtste 10 %), en de hex voor het bakscript:
//   --zon (zonbeschenen muur): hexUitFoto — de hex die in de spelzon (zomer 12:00) de fotokleur teruggeeft;
//   --schaduw (muur van de zon af op een zonnige foto, bv. noordgevel): de hex die in LICHT.schaduw de fotokleur teruggeeft
//     (niet het fotogemiddelde nemen: dat wordt veel te donker). Altijd met --wit: zonder wit anker is de belichting van
//     de camera onbekend en wordt de hex te licht of te donker (fix-schaduwijk);
//   --bewolkt (standaard): het fotogemiddelde zelf (geschat: bewolkt licht ≈ de hex zonder zon; niet fotometrisch).
// Kleur alleen beoordelen in het referentielicht: &date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0.
// --wb x,y,w,h: eerst witbalans op een vlak dat neutraal hoort te zijn (wit kozijn, grijze stoep, wolkenlucht);
// nodig bij koele Mapillary/dashcam-foto's, waar witte muren anders blauwgrijs meten.
// --wit x,y,w,h: belichtingsanker op een wit geschilderd vlak (kozijn, lijst) in hetzelfde licht als de muur: dat vlak
// wordt precies wit (WIT) in het spellicht, dus witbalans én belichting (witAnker). Vervangt --wb. Verplicht bij
// --schaduw; bij --zon alleen als het witte vak niet overbelicht is (in de zon meestal wel).
// Foto's met een ICC-profiel anders dan sRGB (bv. ProPhoto op Commons) worden eerst naar sRGB omgezet.
// Vereist ImageMagick (`magick`).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { hexUitFoto, renderHex, oklab, srgbToLin, linToSrgb, srgbToHex, wbGains, witAnker, zonTint, LICHT } from '../src/lib/kleurmeting.js';

const args = process.argv.slice(2);
const schaduw = args.includes('--schaduw'); // muur van de zon af op een zonnige foto (noordgevel): terugrekenen in LICHT.schaduw
const zon = args.includes('--zon') || schaduw, E = schaduw ? LICHT.schaduw : LICHT.zomer;
const wbAt = args.indexOf('--wb'), wbVak = wbAt >= 0 ? args[wbAt + 1] : null;
const witAt = args.indexOf('--wit'), witVak = witAt >= 0 ? args[witAt + 1] : null;
const [file, ...crops] = args.filter((a, i) => !a.startsWith('--') && !(wbAt >= 0 && i === wbAt + 1) && !(witAt >= 0 && i === witAt + 1));
if (!file || !crops.length) { console.error('gebruik: node scripts/fotokleur.mjs <foto.jpg> x,y,w,h [...] [--zon|--schaduw|--bewolkt] [--wit x,y,w,h | --wb x,y,w,h]'); process.exit(1); }
if (witVak && !zon) { console.error('--wit hoort bij --zon of --schaduw (bij een bewolkte foto is het spellicht onbekend): gebruik daar --wb'); process.exit(1); }
// ICC: Commons-foto's in bv. ProPhoto/Adobe RGB meten anders grauw; eerst naar sRGB omzetten.
const SRGB_ICC = '/System/Library/ColorSync/Profiles/sRGB Profile.icc';
let icc = '';
try { icc = execFileSync('magick', ['identify', '-format', '%[profile:icc]', `${file}[0]`], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { icc = ''; }
const omzetten = icc && !/sRGB/i.test(icc);
if (omzetten) {
  if (existsSync(SRGB_ICC)) console.log(`ICC-profiel "${icc}": pixels eerst naar sRGB omgezet`);
  else console.log(`LET OP: ICC-profiel "${icc}" maar ${SRGB_ICC} ontbreekt: niet omgezet, meting onbetrouwbaar`);
}
const conv = omzetten && existsSync(SRGB_ICC) ? ['-profile', SRGB_ICC] : [];
const hexOf = (lin) => srgbToHex(lin.map(linToSrgb));
const fmt = (lin) => { const o = oklab(lin); return `${hexOf(lin)} (L ${o.L.toFixed(2)} C ${o.C.toFixed(3)} h ${o.h.toFixed(0)})`; };
const mean = (a) => [0, 1, 2].map((k) => a.reduce((s, p) => s + p[k], 0) / a.length);
const pixels = (c) => {
  const [x, y, w, h] = c.split(',').map(Number);
  const buf = execFileSync('magick', [file, ...conv, '-crop', `${w}x${h}+${x}+${y}`, '+repage', '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  if (buf.length < w * h * 3 * 0.9) { console.error(`vak ${c} valt (deels) buiten de foto: controleer de coördinaten en de fotomaat (magick identify)`); process.exit(1); }
  const out = [];
  for (let i = 0; i + 2 < buf.length; i += 3) out.push([srgbToLin(buf[i] / 255), srgbToLin(buf[i + 1] / 255), srgbToLin(buf[i + 2] / 255)]);
  return out;
};
// bij --zon: het neutrale vak naar de tint van grijs in de spelzon (niet puur grijs), anders dubbele correctie
let gains = wbVak ? wbGains(mean(pixels(wbVak)), zon ? zonTint(E) : [1, 1, 1]) : [1, 1, 1];
if (wbVak && !witVak) console.log(`witbalans op ${wbVak}: factoren ${gains.map((g) => g.toFixed(3)).join(' / ')} (R/G/B)`);
if (witVak) {
  const wpx = pixels(witVak), wover = wpx.filter((p) => Math.max(...p) >= srgbToLin(250 / 255)).length / wpx.length;
  gains = witAnker(mean(wpx), E);
  console.log(`wit anker op ${witVak} (${fmt(mean(wpx))}): factoren ${gains.map((g) => g.toFixed(3)).join(' / ')} (R/G/B, witbalans + belichting)`);
  if (wover > 0.05) console.log(`  LET OP: ${Math.round(wover * 100)} % van het witte vak is overbelicht: het anker is te licht, de hex te donker. Kies wit in de schaduw of laat --wit weg`);
} else if (schaduw) console.log('LET OP: --schaduw zonder --wit: de belichting van de camera is onbekend (zon/schaduw op foto\'s 2,3–12×, spel 4,2×); meet met --wit op een wit kozijn in dezelfde schaduw, of noteer de hex als geschat');
for (const c of crops) {
  const raw = pixels(c);
  const px = raw.map((p) => p.map((v, k) => (witVak ? v * gains[k] : Math.min(1, v * gains[k]))));
  const byL = px.map((p) => [p, 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
  const gem = mean(px);
  const advies = zon ? hexUitFoto(hexOf(gem), E).hex : hexOf(gem);
  console.log(`vak ${c}: gemiddeld ${fmt(gem)}`);
  console.log(`  steen ${fmt(mean(byL.slice(0, Math.floor(byL.length * 0.7))))}  voeg ${fmt(mean(byL.slice(Math.floor(byL.length * 0.9))))}`);
  const over = raw.filter((p) => Math.max(...p) >= srgbToLin(250 / 255)).length / px.length;
  if (over > 0.05) console.log(`  LET OP: ${Math.round(over * 100)} % van het vak is overbelicht (kanaal ≥ 250): meting is een ondergrens, noteer 'geschat' of kies een andere foto`);
  if (advies.slice(1).match(/../g).some((h) => h === 'ff' || h === '00')) console.log(`  LET OP: de hex klemt aan 0/255 (${advies}): de foto valt buiten het bereik van het spellicht; niet gebruiken zonder 'geschat'`);
  console.log(`  hex voor het bakscript (${schaduw ? 'schaduwmuur op zonfoto' : zon ? 'zonfoto' : 'bewolkte foto'}${witVak ? ', wit anker' : ''}): ${advies}  → in de spelzon ${renderHex(advies)}, in de schaduw ${renderHex(advies, LICHT.schaduw)}`);
}
