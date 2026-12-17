// Experiment met een gevel: kies de beste 3 beelden voor een pand (afstand/hoek/zichtlijn), download ze
// en rectificeer het beste naar een frontale textuur .cache/mapillary/textures/<pandId>.png.
//   node scripts/mapillary-experiment.mjs [--data data/mapillary/groningen-0.0005.json] [--pand 2384]
//        [--corners corners.json]   (handmatig: {"imageId":"...","corners":[[u,v],[u,v],[u,v],[u,v]]} = LB,RB,RO,LO in beeldpixels, volgorde TL,TR,BR,BL)
//        [--fov 70] [--camh 2.3] [--facade-min 6]
// Schrijft ook .cache/mapillary/experiment.json (voor de viewer) en .cache/mapillary/textures/manifest.json (voor ?mlytex=1).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { project } from '../src/lib/coords.js';
import { centroid } from '../src/lib/polygon.js';
import { createRoadIndex, nearestRoadSegment } from '../src/lib/nearestRoad.js';
import { matchImagesToFacade, pickBestImages } from '../src/lib/mapillaryMatch.js';
import { estimateFacadeCorners } from '../src/lib/homography.js';
import { unpackCity } from '../src/lib/cityPack.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, '.cache/mapillary');
const a = {};
for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const pandId = String(a.pand ?? '0014100010938867'); // standaard: Goudkantoor
const dataFile = path.resolve(ROOT, a.data ?? 'data/mapillary/groningen-0.0005.json');
const FOV = Number(a.fov ?? 70), CAMH = Number(a.camh ?? 2.3), MINLEN = Number(a['facade-min'] ?? 6);

const city = unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8')));
const b = city.buildings.find((x) => String(x.id) === pandId);
if (!b) { console.error(`Pand ${pandId} niet gevonden`); process.exit(1); }
const roadIndex = createRoadIndex(city.roads);

// Gevel: langste footprint-rand (>= MINLEN) die binnen 25 m van een benoemde weg ligt.
let facade = null;
for (let i = 0; i < b.footprint.length - 1; i++) {
  const p = b.footprint[i], q = b.footprint[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const seg = len >= MINLEN ? nearestRoadSegment(roadIndex, mid[0], mid[1], 25) : null;
  if (seg && (!facade || len > facade.len)) facade = { a: p, b: q, mid, len, road: seg.name, height: b.height ?? 10 };
}
if (!facade) { console.error('Geen straatgevel gevonden'); process.exit(1); }
console.log(`Pand ${pandId}${b.name ? ' (' + b.name + ')' : ''}: gevel ${facade.len.toFixed(1)} m aan ${facade.road}, hoogte ${facade.height} m`);

const raw = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const images = (raw.images ?? []).filter((i) => i.lon != null).map((i) => {
  const p = project(i.lat, i.lon);
  return { ...i, x: p.x, z: p.z, angle: i.computed_compass_angle ?? i.compass_angle, isPano: i.is_pano, captured: i.captured_at };
});
// Gevelnormaal moet naar de straat wijzen: kijk alleen vanaf de kant waar de weg ligt.
const cen = centroid(b.footprint);
const others = city.buildings.filter((o) => String(o.id) !== pandId && Math.hypot(centroid(o.footprint)[0] - facade.mid[0], centroid(o.footprint)[1] - facade.mid[1]) < 80).map((o) => o.footprint);
const dx = facade.b[0] - facade.a[0], dz = facade.b[1] - facade.a[1];
let n = [dz, -dx]; if ((facade.mid[0] - cen[0]) * n[0] + (facade.mid[1] - cen[1]) * n[1] < 0) n = [-n[0], -n[1]];
const outside = images.filter((i) => (i.x - facade.mid[0]) * n[0] + (i.z - facade.mid[1]) * n[1] > 0);
const matches = matchImagesToFacade(facade.mid, outside);
const picks = pickBestImages(matches, others, 3, facade.mid);
console.log(`${matches.length} beelden voldoen aan afstand/hoek, ${picks.length} gekozen na zichtlijncheck`);
if (!picks.length) { console.error('Geen bruikbare beelden voor deze gevel.'); process.exit(3); }

fs.mkdirSync(path.join(CACHE, 'experiment'), { recursive: true });
fs.mkdirSync(path.join(CACHE, 'textures'), { recursive: true });
const res = [];
for (const p of picks) {
  const url = p.thumb_2048_url ?? p.thumb_1024_url;
  const file = path.join(CACHE, 'experiment', `${p.id}.jpg`);
  try {
    if (!fs.existsSync(file)) { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); }
    res.push({ p, file });
  } catch (e) { console.error(`download ${p.id} mislukt: ${e.message}`); }
  console.log(`  ${p.id}: ${p.dist.toFixed(1)} m, ${p.angleOff?.toFixed(0) ?? 'pano'} graden af, ${p.creator?.username ?? p.creator?.id}, ${new Date(p.captured).toISOString().slice(0, 10)}`);
}
const slim = (p) => ({ id: p.id, x: p.x, z: p.z, dist: p.dist, angleOff: p.angleOff, angle: p.angle, creator: p.creator, captured_at: p.captured, thumb_1024_url: p.thumb_1024_url, thumb_2048_url: p.thumb_2048_url, license: 'CC BY-SA 4.0' });
fs.writeFileSync(path.join(CACHE, 'experiment.json'), JSON.stringify({ pandId, facade, picks: picks.map(slim) }));
if (!res.length) process.exit(1);

