// Speelt alle spawn-URL's uit docs/ en de agentrapporten headless af en toetst de spawn.
// Gebruik: npm run verify:spawnlinks -- [--url http://localhost:5173] [--filter tekst] [--limit N] [--max-dev 15] [--shots] [--no-reports]
// Vereist een draaiende vite. Rapport: .superpowers/spawnlinks-report.md (niet committen). Exitcode 1 bij FAIL.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { GPU_ARGS } from './lib/browserArgs.mjs';
import { extractSpawnUrls, dedupeSpawnUrls, runQuery, deviation } from './lib/spawnlinks.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : (process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]); };
const base = String(arg('url', 'http://localhost:5173')).replace(/\/$/, '');
const filter = arg('filter', null), limit = Number(arg('limit', 0)) || Infinity, maxDev = Number(arg('max-dev', 15));
const shots = !!arg('shots', false), withReports = !arg('no-reports', false);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mainRoot = (() => { try { return resolve(root, execSync('git rev-parse --git-common-dir', { cwd: root, encoding: 'utf8' }).trim(), '..'); } catch { return root; } })();

const mdFiles = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith('.md')).map((f) => join(dir, String(f))) : []);
const files = [...mdFiles(join(root, 'docs'))];
if (withReports) for (const r of new Set([root, mainRoot])) files.push(...mdFiles(join(r, '.superpowers/sdd')));
files.push(join(root, 'CLAUDE.md'));
const all = [];
for (const f of files) if (existsSync(f)) all.push(...extractSpawnUrls(readFileSync(f, 'utf8'), f.startsWith(root) ? relative(root, f) : f.replace(mainRoot + '/', '')));
let urls = dedupeSpawnUrls(all);
if (filter) urls = urls.filter((u) => `${u.query} ${u.file}`.includes(filter));
urls = urls.slice(0, limit);
console.log(`${all.length} spawn-URL's gevonden, ${urls.length} uniek te spelen tegen ${base}`);

const t0 = Date.now();
const browser = await chromium.launch({ args: GPU_ARGS });
const results = [];
for (const [i, u] of urls.entries()) {
  const res = { u, status: 'OK', notes: [], dev: null };
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e.message).slice(0, 160)}`));
  try {
    await page.goto(`${base}/?${runQuery(u.query)}`, { timeout: 120000 });
    await page.waitForFunction(() => window.__game?.onFoot && window.__game?.car, null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    await page.mouse.click(480, 270); await page.keyboard.down('w'); await page.waitForTimeout(300); await page.keyboard.up('w');
    const s = await page.evaluate(async () => {
      const g = window.__game;
      const [{ createSiteIndex }, surf] = await Promise.all([import('/src/lib/abriGround.js'), import('/src/lib/surface.js')]);
      const idx = createSiteIndex({ ground: g.city.ground, buildings: g.city.buildings, water: g.city.water, roads: g.city.roads });
      const foot = g.onFoot.active, p = foot ? g.onFoot.actor : g.car;
      const x = p.x, z = p.z, cam = g.camera.position;
      const sy = surf.surfaceY(x, z), by = surf.baseY(x, z);
      return { x, z, foot, camY: cam.y, sy, by, cls: idx.classAt(x, z), inB: idx.inBuilding(x, z), inW: idx.inWater(x, z) };
    });
    // De auto rijdt tijdens de 300 ms w ~1 m; de afwijking weegt dat mee via maxDev.
    res.dev = deviation(u, s);
    if (!Number.isFinite(s.sy)) res.notes.push('surfaceY niet eindig');
    if (s.inB) res.notes.push('in gebouw');
    if (s.inW && s.sy - s.by < 0.3) res.notes.push('in water');
    if (Number.isFinite(s.sy) && s.camY < s.sy - 0.3) res.notes.push(`camera onder grond (${(s.camY - s.sy).toFixed(1)} m)`);
    if (res.dev > maxDev) res.notes.push(`${res.dev.toFixed(1)} m verplaatst`);
    if (errors.length) res.notes.push(`console: ${errors[0]}`);
    res.cls = s.cls;
    if (shots) { mkdirSync(join(root, '.superpowers/spawnlinks-shots'), { recursive: true }); await page.screenshot({ path: join(root, `.superpowers/spawnlinks-shots/${String(i).padStart(3, '0')}.png`) }); }
  } catch (e) {
    res.notes.push(`fout: ${String(e.message).split('\n')[0].slice(0, 120)}`);
  }
  if (res.notes.length) res.status = 'FAIL';
  results.push(res);
  console.log(`[${i + 1}/${urls.length}] ${res.status} ?${u.query} ${res.notes.join('; ')}`);
  await ctx.close();
}
await browser.close();

const fails = results.filter((r) => r.status === 'FAIL');
const secs = Math.round((Date.now() - t0) / 1000);
const esc = (s) => String(s).replace(/\|/g, '\\|');
const md = [`# Spawnlink-rapport`, '', `${results.length} URL's, ${fails.length} FAIL, ${secs} s, max. afwijking ${maxDev} m.`, '',
  '| Status | URL | Bron | Afwijking (m) | Opmerking |', '|---|---|---|---|---|',
  ...[...fails, ...results.filter((r) => r.status === 'OK')].map((r) => `| ${r.status} | \`?${esc(r.u.query)}\` | ${r.u.file}:${r.u.line}${r.u.also.length ? ` (+${r.u.also.length})` : ''} | ${r.dev == null ? '-' : r.dev.toFixed(1)} | ${esc(r.notes.join('; '))} |`)];
mkdirSync(join(root, '.superpowers'), { recursive: true });
writeFileSync(join(root, '.superpowers/spawnlinks-report.md'), md.join('\n') + '\n');
console.log(`${fails.length} FAIL van ${results.length}; rapport: .superpowers/spawnlinks-report.md`);
process.exit(fails.length ? 1 : 0);
