// Uitbreiding Hoogkerk voor build-city.mjs: alles uit de caches (geen netwerk), gefilterd op het speelgebied.
// Bronnen: .cache/hk/* (fetch-hoogkerk.mjs) + read-only de bestaande contextring-caches (.cache/osm/tile-20..,
// .cache/bag-context) voor de strook tussen de binnenstad en 6.5485 (Westerhaven/Aweg). Sinds de Paterswoldseweg-
// corridor ook .cache/pw/* (fetch-hoogkerk.mjs --pw; lib/paterswolde.js), sinds de Hereweg .cache/hw/* (--hw; lib/hereweg.js).
// Kernregel: een item hoort bij de uitbreiding als het geen punt in de binnenstad-rechthoek (core) heeft en in
// het speelgebied ligt; de kern zelf wordt exact zo gebouwd als voorheen.
import { readFile, readdir, access } from 'node:fs/promises';
import jpeg from 'jpeg-js';
import { ORIGIN, project } from '../src/lib/coords.js';
import { parseOsmXml, mergeTiles, buildCity, extractProps, osmPois } from '../src/lib/osm.js';
import { parseBagFeature, bagStaat } from '../src/lib/bag.js';
import { rdGridFrame, localFrame } from '../src/lib/rd.js';
import { ringOsmTiles, OSM_RING_FIRST_TILE } from '../src/lib/contextRing.js';
import { hkTiles, HK_CACHE, HK_PLAY_BBOX, HK_AERIAL, HK_CHURCH } from '../src/lib/hoogkerk.js';
import { insideRing, nearestOnRing, clipPolylineToRing, ringBounds } from '../src/lib/playArea.js';
import { centroid } from '../src/lib/polygon.js';
import { extractPois } from '../src/lib/pois.js';
import { ringFlats } from '../src/lib/contextOsm.js';
import { extractRural } from '../src/lib/countryside.js';
import { aerialTiles, makeAerialSampler, averageFootprintColor, toHex } from '../src/lib/aerial.js';
import { hkAerialFile, aerialNeeded, pwAerialFile, hwAerialFile } from './fetch-hoogkerk.mjs';
import { pwTiles, PW_CACHE, PW_PLAY_BBOX, PW_AERIAL, pwAerialNeeded } from '../src/lib/paterswolde.js';
import { hwTiles, HW_CACHE, HW_PLAY_BBOX, HW_AERIAL, hwAerialNeeded } from '../src/lib/hereweg.js';
import { extractHouseboats, movableBridgeLines } from '../src/lib/osmWaterside.js';

const exists = (f) => access(f).then(() => true, () => false);
async function pagesIn(dir) {
  try { return (await readdir(dir)).filter((f) => /^page-\d+\.json$/.test(f)).sort().map((f) => `${dir}/${f}`); } catch { return []; }
}

/**
 * @param {{ring: number[][], core: {minX,maxX,minZ,maxZ}, coreBagIds: Set<string>}} opts
 * @returns ext-items (roads, water, green, plazas, props, markings, osmBuildings, bag, pois, osmPoiList, vboRows, monuments) + stats
 */
