// Spike: is Mapillary bruikbaar voor gevelfoto's? Vereist MAPILLARY_TOKEN (.env.local of omgeving).
// Gebruik: npm run test:mapillary   (zonder token: uitleg + exit 2). Het token wordt nooit gelogd.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { project } from '../src/lib/coords.js';
import { centroid, bboxOf } from '../src/lib/polygon.js';
import { createRoadIndex } from '../src/lib/nearestRoad.js';
import { unproject, matchImagesToFacade, streetFacade } from '../src/lib/mapillaryMatch.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, '.cache/mapillary');
const OUT_HTML = path.join(ROOT, 'docs/references/mapillary-test.html');

function loadToken() {
  if (process.env.MAPILLARY_TOKEN) return process.env.MAPILLARY_TOKEN.trim();
  const f = path.join(ROOT, '.env.local');
  if (!fs.existsSync(f)) return null;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?MAPILLARY_TOKEN\s*=\s*(.*)$/);
    if (m) return m[1].trim().replace(/^(['"])(.*)\1$/, '$2') || null;
  }
  return null;
}

const token = loadToken();
if (!token) {
  console.error(`Geen Mapillary-token gevonden.

Zo maak je er een aan:
  1. Log in op https://www.mapillary.com en ga naar https://www.mapillary.com/dashboard/developers
  2. Klik "Register application" (naam bijv. "GTA Grunn spike", gebruik: persoonlijk/niet-commercieel
     of wat past; callback-URL mag http://localhost zijn).
  3. Open de aangemaakte applicatie en kopieer de "Client Token" (begint met MLY|...).
  4. Zet in .env.local in de projectroot (staat in .gitignore):
       MAPILLARY_TOKEN=MLY|123456789|abcdef...
     of exporteer het als omgevingsvariabele MAPILLARY_TOKEN.
  5. Draai opnieuw: npm run test:mapillary

Zonder token geeft graph.mapillary.com: {"error":{"message":"Invalid OAuth 2.0 Access Token","code":190}}`);
  process.exit(2);
}

const FIELDS = 'id,captured_at,compass_angle,computed_compass_angle,geometry,computed_geometry,is_pano,camera_type,creator,thumb_1024_url,thumb_2048_url,sequence';
const city = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8'));
fs.mkdirSync(CACHE, { recursive: true });

// ---- API-laag: 5 req/s, 20 s timeout, 3 retries bij 429/5xx, JSON-cache (sleutel zonder token)
let lastReq = 0;
async function throttle() {
  const wait = lastReq + 200 - Date.now();
  lastReq = Math.max(Date.now(), lastReq + 200);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
}
async function fetchRetry(url, { binary = false } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= 3; attempt++) {
    await throttle();
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (res.status === 429 || res.status >= 500) { lastErr = new Error(`HTTP ${res.status}`); }
      else if (!res.ok) { const t = (await res.text()).replaceAll(token, '***').slice(0, 200); throw Object.assign(new Error(`HTTP ${res.status} ${t}`), { fatal: true }); }
      else return binary ? Buffer.from(await res.arrayBuffer()) : await res.json();
    } catch (e) {
      if (e.fatal) throw e;
      lastErr = e;
    }
    await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
  }
  throw new Error(`Mislukt na 3 retries: ${String(lastErr?.message ?? lastErr).replaceAll(token, '***')}`);
}
async function cachedImages(name, bbox) {
  const b = [bbox.minLon, bbox.minLat, bbox.maxLon, bbox.maxLat].map((v) => v.toFixed(6)).join(',');
  const key = crypto.createHash('sha1').update(`${FIELDS}|${b}`).digest('hex').slice(0, 12);
  const f = path.join(CACHE, `images-${name.replace(/\W+/g, '_')}-${key}.json`);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const url = `https://graph.mapillary.com/images?access_token=${encodeURIComponent(token)}&fields=${FIELDS}&bbox=${b}&limit=2000`;
  const json = await fetchRetry(url);
  fs.writeFileSync(f, JSON.stringify(json));
  return json;
}

// ---- Testgebieden (WGS84 bbox uit lokale meters via unproject)
function areaBoxes() {
  const pad = (b, p) => ({ minX: b.minX - p, maxX: b.maxX + p, minZ: b.minZ - p, maxZ: b.maxZ + p });
  const road = (n) => {
    const pts = city.roads.filter((r) => r.name === n).flatMap((r) => r.points);
    const c = centroid(pts);
    const near = pts.filter((p) => Math.abs(p[0] - c[0]) < 125 && Math.abs(p[1] - c[1]) < 125);
    return pad(bboxOf(near.length ? near : pts), 25);
  };
  const gm = city.plazas.find((p) => p.name === 'Grote Markt');
  const defs = [
    ['Grote Markt', gm ? pad(bboxOf(gm.polygon), 40) : pad({ minX: 0, maxX: 0, minZ: 0, maxZ: 0 }, 80)],
    ['Herestraat', road('Herestraat')],
    ['Oude Boteringestraat', road('Oude Boteringestraat')],
    ['Vismarkt', road('Vismarkt')],
  ];
  return defs.map(([name, m]) => {
    const sw = unproject(m.minX, m.maxZ), ne = unproject(m.maxX, m.minZ);
    return { name, local: m, bbox: { minLon: sw.lon, minLat: sw.lat, maxLon: ne.lon, maxLat: ne.lat } };
  });
}

