// Bouwfase van scripts/photo-facades.mjs: per gevel projecteren, uitlijnen, maskeren, fuseren, keuren; daarna atlassen + index.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import jpeg from 'jpeg-js';
import { cameraFor } from '../src/lib/photoMeta.js';
import { perturbCamera } from '../src/lib/photoCamera.js';
import { sampleFacade, facadePoint } from '../src/lib/photoProject.js';
import { rayBlocked, createFootprintIndex, createTreeIndex, treeBlocked } from '../src/lib/photoVisibility.js';
import { detectionRings, rasterizeRings, shouldMask } from '../src/lib/mvt.js';
import { toGray, axisScore, gradMag, ncc, bestShift, boundaryScore } from '../src/lib/photoAlign.js';
import { harmonize, fuseLayers, whiteBalance } from '../src/lib/photoFuse.js';
import { rowCoverage, qualityGate, removeSky } from '../src/lib/photoQuality.js';
import { fitScale } from '../src/lib/atlasPack.js';
import { encodeIndex } from '../src/lib/photoIndex.js';
import { recencyWeight } from '../src/lib/photoSelect.js';
import { contentGate, contentMetrics } from '../src/lib/photoContent.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CACHE = path.join(ROOT, '.cache/mapillary');
const PPM = 40, LOW = 8, ATLAS = 2048, MAX_ATLASES = 12, FADE = 0.8, MIN_PAIR_R = Number(process.env.PHOTO_MIN_PAIR_R ?? 0.3), ANCHOR_GAIN = Number(process.env.PHOTO_ANCHOR_GAIN ?? 1.3);
const REFINE = process.env.PHOTO_REFINE !== '0';
const ALLOW_PARTIAL = process.env.PHOTO_ALLOW_PARTIAL === '1';
const DEG = Math.PI / 180;

// ---------- beelden (LRU) ----------
const lru = new Map();
function loadImage(id) {
  if (lru.has(id)) { const v = lru.get(id); lru.delete(id); lru.set(id, v); return v; }
  const file = path.join(CACHE, 'img', `${id}.jpg`);
  if (!fs.existsSync(file)) return null;
  let img;
  try { img = jpeg.decode(fs.readFileSync(file), { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 1024 }); } catch { return null; }
  let mask = null;
  const det = path.join(CACHE, 'det', `${id}.json`);
  if (fs.existsSync(det)) {
    const rings = [];
    for (const d of JSON.parse(fs.readFileSync(det, 'utf8'))) {
      if (!shouldMask(d.value) || !d.geometry) continue;
      try { rings.push(...detectionRings(d.geometry)); } catch { /* kapotte geometrie: negeren */ }
    }
    if (rings.length) mask = rasterizeRings(rings, img.width >> 2, img.height >> 2, 2);
  }
  const v = { img, mask };
  lru.set(id, v);
  while (lru.size > 40) lru.delete(lru.keys().next().value);
  return v;
}

// ---------- hulp ----------
const shifted = (f, du) => {
  const dx = (f.b[0] - f.a[0]) / f.len, dz = (f.b[1] - f.a[1]) / f.len;
  return { ...f, a: [f.a[0] + dx * du, f.a[1] + dz * du], b: [f.b[0] + dx * du, f.b[1] + dz * du] };
};

/** Zichtbaarheid per gevelcel (0,5 m) -> wmap op gevelresolutie. */
function visibilityMap(index, trees, cam, f, W, H, y0, y1) {
  const cw = Math.max(1, Math.ceil(f.len / 0.5)), ch = Math.max(1, Math.ceil((y1 - y0) / 0.5));
  const cells = new Uint8Array(cw * ch);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const p = facadePoint(f, ((i + 0.5) / cw) * f.len, y1 - ((j + 0.5) / ch) * (y1 - y0), 0.05);
    cells[j * cw + i] = rayBlocked(index, cam.pos, p, { excludeId: f.id }) || treeBlocked(trees, cam.pos, p) ? 0 : 1;
  }
  const w = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) w[y * W + x] = cells[Math.min(ch - 1, Math.floor((y / H) * ch)) * cw + Math.min(cw - 1, Math.floor((x / W) * cw))];
  return w;
}

