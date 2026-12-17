// Automatische fotogevels uit Mapillary (taak 47): metadata -> straatgevels -> beeldselectie -> download -> projectie,
// uitlijning, maskers, fusie -> kwaliteitspoort -> atlassen + index in public/photo-facades/ (gitignored).
//   node scripts/photo-facades.mjs --area pilot|diepenring [--stage all|meta|select|download|build] [--limit n]
//     [--buildings BAG-ID,BAG-ID] [--output map] [--run naam] [--debug n]
// Token alleen uit MAPILLARY_ACCESS_TOKEN / .env.local (zie mapillary-fetch.mjs); nooit gelogd. Alle netwerkdata in .cache/mapillary/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import jpeg from 'jpeg-js';
import { loadToken } from './mapillary-fetch.mjs';
import { tileBbox, request, TokenError } from '../src/lib/mapillaryFetch.js';
import { unproject } from '../src/lib/mapillaryMatch.js';
import { DIEPENRING, inDiepenring } from '../src/lib/diepenring.js';
import { decodeBuildings } from '../src/lib/bag.js';
import { selectGroteMarktBuildings, styleFor } from '../src/facades-grotemarkt.js';
import { centroid } from '../src/lib/polygon.js';
import { META_FIELDS, metaRecord, cameraHeights, cameraFor } from '../src/lib/photoMeta.js';
import { createFootprintIndex } from '../src/lib/photoVisibility.js';
import { streetFacades, segmentEaveHeight, segmentWallOffset } from '../src/lib/photoFacadeGeom.js';
import { facadeMetrics, selectTopK, recencyWeight } from '../src/lib/photoSelect.js';
import { projectToPixel } from '../src/lib/photoCamera.js';
import { facadePoint } from '../src/lib/photoProject.js';
import { unpackCity } from '../src/lib/cityPack.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE = path.join(ROOT, '.cache/mapillary');
const OUT = path.join(ROOT, 'public/photo-facades');
const THUMB_W = 2048;

const AREAS = {
  // lokale rechthoeken [x0, z0, x1, z1]: Grote Markt, Oude Ebbingestraat, Vismarkt
  pilot: { boxes: [[-90, -40, 175, 180], [-90, -290, 50, -30], [-200, 160, 20, 310]] },
  diepenring: { polygon: DIEPENRING },
};

function args(argv) {
  const a = { area: 'pilot', stage: 'all', limit: Infinity, debug: 0, buildings: [], output: null, run: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i].replace(/^--/, '');
    const value = argv[++i];
    if (value == null) throw new Error(`Waarde ontbreekt voor --${k}`);
    if (['limit', 'debug'].includes(k)) a[k] = Number(value);
    else if (k === 'buildings') a.buildings = value.split(',').map((id) => id.trim()).filter(Boolean);
    else if (['area', 'stage', 'output', 'run'].includes(k)) a[k] = value;
    else throw new Error(`Onbekende optie --${k}`);
  }
  return a;
}

export function filterBuildings(sel, ids) {
  if (!ids?.length) return sel;
  const wanted = new Set(ids.map(String));
  return { ...sel, facades: sel.facades.filter((f) => wanted.has(String(f.id))) };
}

export function applyQualityScores(sel, recs, scores, { minimum = 0.35, maximumAngle = 40 } = {}) {
  const byId = new Map(recs.map((r) => [String(r.id), r]));
  for (const [id, quality] of scores) {
    const rec = byId.get(String(id));
    if (rec) rec.quality = Number.isFinite(quality) && quality > 0 ? quality : null;
  }
  return {
    ...sel,
    facades: sel.facades.map((f) => ({
      ...f,
      picks: f.picks
        .map((p) => {
          const quality = byId.get(String(p.id))?.quality ?? null;
          const qualityWeight = quality == null ? 1 : 0.5 + quality * 0.5;
          return { ...p, quality, score: p.score * qualityWeight };
        })
        .filter((p) => (p.quality == null || p.quality >= minimum) && (!Number.isFinite(p.angle) || p.angle <= maximumAngle))
        .sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id))),
    })),
  };
}

export function inArea(area, x, z, margin = 0) {
  const A = AREAS[area];
  if (A.boxes) return A.boxes.some(([x0, z0, x1, z1]) => x >= x0 - margin && x <= x1 + margin && z >= z0 - margin && z <= z1 + margin);
  if (margin === 0) return inDiepenring(x, z);
  // marge: punt of een van 8 buren binnen de ring
  for (let k = 0; k < 9; k++) { const dx = ((k % 3) - 1) * margin, dz = (Math.floor(k / 3) - 1) * margin; if (inDiepenring(x + dx, z + dz)) return true; }
  return false;
}

