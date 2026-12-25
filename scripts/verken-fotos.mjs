// Verkenfoto's: per plek in het Verken-menu (landmarks, verbeteringen, gebakken panden; wandelroutes gebruiken de
// foto van hun eerste stop) één shot in het spel vanaf het standpunt van de plek, samen in één webp-atlas.
// Werkwijze naar leuven.site (github.com/bart6114/leuven.site, MIT, Copyright (c) 2026 Living Boston contributors):
// cities/leuven/bake/verify-explore.mjs (spelshots met Playwright) + explore.mjs (ImageMagick-atlas, uitsnede zonder HUD).
//
//   npx vite --port 5346 --strictPort &
//   .superpowers/browserlock.sh node scripts/verken-fotos.mjs [--url http://localhost:5346/] [--limit N]
//
// Uitvoer: public/verken/fotos.webp (atlas, cellen 288×192) + public/verken/fotos.json (manifest: keys → index, at → [x, z]).
// Vast licht en weer: 11:00, klok stil, droog, kerstmarkt uit, een lentedag. Geen foto's van internet of Street View.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { GPU_ARGS } from './lib/browserArgs.mjs';
import { LANDMARKS } from '../src/lib/verkenLandmarks.js';
import { VERBETERINGEN } from '../src/lib/verbeteringen.js';
import { pandItems, manualItems } from '../src/lib/verken.js';
import { planShots } from '../src/lib/verkenFoto.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const URL0 = opt('url', 'http://localhost:5346/');
const limit = Number(opt('limit', 0)) || Infinity;
const TMP = opt('tmp', path.join(process.env.TMPDIR ?? '/tmp', 'verken-fotos'));
const CELL = [288, 192], COLS = 10;

const placements = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/placements.json'), 'utf8'));
const docs = {};
for (const f of fs.readdirSync(path.join(ROOT, 'docs/panden'))) if (f.endsWith('.md')) docs[`docs/panden/${f}`] = fs.readFileSync(path.join(ROOT, 'docs/panden', f), 'utf8');
const items = [...LANDMARKS, ...manualItems(VERBETERINGEN), ...pandItems(placements, docs, {})];
const { shots, keys } = planShots(items);
const only = opt('only', '');  // --only lm:ub,lm:forum → alleen die foto's opnieuw, in de bestaande atlas (zelfde indexen)
const onlyIdx = only ? [...new Set(only.split(',').map((k) => keys[k]).filter((i) => i != null))] : null;
if (only && !onlyIdx.length) throw new Error('--only: geen bekende sleutels');
const todo = onlyIdx ? onlyIdx.map((i) => shots[i]) : shots.slice(0, limit);
console.log(`${items.length} plekken → ${shots.length} unieke standpunten`);

fs.mkdirSync(TMP, { recursive: true });
const camQ = (p) => `?campos=${p.campos}&look=${p.look}&up=0,1,0&fov=${p.fov}`;
const browser = await chromium.launch({ args: GPU_ARGS });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  page.on('pageerror', (e) => console.warn('  pagina-fout:', e.message));
  await page.goto(`${URL0}${camQ(todo[0].pose)}&time=11&clock=0&date=2026-05-13&weer=droog&kerstmarkt=0&fresh=1`, { timeout: 300000 });
  await page.waitForFunction(() => globalThis.__loadTimes?.some((t) => t.name === 'rest'), null, { timeout: 300000 }).catch(() => console.warn('  laden niet bevestigd'));
  await page.waitForTimeout(4000);
  await page.evaluate(() => { // alleen het beeld: HUD en meldingen weg
    const st = document.createElement('style'); st.textContent = 'body > *:not(#app) { visibility: hidden !important }'; document.head.appendChild(st);
    for (const e of document.body.querySelectorAll('*')) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas') && getComputedStyle(e).position === 'fixed') e.style.display = 'none';
  });
  let prev = null;
  for (const [i, s] of todo.entries()) {
    await page.evaluate((q) => globalThis.__setCamPose?.(q), camQ(s.pose));
    const far = !prev || !s.at || Math.hypot(s.at[0] - prev[0], s.at[1] - prev[1]) > 250;
    await page.waitForTimeout(far ? 4000 : 2200); // tegels, LOD's en schaduwcache volgen de camera
    prev = s.at;
    await page.screenshot({ path: path.join(TMP, `${String(i).padStart(3, '0')}.png`) });
    process.stdout.write(`\r${i + 1}/${todo.length}`);
  }
  process.stdout.write('\n');
} finally { await browser.close(); }

if (onlyIdx) { // bestaande atlas bijwerken: alleen de gekozen cellen vervangen
  const atlas = path.join(ROOT, 'public/verken/fotos.webp');
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/verken/fotos.json'), 'utf8'));
  const tmpAtlas = path.join(TMP, 'atlas.png');
  execFileSync('magick', [atlas, tmpAtlas]);
  for (const [n, idx] of onlyIdx.entries()) {
    const col = idx % man.cols, row = Math.floor(idx / man.cols);
    execFileSync('magick', [tmpAtlas, '(', path.join(TMP, `${String(n).padStart(3, '0')}.png`), '-gravity', 'center', '-crop', '92%x92%+0+0', '+repage', '-resize', `${CELL[0]}x${CELL[1]}^`, '-extent', `${CELL[0]}x${CELL[1]}`, ')', '-geometry', `+${col * CELL[0]}+${row * CELL[1]}`, '-composite', tmpAtlas]);
  }
  execFileSync('magick', [tmpAtlas, '-strip', '-quality', '68', '-define', 'webp:method=6', atlas]);
  console.log(`atlas bijgewerkt: ${onlyIdx.join(',')}`);
  process.exit(0);
}
// atlas: midden 92 % (randen van vignet/post weg), naar 288×192, rijen van 10
const rows = Math.ceil(todo.length / COLS);
const cmd = [];
for (let r = 0; r < rows; r++) {
  cmd.push('(');
  for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c;
    if (i < todo.length) cmd.push('(', path.join(TMP, `${String(i).padStart(3, '0')}.png`), '-gravity', 'center', '-crop', '92%x92%+0+0', '+repage', '-resize', `${CELL[0]}x${CELL[1]}^`, '-extent', `${CELL[0]}x${CELL[1]}`, ')');
    else cmd.push('-size', `${CELL[0]}x${CELL[1]}`, 'xc:#0f2a28');
  }
  cmd.push('+append', ')');
}
const outDir = path.join(ROOT, 'public/verken');
fs.mkdirSync(outDir, { recursive: true });
execFileSync('magick', [...cmd, '-append', '-strip', '-quality', '68', '-define', 'webp:method=6', path.join(outDir, 'fotos.webp')]);
const usedKeys = Object.fromEntries(Object.entries(keys).filter(([, i]) => i < todo.length));
fs.writeFileSync(path.join(outDir, 'fotos.json'), `${JSON.stringify({
  note: "Spelshots per Verken-plek (scripts/verken-fotos.mjs, werkwijze naar leuven.site, MIT). Geen foto's van derden.",
  cell: CELL, cols: COLS, rows, keys: usedKeys, at: todo.map((s) => s.at?.map((v) => Math.round(v))),
})}\n`);
console.log(`atlas: public/verken/fotos.webp (${(fs.statSync(path.join(outDir, 'fotos.webp')).size / 1024).toFixed(0)} kB), ${todo.length} foto's`);
