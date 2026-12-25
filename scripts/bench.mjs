// Prestatiebenchmark: speelt vaste scenario's af in Chromium (echte GPU, GPU_ARGS) en meet frametijd (rAF-delta),
// eerste speelbare beeld, JS-heapgroei, draw calls/driehoeken (?perf=1 → window.__perf) en toetst aan perf-budget.json
// + baseline (.superpowers/bench-baseline.json). Rapport: .superpowers/bench-report.md. Exit ≠ 0 bij overschrijding.
//
//   npm run build && npx vite preview --port 5463 &
//   .superpowers/browserlock.sh node scripts/bench.mjs --url http://localhost:5463 [--only markt,poele] [--secs 20] [--heap-secs 60]
//                                                      [--save-baseline] [--no-fail]
// Vergelijkbaar: viewport 1280x720, dpr 1, ?fresh=1&clock=0&date=2026-06-23&dynres=1 (vaste resolutieschaal: de regelaar
// zou anders frametijd tegen resolutie ruilen en regressies maskeren), vaste tijd, mensen/verkeer lopen gewoon (random).
// Houd er rekening mee dat de machine gedeeld is: ruis ±5-10 %. Meet tegen een productiebuild (vite preview).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GPU_ARGS } from './lib/browserArgs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : (args[i + 1]?.startsWith('--') || args[i + 1] == null ? true : args[i + 1]); };
const BASE = String(opt('url', 'http://localhost:5463')).replace(/\/$/, '');
const SECS = +opt('secs', 20), HEAP_SECS = +opt('heap-secs', 60);
const ONLY = opt('only', null)?.split(',');
const budget = JSON.parse(fs.readFileSync(path.join(ROOT, 'perf-budget.json'), 'utf8'));
const BASELINE = path.join(ROOT, '.superpowers/bench-baseline.json');
const COMMON = 'fresh=1&clock=0&date=2026-06-23&dynres=1&perf=1';

export const SCENARIOS = [
  { id: 'markt', naam: 'Grote Markt overdag', q: `x=47&z=113.5&h=0.14&time=12:00&weer=droog&${COMMON}` },
  { id: 'poele', naam: 'Poelestraat in de regen', q: `x=240&z=117&h=1.54&time=14:00&weather=rain&weer=regen&${COMMON}` },
  { id: 'festival', naam: 'Festival Noorderplantsoen (vijver)', q: `x=-738&z=-440&h=3.14&time=15:00&weer=droog&${COMMON}` },
  { id: 'nacht', naam: "Folkingestraat 's nachts", q: `x=-125&z=400&h=2.9&time=night&weer=droog&${COMMON}` },
];

const pct = (xs, p) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

async function heapMB(cdp) {
  await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics');
  return metrics.find((m) => m.name === 'JSHeapUsedSize').value / 1048576;
}