const roadIndex = createRoadIndex(city.roads);
const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : 'n.v.t.');
const fmtDate = (ms) => new Date(ms).toISOString().slice(0, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function normalize(raw) {
  const g = raw.computed_geometry ?? raw.geometry;
  if (!g?.coordinates) return null;
  const { x, z } = project(g.coordinates[1], g.coordinates[0]);
  return {
    id: raw.id, x, z, isPano: !!raw.is_pano || raw.camera_type === 'spherical',
    angle: raw.computed_compass_angle ?? raw.compass_angle,
    captured: raw.captured_at, creator: raw.creator?.username ?? raw.creator?.id ?? '?',
    thumb: raw.thumb_1024_url, sequence: raw.sequence,
  };
}

const report = [];
const sheet = [];
for (const area of areaBoxes()) {
  console.log(`\n== ${area.name} ==`);
  let json;
  try { json = await cachedImages(area.name, area.bbox); }
  catch (e) { console.error(`  API-fout: ${e.message}`); report.push({ name: area.name, error: e.message }); continue; }
  const raws = json.data ?? [];
  const imgs = raws.map(normalize).filter(Boolean);
  const dates = imgs.map((i) => i.captured).filter(Boolean).sort((a, b) => a - b);
  const panos = imgs.filter((i) => i.isPano).length;
  const creators = new Set(imgs.map((i) => i.creator)).size;
  const truncated = raws.length >= 2000;
  console.log(`  beelden: ${imgs.length}${truncated ? ' (LIMIET 2000 bereikt, mogelijk meer)' : ''}`);
  console.log(`  datums: ${dates.length ? `${fmtDate(dates[0])} .. ${fmtDate(dates.at(-1))}` : '-'}`);
  console.log(`  panorama's: ${panos} (${pct(panos, imgs.length)}), unieke creators: ${creators}`);

  // Kandidaat-panden: binnen gebied, met straatgevel; top 5 op aantal gematchte beelden.
  const m = area.local;
  const cands = [];
  for (const b of city.buildings) {
    const c = centroid(b.footprint);
    if (c[0] < m.minX || c[0] > m.maxX || c[1] < m.minZ || c[1] > m.maxZ) continue;
    const f = streetFacade(b.footprint, roadIndex);
    if (!f) continue;
    const matches = matchImagesToFacade(f.mid, imgs);
    cands.push({ b, f, matches });
  }
  cands.sort((a, b) => b.matches.length - a.matches.length || a.b.id - b.b.id);
  const picked = cands.slice(0, 5);
  console.log(`  panden met straatgevel: ${cands.length}, met >=1 match: ${cands.filter((c) => c.matches.length).length}`);
  const rows = [];
  for (const { b, f, matches } of picked) {
    console.log(`  pand ${b.id} (${f.road}, bouwjaar ${b.bouwjaar ?? '?'}): ${matches.length} beelden`);
    const files = [];
    for (const im of matches.filter((i) => i.thumb).slice(0, 3)) {
      const dir = path.join(CACHE, String(b.id));
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, `${im.id}.jpg`);
      try {
        if (!fs.existsSync(file)) fs.writeFileSync(file, await fetchRetry(im.thumb, { binary: true }));
        files.push({ im, rel: path.relative(path.dirname(OUT_HTML), file) });
      } catch (e) { console.error(`   download ${im.id} mislukt: ${e.message}`); }
    }
    rows.push({ b, f, n: matches.length, files });
  }
  report.push({ name: area.name, n: imgs.length, panos, creators, dates, matched: cands.filter((c) => c.matches.length).length, total: cands.length });
  sheet.push({ name: area.name, rows });
}

// ---- Contactoverzicht (gitignored; bevat beelden en creators, niet committen)
const html = `<!doctype html><meta charset="utf-8"><title>Mapillary-test</title>
<style>body{font:14px system-ui;margin:20px;background:#111;color:#eee}a{color:#8cf}.p{margin:0 0 28px;border-top:1px solid #444;padding-top:10px}
.i{display:inline-block;vertical-align:top;margin:6px 10px 6px 0;width:340px;font-size:12px}img{width:340px;display:block}</style>
<h1>Mapillary-test gevelfoto's</h1><p>Beelden: Mapillary-bijdragers, CC BY-SA 4.0. Alleen lokaal gebruiken.</p>
${sheet.map((s) => `<h2>${esc(s.name)}</h2>${s.rows.map(({ b, f, n, files }) => `<div class="p"><b>Pand ${esc(b.id)}</b> ${esc(f.road)}, bouwjaar ${esc(b.bouwjaar ?? 'onbekend')}${b.name ? ', ' + esc(b.name) : ''}, adres: ${esc(b.address ?? 'niet bekend')}, gevel ${f.len.toFixed(1)} m, ${n} matches
${files.map(({ im, rel }) => `<div class="i"><a href="https://www.mapillary.com/app/?pKey=${esc(im.id)}"><img src="${esc(rel)}"></a>afstand ${im.dist.toFixed(1)} m, hoek ${im.angleOff == null ? 'pano' : im.angleOff.toFixed(0) + '&deg; af'}<br>${esc(im.creator)}, ${im.captured ? fmtDate(im.captured) : '?'}</div>`).join('') || '<br><i>geen beelden</i>'}</div>`).join('')}`).join('')}`;
fs.mkdirSync(path.dirname(OUT_HTML), { recursive: true });
fs.writeFileSync(OUT_HTML, html);

console.log('\n== Samenvatting ==');
for (const r of report) {
  if (r.error) { console.log(`${r.name}: fout`); continue; }
  console.log(`${r.name}: ${r.n} beelden, ${pct(r.panos, r.n)} pano, ${r.creators} creators, ${r.dates.length ? fmtDate(r.dates[0]) + '..' + fmtDate(r.dates.at(-1)) : '-'}, ${r.matched}/${r.total} panden gematcht`);
}
console.log(`\nContactoverzicht: ${path.relative(ROOT, OUT_HTML)}`);
