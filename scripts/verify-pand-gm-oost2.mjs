// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// (variant voor gm-oost2: viewport = beeldverhouding van de foto, zodat portretfoto's niet scheeftrekken)
// Vergelijkingsbeelden voor een gebakken pand (docs/panden.md): per referentiestandpunt uit docs/panden/<pand>.md
// een shot in het spel vanaf hetzelfde standpunt, naast de foto en als 50 %-overlay in
// .cache/panden/<pand>/vergelijk-<n>.png (gitignored: de foto's mogen niet in git).
//
//   node scripts/verify-pand.mjs drie-gezusters [--url http://localhost:5254/] [--only 1,3] [--extra "?panden=0"]
//
// Standpunten staan in docs/panden/<pand>.md in een blok ```standpunten (één per regel):
//   <n> mapillary:<id> [h=<m>] [dx=<m>] [dz=<m>] [yaw=<graden>] [pitch=<graden>]  → pose uit .cache/mapillary/meta-diepenring.json
//   <n> foto:<pad onder .cache/> campos=x,h,z look=x,h,z [fov=<graden>]                → eigen standpunt (bv. Commons)
// De dev-server moet draaien (npx vite --port 5254 --strictPort).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { GPU_ARGS } from './lib/browserArgs.mjs';
import { rotationMatrix } from '../src/lib/photoCamera.js';
import { poseFromOpenSfm } from '../src/lib/camPose.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const pand = args.find((a) => !a.startsWith('--'));
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
if (!pand) { console.error('gebruik: node scripts/verify-pand.mjs <pand> [--url ..] [--only 1,2] [--extra "&x=y"]'); process.exit(1); }
const URL0 = opt('url', 'http://localhost:5254/');
const only = opt('only', null)?.split(',').map(Number);
const extra = opt('extra', '');
const FONT = '/System/Library/Fonts/Supplemental/Arial.ttf';

/** Standpunten uit het ```standpunten-blok van de pand-doc. */
export function parseStandpunten(md) {
  const m = md.match(/```standpunten\n([\s\S]*?)```/);
  if (!m) return [];
  return m[1].split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
    const [n, src, ...rest] = l.split(/\s+/);
    const kv = Object.fromEntries(rest.map((t) => t.split('=')).map(([a, ...b]) => [a, b.join('=')]));
    return { n: Number(n), src, ...kv };
  });
}

let meta = null;
function mapillaryPose(id, o) {
  meta ??= new Map(JSON.parse(fs.readFileSync(path.join(ROOT, '.cache/mapillary/meta-diepenring.json'), 'utf8')).map((r) => [String(r.id), r]));
  const r = meta.get(String(id));
  if (!r) throw new Error(`mapillary ${id} niet in meta-diepenring.json`);
  let R = rotationMatrix(r.rot);
  // handmatige correctie (de SfM-pose kan een paar graden/meters afwijken): yaw om de verticaal, pitch om camera-x
  const yaw = ((Number(o.yaw) || 0) * Math.PI) / 180, pitch = ((Number(o.pitch) || 0) * Math.PI) / 180;
  if (yaw || pitch) R = adjust(R, yaw, pitch);
  const h = o.h ? Number(o.h) : Math.min(5, Math.max(1.2, r.alt ?? 1.6));
  const pose = poseFromOpenSfm({ x: r.x + (Number(o.dx) || 0), z: r.z + (Number(o.dz) || 0), h, R, focal: r.cp[0], width: r.w, height: r.h });
  return { ...pose, photo: path.join(ROOT, '.cache/mapillary/img', `${id}.jpg`), t: r.t, aspect: r.w / r.h };
}

/** R (wereld ENU → camera) bijdraaien: yaw om ENU-z (omhoog), pitch om de camera-x-as. */
function adjust(R, yaw, pitch) {
  const mul = (A, B) => { const C = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[i * 3 + j] += A[i * 3 + k] * B[k * 3 + j]; return C; };
  const c = Math.cos(yaw), s = Math.sin(yaw), Rz = [c, -s, 0, s, c, 0, 0, 0, 1]; // wereld draaien = R · Rz
  const cp = Math.cos(pitch), sp = Math.sin(pitch), Rx = [1, 0, 0, 0, cp, -sp, 0, sp, cp];
  return mul(Rx, mul(R, Rz));
}

const doc = fs.readFileSync(path.join(ROOT, 'docs/panden', `${pand}.md`), 'utf8');
const points = parseStandpunten(doc).filter((p) => !only || only.includes(p.n));
if (!points.length) { console.error(`geen standpunten in docs/panden/${pand}.md`); process.exit(1); }
const outDir = path.join(ROOT, '.cache/panden', pand);
fs.mkdirSync(outDir, { recursive: true });

