// Deterministische A/B-beeldvergelijking voor refactors (gedrag moet pixel-exact gelijk blijven).
//
//   node scripts/ab-render.mjs [--cur http://localhost:5486/] [--ref <url> | --ref-commit <sha>] [--ref-port 5487]
//                              [--frames 300] [--views dag,nacht,...] [--out <map>] [--self]
//
// - Elk standpunt laadt in een verse browser met een vaste seed voor Math.random en een nep-klok: tot het laden klaar
//   is (laadmeting 'rest' in globalThis.__loadTimes) lopen performance.now en de rAF-tijd echt; daarna staan ze op een
//   vaste waarde (1e7 ms) en lopen ze precies 1/60 s per frame, `--frames` frames lang, en dan staan ze stil. Daarna
//   nog even wachten (asynchrone laders), dan de screenshot. Zo telt alleen de code, niet de machinebelasting.
// - `--ref-commit <sha>`: maakt/actualiseert een losse worktree ../gta-grun-ab-ref op die commit (symlinks
//   node_modules, .cache en public/photo-facades), start daar vite op `--ref-port` en stopt die aan het eind.
// - `--self`: vergelijkt `--cur` met zichzelf (twee runs); moet 0 px geven, anders is de methode niet ruisvrij.
// - `rijden`: als `auto`, maar met een vaste toetsreeks (KEYS, frame-exact via de nep-klok): toetst de vaste stap met input.
// - Opwarmen: vóór de vergelijking laadt elke kant één keer het eerste standpunt (beeld weggegooid); de eerste opname
//   van een koud gestarte server gaf soms ruis op boomkruinen (impostor-timing). `--no-warmup` = overslaan.
// - Verschil per standpunt via `magick compare -metric AE` (zonder fuzz). Exitcode 1 als er ergens verschil is.
// Draai via .superpowers/browserlock.sh (één zware browsertaak tegelijk).
import { chromium } from 'playwright';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, symlinkSync, lstatSync, unlinkSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GPU_ARGS } from './lib/browserArgs.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d = null) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const flag = (k) => process.argv.includes(`--${k}`);

const FRAMES = Number(arg('frames', 300));
const CUR = arg('cur', 'http://localhost:5486/');
const OUT = resolve(arg('out', join(ROOT, '.superpowers', 'ab')));
const REF_PORT = Number(arg('ref-port', 5487));
// Standpunten: vaste camera (inspectie via ?campos), plus spelcamera's (volgcamera te voet / auto / fiets-FP) zonder titelscherm.
const VIEWS = {
  dag: '?campos=-10,1.7,70&look=-10,5,0&date=2026-06-23&time=day&fresh=1',
  nacht: '?campos=-10,1.7,70&look=-10,5,0&date=2026-06-23&time=night&weer=regen&fresh=1',
  toren: '?cam=martinitoren&date=2026-06-23&time=day&fresh=1', // inspectie via ?cam=<landmark> (110 m uit het zuidwesten)
  auto: '?x=-10&z=69&h=0&date=2026-06-23&time=day&vervoer=auto&fresh=1',
  // te voet/fiets: de figuur zelf is niet ruisvrij (animatie start bij het asynchroon laden), daarom verborgen (via ?debug=1)
  lopen: '?x=-10&z=69&h=0&date=2026-06-23&time=evening&weer=regen&vervoer=lopen&fresh=1&debug=1',
  fiets: '?x=-10&z=69&h=0&date=2026-06-23&time=day&vervoer=fiets&fietscam=fp&fresh=1&debug=1', // figuur verborgen, zie lopen
  rijden: '?x=-10&z=69&h=0&date=2026-06-23&time=day&vervoer=auto&fresh=1', // auto met vaste toetsreeks (KEYS): toetst de vaste stap
};
// Vaste toetsreeks per standpunt: [frame, 'keydown'|'keyup', code], verstuurd in de nep-klok vóór de rAF-callbacks van dat frame
// (dus frame-exact, los van Playwright-timing). rijden: gas, kort links, kort rechts, gas los. Eerste gas pas na frame 120:
// de eerste missie start 3 s (180 frames) na het eerste gas, dus ná de laatste frame; haar doelkeuze (Math.random) racet
// met de geluidsstart (toets → audio.start, asynchroon) en gaf zo twee mogelijke beelden.
const KEYS = {
  rijden: [[125, 'keydown', 'KeyW'], [170, 'keydown', 'KeyA'], [195, 'keyup', 'KeyA'], [220, 'keydown', 'KeyD'], [245, 'keyup', 'KeyD'], [285, 'keyup', 'KeyW']],
};
const views = (arg('views') ?? 'dag,nacht').split(',').filter(Boolean);
for (const v of views) if (!VIEWS[v]) { console.error(`onbekend standpunt '${v}' (${Object.keys(VIEWS).join(', ')})`); process.exit(2); }