// Rectificeren in headless Chromium (decode JPEG, canvas -> PNG); de homografie zelf is pure JS uit src/lib/homography.js.
const manual = a.corners ? JSON.parse(fs.readFileSync(path.resolve(a.corners), 'utf8')) : null;
const chosen = manual ? res.find((r) => r.p.id === String(manual.imageId)) ?? res[0] : res[0];
const browser = await chromium.launch();
const page = await browser.newPage();
const homSrc = fs.readFileSync(path.join(ROOT, 'src/lib/homography.js'), 'utf8');
const jpg = fs.readFileSync(chosen.file).toString('base64');
const texH = manual?.heightM ?? facade.height; // handmatige hoekpunten kunnen alleen het zichtbare onderste deel dekken
const outW = Math.max(64, Math.min(2048, Math.round(facade.len * 100))), outH = Math.max(64, Math.min(2048, Math.round(texH * 100)));
const result = await page.evaluate(async ({ homSrc, jpg, p, facade, FOV, CAMH, manual, outW, outH }) => {
  const mod = await import('data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(homSrc))));
  const img = new Image(); img.src = 'data:image/jpeg;base64,' + jpg; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const src = g.getImageData(0, 0, c.width, c.height);
  const corners = manual?.corners ?? mod.estimateFacadeCorners({ x: p.x, z: p.z, h: CAMH, heading: p.angle }, facade, c.width, c.height, FOV);
  if (!corners) return { error: 'gevelhoeken liggen achter de camera' };
  const out = mod.rectify(src, corners, outW, outH);
  const oc = document.createElement('canvas'); oc.width = outW; oc.height = outH;
  oc.getContext('2d').putImageData(new ImageData(out.data, outW, outH), 0, 0);
  return { corners, w: c.width, h: c.height, png: oc.toDataURL('image/png').split(',')[1] };
}, { homSrc, jpg, p: chosen.p, facade, FOV, CAMH, manual, outW, outH });
await browser.close();
if (result.error) { console.error(result.error); process.exit(1); }
const texFile = path.join(CACHE, 'textures', `${pandId}.png`);
fs.writeFileSync(texFile, Buffer.from(result.png, 'base64'));
const p = chosen.p;
fs.writeFileSync(path.join(CACHE, 'textures/manifest.json'), JSON.stringify({
  pandId, a: facade.a, b: facade.b, out: n.map((v) => v / Math.hypot(n[0], n[1])), height: texH, facadeHeight: facade.height, imageId: p.id, estimated: !manual, fov: FOV, camh: CAMH,
  corners: result.corners, imageSize: [result.w, result.h],
  credit: { creator: p.creator?.username ?? p.creator?.id, captured_at: p.captured, license: 'CC BY-SA 4.0', source: `https://www.mapillary.com/app/?pKey=${p.id}`, modified: 'uitgesneden en gerectificeerd' },
}, null, 1));
console.log(`Textuur ${outW}x${outH} -> ${path.relative(ROOT, texFile)} (${manual ? 'handmatige' : 'geschatte'} hoekpunten uit beeld ${p.id})`);
