import { chromium } from 'playwright';
import { GPU_ARGS } from '../scripts/lib/browserArgs.mjs';
const port = 5234;
const runs = JSON.parse(process.argv[2]); // [{q, shot?}]
const b = await chromium.launch({ args: GPU_ARGS });
for (const r of runs) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:${port}/?debug=1&fresh=1&${r.q}`, { timeout: 240000 });
  await p.waitForTimeout(25000); await p.mouse.click(640, 360); await p.keyboard.press('w'); await p.waitForTimeout(3000);
  const m = await p.evaluate(() => new Promise((res) => {
    const g = window.__game; let n = 0; const t0 = performance.now();
    const f = () => { n++; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else res({ fps: n / 4, calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles, hours: g.day.hours }); };
    requestAnimationFrame(f);
  }));
  console.log(r.q, JSON.stringify(m));
  if (r.shot) await p.screenshot({ path: r.shot });
  await p.close();
}
await b.close();