function areaBboxLocal(area, margin) {
  const A = AREAS[area];
  const pts = A.boxes ? A.boxes.flatMap(([x0, z0, x1, z1]) => [[x0, z0], [x1, z1]]) : A.polygon;
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  return [Math.min(...xs) - margin, Math.min(...zs) - margin, Math.max(...xs) + margin, Math.max(...zs) + margin];
}

export function makeThrottle(ms) {
  let next = 0;
  return async () => { const now = Date.now(); const at = Math.max(now, next); next = at + ms; if (at > now) await new Promise((r) => setTimeout(r, at - now)); };
}

let TOKEN = null;
const throttle = makeThrottle(220); // < 5 req/s
const scrub = (s) => (TOKEN ? String(s).replaceAll(TOKEN, '***') : String(s));
function token() {
  if (!TOKEN) { TOKEN = loadToken(); if (!TOKEN) { console.error('Geen Mapillary-token (MAPILLARY_ACCESS_TOKEN in .env.local).'); process.exit(2); } }
  return TOKEN;
}
const api = (url) => request(url, { token: token(), throttle, retries: 4, backoffMs: 1000 });

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
}

// ---------- 1. metadata (per tegel gecachet, hervatbaar) ----------
async function stageMeta(area) {
  const [x0, z0, x1, z1] = areaBboxLocal(area, 40);
  const sw = unproject(x0, z1), ne = unproject(x1, z0);
  const tiles = tileBbox({ minLon: sw.lon, minLat: sw.lat, maxLon: ne.lon, maxLat: ne.lat }, 0.0005).filter((t) => {
    const c = [(t.minLon + t.maxLon) / 2, (t.minLat + t.maxLat) / 2];
    const p = { x: (c[0] - 6.5665) * 66733, z: -(c[1] - 53.2194) * 111195 }; // ruwe lokale meters voor het tegelfilter
    return inArea(area, p.x, p.z, 80);
  });
  const dir = path.join(CACHE, 'tiles'); fs.mkdirSync(dir, { recursive: true });
  let done = 0, fetched = 0;
  await pool(tiles, 3, async (t) => {
    const key = [t.minLon, t.minLat, t.maxLon, t.maxLat].map((v) => v.toFixed(5)).join('_');
    const file = path.join(dir, `${key}.json`);
    if (!fs.existsSync(file)) {
      const b = [t.minLon, t.minLat, t.maxLon, t.maxLat].map((v) => v.toFixed(6)).join(',');
      let url = `https://graph.mapillary.com/images?fields=${META_FIELDS}&bbox=${b}&limit=2000`;
      const data = [];
      for (let p = 0; url && p < 50; p++) { const body = await api(url); data.push(...(body.data ?? [])); url = body.paging?.next ?? null; }
      fs.writeFileSync(file, JSON.stringify(data));
      fetched++;
    }
    if (++done % 25 === 0 || done === tiles.length) process.stdout.write(`\rmeta: tegel ${done}/${tiles.length} (${fetched} nieuw)   `);
  });
  console.log();
  const byId = new Map();
  for (const f of fs.readdirSync(dir)) {
    for (const raw of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) {
      const r = metaRecord(raw);
      if (r && !byId.has(r.id) && inArea(area, r.x, r.z, 40)) byId.set(r.id, r);
    }
  }
  const recs = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  fs.writeFileSync(path.join(CACHE, `meta-${area}.json`), JSON.stringify(recs));
  console.log(`meta: ${recs.length} beelden met pose in ${area}`);
  return recs;
}

// ---------- 2. straatgevels + selectie ----------
export function loadCity() {
  const city = unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8')));
  const buf = fs.readFileSync(path.join(ROOT, 'public/buildings.bin'));
  const raw = new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
  // buildings.bin v5: Int16 relatief t.o.v. b.o; decoderen naar meters
  const positions = decodeBuildings(raw, city.buildings);
  return { city, positions };
}

export function wallVerts(positions, b) {
  const s = 1, out = [];
  for (let i = b.wallStart; i < b.wallStart + b.wallCount; i += 3) out.push([positions[i] * s, positions[i + 1] * s, positions[i + 2] * s]);
  return out;
}

export function areaFacades(area, city, positions) {
  const gm = selectGroteMarktBuildings(city);
  const skip = new Set();
  for (const b of city.buildings) {
    if (b.landmark || b.source !== 'bag') skip.add(b.id);
    else { const st = styleFor(gm.get(b.id), b); if (st) skip.add(b.id); }
  }
  const index = createFootprintIndex(city.buildings);
  const inside = city.buildings.filter((b) => { const c = centroid(b.footprint); return inArea(area, c[0], c[1]); });
  const facades = streetFacades(inside, { roads: city.roads.filter((r) => ['road', 'pedestrian', 'cycleway'].includes(r.group)), plazas: city.plazas, footprintIndex: index, skip });
  const byId = new Map(city.buildings.map((b) => [b.id, b]));
  for (const f of facades) {
    const b = byId.get(f.id);
    const verts = wallVerts(positions, b);
    f.y1 = Math.round(segmentEaveHeight(verts, f.a, f.b, b.height ?? 10) * 100) / 100;
    f.out = Math.round(segmentWallOffset(verts, f.a, f.b, f.normal) * 100) / 100; // echte muur t.o.v. de footprint
    f.y0 = 0;
  }
  const skipped = city.buildings.filter((b) => skip.has(b.id) && (() => { const c = centroid(b.footprint); return inArea(area, c[0], c[1]); })()).length;
  return { facades, index, skipped };
}

