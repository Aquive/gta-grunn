import { chromium } from 'playwright';
import { GPU_ARGS } from '../scripts/lib/browserArgs.mjs';
const b = await chromium.launch({ args: GPU_ARGS });
for (let k = 0; k < 2; k++) {
  const p = await b.newPage(); const t = Date.now(); const marks = [];
  p.on('console', (m) => m.text().includes('[load]') && marks.push(((Date.now() - t) / 1000).toFixed(1) + ' ' + m.text()));
  await p.goto(process.argv[2]);
  await p.waitForFunction(() => document.body.innerText.includes('Klaar · 100%'), null, { timeout: 90000 });
  console.log('run', k, ((Date.now() - t) / 1000).toFixed(1), 's'); marks.forEach((m) => console.log('  ', m));
  await p.close();
}
await b.close();