// Wordt in de pagina geïnjecteerd vóór elk ander script.
function fakeClock({ frames, keys = [] }) {
  let seed = 0x9e3779b9;
  Math.random = () => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const realNow = performance.now.bind(performance);
  const realRaf = window.requestAnimationFrame.bind(window);
  const BASE = 1e7, STEP = 1000 / 60;
  let armed = false, n = 0, fake = BASE;
  const ready = () => armed || (armed = !!globalThis.__loadTimes?.some?.((t) => t.name === 'rest'));
  performance.now = () => (ready() ? fake : realNow());
  let queue = [], id = 0, pumping = false;
  const pump = (ts) => {
    if (ready() && n < frames) {
      n++; fake = BASE + n * STEP;
      for (const [f, type, code] of keys) if (f === n) window.dispatchEvent(new KeyboardEvent(type, { code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true }));
    }
    const run = queue; queue = [];
    if (run.length) { const t = armed ? fake : ts; for (const [, cb] of run) { try { cb(t); } catch (e) { setTimeout(() => { throw e; }); } } }
    if (queue.length) realRaf(pump); else pumping = false;
  };
  window.requestAnimationFrame = (cb) => { queue.push([++id, cb]); if (!pumping) { pumping = true; realRaf(pump); } return id; };
  window.cancelAnimationFrame = (h) => { queue = queue.filter(([i]) => i !== h); };
  globalThis.__abClock = { get frames() { return n; }, get armed() { return armed; } };
}

async function shoot(browser, base, view, out) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(fakeClock, { frames: FRAMES, keys: KEYS[view] ?? [] });
  await page.goto(base + VIEWS[view], { timeout: 180000, waitUntil: 'domcontentloaded' });
  await page.waitForFunction((f) => globalThis.__abClock?.frames >= f, FRAMES, { timeout: 240000, polling: 200 });
  await page.evaluate(() => { // titelscherm (spelstandpunten) weg; puur DOM. Te voet: figuur verbergen (zie VIEWS)
    document.getElementById('title')?.remove();
    const fps = document.getElementById('fps'); if (fps) fps.style.visibility = 'hidden'; // telt calls van één frame: wisselt met asynchrone schaduwhertekening
    const g = globalThis.__game; if (g?.onFoot?.active) g.onFoot.group.visible = false;
  });
  await page.waitForTimeout(4000); // asynchrone laders (contextring, panden) bij stilstaande klok laten afronden
  await page.screenshot({ path: out });
  await page.close();
  if (errs.length) console.warn(`  ${view}: paginafouten: ${errs.slice(0, 3).join(' | ')}`);
}

function diff(a, b, d) {
  try { return Number(execFileSync('magick', ['compare', '-metric', 'AE', a, b, d], { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim().split(/\s/)[0] || 0); }
  catch (e) { return Number(String(e.stderr ?? '').trim().split(/\s/)[0]); } // exitcode 1 = verschillend
}

async function waitUrl(url, ms = 120000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if ((await fetch(url)).ok) return; } catch { /* nog niet */ } await new Promise((r) => setTimeout(r, 500)); }
  throw new Error(`${url} kwam niet op`);
}

let refUrl = arg('ref'), refServer = null;
const refCommit = arg('ref-commit');
if (flag('self')) refUrl = CUR;
else if (refCommit) {
  const wt = resolve(ROOT, '..', 'gta-grun-ab-ref');
  if (!existsSync(wt)) execFileSync('git', ['-C', ROOT, 'worktree', 'add', '-q', '--detach', wt, refCommit]);
  else execFileSync('git', ['-C', wt, 'checkout', '-q', '--detach', refCommit]);
  for (const p of ['node_modules', '.cache', 'public/photo-facades']) {
    const src = join(ROOT, p), dst = join(wt, p); if (!existsSync(src)) continue;
    // dode link (bv. naar een opgeruimde agent-worktree) weghalen; altijd naar het echte pad linken
    try { if (lstatSync(dst).isSymbolicLink() && !existsSync(dst)) unlinkSync(dst); } catch { /* bestaat niet */ }
    if (!existsSync(dst)) symlinkSync(realpathSync(src), dst);
  }
  refServer = spawn('npx', ['vite', '--port', String(REF_PORT), '--strictPort'], { cwd: wt, stdio: 'ignore', detached: true });
  refUrl = `http://localhost:${REF_PORT}/`;
  await waitUrl(refUrl);
}
if (!refUrl) { console.error('geef --ref <url>, --ref-commit <sha> of --self'); process.exit(2); }

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: GPU_ARGS });
let bad = 0;
try {
  if (!flag('no-warmup')) { // opwarmrun per kant (zie kop): beeld weggooien
    for (const base of flag('self') ? [CUR] : [refUrl, CUR]) await shoot(browser, base, views[0], join(OUT, 'warmup.png'));
    console.log('opwarmen klaar');
  }
  for (const v of views) {
    const a = join(OUT, `${v}-ref.png`), b = join(OUT, `${v}-cur.png`);
    await shoot(browser, refUrl, v, a);
    await shoot(browser, CUR, v, b);
    const px = diff(a, b, join(OUT, `${v}-diff.png`));
    if (px !== 0) bad++;
    console.log(`${v}: ${px} px verschil${px ? `  (${join(OUT, `${v}-diff.png`)})` : ''}`);
  }
} finally {
  await browser.close();
  if (refServer) try { process.kill(-refServer.pid); } catch { /* al weg */ }
}
process.exit(bad ? 1 : 0);