/** Zoek kleine rotatiecorrectie (yaw/pitch/roll ±2°) die de as-uitlijning maximaliseert; alleen bij duidelijke winst. */
function refineRotation(img, mask, cam, f, y0, y1) {
  const score = (c) => { const s = sampleFacade(img, c, f, { ppm: LOW, y0, y1, grid: 4, mask }); return axisScore(toGray(s.rgb, s.W * s.H), s.W, s.H, s.valid); };
  const base = score(cam);
  let best = { yaw: 0, pitch: 0, roll: 0, s: base };
  for (const yaw of [-2, -1, 0, 1, 2]) for (const pitch of [-2, -1, 0, 1, 2]) for (const roll of [-1, 0, 1]) {
    if (!yaw && !pitch && !roll) continue;
    const s = score(perturbCamera(cam, { yaw: yaw * DEG, pitch: pitch * DEG, roll: roll * DEG }));
    if (s > best.s + 1e-9) best = { yaw, pitch, roll, s };
  }
  const gain = best.s - base;
  if (gain < 0.03) return { cam, gain: 0, rot: [0, 0, 0], base };
  return { cam: perturbCamera(cam, { yaw: best.yaw * DEG, pitch: best.pitch * DEG, roll: best.roll * DEG }), gain, rot: [best.yaw, best.pitch, best.roll], base };
}

function lowGrad(s) {
  const g = gradMag(toGray(s.rgb, s.W * s.H), s.W, s.H);
  return g;
}

/** Vul ongedekte pixels (count 0) binnen de gevel met de dichtstbijzijnde gedekte pixel in dezelfde rij, anders kolom. */
function fillHoles(rgb, count, W, H) {
  const filled = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) filled[i] = count[i] ? 1 : 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) {
      let last = -1;
      for (let x = 0; x < W; x++) { const i = y * W + x; if (filled[i]) last = i; else if (last >= 0 && pass === 0) { rgb.copyWithin(i * 3, last * 3, last * 3 + 3); filled[i] = 2; } }
      last = -1;
      for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (filled[i] === 1) last = i; else if (!filled[i] && last >= 0) { rgb.copyWithin(i * 3, last * 3, last * 3 + 3); filled[i] = 2; } }
    }
    for (let x = 0; x < W; x++) {
      let last = -1;
      for (let y = H - 1; y >= 0; y--) { const i = y * W + x; if (filled[i]) last = i; else if (last >= 0) { rgb.copyWithin(i * 3, last * 3, last * 3 + 3); filled[i] = 2; } }
      last = -1;
      for (let y = 0; y < H; y++) { const i = y * W + x; if (filled[i]) last = i; else if (last >= 0) { rgb.copyWithin(i * 3, last * 3, last * 3 + 3); filled[i] = 2; } }
    }
  }
}

/**
 * Publiceer geen los fotovlak op een verder procedureel complex pand. Voor een eenvoudig rijpand met één
 * straatgevel verandert niets; bij meerdere straatgevels moet minstens `minimum` van de totale gevellengte
 * door goedgekeurde foto's worden gedragen.
 */
export function enforceBuildingCoverage(accepted, streetFacades, { minimum = 0.6 } = {}) {
  const total = new Map(), covered = new Map();
  for (const f of streetFacades) total.set(String(f.id), (total.get(String(f.id)) ?? 0) + Math.max(0, f.len ?? 0));
  for (const a of accepted) covered.set(String(a.f.id), (covered.get(String(a.f.id)) ?? 0) + Math.max(0, a.f.len ?? 0));
  const rejectedIds = new Set();
  for (const [id, length] of covered) if (length / Math.max(1e-9, total.get(id) ?? length) < minimum) rejectedIds.add(id);
  return { accepted: accepted.filter((a) => !rejectedIds.has(String(a.f.id))), rejectedIds };
}