function stageSelect(area, recs, city, positions) {
  const { facades, index, skipped } = areaFacades(area, city, positions);
  const heights = cameraHeights(recs);
  const cell = 40, grid = new Map();
  for (const r of recs) { const k = `${Math.floor(r.x / cell)},${Math.floor(r.z / cell)}`; let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(r); }
  const sel = [], reasons = {};
  for (const f of facades) {
    const cx = Math.floor(f.mid[0] / cell), cz = Math.floor(f.mid[1] / cell);
    const cands = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const r of grid.get(`${cx + i},${cz + j}`) ?? []) {
      const cam = cameraFor(r, heights.get(r.id), THUMB_W, Math.round((THUMB_W * r.h) / r.w));
      const m = facadeMetrics(cam, f, { y0: f.y0, y1: f.y1, footprintIndex: index, recency: recencyWeight(r.t) });
      if (m.ok) cands.push({ id: r.id, sequence: r.seq, x: r.x, z: r.z, score: m.score, pxPerM: m.pxPerM, angle: m.angle, dist: m.dist });
      else reasons[m.reason] = (reasons[m.reason] ?? 0) + 1;
    }
    const top = selectTopK(cands);
    sel.push({ ...f, cands: cands.length, picks: top });
  }
  const withPick = sel.filter((s) => s.picks.length).length;
  console.log(`select: ${facades.length} straatgevels (${skipped} panden overgeslagen: landmark/Grote Markt-skin), ${withPick} met ≥1 beeld; afwijzingen ${JSON.stringify(reasons)}`);
  const result = { area, heights: Object.fromEntries(heights), facades: sel };
  fs.writeFileSync(path.join(CACHE, `select-${area}.json`), JSON.stringify(result));
  return result;
}

