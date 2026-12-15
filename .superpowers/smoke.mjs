import { chromium } from 'playwright';
import { GPU_ARGS } from '../scripts/lib/browserArgs.mjs';
const base = process.argv[2];
// vaste speldatum (21 juni) tenzij de URL zelf ?date= heeft, zodat regressies niet per seizoen wisselen
const qs = process.argv.slice(3).map((q) => (/[?&]date=/.test(q) ? q : `${q}${q.includes('?') ? '&' : '?'}date=2026-06-23`));
// Laadgrens ruim: onder machinebelasting (load > 50) duurt vite-optimalisatie + stadsladen 40-90 s. Overschrijfbaar: SMOKE_TIMEOUT=ms.
const LOAD_MS = Number(process.env.SMOKE_TIMEOUT) || 90000;
const b = await chromium.launch({ args: GPU_ARGS });
for (const q of qs) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(base + q, { timeout: LOAD_MS, waitUntil: 'domcontentloaded' }).catch((e) => errs.push('goto: ' + e.message.split('\n')[0])); await p.waitForFunction(() => document.body.innerText.includes('Klaar · 100%'), null, { timeout: LOAD_MS }).catch(() => errs.push(`niet geladen in ${LOAD_MS / 1000} s`)); await p.waitForTimeout(800);
  await p.keyboard.down('w'); await p.waitForTimeout(1500); await p.keyboard.up('w');
  if (q.includes('menu')) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); }
  console.log(q || '(default)', errs.length ? 'ERR ' + errs.slice(0, 3).join(' | ') : 'ok');
  await p.close();
}
await b.close();