export async function buildHoogkerk({ ring, core, coreBagIds }) {
  const stats = {};
  const inCore = ([x, z]) => x >= core.minX && x <= core.maxX && z >= core.minZ && z <= core.maxZ;
  const inPlay = ([x, z]) => insideRing(ring, x, z);
  const ext = (p) => inPlay(p) && !inCore(p);

  // --- OSM: eigen tegels + (read-only) de ringtegels van de binnenstad
  const files = [...hkTiles().map((t) => `${HK_CACHE.osm}/${t.name}.osm`), ...ringOsmTiles().map((_, i) => `.cache/osm/tile-${OSM_RING_FIRST_TILE + i}.osm`),
    ...pwTiles().map((t) => `${PW_CACHE.osm}/${t.name}.osm`), ...hwTiles().map((t) => `${HW_CACHE.osm}/${t.name}.osm`)];
  const parsed = [];
  for (const f of files) {
    if (!(await exists(f))) throw new Error(`${f} ontbreekt; draai: node scripts/fetch-hoogkerk.mjs [--pw|--hw] osm (en npm run fetch:context)`);
    parsed.push(parseOsmXml(await readFile(f, 'utf8')));
  }
  const data = mergeTiles(parsed);
  const c = buildCity(data, {});

  const clipLines = (items, key, margin) => {
    const out = [];
    for (const it of items) {
      const pts = it[key];
      if (pts.some(inCore) || !pts.some((p) => nearestOnRing(ring, p[0], p[1]).d < margin + 1 || inPlay(p))) continue;
      for (const part of clipPolylineToRing(pts, ring, margin)) out.push({ ...it, [key]: part });
    }
    return out;
  };
  const roads = clipLines(c.roads, 'points', 2);
  const waterLines = clipLines(c.water.filter((w) => w.line), 'line', 2);
  const polys = (items) => items.filter((it) => !it.polygon.some(inCore) && inPlay(centroid(it.polygon)));
  const water = [...polys(c.water.filter((w) => w.polygon)), ...waterLines];
  // groen: de bredere contextdefinitie (ook weiland, bos, sportvelden) zodat de corridor niet kaal oogt tussen de
  // groene weilanden van de contextring; houden als een hoekpunt of het zwaartepunt in het speelgebied ligt
  const toXZ = (n) => { const { x, z } = project(n.lat, n.lon); return [Math.round(x * 10) / 10, Math.round(z * 10) / 10]; };
  const green = [...polys(c.green), ...ringFlats(data, toXZ, (p) => !p.some(inCore) && (p.some(inPlay) || inPlay(centroid(p))))
    .filter((f) => f.kind === 'green' && !f.width && f.points.length >= 4)
    .map((f) => (f.sub && f.sub !== 'lawn' ? { polygon: f.points, kind: f.sub } : { polygon: f.points }))]
    .filter((g, i, all) => all.findIndex((h) => JSON.stringify(h.polygon) === JSON.stringify(g.polygon)) === i);
  const plazas = polys(c.plazas);
  // platteland (lib/countryside.js): sloten, hekken, heggen, bomenrijen (lijnen, geknipt op het speelgebied),
  // struweel en verhard terrein (vlakken met een hoekpunt of het zwaartepunt erin)
  const rural = [];
  for (const it of extractRural(data, toXZ, (p) => !p.some(inCore) && (p.some(inPlay) || inPlay(centroid(p))))) {
    if (it.polygon) { rural.push(it); continue; }
    for (const part of clipPolylineToRing(it.points, ring, 2)) if (part.length >= 2) rural.push({ ...it, points: part });
  }
  const markings = (c.markings ?? []).filter((m) => ext([m.x, m.z]));
  const osmBuildings = c.buildings.filter((b) => !b.landmark && ext(centroid(b.footprint)));
  const props = extractProps(data, roads, { ...ringBounds(ring), contains: (x, z) => ext([x, z]) });
  const kerk = project(HK_CHURCH.lat, HK_CHURCH.lon);
  const pois = extractPois(data, ringBounds(ring), { limit: 400, origin: [kerk.x, kerk.z] }).filter((p) => ext([p.x, p.z]));
  const osmPoiList = osmPois(data).filter(([x, z]) => ext([x, z]));
  const houseboats = extractHouseboats(data, (x, z) => ext([x, z])); // woonboten langs Hoendiep/Westerhaven (canals.js)
  const movable = movableBridgeLines(data);
  Object.assign(stats, { houseboats: houseboats.length, rural: rural.length, roads: roads.length, water: water.length, green: green.length, plazas: plazas.length, props: props.length, osmBuildings: osmBuildings.length, pois: pois.length });
  const kerkstraat = roads.filter((r) => r.name === 'Kerkstraat');
  stats.kerkstraat = kerkstraat.length;

  // --- 3D BAG: eigen pagina's + bag-context (westrand binnenstad); raster-frame (localFrame wijkt in Hoogkerk ~2 m af)
  const frame = rdGridFrame(ORIGIN), coarse = localFrame(ORIGIN);
  const pages = [];
  for (const t of hkTiles()) pages.push(...await pagesIn(`${HK_CACHE.bag}/${t.name}`));
  pages.push(...await pagesIn('.cache/bag-context'));
  for (const t of pwTiles()) pages.push(...await pagesIn(`${PW_CACHE.bag}/${t.name}`));
  for (const t of hwTiles()) pages.push(...await pagesIn(`${HW_CACHE.bag}/${t.name}`));
  const seen = new Set();
  const bag = [];
  const bs = { features: 0, outside: 0, inCore: 0, dup: 0, noLod22: 0, status: 0, noFootprint: 0 };
  const ringBox = ringBounds(ring);
  for (const f of pages) {
    const page = JSON.parse(await readFile(f, 'utf8'));
    const transform = page.metadata?.transform ?? page.transform;
    for (const feature of page.features ?? []) {
      bs.features++;
      const id = String(feature.id).replace(/^NL\.IMBAG\.Pand\./, '');
      if (seen.has(id) || coreBagIds.has(id) || coreBagIds.has(feature.id)) { bs.dup++; continue; }
      // snelle voorselectie op het gemiddelde van de (ruwe) vertices
      const v = feature.vertices;
      if (!v?.length) { bs.noFootprint++; continue; }
      let sx = 0, sy = 0;
      for (const p of v) { sx += p[0]; sy += p[1]; }
      const [cx, cz] = coarse.toLocal((sx / v.length) * transform.scale[0] + transform.translate[0], (sy / v.length) * transform.scale[1] + transform.translate[1]);
      if (cx < ringBox.minX - 50 || cx > ringBox.maxX + 50 || cz < ringBox.minZ - 50 || cz > ringBox.maxZ + 50) { bs.outside++; continue; }
      if (nearestOnRing(ring, cx, cz).d > 40 && !insideRing(ring, cx, cz)) { bs.outside++; continue; }
      const b = parseBagFeature(feature, frame, transform);
      if (!b) { bs.noLod22++; continue; }
      if (!bagStaat(b.status)) { bs.status++; continue; }
      if (b.footprint.length < 4) { bs.noFootprint++; continue; }
      const cen = centroid(b.footprint);
      if (inCore(cen)) { bs.inCore++; continue; }
      if (!inPlay(cen)) { bs.outside++; continue; }
      seen.add(id);
      bag.push(b);
    }
  }
  stats.bag = { ...bs, kept: bag.length };

  // --- BAG-gebruiksdoel en monumenten (eigen caches; ontbreken = waarschuwing)
  const vboRows = [], monuments = [];
  for (const [label, cache, flag] of [['Hoogkerk', HK_CACHE, ''], ['Paterswoldseweg', PW_CACHE, ' --pw'], ['Hereweg', HW_CACHE, ' --hw']]) {
    let rows = [];
    try {
      const done = JSON.parse(await readFile(`${cache.vbo}/done.json`, 'utf8'));
      for (const f of await pagesIn(cache.vbo)) rows.push(...JSON.parse(await readFile(f, 'utf8')).rows);
      if (rows.length !== done.total) { console.warn(`${label}: gebruiksdoel-cache onvolledig (${rows.length}/${done.total}); genegeerd`); rows = []; }
    } catch { console.warn(`${label}: geen BAG-gebruiksdoel-cache; draai node scripts/fetch-hoogkerk.mjs${flag} vbo`); }
    vboRows.push(...rows);
    try { monuments.push(...JSON.parse(await readFile(cache.monumenten, 'utf8'))); } catch { console.warn(`${label}: geen monumenten-cache`); }
  }
  const turnRestrictions = (c.turnRestrictions ?? []).filter((t) => ext(t.at)); // afslagverboden buiten de kern
  return { roads, water, green, rural, plazas, props, markings, osmBuildings, bag, pois, osmPoiList, vboRows, monuments, houseboats, movable, turnRestrictions, stats, osmData: data };
}

