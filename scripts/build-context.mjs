// public/context.bin: contextring rond de speelwereld uit de caches van fetch-context.mjs (geen netwerk).
// Gebouwen: 3D BAG (LoD 0-footprint, b3_h_dak_*), zonder panden die al in de hoofd-BAG (.cache/bag) zitten.
// Vlakken: OSM (tegels 0..7 van de speelwereld + 20.. van de ring, zodat relaties over de rand heel blijven).
import { readFile, readdir, writeFile, rename, access } from 'node:fs/promises';
import { BBOX, ORIGIN, project } from '../src/lib/coords.js';
import { ringBbox, ringOsmTiles, OSM_RING_FIRST_TILE } from '../src/lib/contextRing.js';
import { osmTiles } from '../src/lib/tiles.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { parseOsmXml, mergeTiles } from '../src/lib/osm.js';
import { ringFlats } from '../src/lib/contextOsm.js';
import { simplifyRing, simplifyLine, ringArea, dedupeById, encodeContext, decodeContext, CONTEXT_FORMAT, FLAT_KINDS } from '../src/lib/contextBin.js';
import { facadeChoice, roofChoice } from '../src/lib/facadePalette.js';
import { rdGridFrame } from '../src/lib/rd.js';
import { bagStaat } from '../src/lib/bag.js';
import { hkTiles, HK_CACHE, HK_REGIONS as HK_REGIONS0, playShapes } from '../src/lib/hoogkerk.js';
import { pwTiles, PW_CACHE, PW_REGIONS } from '../src/lib/paterswolde.js';
import { hwTiles, HW_CACHE, HW_REGIONS } from '../src/lib/hereweg.js';

const HK_REGIONS = [...HK_REGIONS0, ...PW_REGIONS, ...HW_REGIONS]; // ring loopt ook langs de Paterswoldseweg- en Hereweg-corridor
import { unionOutline, insideRing } from '../src/lib/playArea.js';
import { tileOf } from '../src/lib/cityTiles.js';

// Hoogkerk-uitbreiding: de ring loopt ook langs de Hoendiep-corridor (HK_REGIONS), en panden/vlakken IN de
// uitbreiding (buiten de binnenstad) staan er ook in: als LOD-blokken die de client toont zolang die tegel niet in
// detail getekend wordt (masker in context.js). Coördinaten tot ~5 km van de Grote Markt: schaal 0,2 m.
const SCALE = 0.2;

const OUT = 'public/context.bin';
const MAX_BYTES = 4e6;
const MIN_AREA = 20, MIN_TOP = 4; // schuurtjes/garages (< 20 m² én < 4 m) vallen weg: onzichtbaar achter de huizen
const normId = (s) => String(s).replace(/^NL\.IMBAG\.Pand\./, '');

async function pages(dir) {
  let files = [];
  try { files = (await readdir(dir)).filter((f) => /^page-\d+\.json$/.test(f)).sort(); } catch { /* leeg */ }
  return files.map((f) => `${dir}/${f}`);
}

function localRect(bb) {
  const sw = project(bb.minLat, bb.minLon), ne = project(bb.maxLat, bb.maxLon);
  return { minX: sw.x, maxX: ne.x, minZ: ne.z, maxZ: sw.z };
}
const r1 = (v) => Math.round(v * 10) / 10 + 0;