// ---------- één gevel ----------
export function processFacade(f, recById, heights, index, trees, gateOpts = undefined) {
  const y0 = f.y0, y1 = f.y1;
  const layers = [], low = [];
  for (const p of f.picks) {
    const rec = recById.get(p.id);
    const L = rec && loadImage(p.id);
    if (!L) continue;
    let cam = cameraFor(rec, heights[p.id], L.img.width, L.img.height);
    const ref = REFINE ? refineRotation(L.img, L.mask, cam, f, y0, y1) : { cam, gain: 0, rot: [0, 0, 0] };
    cam = ref.cam;
    layers.push({ p, cam, rec, refine: ref, img: L.img, mask: L.mask });
  }
  if (!layers.length) return { ok: false, reason: 'geen-beelden' };
  // registratie in gevelruimte op lage resolutie (verschuiving ≤ ±1 m): paarsgewijs, anker = medoïde (meest overeenstemmend)
  const lows = layers.map((l) => sampleFacade(l.img, l.cam, f, { ppm: LOW, y0, y1, grid: 4, mask: l.mask }));
  const grads = lows.map(lowGrad);
  const N = layers.length, pair = [];
  for (let i = 0; i < N; i++) { pair.push([]); for (let j = 0; j < N; j++) pair[i].push(null); }
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const s = bestShift(grads[i], lows[i].valid, grads[j], lows[j].valid, lows[i].W, lows[i].H, LOW);
    pair[i][j] = s; pair[j][i] = { ...s, dx: -s.dx, dy: -s.dy };
  }
  let anchor = 0, bestSum = -Infinity;
  for (let i = 0; i < N; i++) {
    let sum = 0; for (let j = 0; j < N; j++) if (j !== i) sum += Math.max(0, pair[i][j].r);
    if (sum > bestSum + 1e-9) { bestSum = sum; anchor = i; }
  }
  for (let i = 0; i < N; i++) layers[i].shift = i === anchor ? { dx: 0, dy: 0, r: 1, margin: 0 } : pair[anchor][i];
  // bronnen die niet met het anker overeenkomen (verkeerde pose, ander pand, occlusie) vallen af
  const kept = layers.filter((l, i) => i === anchor || l.shift.r >= MIN_PAIR_R);
  kept.sort((a, b) => (a === layers[anchor] ? -1 : b === layers[anchor] ? 1 : 0));
  layers.length = 0; layers.push(...kept);
  // absolute positie van het anker: verschuif ±1 m (stappen 0,25 m) zodat pandgrenzen en goot op de beeldrand vallen
  const A = layers[0];
  const bscore = (du, dv) => { const s = sampleFacade(A.img, A.cam, shifted(f, du), { ppm: LOW, y0: y0 + dv, y1: y1 + dv, grid: 4, mask: A.mask }); return boundaryScore(toGray(s.rgb, s.W * s.H), s.W, s.H, s.valid); };
  const b0 = bscore(0, 0);
  let bb = { du: 0, dv: 0, s: b0 };
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    if (!i && !j) continue;
    const sc = bscore(i * 0.25, j * 0.25);
    if (sc > bb.s + 1e-9) bb = { du: i * 0.25, dv: j * 0.25, s: sc };
  }
  // onzeker (piek op de zoekgrens of te weinig winst): niet verschuiven
  const anchorShift = bb.s >= b0 * ANCHOR_GAIN && Math.abs(bb.du) < 1 && Math.abs(bb.dv) < 1 ? { du: bb.du, dv: bb.dv } : { du: 0, dv: 0 };
  // volle resolutie
  let ppm = PPM;
  if (f.len * ppm > 2040) ppm = 2040 / f.len;
  if ((y1 - y0) * ppm > 2040) ppm = 2040 / (y1 - y0);
  const full = [];
  for (const l of layers) {
    // verschuiving (dx, dy) px in lage resolutie: b(x+dx, y+dy) ≈ a(x, y) -> monster op gevel verschoven met +dx/LOW m en hoogte -dy/LOW m
    const du = l.shift.dx / LOW + anchorShift.du, dv = -l.shift.dy / LOW + anchorShift.dv;
    const fs2 = shifted(f, du);
    const s = sampleFacade(l.img, l.cam, fs2, { ppm, y0: y0 + dv, y1: y1 + dv, grid: 8, mask: l.mask });
    const wmap = visibilityMap(index, trees, l.cam, f, s.W, s.H, y0, y1);
    full.push({ ...s, weight: l.p.score, wmap, id: l.p.id, pxPerM: l.p.pxPerM });
  }
  const W = full[0].W, H = full[0].H, n = W * H;
  for (const L of full) for (let i = 0; i < n; i++) if (!L.wmap[i]) L.valid[i] = 0;
  harmonize(full, 0, n);
  const fused = fuseLayers(full, n);
  const sky = removeSky(fused.rgb, fused.count, W, H);
  whiteBalance(fused.rgb, fused.count, n, 0.5);
  const contributing = full.filter((L) => L.valid.some((v) => v));
  const pxPerM = contributing.reduce((s, L) => s + L.pxPerM * L.weight, 0) / Math.max(1e-9, contributing.reduce((s, L) => s + L.weight, 0));
  // as-uitlijning en consistentie op lage resolutie
  const lowF = sampleFused(fused, W, H, LOW / ppm);
  const axis = axisScore(lowF.g, lowF.W, lowF.H, lowF.valid);
  let consistency = null;
  if (contributing.length >= 2) {
    const fg = gradMag(lowF.g, lowF.W, lowF.H);
    const rs = [];
    for (const L of contributing) {
      const lo = sampleFused({ rgb: L.rgb, count: L.valid }, W, H, LOW / ppm);
      const r = ncc(fg, lowF.valid, gradMag(lo.g, lo.W, lo.H), lo.valid, lo.W, lo.H).r;
      if (r > -1) rs.push(r);
    }
    consistency = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null;
  }
  const rows = rowCoverage(fused.count, W, H);
  const gate = qualityGate({ rows, y0, y1, pxPerM, axis, consistency, sources: contributing.length }, gateOpts);
  const meta = { key: f.key, sky, anchorShift, dropped: N - layers.length, W, H, ppm, pxPerM, axis, consistency, n: contributing.length, coverage: gate.coverage, refine: layers.map((l) => ({ id: l.p.id, rot: l.refine.rot, gain: l.refine.gain, shift: [l.shift.dx, l.shift.dy, Math.round(l.shift.r * 100) / 100] })) };
  if (!gate.ok) return { ok: false, reason: gate.reason, meta, fused, W, H };
  // Een gedeeltelijke uitsnede kan technisch goed gedekt zijn, maar levert in het spel vaak een zichtbare
  // horizontale las met de procedurele bovenbouw op. Automatische productieruns vallen daarom standaard terug
  // op de generator; PHOTO_ALLOW_PARTIAL=1 blijft beschikbaar voor handmatige review-experimenten.
  if (gate.mode === 'partial' && !ALLOW_PARTIAL) return { ok: false, reason: 'automatisch-geen-partial', meta, fused, W, H };
  // uitsnede tot top (partial), gaten vullen, alfa-overgang bovenaan bij partial
  const topRows = Math.round((y1 - gate.top) * ppm);
  const H2 = H - topRows;
  const rgb = fused.rgb.slice(topRows * W * 3), count = fused.count.slice(topRows * W);
  fillHoles(rgb, count, W, H2);
  const rgba = new Uint8Array(W * H2 * 4);
  const fadeRows = gate.mode === 'partial' ? Math.min(H2, Math.round(FADE * ppm)) : 0;
  for (let y = 0; y < H2; y++) {
    const a = fadeRows && y < fadeRows ? Math.round((255 * (y + 0.5)) / fadeRows) : 255;
    for (let x = 0; x < W; x++) { const i = y * W + x; rgba[i * 4] = rgb[i * 3]; rgba[i * 4 + 1] = rgb[i * 3 + 1]; rgba[i * 4 + 2] = rgb[i * 3 + 2]; rgba[i * 4 + 3] = a; }
  }
  const content = contentMetrics(rgba, W, H2);
  const semantic = contentGate(content);
  const contentMeta = { ...meta, content };
  if (!semantic.ok) return { ok: false, reason: semantic.reason, meta: contentMeta, fused, W, H };
  const q = Math.max(0, Math.min(1, 0.4 * gate.coverage + 0.3 * Math.min(1, pxPerM / 60) + 0.3 * Math.min(1, (consistency ?? axis * 2))));
  return { ok: true, mode: gate.mode, top: gate.top, fade: fadeRows / ppm, rgba, valid: count, ppm, W, H: H2, q, sources: contributing.map((L) => L.id), meta: contentMeta };
}