/** Dakkleur uit de luchtfoto's van Hoogkerk, de Paterswoldseweg en de Hereweg voor panden zonder roofColor (ontbrekende tegels: overgeslagen). */
export async function addHoogkerkRoofColors(buildings) {
  const R = 6371000, DEG = Math.PI / 180;
  const toLonLat = (x, z) => [ORIGIN.lon + x / (R * DEG * Math.cos(ORIGIN.lat * DEG)), ORIGIN.lat - z / (R * DEG)];
  let n = 0;
  const sets = [
    { label: 'Hoogkerk', bbox: HK_PLAY_BBOX, grid: HK_AERIAL, needed: aerialNeeded, file: hkAerialFile, flag: '' },
    { label: 'Paterswoldseweg', bbox: PW_PLAY_BBOX, grid: PW_AERIAL, needed: pwAerialNeeded, file: pwAerialFile, flag: ' --pw' },
    { label: 'Hereweg', bbox: HW_PLAY_BBOX, grid: HW_AERIAL, needed: hwAerialNeeded, file: hwAerialFile, flag: ' --hw' },
  ];
  for (const set of sets) {
    const tiles = aerialTiles(set.bbox, set.grid.cols, set.grid.rows);
    const images = [];
    let missing = 0;
    for (const t of tiles) {
      if (!set.needed(t.bbox)) { images.push(null); continue; }
      try { images.push(jpeg.decode(await readFile(set.file(t)), { useTArray: true, maxMemoryUsageInMB: 512 })); }
      catch { images.push(null); missing++; }
    }
    if (missing) console.warn(`${set.label}: ${missing} luchtfototegels ontbreken; draai node scripts/fetch-hoogkerk.mjs${set.flag} aerial`);
    const sample = makeAerialSampler(images, set.bbox, toLonLat, set.grid.cols, set.grid.rows);
    for (const b of buildings) {
      if (b.source !== 'bag' || b.roofColor) continue;
      const col = averageFootprintColor(b.footprint, sample, 0.5);
      if (col) { b.roofColor = toHex(col); n++; }
    }
  }
  return n;
}
