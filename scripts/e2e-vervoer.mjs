// Integratietests voor vervoerwissels in het echte spel (Playwright, ?debug=1-haakjes):
//   A  lopen → fiets → respawn (R) → autorijden → fiets → auto terugroepen → lopen
//   B  bus instappen (E) → teleporteren → lopen;  bus → direct naar fiets (toets 3)
// Na elke stap: vervoersmodus, positie, grondhoogte (surfaceY) en pageerrors worden gecontroleerd.
// Gebruik: node scripts/e2e-vervoer.mjs [--url http://localhost:4173] [--only A|B]   (GL=swiftshader zonder GPU)
// Pure toestandsmachine: tests/vervoer.test.js. Exitcode 1 bij een fout.
import { launch, openGame, snapshot, sane, press, settle, walk, until, SLOW } from './lib/e2e.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const base = arg('url', 'http://localhost:4173'), only = arg('only', null);
const fails = [];
// op trage CI (E2E_SLOW) is een frame seconden lang en de dt per frame begrensd: dan alleen toetsen *dat* er beweging is
const MIN = (m) => (SLOW > 1 ? Math.min(m, 0.2) : m);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

async function step(page, errors, label, fn, expect = {}) {
  await fn();
  // wacht (op trage SwiftShader) tot de verwachte toestand er is, in plaats van één vaste wachttijd
  const s = await until(page, (x) => Object.entries(expect).every(([k, v]) => x[k] === v));
  const bad = [...sane(s, `${label}: `)];
  for (const [k, v] of Object.entries(expect)) if (s[k] !== v) bad.push(`${label}: ${k} = ${s[k]}, verwacht ${v}`);
  if (errors.length) bad.push(`${label}: ${errors.splice(0).join(' | ')}`);
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${label} → ${s.mode} (${s.x.toFixed(1)}, ${s.z.toFixed(1)}) y=${s.sy.toFixed(2)}`);
  fails.push(...bad);
  return s;
}

async function scenarioA(browser) {
  const { page, errors } = await openGame(browser, base);
  const s0 = await step(page, errors, 'A0 start', async () => {}, { mode: 'auto' });
  await step(page, errors, 'A1 lopen (1)', async () => { await press(page, 'Digit1'); await settle(page); }, { mode: 'lopen', foot: true });
  await step(page, errors, 'A2 fiets (3)', async () => { await press(page, 'Digit3'); await settle(page, 2500); }, { mode: 'fiets', bike: 'riding' });
  let d = 0;
  await step(page, errors, 'A3 fietsen (W)', async () => { d = await walk(page, 'KeyW', 1); }, { mode: 'fiets' });
  if (d < MIN(1)) fails.push(`A3: fiets kwam niet vooruit (${d.toFixed(1)} m)`);
  const s4 = await step(page, errors, 'A4 respawn (R)', async () => { await press(page, 'KeyR'); await settle(page, 1200); }, { mode: 'auto', foot: false, bike: 'foot' });
  if (dist(s4, s0) > 6) fails.push(`A4: respawn niet bij de start (${dist(s4, s0).toFixed(1)} m)`);
  await step(page, errors, 'A5 autorijden (W)', async () => { d = await walk(page, 'KeyW', 3); }, { mode: 'auto', foot: false });
  if (d < MIN(3)) fails.push(`A5: auto kwam niet vooruit (${d.toFixed(1)} m)`);
  await step(page, errors, 'A6 fiets vanuit auto (3)', async () => { await press(page, 'Digit3'); await settle(page, 2500); }, { mode: 'fiets', bike: 'riding' });
  await step(page, errors, 'A7 auto terugroepen (2)', async () => { await press(page, 'Digit2'); await settle(page, 1500); }, { mode: 'auto', foot: false, bike: 'foot' });
  await step(page, errors, 'A8 lopen (1)', async () => { await press(page, 'Digit1'); await settle(page); }, { mode: 'lopen', foot: true });
  await step(page, errors, 'A9 lopen (W)', async () => { d = await walk(page, 'KeyW', 1); }, { mode: 'lopen' });
  if (d < MIN(1)) fails.push(`A9: lopen kwam niet vooruit (${d.toFixed(1)} m)`);
  await page.close();
}

/** Zet de speler naast een bus met open deuren (de bus wordt vastgezet), geeft true als E-hint verschijnt. */
async function putBesideBus(page) {
  return page.evaluate(() => {
    const g = window.__game, ov = window.__ov;
    const buses = g.traffic.agents.filter((a) => a.kind === 'bus' && !a.removed);
    const w = g.onFoot.actor;
    for (const a of buses) {
      for (const side of [1, -1]) for (const along of [0, 2, -2, 4, -4, 6]) for (const off of [1.8, 2.5, 3.2]) {
        const fx = Math.sin(a.heading), fz = -Math.cos(a.heading), rx = Math.cos(a.heading), rz = Math.sin(a.heading);
        // het spel gebruikt heading met x = sin/z = -cos óf cos/sin; probeer beide assen
        for (const [ax, az, bx, bz] of [[fx, fz, rx, rz], [Math.cos(a.heading), Math.sin(a.heading), -Math.sin(a.heading), Math.cos(a.heading)]]) {
          a.dwell = 90; a.dwellTotal = Math.max(a.dwellTotal ?? 0, 90); a.speed = 0;
          g.onFoot.placeOnFoot({ x: a.x + ax * along + bx * off * side, z: a.z + az * along + bz * off * side, heading: 0 });
          if (ov.hint(g.onFoot.actor)) return { ok: true, bus: { x: a.x, z: a.z } };
        }
      }
    }
    return { ok: false, buses: buses.length };
  });
}

async function scenarioB(browser) {
  const { page, errors } = await openGame(browser, base);
  await step(page, errors, 'B1 lopen (1)', async () => { await press(page, 'Digit1'); await settle(page); }, { mode: 'lopen', foot: true });
  const put = await putBesideBus(page);
  if (!put.ok) { fails.push(`B2: geen bus gevonden waar je kunt instappen (${put.buses} bussen)`); await page.close(); return; }
  await settle(page, 400);
  await step(page, errors, 'B2 bus instappen (E)', async () => { await press(page, 'KeyE'); await settle(page, 800); }, { mode: 'bus', bus: true });
  await settle(page, 1500);
  const inBus = await snapshot(page);
  // teleporteren (zoals Verken/vastzitten): ver weg van de bus op een plek die begaanbaar is = de startplek
  const spawn = { x: 21.4, z: -17.4 };
  const s3 = await step(page, errors, 'B3 teleport uit de bus', async () => {
    await page.evaluate((p) => window.__game.onFoot.placeOnFoot({ ...p, heading: 0 }), spawn);
    await settle(page, 1500);
  }, { mode: 'lopen', foot: true, bus: false });
  if (s3.mode !== 'lopen') {
    // diagnose voor CI (niet lokaal te reproduceren): draait de vaste stap nog, en waar is de bus?
    const diag = await page.evaluate(() => {
      const g = window.__game, ov = window.__ov;
      return { paused: g.paused, riding: ov?.riding, active: g.onFoot.active, hidden: document.hidden, fps: g.fps ?? null };
    });
    fails.push(`B3 diagnose: ${JSON.stringify(diag)}`);
  }
  // ov.follow: wie > 40 m van de bus wordt gezet, stapt uit en blijft op de teleportplek (niet terug naar de busdeur)
  if (dist(s3, spawn) > 5) fails.push(`B3: speler staat niet op de teleportplek (${dist(s3, spawn).toFixed(1)} m ervandaan, ${dist(s3, inBus).toFixed(1)} m van de bus)`);
  if (dist(inBus, spawn) < 30) fails.push('B3: de bus stond te dicht bij de teleportplek om het te toetsen');
  let d = 0;
  await step(page, errors, 'B4 lopen (W)', async () => { d = await walk(page, 'KeyW', 1); }, { mode: 'lopen' });
  if (d < MIN(1)) fails.push(`B4: lopen na de bus kwam niet vooruit (${d.toFixed(1)} m)`);
  // opnieuw instappen en nu direct naar de fiets wisselen
  const put2 = await putBesideBus(page);
  if (put2.ok) {
    await settle(page, 400);
    await step(page, errors, 'B5 bus instappen (E)', async () => { await press(page, 'KeyE'); await settle(page, 800); }, { mode: 'bus', bus: true });
    await step(page, errors, 'B6 bus → fiets (3)', async () => { await press(page, 'Digit3'); await settle(page, 2500); }, { mode: 'fiets', bus: false, bike: 'riding' });
    await step(page, errors, 'B7 fiets → lopen (1)', async () => { await press(page, 'Digit1'); await settle(page); }, { mode: 'lopen', bike: 'foot' });
  } else fails.push('B5: tweede bus niet gevonden');
  await page.close();
}

const browser = await launch();
const t0 = Date.now();
try {
  if (!only || only === 'A') await scenarioA(browser);
  if (!only || only === 'B') await scenarioB(browser);
} catch (e) { fails.push(`uitzondering: ${e.message.split('\n')[0]}`); }
await browser.close();
console.log(`\n${fails.length ? 'FAIL' : 'OK'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
for (const f of fails) console.log(' - ' + f);
process.exit(fails.length ? 1 : 0);
