// Google Street View als referentie bij het bakken (docs/panden.md, "Street View als bron").
// Alleen de officiële Street View Static API (metadata + beeld) met GOOGLE_MAPS_KEY uit .env.local; nooit scrapen.
//   npm run streetview -- --bag 0014100010927985[,…] [--schuin] [--dry] [--max 60]
//   npm run streetview -- --straat "Westersingel" [--dry]
//   npm run streetview -- --plak p-westersingel-6[,…]               (BAG-lijst uit .cache/prioriteit/plakken.json)
//   npm run streetview -- --triage --straat "Westersingel"          (alleen gratis metadata: panorama binnen bereik + datum)
//   npm run streetview -- --triage --plakken-uit <triage.md>         (alle plakken met 'Mapillary 0/n' in dat bestand)
// Uitvoer: .cache/streetview/<bag>/*.jpg + index.json (pano-id, datum, positie in spelcoördinaten, heading/pitch/fov,
// afstand/hoek, kant-en-klaar `foto:`-standpunt). Beelden blijven in .cache (gitignored): nooit in public/, spel of git.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unpackCity } from '../src/lib/cityPack.js';
import { createRoadIndex, nearestRoadSegment } from '../src/lib/nearestRoad.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { project } from '../src/lib/coords.js';
import { unproject } from '../src/lib/mapillaryMatch.js';
import {
  streetFacades, queryPoints, shotParams, usable, standpunt, metadataUrl, imageUrl, redact, panoLink, imageFile, metaKey,
  parseMetadata, budget, bronRegel, FATAL_STATUS, SV_CAM_H, compass,
} from '../src/lib/streetview.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '.cache/streetview');
const MAIN = path.resolve(ROOT, '..', 'gta-grun');

const NO_KEY = `Geen Google-sleutel gevonden (GOOGLE_MAPS_KEY).
  1. Ga naar https://console.cloud.google.com/ en maak (of kies) een project; koppel een factuuraccount
     (verplicht voor Maps; de Static API heeft een gratis maandtegoed, metadata-verzoeken zijn gratis).
  2. APIs & Services → Library → zoek "Street View Static API" → Enable.
  3. APIs & Services → Credentials → Create credentials → API key.
  4. Beperk de sleutel: API restrictions → "Restrict key" → alleen "Street View Static API".
     (Optioneel: Quotas → Street View Static API → verzoeken per dag laag zetten, bv. 500.)
  5. Zet in .env.local van de hoofdrepo (staat in .gitignore, nooit committen):  GOOGLE_MAPS_KEY=AIza...
  6. Draai opnieuw. Zonder sleutel kan alleen --dry.`;

export function loadKey() {
  if (process.env.GOOGLE_MAPS_KEY) return process.env.GOOGLE_MAPS_KEY.trim();
  for (const dir of [ROOT, MAIN]) for (const f of ['.env.local', '.env']) {
    const file = path.join(dir, f);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?GOOGLE_MAPS_KEY\s*=\s*(.*)$/);
      const v = m && m[1].trim().replace(/^(['"])(.*)\1$/, '$2');
      if (v) return v;
    }
  }
  return null;
}

function args(argv) {
  const a = { bag: [], straat: null, plak: [], plakkenUit: null, triage: false, dry: false, schuin: false, max: 60, maxMeta: 600, radius: 20, perPand: 3 };
  const list = (s) => String(s ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--bag') a.bag.push(...list(argv[++i]));
    else if (k === '--straat') a.straat = argv[++i];
    else if (k === '--plak') a.plak.push(...list(argv[++i]));
    else if (k === '--plakken-uit') a.plakkenUit = argv[++i];
    else if (k === '--triage') a.triage = true;
    else if (k === '--dry') a.dry = true;
    else if (k === '--schuin') a.schuin = true;
    else if (k === '--max') a.max = Number(argv[++i]);
    else if (k === '--max-meta') a.maxMeta = Number(argv[++i]);
    else if (k === '--radius') a.radius = Number(argv[++i]);
    else if (k === '--per-pand') a.perPand = Number(argv[++i]);
    else if (k === '--help' || k === '-h') { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).join('\n')); process.exit(0); }
    else throw new Error(`Onbekende optie ${k} (zie --help)`);
  }
  if (!(a.max >= 0) || !(a.maxMeta >= 0)) throw new Error('--max/--max-meta moet een getal ≥ 0 zijn');
  return a;
}

