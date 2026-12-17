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

const browser = await chromium.launch({ args: GPU_ARGS });
try {
  for (const p of points) {
    let pose;
    if (p.src.startsWith('mapillary:')) pose = mapillaryPose(p.src.slice(10), p);
    else if (p.src.startsWith('foto:')) {
      const photo = path.join(ROOT, '.cache', p.src.slice(5));
      const dim = execFileSync('magick', ['identify', '-format', '%w %h', photo]).toString().split(' ').map(Number);
      pose = { campos: p.campos, look: p.look, up: p.up ?? null, fov: Number(p.fov) || 50, photo, aspect: dim[0] / dim[1] };
    } else throw new Error(`onbekende bron ${p.src}`);
    const W = 1024, H = Math.round(W / pose.aspect);
    const hour = pose.t ? new Date(pose.t).toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hour12: false }) : '14:00';
    const q = `?campos=${pose.campos}&look=${pose.look}${pose.up ? `&up=${pose.up}` : ''}&fov=${pose.fov}&time=${p.time ?? hour}&clock=0&date=2026-06-23&fresh=1${extra}`;
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    page.on('pageerror', (e) => console.warn('  pagina-fout:', e.message));
    await page.goto(URL0 + q, { timeout: 240000 });
    await page.waitForFunction(() => globalThis.__loadTimes && globalThis.__loadTimes.some((t) => t.name === 'rest'), null, { timeout: 240000 }).catch(() => console.warn('  laden niet bevestigd'));
    await page.waitForTimeout(4000);
    await page.evaluate(() => { // alleen het beeld: overlays (fps, wat-is-nieuw, meldingen) weg
      for (const e of document.body.querySelectorAll('*')) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas') && getComputedStyle(e).position === 'fixed') e.style.display = 'none';
    });
    await page.waitForTimeout(300);
    const shot = path.join(outDir, `spel-${p.n}.png`);
    await page.screenshot({ path: shot });
    await page.close();
    const out = path.join(outDir, `vergelijk-${p.n}.png`);
    const lab = (t) => ['-gravity', 'NorthWest', '-fill', 'yellow', '-undercolor', '#0008', '-font', FONT, '-pointsize', '22', '-annotate', '+8+8', t];
    execFileSync('magick', [
      '(', pose.photo, '-resize', `${W}x${H}!`, ...lab(`foto ${p.src}`), ')',
      '(', shot, ...lab('spel'), ')',
      '(', pose.photo, '-resize', `${W}x${H}!`, shot, '-compose', 'blend', '-define', 'compose:args=50', '-composite', ...lab('overlay 50%'), ')',
      '+append', out,
    ]);
    console.log(`${p.n}: ${path.relative(ROOT, out)}  ${q}`);
  }
} finally { await browser.close(); }