async function runScenario(browser, sc) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.addInitScript(() => {
    window.__bench = { d: [], on: false, last: 0 };
    const tick = (t) => { const b = window.__bench; if (b.on && b.last) b.d.push(t - b.last); b.last = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const t0 = Date.now();
  await page.goto(`${BASE}/?${sc.q}`, { timeout: 180000, waitUntil: 'commit' });
  // eerste speelbare beeld = laadscherm klaar (startprompt zichtbaar: wereld gebouwd, voorgecompileerd, framelus loopt)
  await page.waitForFunction(() => { const p = document.querySelector('#title .press'); return p && !p.hidden; }, null, { timeout: 180000, polling: 100 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const firstPlayableMs = Date.now() - t0;
  await page.mouse.click(640, 360); await page.keyboard.press('w'); await page.waitForTimeout(500);
  await page.waitForTimeout(8000); // inregelen: shaders, schaduwcache, tegels, mensen
  const heap0 = await heapMB(cdp);
  // de geforceerde GC hierboven legt de pagina 120-240 ms stil; die ene lange frame hoort niet in het meetvenster
  // (was de 'één frame-hik van ~250 ms per run'): eerst twee frames laten lopen, dan pas meten vanaf een verse rAF
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.evaluate(() => { window.__perf?.reset(); const b = window.__bench; b.d = []; b.last = 0; b.on = true; });
  await page.waitForTimeout(SECS * 1000);
  const m = await page.evaluate(() => { window.__bench.on = false; return { d: window.__bench.d, perf: window.__perf?.report() ?? null }; });
  // rest van het heapvenster (doorlopen tot HEAP_SECS na heap0)
  await page.waitForTimeout(Math.max(0, HEAP_SECS - SECS) * 1000);
  const heap1 = await heapMB(cdp);
  await ctx.close();
  const d = m.d;
  const mean_ = mean(d);
  const p = m.perf ?? {};
  return {
    id: sc.id, naam: sc.naam, frames: d.length,
    fps: +(1000 / mean_).toFixed(1), frameMean: +mean_.toFixed(2), frameP95: +pct(d, 0.95).toFixed(2), frameP99: +pct(d, 0.99).toFixed(2),
    worst: +Math.max(0, ...d).toFixed(1), slow: d.filter((v) => v > 20).length,
    cpuMean: p.cpuMean ?? null, cpuP95: p.cpuP95 ?? null, calls: p.calls ?? null, triangles: p.triangles ?? null,
    firstPlayableMs, heapStartMB: +heap0.toFixed(1), heapEndMB: +heap1.toFixed(1), heapGrowthMB: +(heap1 - heap0).toFixed(1),
    errors: errors.length,
  };
}

function check(r, base) {
  const f = [];
  if (r.fps < budget.fpsMin) f.push(`fps ${r.fps} < ${budget.fpsMin}`);
  if (r.frameMean > budget.frameMeanMsMax + budget.vsyncToleranceMs) f.push(`frametijd gem. ${r.frameMean} > ${budget.frameMeanMsMax} (+${budget.vsyncToleranceMs} vsync) ms`);
  if (r.frameP95 > budget.frameP95MsMax) f.push(`p95 ${r.frameP95} > ${budget.frameP95MsMax} ms`);
  if (r.firstPlayableMs > budget.firstPlayableMsMax) f.push(`eerste speelbaar ${(r.firstPlayableMs / 1000).toFixed(1)} s > ${budget.firstPlayableMsMax / 1000} s`);
  if (r.heapGrowthMB > budget.heapGrowthMBMax) f.push(`heapgroei ${r.heapGrowthMB} > ${budget.heapGrowthMBMax} MB`);
  if (base) {
    const lim = 1 + budget.regressionPct / 100;
    for (const [k, l] of [['frameMean', 'frametijd gem.'], ['frameP95', 'p95'], ['cpuMean', 'CPU-tijd gem.'], ['calls', 'draw calls'], ['firstPlayableMs', 'eerste speelbaar']]) {
      if (base[k] && r[k] != null && r[k] > base[k] * lim) f.push(`${l} ${r[k]} vs baseline ${base[k]} (+${(((r[k] / base[k]) - 1) * 100).toFixed(1)} %)`);
    }
  }
  return f;
}

const browser = await chromium.launch({ args: GPU_ARGS });
const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {};
const results = [];
for (const sc of SCENARIOS) {
  if (ONLY && !ONLY.includes(sc.id)) continue;
  console.log('→', sc.naam);
  try { const r = await runScenario(browser, sc); r.fails = check(r, baseline[sc.id]); results.push(r); console.log(JSON.stringify(r)); }
  catch (e) { results.push({ id: sc.id, naam: sc.naam, fails: ['scenario mislukt: ' + String(e).slice(0, 200)] }); console.log('FOUT', e); }
}
await browser.close();

const md = [`# Benchmarkrapport (${new Date().toISOString().slice(0, 16)})`, '',
  `Build: ${BASE} · 1280x720 dpr 1 · dynres vast 1,0 · meetvenster ${SECS} s (frametijd), ${HEAP_SECS} s (heap, na GC) · budget: perf-budget.json`, '',
  '| Scenario | fps | frame gem. ms | p95 ms | p99 ms | worst ms | traag(>20) | CPU gem. ms | calls | driehoeken | eerste speelbaar s | heap Δ MB | status |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
for (const r of results) md.push(r.fps == null ? `| ${r.naam} | | | | | | | | | | | | FAIL ${r.fails.join('; ')} |`
  : `| ${r.naam} | ${r.fps} | ${r.frameMean} | ${r.frameP95} | ${r.frameP99} | ${r.worst} | ${r.slow} | ${r.cpuMean} | ${r.calls} | ${r.triangles} | ${(r.firstPlayableMs / 1000).toFixed(1)} | ${r.heapGrowthMB} | ${r.fails.length ? 'FAIL' : 'ok'} |`);
const fails = results.flatMap((r) => r.fails.map((f) => `${r.naam}: ${f}`));
md.push('', fails.length ? '## Overschrijdingen' : 'Alles binnen budget.', ...fails.map((f) => '- ' + f), '');
fs.mkdirSync(path.join(ROOT, '.superpowers'), { recursive: true });
fs.writeFileSync(path.join(ROOT, '.superpowers/bench-report.md'), md.join('\n'));
if (opt('save-baseline', false)) { const b = { ...baseline }; for (const r of results) if (r.fps != null) b[r.id] = r; fs.writeFileSync(BASELINE, JSON.stringify(b, null, 1)); console.log('baseline opgeslagen'); }
console.log(md.join('\n'));
if (fails.length && !opt('no-fail', false)) process.exit(1);