/** Verklein rgb + count (geldig) naar schaal s -> grijs + valid. */
function sampleFused({ rgb, count }, W, H, s) {
  const w = Math.max(2, Math.round(W * s)), h = Math.max(2, Math.round(H * s));
  const g = new Float32Array(w * h), valid = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = Math.min(W - 1, Math.floor((x + 0.5) / s)), sy = Math.min(H - 1, Math.floor((y + 0.5) / s));
    const i = sy * W + sx;
    if (!count[i]) continue;
    g[y * w + x] = 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2];
    valid[y * w + x] = 1;
  }
  return { g, W: w, H: h, valid };
}

// ---------- PNG/WebP ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export function encodePng(rgba, W, H, channels = 4) {
  const raw = Buffer.alloc((W * channels + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * channels + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * W * channels, W * channels).copy(raw, y * (W * channels + 1) + 1); }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = channels === 4 ? 6 : 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Bilineair verkleinen van RGBA. */
function resizeRGBA(src, W, H, w, h) {
  if (w === W && h === H) return src;
  const out = new Uint8Array(w * h * 4);
  // eerst box-filter bij sterke verkleining via herhaald halveren
  let cur = src, cw = W, ch = H;
  while (cw >= w * 2 && ch >= h * 2) {
    const nw = cw >> 1, nh = ch >> 1, nx = new Uint8Array(nw * nh * 4);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let c = 0; c < 4; c++) {
      const i = ((2 * y) * cw + 2 * x) * 4 + c;
      nx[(y * nw + x) * 4 + c] = (cur[i] + cur[i + 4] + cur[i + cw * 4] + cur[i + cw * 4 + 4] + 2) >> 2;
    }
    cur = nx; cw = nw; ch = nh;
  }
  for (let y = 0; y < h; y++) {
    const sy = Math.min(ch - 1.001, Math.max(0, ((y + 0.5) * ch) / h - 0.5)), y0 = Math.floor(sy), fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = Math.min(cw - 1.001, Math.max(0, ((x + 0.5) * cw) / w - 0.5)), x0 = Math.floor(sx), fx = sx - x0;
      for (let c = 0; c < 4; c++) {
        const i = (y0 * cw + x0) * 4 + c, j = i + 4, k = i + cw * 4, l = k + 4;
        out[(y * w + x) * 4 + c] = (cur[i] * (1 - fx) + cur[j] * fx) * (1 - fy) + (cur[k] * (1 - fx) + cur[l] * fx) * fy;
      }
    }
  }
  return out;
}

