// Gedeelde hulp voor de Playwright-scripts die het spel écht draaien (smoketest, vervoerwissels): browser starten,
// laden afwachten, console-/paginafouten verzamelen, toestand uitlezen via de ?debug=1-haakjes.
// GL=swiftshader (CI, geen GPU) wordt door GPU_ARGS opgepakt.
import { chromium } from 'playwright';
import { GPU_ARGS } from './browserArgs.mjs';

export const LOAD_MS = Number(process.env.E2E_TIMEOUT) || (process.env.GL === 'swiftshader' ? 240000 : 120000);
/** Vaste speldatum (middag, 23 juni) zodat de uitslag niet per seizoen of tijdstip wisselt; bussen rijden overdag. */
export const FIXED = 'date=2026-06-23&debug=1&fresh=1';

export async function launch() {
  return chromium.launch({ args: GPU_ARGS });
}

/** Opent het spel en wacht tot het geladen is. Geeft { page, errors } terug; fouten komen in `errors`. */
export async function openGame(browser, base, query = '', { width = 960, height = 540 } = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e.message).slice(0, 200)}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 200)}`); });
  const t0 = Date.now();
  await page.goto(`${base.replace(/\/$/, '')}/?${FIXED}${query ? '&' + query : ''}`, { timeout: LOAD_MS, waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.onFoot && window.__game?.car && window.__vervoer, null, { timeout: LOAD_MS });
  await page.waitForFunction(() => document.body.innerText.includes('Klaar · 100%'), null, { timeout: LOAD_MS }).catch(() => {});
  await page.waitForTimeout(800);
  await page.mouse.click(width / 2, height / 2); // titelscherm weg (focus op het spel)
  return { page, errors, loadMs: Date.now() - t0 };
}

/** Toestand in het spel: vervoersmodus, positie, grondhoogte, camera. Alles uit de debug-haakjes. */
export function snapshot(page) {
  return page.evaluate(() => {
    const g = window.__game, foot = g.onFoot.active;
    const p = foot ? g.onFoot.actor : g.car;
    const sy = window.__surfaceY ? window.__surfaceY(p.x, p.z) : NaN;
    const cam = g.camera.position;
    return {
      mode: window.__vervoer.mode, foot, x: p.x, z: p.z, speed: p.speed ?? 0, sy, camY: cam.y,
      bike: g.ride?.state ?? null, bus: !!window.__ov?.riding,
      title: document.title,
    };
  });
}

/** Controleert een snapshot op onzin (NaN, onder de grond, ver buiten de kaart). Geeft een lijst problemen. */
export function sane(s, label = '') {
  const out = [];
  if (![s.x, s.z, s.camY].every(Number.isFinite)) out.push(`${label}positie niet eindig`);
  if (!Number.isFinite(s.sy)) out.push(`${label}surfaceY niet eindig`);
  else if (s.camY < s.sy - 0.3) out.push(`${label}camera onder de grond (${(s.camY - s.sy).toFixed(1)} m)`);
  if (Math.hypot(s.x, s.z) > 20000) out.push(`${label}buiten de kaart (${s.x.toFixed(0)}, ${s.z.toFixed(0)})`);
  return out;
}

/** Wachttijd-factor: SwiftShader draait ~2 fps, de vaste simulatiestap loopt dan achter. */
export const SLOW = Number(process.env.E2E_SLOW) || (process.env.GL === 'swiftshader' ? 5 : 1);
/** Korte toetsdruk. Op SwiftShader (~500 ms per frame) minstens 700 ms, anders valt down+up tussen twee frames en mist het spel de toets. */
export const press = async (page, key, ms = 60) => { await page.keyboard.down(key); await page.waitForTimeout(SLOW > 1 ? Math.max(ms, 700) : ms); await page.keyboard.up(key); };
export const hold = async (page, key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
/** Wacht tot `ok(snapshot)` waar is (max `ms` × SLOW); geeft de laatste snapshot. */
export async function until(page, ok, ms = 10000) {
  const end = Date.now() + ms * SLOW;
  let s = await snapshot(page);
  while (!ok(s) && Date.now() < end) { await page.waitForTimeout(250); s = await snapshot(page); }
  return s;
}
export const settle = (page, ms = 1500) => page.waitForTimeout(ms * SLOW);
/** Houdt `key` ingedrukt tot de speler/auto minstens `min` m is verplaatst (max `ms` × SLOW). Geeft de afgelegde afstand. */
export async function walk(page, key, min, ms = 3000) {
  const a = await snapshot(page);
  await page.keyboard.down(key);
  let d = 0;
  for (let t = 0; t < ms * SLOW && d < min; t += 400) {
    await page.waitForTimeout(400);
    const b = await snapshot(page);
    d = Math.hypot(b.x - a.x, b.z - a.z);
  }
  await page.keyboard.up(key);
  await page.waitForTimeout(200 * SLOW);
  return d;
}