// Quality score is nieuwere Mapillary-metadata. Bestaande tegelcaches missen dit veld; verrijk daarom alleen de
// daadwerkelijk geselecteerde beelden. Zo blijft een kleine gebouwenpilot snel en wordt de volledige cache herbruikbaar.
async function stageQuality(sel, recs) {
  const file = path.join(CACHE, 'quality-scores.json');
  let saved = {};
  if (fs.existsSync(file)) {
    try { saved = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { saved = {}; }
  }
  const ids = [...new Set(sel.facades.flatMap((f) => f.picks.map((p) => String(p.id))))].sort();
  const missing = ids.filter((id) => !Object.hasOwn(saved, id));
  await pool(missing, 3, async (id) => {
    const body = await api(`https://graph.mapillary.com/${id}?fields=quality_score`);
    saved[id] = Number.isFinite(body.quality_score) ? body.quality_score : null;
  });
  if (missing.length) fs.writeFileSync(file, JSON.stringify(saved));
  const scores = new Map(ids.map((id) => [id, saved[id]]));
  const enriched = applyQualityScores(sel, recs, scores);
  const rejected = sel.facades.reduce((n, f, i) => n + f.picks.length - enriched.facades[i].picks.length, 0);
  console.log(`quality: ${ids.length} beelden, ${missing.length} nieuw opgevraagd, ${rejected} op kwaliteit/kijkhoek afgewezen`);
  return enriched;
}

// ---------- 3. downloads: thumbs + detecties ----------
async function stageDownload(area, sel) {
  const ids = [...new Set(sel.facades.flatMap((f) => f.picks.map((p) => p.id)))].sort();
  const imgDir = path.join(CACHE, 'img'), detDir = path.join(CACHE, 'det');
  fs.mkdirSync(imgDir, { recursive: true }); fs.mkdirSync(detDir, { recursive: true });
  let done = 0, fail = 0;
  await pool(ids, 3, async (id) => {
    try {
      const f = path.join(imgDir, `${id}.jpg`);
      if (!fs.existsSync(f)) {
        const body = await api(`https://graph.mapillary.com/${id}?fields=thumb_2048_url`);
        if (!body.thumb_2048_url) throw new Error('geen thumb');
        await throttle();
        const r = await fetch(body.thumb_2048_url, { signal: AbortSignal.timeout(30000) }); // CDN: geen token
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        fs.writeFileSync(f + '.part', Buffer.from(await r.arrayBuffer()));
        fs.renameSync(f + '.part', f);
      }
      const d = path.join(detDir, `${id}.json`);
      if (!fs.existsSync(d)) {
        const body = await api(`https://graph.mapillary.com/${id}/detections?fields=value,geometry`);
        fs.writeFileSync(d, JSON.stringify(body.data ?? []));
      }
    } catch (e) {
      if (e instanceof TokenError) throw e;
      fail++; console.error(`\n${id}: ${scrub(e.message)}`);
    }
    if (++done % 25 === 0 || done === ids.length) process.stdout.write(`\rdownload: ${done}/${ids.length} (${fail} mislukt)   `);
  });
  console.log();
}

// ---------- debug: draadmodel van de gevel op het beeld ----------
function stageDebug(area, sel, recs, n) {
  const byId = new Map(recs.map((r) => [r.id, r]));
  const dir = path.join(CACHE, 'debug'); fs.mkdirSync(dir, { recursive: true });
  const list = sel.facades.filter((f) => f.picks.length).slice(0, n);
  for (const f of list) {
    for (const p of f.picks.slice(0, 2)) {
      const file = path.join(CACHE, 'img', `${p.id}.jpg`);
      if (!fs.existsSync(file)) continue;
      const img = jpeg.decode(fs.readFileSync(file), { useTArray: true, formatAsRGBA: true });
      const cam = cameraFor(byId.get(p.id), sel.heights[p.id], img.width, img.height);
      const dot = (pt, col) => { const q = projectToPixel(cam, pt); if (!q) return; const x = Math.round(q[0]), y = Math.round(q[1]); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= img.width || Y >= img.height) continue; const i = (Y * img.width + X) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; } };
      for (let u = 0; u <= f.len; u += 0.1) { dot(facadePoint(f, u, f.y0), [255, 0, 0]); dot(facadePoint(f, u, f.y1), [255, 0, 0]); for (let y = 3; y < f.y1; y += 3) dot(facadePoint(f, u, y), [255, 255, 0]); }
      for (let y = f.y0; y <= f.y1; y += 0.1) { dot(facadePoint(f, 0, y), [0, 255, 0]); dot(facadePoint(f, f.len, y), [0, 128, 255]); }
      fs.writeFileSync(path.join(dir, `${f.key.replace(':', '_')}-${p.id}.jpg`), jpeg.encode(img, 70).data);
    }
  }
  console.log(`debug: ${list.length} gevels -> ${path.relative(ROOT, dir)}`);
}

async function main() {
  let a;
  try { a = args(process.argv.slice(2)); }
  catch (e) { console.error(e.message); process.exit(1); }
  if (!AREAS[a.area]) { console.error(`Onbekend gebied ${a.area}`); process.exit(1); }
  const { city, positions } = loadCity();
  const metaFile = path.join(CACHE, `meta-${a.area}.json`), selFile = path.join(CACHE, `select-${a.area}.json`);
  try {
    const recs = a.stage === 'meta' || !fs.existsSync(metaFile) ? await stageMeta(a.area) : JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    if (a.stage === 'meta') return;
    let sel = a.stage === 'select' || !fs.existsSync(selFile) ? stageSelect(a.area, recs, city, positions) : JSON.parse(fs.readFileSync(selFile, 'utf8'));
    if (a.stage === 'select') return;
    if (a.buildings.length) {
      const known = new Set(city.buildings.map((b) => String(b.id)));
      const unknown = a.buildings.filter((id) => !known.has(id));
      if (unknown.length) throw new Error(`Onbekende BAG-id: ${unknown.join(', ')}`);
      sel = filterBuildings(sel, a.buildings);
      if (!sel.facades.length) throw new Error('Geen straatgevels gevonden voor de gekozen gebouwen.');
    }
    sel = await stageQuality(sel, recs);
    if (['all', 'download'].includes(a.stage)) await stageDownload(a.area, sel);
    if (a.debug) stageDebug(a.area, sel, recs, a.debug);
    if (['all', 'build'].includes(a.stage)) {
      const { buildPhotoFacades } = await import('./photo-facades-build.mjs');
      const run = a.run ?? (a.buildings.length ? `${a.area}-review` : a.area);
      const out = a.output ? path.resolve(ROOT, a.output) : a.buildings.length ? path.join(CACHE, 'review', run) : OUT;
      await buildPhotoFacades({ area: a.area, run, sel, recs, city, positions, out, limit: a.limit });
      console.log(`review: ${path.relative(ROOT, out)}`);
    }
  } catch (e) {
    console.error(`\n${e instanceof TokenError ? 'Tokenfout' : 'Fout'}: ${scrub(e.stack ?? e.message)}`);
    process.exit(e instanceof TokenError ? 3 : 1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
