import { mkdir, readFile, writeFile, rename, access, readdir } from 'node:fs/promises';
import { BBOX, ORIGIN } from '../src/lib/coords.js';
import { parseOsmXml, mergeTiles, buildCity, outsideLandmarks, withBagBuildings, linkOsmNames, osmPois } from '../src/lib/osm.js';
import { linkOsmTags, useOf } from '../src/lib/osmBuildingTags.js';
import { pointInPolygon, bboxOf } from '../src/lib/polygon.js';
import { localFrame } from '../src/lib/rd.js';
import { median } from '../src/lib/polygon.js';
import { parseBagFeature, packBuildings, BUILDINGS_FORMAT } from '../src/lib/bag.js';

const UA = 'gta-grun/0.1 (hackathon project)';
const CACHE = '.cache/osm';
const OUT = 'public/city.json';
const BAG_CACHE = '.cache/bag';
const BIN = 'public/buildings.bin';
const VBO_CACHE = '.cache/bag-vbo';

/** OSM-naam → landmark-id; landmarks.js kent dezelfde ids. */
const LANDMARKS = {
  'Martinitoren': 'martinitoren',
  'Martinikerk': 'martinikerk',
  'Forum Groningen': 'forum',
  'Academiegebouw': 'academiegebouw',
  'Akerk': 'aakerk',
  'Korenbeurs': 'korenbeurs',
  'Nieuwe Kerk': 'nieuwekerk',
  'Stadhuis Groningen': 'stadhuis' /* alleen als punt in OSM; gebouw eromheen wordt gemarkeerd */,
};

function tiles() {
  const midLon = (BBOX.minLon + BBOX.maxLon) / 2;
  const midLat = (BBOX.minLat + BBOX.maxLat) / 2;
  return [
    [BBOX.minLon, BBOX.minLat, midLon, midLat],
    [midLon, BBOX.minLat, BBOX.maxLon, midLat],
    [BBOX.minLon, midLat, midLon, BBOX.maxLat],
    [midLon, midLat, BBOX.maxLon, BBOX.maxLat],
  ];
}

async function fetchTile(bbox, i) {
  await mkdir(CACHE, { recursive: true });
  const file = `${CACHE}/tile-${i}.osm`;
  try { await access(file); console.log(`tegel ${i}: uit cache`); return readFile(file, 'utf8'); } catch {}
  const url = `https://api.openstreetmap.org/api/0.6/map?bbox=${bbox.join(',')}`;
  console.log(`tegel ${i}: download ${url}`);
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (res.status !== 200) {
    throw new Error(`tegel ${i} (bbox ${bbox.join(',')}): HTTP ${res.status} ${await res.text()}`);
  }
  const xml = await res.text();
  await writeFile(file, xml);
  return xml;
}

/** Alle 3D BAG-cachepagina's → geparste panden in gebouw-lokale meters. */
async function loadBag(stats) {
  let files;
  try { files = (await readdir(BAG_CACHE)).filter((f) => /^page-\d+\.json$/.test(f)).sort(); }
  catch { files = []; }
  if (!files.length) throw new Error(`geen 3D BAG-cache in ${BAG_CACHE}; draai eerst: npm run fetch:bag`);
  const frame = localFrame(ORIGIN);
  const seen = new Set();
  const out = [];
  for (const f of files) {
    const page = JSON.parse(await readFile(`${BAG_CACHE}/${f}`, 'utf8'));
    const transform = page.metadata?.transform ?? page.transform;
    for (const feature of page.features) {
      if (seen.has(feature.id)) { stats.duplicate++; continue; }
      seen.add(feature.id);
      stats.total++;
      const b = parseBagFeature(feature, frame, transform);
      if (!b) { stats.noLod22++; continue; }
      if (!String(b.status).startsWith('Pand in gebruik')) { stats.status++; continue; }
      if (b.footprint.length < 4) { stats.noFootprint++; continue; }
      out.push(b);
    }
  }
  return out;
}

/** pandidentificatie → gebruiksdoelen van zijn verblijfsobjecten (cache van fetch-gebruiksdoel.mjs); null zonder cache. */
async function loadGebruiksdoel() {
  let files;
  try { files = (await readdir(VBO_CACHE)).filter((f) => /^page-\d+\.json$/.test(f)).sort(); } catch { files = []; }
  if (!files.length) return null;
  const byPand = new Map();
  for (const f of files) {
    for (const [pand, doel] of JSON.parse(await readFile(`${VBO_CACHE}/${f}`, 'utf8')).rows) {
      for (const id of String(pand ?? '').split(',')) {
        if (!id) continue;
        if (!byPand.has(id)) byPand.set(id, []);
        byPand.get(id).push(doel);
      }
    }
  }
  return byPand;
}