// ---------- hoofdroutine ----------
export async function buildPhotoFacades({ area, run = area, sel, recs, city, out, limit = Infinity }) {
  const recById = new Map(recs.map((r) => [r.id, r]));
  const index = createFootprintIndex(city.buildings);
  const trees = createTreeIndex(city.props.filter((p) => p.kind === 'tree'));
  const fdir = path.join(CACHE, 'facades', run); fs.mkdirSync(fdir, { recursive: true });
  const prev = path.join(CACHE, 'fused', run); fs.rmSync(prev, { recursive: true, force: true }); fs.mkdirSync(prev, { recursive: true });
  // ruimtelijke volgorde (beeldcache-locaiteit), deterministisch
  const list = sel.facades.filter((f) => f.picks.length).sort((a, b) => Math.floor(a.mid[1] / 60) - Math.floor(b.mid[1] / 60) || a.mid[0] - b.mid[0] || a.key.localeCompare(b.key)).slice(0, limit);
  const reasons = {}, accepted = [], metas = [];
  reasons['geen-kandidaat'] = sel.facades.length - sel.facades.filter((f) => f.picks.length).length;
  const t0 = Date.now();
  for (let k = 0; k < list.length; k++) {
    const f = list[k];
    const r = processFacade(f, recById, sel.heights, index, trees);
    metas.push({ ...(r.meta ?? { key: f.key }), ok: r.ok, reason: r.reason ?? null, mode: r.mode ?? null });
    if (!r.ok) {
      reasons[r.reason] = (reasons[r.reason] ?? 0) + 1;
      if (r.fused && k < 400) writePreview(path.join(prev, `x-${r.reason}-${f.key.replace(':', '_')}.png`), r.fused, r.W, r.H);
    } else {
      fs.writeFileSync(path.join(fdir, `${f.key.replace(':', '_')}.rgba`), Buffer.from(r.rgba.buffer));
      accepted.push({ f, W: r.W, H: r.H, mode: r.mode, top: r.top, fade: r.fade, q: r.q, sources: r.sources });
      if (k < 400) fs.writeFileSync(path.join(prev, `ok-${f.key.replace(':', '_')}.png`), encodePng(r.rgba, r.W, r.H));
    }
    if (k % 10 === 0 || k === list.length - 1) process.stdout.write(`\rbouw: ${k + 1}/${list.length}, ${accepted.length} goedgekeurd, ${((Date.now() - t0) / 1000).toFixed(0)} s   `);
  }
  console.log();
  const complete = enforceBuildingCoverage(accepted, sel.facades);
  if (complete.rejectedIds.size) {
    for (const a of accepted.filter((item) => complete.rejectedIds.has(String(item.f.id)))) {
      const reason = 'onvolledig-pand';
      reasons[reason] = (reasons[reason] ?? 0) + 1;
      const m = metas.find((item) => item.key === a.f.key);
      if (m) { m.ok = false; m.reason = reason; m.mode = null; }
      const from = path.join(prev, `ok-${a.f.key.replace(':', '_')}.png`);
      const to = path.join(prev, `x-${reason}-${a.f.key.replace(':', '_')}.png`);
      if (fs.existsSync(from)) fs.renameSync(from, to);
    }
    accepted.length = 0;
    accepted.push(...complete.accepted);
  }
  // atlassen
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const rects = accepted.map((a) => ({ key: a.f.key, w: a.W, h: a.H }));
  const fit = accepted.length ? fitScale(rects, { size: ATLAS, pad: 4, maxAtlases: MAX_ATLASES }) : { scale: 1, rects: [], packed: { atlases: 0, placements: new Map() } };
  const atlases = Array.from({ length: fit.packed.atlases }, () => new Uint8Array(ATLAS * ATLAS * 4));
  const byKey = new Map(fit.rects.map((r) => [r.key, r]));
  const facades = [];
  for (const a of accepted) {
    const pl = fit.packed.placements.get(a.f.key), sz = byKey.get(a.f.key);
    const src = new Uint8Array(fs.readFileSync(path.join(fdir, `${a.f.key.replace(':', '_')}.rgba`)));
    const px = resizeRGBA(src, a.W, a.H, sz.w, sz.h);
    const A = atlases[pl.atlas];
    for (let y = -4; y < sz.h + 4; y++) for (let x = -4; x < sz.w + 4; x++) { // rand doortrekken (pad) tegen mipmap-lekken
      const sx = Math.max(0, Math.min(sz.w - 1, x)), sy = Math.max(0, Math.min(sz.h - 1, y));
      const X = pl.x + x, Y = pl.y + y;
      if (X < 0 || Y < 0 || X >= ATLAS || Y >= ATLAS) continue;
      A.set(px.subarray((sy * sz.w + sx) * 4, (sy * sz.w + sx) * 4 + 4), (Y * ATLAS + X) * 4);
    }
    const o = a.f.out ?? 0, nn = a.f.normal; // quad op het echte muurvlak
    facades.push({ id: a.f.id, seg: a.f.seg, a: [a.f.a[0] + nn[0] * o, a.f.a[1] + nn[1] * o], b: [a.f.b[0] + nn[0] * o, a.f.b[1] + nn[1] * o], normal: a.f.normal, y0: a.f.y0, top: a.top, fade: a.fade, mode: a.mode, atlas: pl.atlas, x: pl.x, y: pl.y, w: sz.w, h: sz.h, q: a.q, sources: a.sources });
  }
  const names = [];
  let bytes = 0;
  atlases.forEach((A, i) => {
    const png = path.join(CACHE, `atlas-${run}-${i}.png`);
    fs.writeFileSync(png, encodePng(A, ATLAS, ATLAS));
    const name = `atlas-${i}.webp`;
    try {
      execFileSync('cwebp', ['-quiet', '-q', '80', '-alpha_q', '90', '-m', '5', png, '-o', path.join(out, name)]);
    } catch {
      fs.copyFileSync(png, path.join(out, name.replace('.webp', '.png')));
      names.push(name.replace('.webp', '.png')); bytes += fs.statSync(path.join(out, name.replace('.webp', '.png'))).size; return;
    }
    names.push(name); bytes += fs.statSync(path.join(out, name)).size;
  });
  const images = new Map();
  for (const f of facades) for (const id of f.sources) { const r = recById.get(id); images.set(id, { creator: r?.creator ?? null, t: r?.t ?? null }); }
  const idx = encodeIndex({ size: ATLAS, atlases: names, facades, images });
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(idx));
  const qs = facades.map((f) => f.q).sort((a, b) => a - b);
  const buildingById = new Map(city.buildings.map((b) => [String(b.id), b]));
  const metaByKey = new Map(metas.map((m) => [m.key, m]));
  const results = sel.facades.map((f) => {
    const m = metaByKey.get(f.key);
    const b = buildingById.get(String(f.id));
    const previewFile = m ? path.join(prev, `${m.ok ? 'ok' : `x-${m.reason}`}-${f.key.replace(':', '_')}.png`) : null;
    return {
      key: f.key, id: String(f.id), name: b?.name ?? null, address: b?.address ?? null,
      midpoint: f.mid, candidates: f.cands ?? f.picks.length, selectedImages: f.picks.length,
      accepted: m?.ok ?? false, mode: m?.mode ?? null, reason: m?.ok ? null : m?.reason ?? (f.picks.length ? 'niet-verwerkt' : 'geen-kandidaat'),
      preview: previewFile && fs.existsSync(previewFile) ? path.relative(ROOT, previewFile) : null,
    };
  });
  const report = {
    area, run, output: path.relative(ROOT, out), previewDirectory: path.relative(ROOT, prev),
    buildings: [...new Set(sel.facades.map((f) => String(f.id)))].map((id) => ({ id, name: buildingById.get(id)?.name ?? null, address: buildingById.get(id)?.address ?? null })),
    streetFacades: sel.facades.length, withCandidates: list.length, accepted: facades.length,
    full: facades.filter((f) => f.mode === 'full').length, partial: facades.filter((f) => f.mode === 'partial').length,
    pct: Math.round((1000 * facades.length) / Math.max(1, sel.facades.length)) / 10, reasons, atlases: names.length, atlasScale: Math.round(fit.scale * 1000) / 1000,
    atlasBytes: bytes, indexBytes: fs.statSync(path.join(out, 'index.json')).size, images: images.size, creators: idx.creators.length,
    quality: qs.length ? { min: qs[0], p25: qs[Math.floor(qs.length / 4)], median: qs[Math.floor(qs.length / 2)], p75: qs[Math.floor((3 * qs.length) / 4)], max: qs.at(-1) } : null,
    results,
  };
  fs.writeFileSync(path.join(CACHE, `report-${run}.json`), JSON.stringify({ report, metas }, null, 1));
  writeReview(path.join(out, 'review.html'), report);
  console.log(JSON.stringify(report, null, 1));
  return report;
}