const poses = points.map((p) => {
  if (p.src.startsWith('mapillary:')) return mapillaryPose(p.src.slice(10), p);
  if (p.src.startsWith('foto:')) {
    const photo = path.join(ROOT, '.cache', p.src.slice(5));
    const dim = execFileSync('magick', ['identify', '-format', '%w %h', photo]).toString().split(' ').map(Number);
    return { campos: p.campos, look: p.look, up: p.up ?? null, fov: Number(p.fov) || 50, photo, aspect: dim[0] / dim[1], r: p.r ? Number(p.r) : null };
  }
  throw new Error(`onbekende bron ${p.src}`);
});
const HMAX = 1000; // portretfoto's: viewport krijgt de beeldverhouding van de foto (variant van verify-pand.mjs)
const dims = (pose) => (pose.aspect >= 1 ? [Math.round(768 * pose.aspect), 768] : [Math.round(HMAX * pose.aspect), HMAX]);
const camQ = (pose) => `?campos=${pose.campos}&look=${pose.look}${pose.up ? `&up=${pose.up}` : ''}&fov=${pose.fov}`;
const time = opt('time', '14:00');
const browser = await chromium.launch({ args: GPU_ARGS });
try {
  // één keer laden (≈ 1–2 min), daarna per standpunt alleen de camera verzetten (window.__setCamPose, alleen dev)
  const page = await browser.newPage({ viewport: { width: dims(poses[0])[0], height: dims(poses[0])[1] } });
  page.on('pageerror', (e) => console.warn('  pagina-fout:', e.message));
  await page.goto(URL0 + camQ(poses[0]) + `&time=${time}&clock=0&date=2026-06-23&fresh=1${extra}`, { timeout: 300000 });
  await page.waitForFunction(() => globalThis.__loadTimes?.some((t) => t.name === 'rest'), null, { timeout: 300000 }).catch(() => console.warn('  laden niet bevestigd'));
  await page.waitForTimeout(3000);
  await page.evaluate(() => { // alleen het beeld: overlays (fps, wat-is-nieuw, meldingen) weg
    const st = document.createElement('style'); st.textContent = 'body > *:not(#app) { visibility: hidden !important }'; document.head.appendChild(st);
    for (const e of document.body.querySelectorAll('*')) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas') && getComputedStyle(e).position === 'fixed') e.style.display = 'none';
  });
  for (const [i, p] of points.entries()) {
    const pose = poses[i];
    const [W, H] = dims(pose);
    // r = rij (0..1 van boven) waar de optische as/horizon in de foto ligt (shiftlens/rechtgezette foto): horizontale blik,
    // groter beeld renderen en bijsnijden
    let rp = pose, HB = H;
    if (pose.r) {
      const f = 0.5 / Math.tan((pose.fov * Math.PI) / 360), m = Math.max(pose.r, 1 - pose.r);
      rp = { ...pose, fov: (2 * Math.atan(m / f) * 180) / Math.PI };
      HB = Math.round(2 * m * H);
    }
    await page.setViewportSize({ width: W, height: HB });
    await page.evaluate((q) => globalThis.__setCamPose?.(q), camQ(rp));
    await page.waitForTimeout(2500); // schaduwcache en LOD's volgen de camera
    const shot = path.join(outDir, `spel-${p.n}.png`);
    await page.screenshot({ path: shot });
    if (pose.r) execFileSync('magick', [shot, '-gravity', pose.r >= 0.5 ? 'North' : 'South', '-crop', `${W}x${H}+0+0`, '+repage', shot]);
    const out = path.join(outDir, `vergelijk-${p.n}.png`);
    const lab = (t) => ['-gravity', 'NorthWest', '-fill', 'yellow', '-undercolor', '#0008', '-font', FONT, '-pointsize', '22', '-annotate', '+8+8', t];
    execFileSync('magick', [
      '(', pose.photo, '-resize', `${W}x${H}!`, ...lab(`foto ${p.src}`), ')',
      '(', shot, ...lab('spel'), ')',
      '(', pose.photo, '-resize', `${W}x${H}!`, shot, '-compose', 'blend', '-define', 'compose:args=50', '-composite', ...lab('overlay 50%'), ')',
      '+append', out,
    ]);
    console.log(`${p.n}: ${path.relative(ROOT, out)}  ${camQ(pose)}`);
  }
  await page.close();
} finally { await browser.close(); }