/** Ruimtelijk raster over alle footprints: ligt (x, z) in een pand (≠ eigen id)? */
function occupancy(buildings, cell = 40) {
  const grid = new Map();
  for (const b of buildings) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of b.footprint) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) for (let j = Math.floor(z0 / cell); j <= Math.floor(z1 / cell); j++) {
      const k = `${i},${j}`;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(b);
    }
  }
  return (selfId) => (x, z) => (grid.get(`${Math.floor(x / cell)},${Math.floor(z / cell)}`) ?? []).some((b) => String(b.id) !== selfId && pointInPolygon([x, z], b.footprint));
}

function plakkenFile() {
  for (const dir of [ROOT, MAIN]) { const f = path.join(dir, '.cache/prioriteit/plakken.json'); if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8')); }
  return null;
}

let KEY = null;
let lastReq = 0;
async function get(url) {
  const wait = lastReq + 150 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastReq = Date.now();
  return fetch(url, { signal: AbortSignal.timeout(30000) });
}

async function metadata(q, { dry, meter, radius }) {
  const { lat, lon } = unproject(q.x, q.z);
  const qq = { lat, lng: lon, radius, source: 'outdoor' };
  const file = path.join(OUT, 'meta', `${metaKey(qq)}.json`);
  if (fs.existsSync(file)) return { ...parseMetadata(JSON.parse(fs.readFileSync(file, 'utf8'))), cached: true, url: metadataUrl(qq) };
  if (dry) return { ok: false, status: 'DRY', url: metadataUrl(qq) };
  meter.take();
  const r = await get(metadataUrl(qq, KEY));
  const body = await r.json().catch(() => ({ status: `HTTP ${r.status}` }));
  if (FATAL_STATUS.has(body.status) || r.status === 403) throw new Error(`Street View metadata: ${body.status}${body.error_message ? ` (${redact(body.error_message, KEY)})` : ''}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (body.status === 'OK' || body.status === 'ZERO_RESULTS' || body.status === 'NOT_FOUND') fs.writeFileSync(file, JSON.stringify(body));
  return { ...parseMetadata(body), cached: false, url: metadataUrl(qq) };
}

async function image(bagDir, shot, { dry, meter }) {
  const name = imageFile(shot);
  const file = path.join(bagDir, name);
  if (fs.existsSync(file)) return { file, cached: true };
  // hetzelfde beeld kan al bij een buurpand liggen: kopiëren i.p.v. opnieuw ophalen
  for (const d of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) {
    const f = path.join(OUT, d, name);
    if (d !== path.basename(bagDir) && fs.existsSync(f)) { fs.mkdirSync(bagDir, { recursive: true }); fs.copyFileSync(f, file); return { file, cached: true }; }
  }
  if (dry) return { file, cached: false, dry: true };
  meter.take();
  const r = await get(imageUrl(shot, KEY));
  if (r.status === 403) throw new Error('Street View beeld: HTTP 403 (sleutel niet geldig voor de Street View Static API?)');
  if (!r.ok || !/image\//.test(r.headers.get('content-type') ?? '')) return { file: null, error: `HTTP ${r.status}` };
  fs.mkdirSync(bagDir, { recursive: true });
  fs.writeFileSync(file + '.part', Buffer.from(await r.arrayBuffer()));
  fs.renameSync(file + '.part', file);
  return { file, cached: false };
}

const fmtShot = (s) => `heading ${s.heading}° (${compass(s.heading)}), pitch ${s.pitch}°, fov ${s.fov}° (v ${s.vfov}°), ${s.dist} m, hoek ${s.angle}°${usable(s) ? '' : ' [buiten 25 m/40°]'}${s.cropped ? ' [past niet helemaal]' : ''}`;

async function main() {
  const a = args(process.argv.slice(2));
  const plakken = plakkenFile();
  const adres = new Map();
  for (const p of plakken?.plakken ?? []) p.bag.forEach((id, i) => adres.set(id, p.adressen?.[i] ?? null));
  // welke plakken?
  const plakNames = [...a.plak];
  if (a.plakkenUit) {
    const md = fs.readFileSync(path.resolve(a.plakkenUit), 'utf8');
    for (const m of md.matchAll(/^\|\s*\d+\s*\|\s*(p-[^\s|]+)\s*\|[^\n]*?\|\s*0\/\d+\s*\|/gm)) plakNames.push(m[1]);
  }
  const groupOf = new Map(); // bag → plaknaam (voor de triage-samenvatting)
  const bags = [...a.bag];
  for (const n of plakNames) {
    const p = plakken?.plakken.find((x) => x.naam === n);
    if (!p) { console.error(`Plak niet gevonden in .cache/prioriteit/plakken.json: ${n}`); continue; }
    for (const id of p.bag) { bags.push(id); groupOf.set(id, n); }
  }

  const city = unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8')));
  const roadIndex = createRoadIndex((city.roads ?? []).filter((r) => r.group !== 'rail'));
  const nearestRoad = (x, z, d) => nearestRoadSegment(roadIndex, x, z, d);
  const occ = occupancy(city.buildings);
  const byId = new Map(city.buildings.map((b) => [String(b.id), b]));

  const targets = []; // { b, facades }
  const facadesOf = (b) => streetFacades(b.footprint, nearestRoad, { occupied: occ(String(b.id)) });
  if (a.straat) {
    for (const b of city.buildings) {
      const f = facadesOf(b).filter((x) => x.road === a.straat);
      if (f.length) targets.push({ b, facades: f });
    }
    if (!targets.length) { console.error(`Geen panden met een gevel aan "${a.straat}" (naam zoals in OSM/city.json).`); process.exit(1); }
  }
  for (const id of bags) {
    const b = byId.get(String(id));
    if (!b) { console.error(`BAG-pand ${id} niet in public/city.json`); continue; }
    if (targets.some((t) => t.b === b)) continue;
    const f = facadesOf(b);
    targets.push({ b, facades: f });
  }
  if (!targets.length) { console.error('Geef --bag, --straat, --plak of --plakken-uit (zie --help).'); process.exit(1); }

  if (!a.dry) {
    KEY = loadKey();
    if (!KEY) { console.error(NO_KEY); process.exit(2); }
  }
  const imgMeter = budget(a.max), metaMeter = budget(a.maxMeta);
  const mode = a.triage ? 'triage (alleen metadata)' : 'beelden';
  console.log(`Street View ${mode}${a.dry ? ', DRY (niets opgevraagd)' : ''}: ${targets.length} panden, limiet ${a.max} beelden / ${a.maxMeta} metadata`);

  const triage = [];
  try {
    for (const { b, facades } of targets) {
      const id = String(b.id);
      const label = `${id}${adres.get(id) ? ` (${adres.get(id)})` : ''}`;
      if (!facades.length) { console.log(`\n${label}: geen straatgevel gevonden (binnenterrein of overal buren)`); triage.push({ id, adres: adres.get(id) ?? null, plak: groupOf.get(id) ?? null, status: 'GEEN_GEVEL' }); continue; }
      const use = a.triage ? facades.slice(0, 1) : facades.slice(0, a.perPand);
      console.log(`\n${label}: ${facades.length} straatgevel(s), hoogte ${b.height ?? '?'} m`);
      const shots = [];
      const seen = new Set();
      for (const f of use) {
        console.log(`  gevel ${f.key} aan ${f.road}: ${f.len} m, midden ${f.mid.join(',')}, straat-as ${f.roadDist} m vóór de gevel`);
        for (const q of queryPoints(f, { schuin: a.schuin && !a.triage })) {
          const m = await metadata(q, { dry: a.dry, meter: metaMeter, radius: a.radius });
          if (m.status === 'DRY') {
            const s = shotParams([q.x, q.z], f, b.height);
            console.log(`    [${q.tag}] vraagpunt ${q.x},${q.z} → ${redact(m.url)}`);
            console.log(`      aanname pano op vraagpunt: ${fmtShot(s)}`);
            if (!a.triage) console.log(`      → ${redact(imageUrl({ pano: '<pano_id>', ...s }))}`);
            continue;
          }
          if (!m.ok) {
            console.log(`    [${q.tag}] geen panorama binnen ${a.radius} m (${m.status})`);
            if (a.triage) triage.push({ id, adres: adres.get(id) ?? null, plak: groupOf.get(id) ?? null, status: m.status, gevel: f.key });
            continue;
          }
          const p = project(m.lat, m.lng);
          const pano = [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10];
          const s = shotParams(pano, f, b.height);
          console.log(`    [${q.tag}] pano ${m.pano} (${m.date ?? '?'}) op ${pano.join(',')}${m.cached ? ' (cache)' : ''}: ${fmtShot(s)}`);
          if (a.triage) { triage.push({ id, adres: adres.get(id) ?? null, plak: groupOf.get(id) ?? null, status: 'OK', gevel: f.key, pano: m.pano, date: m.date, dist: s.dist, angle: s.angle, usable: usable(s) }); continue; }
          const k = `${m.pano}|${f.key}`;
          if (seen.has(k)) { console.log('      zelfde panorama als het vorige standpunt: overgeslagen'); continue; }
          seen.add(k);
          const shot = { pano: m.pano, date: m.date, copyright: m.copyright, lat: m.lat, lng: m.lng, x: pano[0], z: pano[1], camH: SV_CAM_H, tag: q.tag, gevel: f.key, road: f.road, ...s, usable: usable(s) };
          const img = await image(path.join(OUT, id), shot, { dry: false, meter: imgMeter });
          if (!img.file) { console.log(`      beeld mislukt: ${img.error}`); continue; }
          shot.file = path.relative(path.join(ROOT, '.cache'), img.file);
          shot.link = panoLink(shot);
          shot.bron = bronRegel(shot);
          shot.standpunt = standpunt(shots.length + 1, shot.file, pano, s);
          console.log(`      ${img.cached ? 'al in cache' : 'opgehaald'}: .cache/${shot.file}`);
          shots.push(shot);
        }
      }
      if (!a.triage && !a.dry) {
        const dir = path.join(OUT, id);
        fs.mkdirSync(dir, { recursive: true });
        const index = {
          bag: id, adres: adres.get(id) ?? null, generated: new Date().toISOString().slice(0, 10), hoogte: b.height ?? null,
          bron: 'Google Street View Static API: alleen referentie bij het nabouwen, beelden nooit in het spel of git',
          camH: SV_CAM_H, fovNoot: 'fov = horizontaal (Street View); vfov = verticaal (= fov in foto:-standpunten/camPose)',
          gevels: use, shots,
        };
        fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(index, null, 1));
        if (shots.length) console.log(`  → .cache/streetview/${id}/index.json (${shots.length} standpunt(en))`);
      }
    }
  } catch (e) {
    console.error(`\nGestopt: ${redact(e.message, KEY)}`);
    process.exitCode = 3;
  }
  console.log(`\nVerzoeken deze run: ${metaMeter.used} metadata (gratis), ${imgMeter.used} beelden (limiet ${a.max}).`);

  if (a.triage && !a.dry) {
    const groups = new Map();
    for (const t of triage) {
      const g = t.plak ?? a.straat ?? 'los';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(t);
    }
    const L = ['# Street View-triage', '', `Gegenereerd ${new Date().toISOString().slice(0, 10)} met \`npm run streetview -- --triage\` (alleen metadata). Bruikbaar = panorama ≤ 25 m en ≤ 40° van de gevelnormaal.`, '',
      '| plak/straat | bruikbaar/n | jongste opname | panden zonder bruikbaar panorama |', '|--|--|--|--|'];
    for (const [g, list] of groups) {
      const ids = [...new Set(list.map((t) => t.id))];
      const ok = ids.filter((id) => list.some((t) => t.id === id && t.usable));
      const dates = list.filter((t) => t.date).map((t) => t.date).sort();
      L.push(`| ${g} | ${ok.length}/${ids.length} | ${dates.at(-1) ?? '–'} | ${ids.filter((id) => !ok.includes(id)).map((id) => list.find((t) => t.id === id).adres ?? id).join('; ') || '–'} |`);
    }
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, 'triage.json'), JSON.stringify(triage, null, 1));
    fs.writeFileSync(path.join(OUT, 'triage.md'), L.join('\n') + '\n');
    console.log(`\n${L.slice(4).join('\n')}\n→ .cache/streetview/triage.md / triage.json`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(redact(e.message, KEY)); process.exit(1); });
