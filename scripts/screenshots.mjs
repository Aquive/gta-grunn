import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const URL = 'http://localhost:5179/';
const spots = [
  { name: 'spawn', keys: [] },
  { name: 'oost-naar-martini', keys: [['KeyW', 3000]] },
  { name: 'west-naar-academie', keys: [['KeyA', 900], ['KeyW', 5000]] },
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
    await page.goto(URL);
    await page.waitForSelector('canvas');
    await page.waitForTimeout(1500);
    for (const [key, ms] of spot.keys) {
      await page.keyboard.down(key);
      await page.waitForTimeout(ms);
      await page.keyboard.up(key);
    }
    await page.waitForTimeout(500);
    await page.screenshot({ path: `docs/screenshots/${spot.name}.png` });
    console.log(`screenshot: docs/screenshots/${spot.name}.png`);
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