async function main() {
  const bounds = localRect(BBOX);
  const rb = ringBbox();
  const ring = localRect({
    minLon: Math.min(rb.minLon, ...HK_REGIONS.map((r) => r.minLon)), maxLon: Math.max(rb.maxLon, ...HK_REGIONS.map((r) => r.maxLon)),
    minLat: Math.min(rb.minLat, ...HK_REGIONS.map((r) => r.minLat)), maxLat: Math.max(rb.maxLat, ...HK_REGIONS.map((r) => r.maxLat)),
  });
  const play = unionOutline(playShapes(project, BBOX));
  // altijd in detail (kern): de binnenstad-rechthoek + het kerndeel van het speelgebied (cityTiles.tileOf = null)
  const always = (p) => inRect(bounds, p) || (insideRing(play, p[0], p[1]) && tileOf(p[0], bounds, p[1]) === null);
  const inRect = (r, [x, z]) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;

  // hoofd-BAG-ids
  const mainIds = new Set();
  for (const f of await pages('.cache/bag')) for (const ft of JSON.parse(await readFile(f, 'utf8')).features) mainIds.add(normId(ft.id));

  const frame = rdGridFrame(ORIGIN); // localFrame wijkt in Hoogkerk ~2 m af
  const stats = { features: 0, status: 0, noFootprint: 0, inside: 0, small: 0, noHeight: 0 };
  const raw = [];
  const ringPages = await pages('.cache/bag-context');
  for (const t of hkTiles()) ringPages.push(...await pages(`${HK_CACHE.bag}/${t.name}`));
  for (const t of pwTiles()) ringPages.push(...await pages(`${PW_CACHE.bag}/${t.name}`));
  for (const t of hwTiles()) ringPages.push(...await pages(`${HW_CACHE.bag}/${t.name}`));
  if (!ringPages.length) throw new Error('geen .cache/bag-context; draai eerst: node scripts/fetch-context.mjs');
  for (const f of ringPages) {
    const page = JSON.parse(await readFile(f, 'utf8'));
    const { scale, translate } = page.metadata?.transform ?? page.transform;
    for (const ft of page.features) {
      stats.features++;
      const bld = Object.values(ft.CityObjects).find((o) => o.type === 'Building');
      const a = bld?.attributes ?? {};
      if (!bagStaat(a.status)) { stats.status++; continue; }
      const g0 = (bld.geometry ?? []).find((g) => String(g.lod) === '0');
      const vtx = (i) => { const v = ft.vertices[i]; return frame.toLocal(v[0] * scale[0] + translate[0], v[1] * scale[1] + translate[1]); };
      let fp = null;
      for (const surf of g0?.boundaries ?? []) {
        const r = surf[0].map(vtx);
        if (!fp || ringArea(r) > ringArea(fp)) fp = r;
      }
      if (!fp || fp.length < 3) { stats.noFootprint++; continue; }
      raw.push({ id: normId(a.identificatie ?? ft.id), a, fp });
    }
  }
  const { kept, duplicate, inMain } = dedupeById(raw, mainIds);
  const buildings = [];
  const eraCount = {};
  for (const { id, a, fp } of kept) {
    const c = fp.reduce((s, p) => [s[0] + p[0] / fp.length, s[1] + p[1] / fp.length], [0, 0]);
    if (always(c) || !inRect(ring, c)) { stats.inside++; continue; }
    const ground = a.b3_h_maaiveld ?? 0;
    const slanted = a.b3_dak_type === 'slanted';
    const topAbs = slanted ? (a.b3_h_dak_max ?? a.b3_h_dak_70p) : (a.b3_h_dak_70p ?? a.b3_h_dak_max);
    if (topAbs == null) { stats.noHeight++; continue; }
    const top = Math.max(2, topAbs - ground);
    const eave = Math.max(0, Math.min(top, (a.b3_h_dak_min ?? topAbs) - ground));
    const area = ringArea(fp);
    if (area < MIN_AREA && top < MIN_TOP) { stats.small++; continue; }
    const s = simplifyRing(fp, 0.5);
    if (!s) { stats.noFootprint++; continue; }
    const bj = Number.isFinite(a.oorspronkelijkbouwjaar) ? a.oorspronkelijkbouwjaar : 0;
    eraCount[bj ? Math.floor(bj / 50) * 50 : 'onbekend'] = (eraCount[bj ? Math.floor(bj / 50) * 50 : 'onbekend'] ?? 0) + 1;
    // zelfde kleurlogica als de binnenstad (facadePalette.js): periode-gewichten + hash op pand-id
    const pand = { id, bouwjaar: bj || null, dakType: a.b3_dak_type ?? null };
    const roofC = roofChoice(pand);
    buildings.push({
      footprint: s.map(([x, z]) => [r1(x), r1(z)]), eave: r1(eave), top: r1(top), bouwjaar: bj, roof: slanted ? 1 : 0,
      wall: facadeChoice(pand).hex, roofPitched: roofC.pitched, roofFlat: roofC.flat,
    });
  }

  // OSM
  const tiles = [...osmTiles().keys(), ...ringOsmTiles().map((_, i) => OSM_RING_FIRST_TILE + i)];
  const osmFiles = [...tiles.map((n) => `.cache/osm/tile-${n}.osm`), ...hkTiles().map((t) => `${HK_CACHE.osm}/${t.name}.osm`),
    ...pwTiles().map((t) => `${PW_CACHE.osm}/${t.name}.osm`), ...hwTiles().map((t) => `${HW_CACHE.osm}/${t.name}.osm`)];
  const parsed = [];
  for (const file of osmFiles) {
    if (!(await access(file).then(() => true, () => false))) throw new Error(`${file} ontbreekt; draai node scripts/fetch-context.mjs`);
    parsed.push(parseOsmXml(await readFile(file, 'utf8')));
  }
  const data = mergeTiles(parsed);
  const toXZ = (n) => { const { x, z } = project(n.lat, n.lon); return [x, z]; };
  const LIM = 32767 * SCALE - 1;
  const keep = (pts) => pts.some((p) => !always(p)) && pts.some((p) => inRect(ring, p)) && pts.every(([x, z]) => Math.abs(x) < LIM && Math.abs(z) < LIM);
  const flats = [];
  const flatCount = {};
  for (const f of ringFlats(data, toXZ, keep)) {
    const pts = f.width ? simplifyLine(f.points, 0.5) : simplifyRing(f.points, 0.5);
    if (!pts || pts.length < 2) continue;
    flats.push({ kind: f.kind, width: f.width, points: pts.map(([x, z]) => [r1(x), r1(z)]) });
    flatCount[f.kind] = (flatCount[f.kind] ?? 0) + 1;
  }
  // rivier-/grachtlijnen die in een waterpolygoon liggen (oever al gemapt) weglaten: anders kades midden in het water
  const waterPolys = flats.filter((f) => f.kind === 'water' && !f.width).map((f) => f.points);
  for (let i = flats.length - 1; i >= 0; i--) {
    const f = flats[i];
    if (f.kind !== 'water' || !f.width) continue;
    const mid = f.points[Math.floor(f.points.length / 2)];
    if (waterPolys.some((p) => pointInPolygon(mid, p))) { flats.splice(i, 1); flatCount.water--; flatCount.waterLineInPolygon = (flatCount.waterLineInPolygon ?? 0) + 1; }
  }
  const order = FLAT_KINDS;
  flats.sort((p, q) => order.indexOf(p.kind) - order.indexOf(q.kind));

  const bin = encodeContext({ ring: { minX: r1(ring.minX), minZ: r1(ring.minZ), maxX: r1(ring.maxX), maxZ: r1(ring.maxZ) }, buildings, flats }, SCALE);
  const back = decodeContext(bin);
  if (back.buildings.length !== buildings.length || back.flats.length !== flats.length) throw new Error('roundtrip mislukt');
  if (bin.byteLength > MAX_BYTES) throw new Error(`context.bin ${(bin.byteLength / 1e6).toFixed(2)} MB > 4 MB`);
  await writeFile(`${OUT}.tmp`, new Uint8Array(bin));
  await rename(`${OUT}.tmp`, OUT);
  console.log(`3D BAG ring: ${stats.features} features uit ${ringPages.length} pagina's; weg: ${stats.status} status, ${stats.noFootprint} zonder footprint, `
    + `${inMain} al in hoofd-BAG, ${duplicate} dubbel, ${stats.inside} buiten de ring/in de speelwereld, ${stats.small} schuurtjes, ${stats.noHeight} zonder hoogte`);
  console.log(`gebouwen ${buildings.length} (schuin ${buildings.filter((b) => b.roof).length}); per 50 jaar ${JSON.stringify(eraCount)}`);
  console.log(`OSM-vlakken ${flats.length}: ${JSON.stringify(flatCount)}`);
  console.log(`ring x ${ring.minX.toFixed(0)}..${ring.maxX.toFixed(0)}, z ${ring.minZ.toFixed(0)}..${ring.maxZ.toFixed(0)}; context.bin ${(bin.byteLength / 1e6).toFixed(2)} MB`);
}

main().catch((e) => { console.error('build-context mislukt:', e.message); process.exit(1); });