function writeReview(file, report) {
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const root = path.dirname(file);
  const cards = report.results.filter((r) => r.preview).map((r) => {
    const image = path.relative(root, path.join(ROOT, r.preview)).split(path.sep).join('/');
    const status = r.accepted ? 'goedgekeurd' : `afgekeurd: ${r.reason}`;
    return `<article class="${r.accepted ? 'ok' : 'no'}"><img src="${esc(image)}" alt="${esc(r.name ?? r.id)}"><div><b>${esc(r.name ?? r.id)}</b><br><code>${esc(r.key)}</code><br>${esc(status)} · ${r.selectedImages} beelden</div></article>`;
  }).join('\n');
  const html = `<!doctype html><meta charset="utf-8"><title>Fotogevel-review ${esc(report.run)}</title>
<style>body{font:15px system-ui;margin:24px;background:#161719;color:#eee}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px}article{background:#25272b;border:2px solid #555;border-radius:8px;overflow:hidden}article.ok{border-color:#47a96b}article.no{border-color:#b65e5e}img{display:block;width:100%;height:300px;object-fit:contain;background:#0d0e10}div{padding:12px}code{font-size:12px;color:#bbb}</style>
<h1>Fotogevel-audit</h1><p>${report.buildings.map((b) => esc(b.name ?? b.id)).join(' · ')}</p><p>${report.accepted} van ${report.withCandidates} verwerkte gevelvlakken automatisch goedgekeurd. Afwijzingen vallen zonder handwerk terug op de procedurele gevel; dit overzicht is alleen voor audit en fijnafstemming.</p><main>${cards || '<p>Geen previews beschikbaar.</p>'}</main>`;
  fs.writeFileSync(file, html);
}

function writePreview(file, fused, W, H) {
  const rgba = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { rgba[i * 4] = fused.rgb[i * 3]; rgba[i * 4 + 1] = fused.rgb[i * 3 + 1]; rgba[i * 4 + 2] = fused.rgb[i * 3 + 2]; rgba[i * 4 + 3] = fused.count[i] ? 255 : 60; }
  fs.writeFileSync(file, encodePng(rgba, W, H));
}

export { recencyWeight };
