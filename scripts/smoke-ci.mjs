// Korte rooktest tegen de gebouwde versie (vite preview): het spel laadt, geen console-/paginafouten, de speler kan lopen
// en staat op de grond. Een paar spawn-URL's (standaardstart, fiets, een plek buiten het centrum).
// Gebruik: node scripts/smoke-ci.mjs [--url http://localhost:4173]   (GL=swiftshader zonder GPU; exitcode 1 bij FAIL)
import { launch, openGame, snapshot, sane, walk } from './lib/e2e.mjs';

const i = process.argv.indexOf('--url');
const base = i < 0 ? 'http://localhost:4173' : process.argv[i + 1];
const CASES = [
  { name: 'start', query: '' },
  { name: 'fiets', query: 'vervoer=fiets' },
  { name: 'Hoogkerk-kant', query: 'x=164&z=-285&h=0' },
];
const browser = await launch();
const fails = [];
for (const c of CASES) {
  const t0 = Date.now();
  const bad = [];
  try {
    const { page, errors, loadMs } = await openGame(browser, base, c.query);
    const a = await snapshot(page);
    // 'beweegt hij?', niet 'hoe snel': op SwiftShader (~2 fps) loopt de vaste stap achter, dus ruim de tijd (max 8 s × SLOW)
    const d = await walk(page, 'KeyW', 1.5, 8000);
    const b = await snapshot(page);
    bad.push(...sane(a, 'start: '), ...sane(b, 'na lopen: '));
    if (d < 1.5) bad.push(`speler kwam niet vooruit (${d.toFixed(1)} m)`);
    bad.push(...errors.slice(0, 3));
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${c.name} (geladen in ${(loadMs / 1000).toFixed(1)} s, totaal ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    await page.close();
  } catch (e) { bad.push(`uitzondering: ${e.message.split('\n')[0]}`); console.log(`FAIL ${c.name}`); }
  for (const m of bad) { console.log('   - ' + m); fails.push(`${c.name}: ${m}`); }
}
await browser.close();
console.log(fails.length ? `\nFAIL (${fails.length})` : '\nOK');
process.exit(fails.length ? 1 : 0);
