import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const URL = 'http://localhost:5179/';
const spots = [
  { name: 'spawn', query: '' },
  { name: 'martinitoren', query: '?x=70&z=120&h=0.42' },
  { name: 'academiegebouw', query: '?x=-267.9&z=5.6&h=0.49' },
  { name: 'straat', query: '?x=-71&z=31&h=1.19' },
  { name: 'auto', query: '?x=0&z=30&h=2.3' },
  { name: 'auto-front', query: '?cam=car&x=0&z=30&h=2.3' },
  { name: 'missie', query: '', press: 'w' },
  { name: 'aakerk', query: '?x=-246.2&z=373.1&h=-0.55' },
  ...['martinitoren', 'aakerk', 'academiegebouw', 'forum', 'stadhuis', 'korenbeurs', 'nieuwekerk', 'martinikerk']
    .map((id) => ({ name: `cam-${id}`, query: `?cam=${id}` })),
  { name: 'cam-academiegebouw-s', query: '?cam=academiegebouw&from=s' },
  { name: 'cam-korenbeurs-se', query: '?cam=korenbeurs&from=se' },
  { name: 'cam-korenbeurs-ne', query: '?cam=korenbeurs&from=ne' },
];

async function waitForServer(timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { if ((await fetch(URL)).ok) return; } catch { /* nog niet klaar */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('dev-server startte niet binnen 15 s');
}

const server = spawn('npx', ['vite', '--port', '5179', '--strictPort'], { stdio: 'ignore' });
let browser;
try {
  await waitForServer();
  await mkdir('docs/screenshots', { recursive: true });
  browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const spot of spots) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(URL + spot.query);
    await page.waitForSelector('canvas');
    await page.waitForTimeout(1500);
    await page.waitForTimeout(500);
    if (spot.press) { await page.keyboard.down(spot.press); await page.waitForTimeout(3500); await page.keyboard.up(spot.press); }
    await page.screenshot({ path: `docs/screenshots/${spot.name}.png` });
    console.log(`screenshot: docs/screenshots/${spot.name}.png`);
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
