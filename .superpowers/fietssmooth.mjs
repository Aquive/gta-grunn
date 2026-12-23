// Rooktest fiets-smooth: per beeld koers/stuur/helling loggen tijdens een A-tik (node .superpowers/fietssmooth.mjs <poort>)
import { chromium } from 'playwright';
import { GPU_ARGS } from '../scripts/lib/browserArgs.mjs';
const port = process.argv[2] || 5232, cam = process.argv[3] || 'fp';
const b = await chromium.launch({ args: GPU_ARGS });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
await p.goto(`http://localhost:${port}/?x=-297&z=305&h=${process.argv[4] || 3}&fietscam=${cam}&vervoer=fiets&debug=1`, { timeout: 180000 });
await p.waitForFunction(() => window.__game?.ride, null, { timeout: 120000 });
await p.waitForTimeout(8000);
await p.mouse.click(640, 360); await p.keyboard.down('w'); await p.waitForTimeout(300); await p.keyboard.up('w');
await p.waitForTimeout(1500);
console.log('state', await p.evaluate(() => window.__game.ride.state));
await p.evaluate(() => {
  const g = window.__game, rows = (window.__log = []);
  const loop = (t) => { const k = g.ride.bike, c = g.camera; if (k) { const e = new (c.rotation.constructor)().setFromQuaternion(c.quaternion, 'YXZ'); rows.push([t, k.yaw, k.turn, k.rate ?? 0, k.bank, g.ride.speed, e.y, e.z]); } if (rows.length < 400) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
await p.keyboard.down('w'); await p.waitForTimeout(2500);
await p.keyboard.down('a'); await p.waitForTimeout(300); await p.keyboard.up('a');
await p.waitForTimeout(1200); await p.keyboard.up('w');
const rows = await p.evaluate(() => window.__log);
const t0 = rows[0][0];
let maxJump = 0, maxCamJump = 0, maxTurn = 0;
for (let i = 1; i < rows.length; i++) {
  const dt = (rows[i][0] - rows[i - 1][0]) / 1000 || 1 / 60;
  const r0 = rows[i - 1][3], r1 = rows[i][3]; maxJump = Math.max(maxJump, Math.abs(r1 - r0));
  if (i > 1) { const w0 = (rows[i - 1][6] - rows[i - 2][6]) / ((rows[i - 1][0] - rows[i - 2][0]) / 1000 || 1 / 60), w1 = (rows[i][6] - rows[i - 1][6]) / dt; if (Math.abs(w1) < 10 && Math.abs(w0) < 10) maxCamJump = Math.max(maxCamJump, Math.abs(w1 - w0)); }
  maxTurn = Math.max(maxTurn, Math.abs(rows[i][2]));
}
const turnRows = rows.filter((r, i) => i % 4 === 0 && r[0] - t0 > 2300 && r[0] - t0 < 3600);
for (const r of turnRows) console.log(((r[0] - t0) / 1000).toFixed(3), 'yaw', r[1].toFixed(3), 'stuur°', (r[2] * 57.3).toFixed(1), 'rate', r[3].toFixed(2), 'bank°', (r[4] * 57.3).toFixed(1), 'v', r[5].toFixed(2), 'camYaw', r[6].toFixed(3), 'camRol°', (r[7] * 57.3).toFixed(1));
console.log(JSON.stringify({ frames: rows.length, fps: (rows.length / ((rows.at(-1)[0] - t0) / 1000)).toFixed(1), maxRateJumpPerFrame: maxJump.toFixed(3), maxCamYawRateJump: maxCamJump.toFixed(3), maxStuurDeg: (maxTurn * 57.3).toFixed(1), errors }));
await b.close();
