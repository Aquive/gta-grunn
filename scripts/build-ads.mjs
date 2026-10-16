// Bouwt de reclameposters: per campagne-item en formaat een HTML/SVG-ontwerp (scripts/ads/designs.mjs) → headless
// Chromium (Playwright) → public/ads/<id>/<format>.webp in de masterresolutie (FORMATS[...].source), en schrijft
// public/campaigns.json uit scripts/ads/data.mjs. Fonts (OFL) worden gedownload naar .cache/fonts/.
// Gebruik: npm run build:ads [-- --only=ptt,kamerkrap] [-- --png=<map>] (png = ook een PNG-kopie, bv. voor een contactsheet)
// Deterministisch: zelfde invoer → zelfde pixels/bytes op dezelfde machine (vaste zaden, geen tijd/random).
import { mkdir, writeFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';
import { FORMATS } from '../src/lib/adAtlas.js';
import { ensureFonts, fontFaceCss } from './ads/fonts.mjs';
import { CAMPAIGNS } from './ads/data.mjs';
import { DESIGNS } from './ads/designs.mjs';
import { loadPhotos } from './ads/photo.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public/ads');
const SOURCE = Object.freeze({ author: 'GTA Grunn', origin: 'eigen ontwerp GTA Grunn (scripts/build-ads.mjs)', license: 'CC0' });
/** WebP-kwaliteit per formaat (totaal public/ads ≤ ~6 MB). */
const QUALITY = { billboard: 0.86, banner: 0.88, poster_abri: 0.88, poster_vertical: 0.88, poster_small: 0.9, square: 0.9, flag: 0.9 };

/** WebP-kwaliteit voor ontwerpen met een foto-achtergrond (omvang). */
const PHOTO_QUALITY = 0.8;
/** Winkel-eigen uitingen (krijt/papierkorrel) worden in het spel op ≈ 190 px getoond: lage kwaliteit scheelt veel omvang. */
const SHOP_QUALITY = 0.3;

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const only = typeof args.only === 'string' ? new Set(args.only.split(',')) : null;

/** Lettergrootte van elk `.fit`-vak verkleinen tot de tekst past (breedte én hoogte). */
const FIT_SCRIPT = `
window.fitAll = () => {
  for (const el of document.querySelectorAll('.fit')) {
    const inn = el.firstElementChild;
    let s = +el.dataset.max; const min = +el.dataset.min || 6;
    inn.style.fontSize = s + 'px';
    while (s > min && (inn.offsetHeight > el.clientHeight + 0.5 || inn.scrollWidth > el.clientWidth + 0.5)) { s *= 0.97; inn.style.fontSize = s + 'px'; }
  }
};
window.toWebp = async (b64, q) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  c.getContext('2d').drawImage(img, 0, 0);
  return c.toDataURL('image/webp', q).split(',')[1];
};`;

/** Manifestregel voor één item (zonder `copy`); asset = pad of {path, slogan} als de tekst per formaat afwijkt. */
export function manifestEntry(c) {
  const assets = {};
  for (const [format, copy] of Object.entries(c.copy)) {
    const path = `ads/${c.id}/${format}.webp`;
    assets[format] = copy.slogan && copy.slogan !== c.slogan ? { path, slogan: copy.slogan } : path;
  }
  const { copy, ...rest } = c;
  void copy;
  return { ...rest, source: SOURCE, assets };
}

async function main() {
  const fonts = await ensureFonts(join(ROOT, '.cache/fonts'));
  const shellDir = join(ROOT, '.cache/ads-build');
  await mkdir(shellDir, { recursive: true });
  const shell = join(shellDir, 'shell.html');
  await writeFile(shell, `<!doctype html><html><head><meta charset="utf-8"><style>${fontFaceCss(fonts)}
html,body{margin:0;padding:0;background:#fff;-webkit-font-smoothing:antialiased}#ad{position:relative;overflow:hidden}</style>
<script>${FIT_SCRIPT}</script></head><body><div id="ad"></div></body></html>`);

  const photos = loadPhotos(join(ROOT, '.cache/ad-photos'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.goto(`file://${shell}`);
  await page.evaluate(async (fams) => { await Promise.all(fams.map((f) => document.fonts.load(`40px '${f}'`))); await document.fonts.ready; }, fonts.map((f) => f.family));
  const missing = await page.evaluate((fams) => fams.filter((f) => !document.fonts.check(`40px '${f}'`)), fonts.map((f) => f.family));
  if (missing.length) throw new Error(`fonts niet geladen: ${missing.join(', ')}`);

  let n = 0;
  const pngDir = typeof args.png === 'string' ? args.png : null;
  if (pngDir) await mkdir(pngDir, { recursive: true });
  for (const c of CAMPAIGNS) {
    if (only && !only.has(c.id)) continue;
    const design = DESIGNS[c.id];
    if (!design) throw new Error(`${c.id}: geen ontwerp in scripts/ads/designs.mjs`);
    for (const [format, copy] of Object.entries(c.copy)) {
      const [W, H] = FORMATS[format].source;
      if (!design[format]) throw new Error(`${c.id}: geen ontwerp voor ${format}`);
      const html = design[format](W, H, copy);
      await page.setViewportSize({ width: W, height: H });
      await page.evaluate(({ html, W, H }) => {
        const ad = document.getElementById('ad');
        ad.style.width = `${W}px`; ad.style.height = `${H}px`; ad.innerHTML = html;
        window.fitAll();
      }, { html, W, H });
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
      const png = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: W, height: H } });
      const webp = Buffer.from(await page.evaluate(([b64, q]) => window.toWebp(b64, q), [png.toString('base64'), (html.includes('data-photo') ? PHOTO_QUALITY : c.category === 'shop' ? SHOP_QUALITY : QUALITY[format])]), 'base64');
      await mkdir(join(OUT, c.id), { recursive: true });
      await writeFile(join(OUT, c.id, `${format}.webp`), webp);
      if (pngDir) await writeFile(join(pngDir, `${c.id}__${format}.png`), png);
      n++;
    }
  }
  await browser.close();

  const json = { version: 2, note: 'Gegenereerd door scripts/build-ads.mjs uit scripts/ads/data.mjs — niet met de hand bewerken.', campaigns: CAMPAIGNS.map(manifestEntry) };
  await writeFile(join(ROOT, 'public/campaigns.json'), JSON.stringify(json, null, 2) + '\n');

  let total = 0, files = 0;
  for (const d of await readdir(OUT)) for (const f of await readdir(join(OUT, d))) { total += (await stat(join(OUT, d, f))).size; files++; }
  console.log(`build:ads: ${photos} foto-master(s); ${n} poster(s) gerenderd; public/ads/ = ${files} bestanden, ${(total / 1048576).toFixed(2)} MB; public/campaigns.json: ${json.campaigns.length} items`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