/** `use` per BAG-pand uit gebruiksdoelen + winkel/horeca-poi's binnen de footprint; tellingen per waarde. */
function assignUse(meta, byPand, pois) {
  const counts = {};
  for (const m of meta) {
    const box = bboxOf(m.footprint);
    const kinds = pois.filter(([x, z]) => x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ
      && pointInPolygon([x, z], m.footprint)).map((p) => p[2]);
    const use = useOf(byPand.get(m.id) ?? [], kinds);
    if (!use) continue;
    m.use = use;
    counts[use] = (counts[use] ?? 0) + 1;
  }
  return counts;
}

async function main() {
  const xmls = [];
  for (const [i, bbox] of tiles().entries()) xmls.push(await fetchTile(bbox, i));
  const merged = mergeTiles(xmls.map(parseOsmXml));
  console.log(`nodes: ${merged.nodes.size}, ways: ${merged.ways.length}`);
  const city = buildCity(merged, LANDMARKS);
  const found = new Set(city.buildings.map((b) => b.landmark).filter(Boolean));
  for (const id of Object.values(LANDMARKS)) if (!found.has(id)) console.warn(`landmark niet gevonden in OSM: ${id}`);

  const bagStats = { total: 0, duplicate: 0, noLod22: 0, status: 0, noFootprint: 0 };
  const bag = await loadBag(bagStats);
  const { kept, dropped: inLandmark } = outsideLandmarks(bag, city.buildings.filter((b) => b.landmark));
  // Stapmuren (on_footprint_edge: false, opstanden tussen dakdelen) blijven: zichtbaar en Int16 houdt het < 12 MB.
  const { bin, meta, stats: packStats } = packBuildings(kept, { dropInnerWalls: false });
  const osmCount = city.buildings.length;
  const linked = linkOsmNames(city.buildings, meta); // OSM-namen (Goudkantoor e.d.) op BAG-panden
  const tagCounts = linkOsmTags(city.buildings, meta); // building:colour/material, roof:colour/material
  for (const b of city.buildings) delete b.tags;
  console.log(`OSM-gebouwtags op BAG-panden: ${tagCounts.buildings} panden; kleur ${tagCounts.colour}, materiaal ${tagCounts.material}, `
    + `dakkleur ${tagCounts.roofColour}, dakmateriaal ${tagCounts.roofMaterial}`);
  const byPand = await loadGebruiksdoel();
  if (byPand) {
    const pois = osmPois(merged);
    console.log(`gebruik (BAG-gebruiksdoel ${byPand.size} panden + ${pois.length} OSM-poi's): ${JSON.stringify(assignUse(meta, byPand, pois))}`);
  } else console.warn(`geen BAG-gebruiksdoel-cache in ${VBO_CACHE} (npm run fetch:gebruiksdoel); panden krijgen geen \`use\``);
  withBagBuildings(city, meta);
  const gm = city.plazas.filter((p) => p.name === 'Grote Markt').length;
  if (!gm) console.warn('plein "Grote Markt" niet gevonden; gevels rond de Grote Markt vallen terug op bouwperiode');
  console.log(`OSM-namen gekoppeld aan BAG-panden: ${linked}; Goudkantoor: ${meta.some((m) => m.name === 'Goudkantoor') ? 'ja' : 'NEE'}; pleindelen Grote Markt: ${gm}`);
  city.buildingsFormat = BUILDINGS_FORMAT;
  console.log(`3D BAG: ${bagStats.total} panden; weg: ${bagStats.noLod22} zonder LoD 2.2, ${bagStats.status} status ≠ in gebruik, `
    + `${bagStats.noFootprint} zonder footprint, ${inLandmark} in landmark, ${bagStats.duplicate} dubbel; over: ${kept.length}`);
  console.log(`driehoeken ${packStats.triangles}, gedegenereerde vlakken ${packStats.degenerate}, binnenmuren weggelaten ${packStats.innerWallsDropped}`);
  const hs = meta.map((m) => m.height).filter((h) => h != null);
  console.log(`hoogte min ${Math.min(...hs).toFixed(1)} / mediaan ${median(hs).toFixed(1)} / max ${Math.max(...hs).toFixed(1)} m; `
    + `OSM-gebouwen ${osmCount} → ${city.buildings.length - meta.length} landmarks`);

  const json = JSON.stringify(city);
  await mkdir('public', { recursive: true });
  await writeFile(`${OUT}.tmp`, json);
  await rename(`${OUT}.tmp`, OUT);
  await writeFile(`${BIN}.tmp`, new Uint8Array(bin));
  await rename(`${BIN}.tmp`, BIN);
  console.log(`buildings.bin ${(bin.byteLength / 1e6).toFixed(2)} MB`);
  console.log(`wegen ${city.roads.length}, gebouwen ${city.buildings.length}, water ${city.water.length}, groen ${city.green.length}, pleinen ${city.plazas.length}`);
  console.log(`overgeslagen: open ${city.stats.skippedOpen}, ontbrekende nodes ${city.stats.skippedMissingNodes}, te kort ${city.stats.skippedShort}`);
  console.log(`spawn: ${JSON.stringify(city.spawn)}; grootte ${(json.length / 1e6).toFixed(2)} MB`);
}

main().catch((e) => { console.error('build-city mislukt:', e.message); process.exit(1); });
