import { mkdir, readFile, writeFile, rename, access, readdir } from 'node:fs/promises';
import { BBOX, ORIGIN, project } from '../src/lib/coords.js';
import { addRoofColors } from './roof-colors.mjs';
import { parseOsmXml, mergeTiles, buildCity, outsideLandmarks, withBagBuildings, linkOsmNames, osmPois } from '../src/lib/osm.js';
import { linkOsmTags } from '../src/lib/osmBuildingTags.js';
import { vboCacheUsable, groupByPand, assignUse } from '../src/lib/bagVbo.js';
import { internOpening } from '../src/lib/openingHours.js';
import { rdBbox } from './fetch-bag.mjs';
import { localFrame } from '../src/lib/rd.js';
import { osmTiles } from '../src/lib/tiles.js';
import { extractRailways, stationBikeRacks } from '../src/lib/rails.js';
import { extractPois } from '../src/lib/pois.js';
import { median, centroid, pointInPolygon, distToSegment } from '../src/lib/polygon.js';
import { findBridges } from '../src/lib/bridges.js';
import { linkMonuments } from '../src/lib/monumenten.js';
import { linkGemeentelijkeMonumenten } from '../src/lib/gemeentelijkeMonumenten.js';
import { parseBagFeature, bagStaat, packBuildings, BUILDINGS_FORMAT, decodeBuildings, encodeBuildingsV6 } from '../src/lib/bag.js';
import { classifyBuilding, encodeFc, roofShape } from '../src/lib/facadeClass.js';
import { streetEdge } from '../src/lib/streetEdge.js';
import { createRoadIndex, nearestRoadName } from '../src/lib/nearestRoad.js';
import { signedArea2, bboxOf } from '../src/lib/polygon.js';
import { applyVcpOverrides, applyVcpTurnOverrides } from '../src/lib/vcpOverrides.js';
import { playShapes, HK_CHURCH } from '../src/lib/hoogkerk.js';
import { unionOutline, ringBounds, insideRing } from '../src/lib/playArea.js';
import { pastureFences, roadsideTrees, treeRowTrees } from '../src/lib/countryside.js';
import { buildBusRoutes } from '../src/lib/busRoutes.js';
import { gtfsBusLines } from '../src/lib/busFleet.js';
import { gtfsStopFor } from '../src/lib/gtfsMatch.js';
import { enrichArtworks } from '../src/lib/kunstwerken.js';
import { splitCity } from '../src/lib/cityTiles.js';
import { treeFromRow, mergeTrees } from '../src/lib/gemeenteBomen.js';
import { buildGemeenteObjecten } from '../src/lib/gemeenteObjectenBuild.js';
import { matchBridges } from '../src/lib/gemeenteBruggen.js';
import { buildVerkeersborden, bikeContraLines } from '../src/lib/verkeersborden.js';
import { filterTrees } from '../src/lib/trees.js';
import { packCity, unpackCity } from '../src/lib/cityPack.js';
import assert from 'node:assert'; // los (deepEqual): -0 en 0 zijn gelijk in JSON
import { buildHoogkerk, addHoogkerkRoofColors } from './hoogkerk-city.mjs';
import { writeGround } from './bgt-ground.mjs';
import { decodeGround } from '../src/lib/bgt.js';
import { createSiteIndex } from '../src/lib/abriGround.js';
import { placeAbris } from '../src/lib/abriPlacement.js';
import { validateAbris } from '../src/lib/abriCheck.js';
import { extractHouseboats, movableBridgeLines, markMovable } from '../src/lib/osmWaterside.js';
import { calibrate } from '../src/lib/ahn.js';
import { inWater } from '../src/lib/bridges.js';
import { cachedSampler } from './ahn-cache.mjs';
import { buildParkTerrain, encodeTerrain } from '../src/lib/plantsoenTerrain.js';
import { PARK_POLY, isParkWater, vijverSamples, parkTrees } from '../src/lib/plantsoen.js';
import { PW_CACHE, isPlasWater, PLAS_DROP } from '../src/lib/paterswolde.js';
import { HW_CACHE } from '../src/lib/hereweg.js';
import { quayEdges } from '../src/lib/bridges.js';

const UA = 'gta-grun/0.1 (hackathon project)';
const CACHE = '.cache/osm';
const OUT = 'public/city.json';
const BAG_CACHE = '.cache/bag';
const BIN = 'public/buildings.bin';
const VBO_CACHE = '.cache/bag-vbo';
// Budget per JSON-bestand (city.json en elke city-<tegel>.json): alleen een vangnet in deze build; geen harde grens in
// test/smoke/hosting. city.json is sinds het verpakken van `buildings` (lib/cityPack.js) ~3,1 MB.
const MAX_JSON = 4e6;

/** Verpak `buildings` (lib/cityPack.js) en controleer dat uitpakken exact het origineel geeft. */
function packChecked(doc) {
  const packed = packCity(doc);
  const back = unpackCity(JSON.parse(JSON.stringify(packed)));
  const { buildingsPacked: _a, ...orig } = doc;
  try { assert.deepEqual(back.buildings, orig.buildings); } catch (e) { throw new Error(`cityPack-rondreis wijkt af: ${e.message.slice(0, 200)}`); }
  return packed;
}

/** OSM-naam → landmark-id; landmarks.js kent dezelfde ids. */
const LANDMARKS = {
  'Martinitoren': 'martinitoren',
  'Martinikerk': 'martinikerk',
  'Forum Groningen': 'forum',
  'Academiegebouw': 'academiegebouw',
  'Akerk': 'aakerk',
  'Korenbeurs': 'korenbeurs',
  'Nieuwe Kerk': 'nieuwekerk',
  'Prinsenhof': 'prinsenhof',
  'Prinsentuin': 'prinsentuin' /* leisure=garden, geen gebouw: groenvlak met landmark-id */,
  'Harmoniegebouw': 'harmonie',
  'Universiteitsbibliotheek': 'ub' /* alleen als punt in OSM */,
  'Stadhuis Groningen': 'stadhuis' /* alleen als punt in OSM; gebouw eromheen wordt gemarkeerd */,
  'Hoofdstation': 'station',
  'Groninger Museum': 'museum' /* multipolygon-relatie; buitenringen */,
  'De Oosterpoort': 'oosterpoort' /* theaterpunt aan de Trompsingel; gebouw eromheen */,
};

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

/**
 * Gevelclassificatie (taak 45) per BAG-pand → compact `fc` (src/lib/facadeClass.js); landmarks krijgen geen fc.
 * Context: straatgevelbreedte (streetEdge, anders de korte bbox-zijde), footprint-oppervlak, straatnaam en de
 * dakvorm uit de daktriangels in buildings.bin. Het OSM-veld `kind` (kerk/pakhuis) is daarna niet meer nodig.
 */
function addFacadeClasses(meta, roads, bin) {
  const pos = decodeBuildings(new Int16Array(bin), meta), s = 1; // meters (v5: oorsprong per gebouw)
  const index = createRoadIndex(roads);
  const tally = { B: {}, S: {}, G: {}, top: {}, roof: {}, landmark: 0, conf: {} };
  for (const m of meta) {
    const roofTris = new Float32Array(m.roofCount);
    for (let i = 0; i < m.roofCount; i++) roofTris[i] = pos[m.roofStart + i] * s;
    const e = streetEdge(m.footprint, index);
    const box = bboxOf(m.footprint);
    const frontage = e ? e.length : Math.min(box.maxX - box.minX, box.maxZ - box.minZ);
    const at = e ? [e.mid[0] + e.n[0] * 2, e.mid[1] + e.n[1] * 2] : [(box.minX + box.maxX) / 2, (box.minZ + box.maxZ) / 2];
    const street = nearestRoadName(index, at[0], at[1], 25);
    const c = classifyBuilding(m, { frontage, area: Math.abs(signedArea2(m.footprint)) / 2, street, roof: roofShape(roofTris) });
    const fc = encodeFc(c);
    if (fc) m.fc = fc; else tally.landmark++;
    delete m.kind;
    if (!fc) continue;
    tally.B[c.building_type] = (tally.B[c.building_type] ?? 0) + 1;
    tally.S[c.facade_style] = (tally.S[c.facade_style] ?? 0) + 1;
    tally.G[c.ground_floor_type] = (tally.G[c.ground_floor_type] ?? 0) + 1;
    tally.top[c.facade_top] = (tally.top[c.facade_top] ?? 0) + 1;
    tally.roof[c.roof_type] = (tally.roof[c.roof_type] ?? 0) + 1;
    tally.conf[c.classification_confidence] = (tally.conf[c.classification_confidence] ?? 0) + 1;
  }
  const sorted = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).sort()));
  console.log(`gevelclassificatie: ${meta.length - tally.landmark} panden, ${tally.landmark} landmark overgeslagen`);
  for (const k of ['B', 'S', 'G', 'top', 'roof', 'conf']) console.log(`  ${k}: ${sorted(tally[k])}`);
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
      if (!bagStaat(b.status)) { stats.status++; continue; }
      if (b.footprint.length < 4) { stats.noFootprint++; continue; }
      out.push(b);
    }
  }
  out.ids = seen;
  return out;
}

/**
 * pandidentificatie → gebruiksdoelen uit de cache van fetch-gebruiksdoel.mjs; null (met reden) als die ontbreekt,
 * onvolledig is of bij een andere bbox hoort (vboCacheUsable).
 */
async function loadGebruiksdoel() {
  let done = null;
  try { done = JSON.parse(await readFile(`${VBO_CACHE}/done.json`, 'utf8')); } catch { /* ontbreekt */ }
  let files;
  try { files = (await readdir(VBO_CACHE)).filter((f) => /^page-\d+\.json$/.test(f)).sort(); } catch { files = []; }
  const rows = [];
  for (const f of files) rows.push(...JSON.parse(await readFile(`${VBO_CACHE}/${f}`, 'utf8')).rows);
  const check = vboCacheUsable(done, rdBbox(BBOX).join(','), rows.length);
  return check.ok ? { byPand: groupByPand(rows) } : { byPand: null, reason: check.reason };
}

/** Rijen uit twee WFS-caches samenvoegen; dubbelen (zelfde lon/lat) één keer. */
function withRows(a, b) {
  const seen = new Set(a.map((r) => `${r.lon},${r.lat}`));
  return [...a, ...b.filter((r) => !seen.has(`${r.lon},${r.lat}`))];
}

async function main() {
  const xmls = [];
  for (const [i, bbox] of osmTiles().entries()) xmls.push(await fetchTile(bbox, i));
  const merged = mergeTiles(xmls.map(parseOsmXml));
  console.log(`nodes: ${merged.nodes.size}, ways: ${merged.ways.length}`);
  const city = buildCity(merged, LANDMARKS);
  const found = new Set([...city.buildings, ...city.green].map((b) => b.landmark).filter(Boolean));
  for (const id of Object.values(LANDMARKS)) if (!found.has(id)) console.warn(`landmark niet gevonden in OSM: ${id}`);

  const bagStats = { total: 0, duplicate: 0, noLod22: 0, status: 0, noFootprint: 0 };
  const bag = await loadBag(bagStats);

  // Uitbreiding Hoogkerk (Hoendiep-corridor + dorpskern): speelgebied-polygoon en de items daarbuiten de binnenstad.
  const core = { ...city.bounds };
  const ring = unionOutline(playShapes(project, BBOX));
  const hk = await buildHoogkerk({ ring, core, coreBagIds: bag.ids });
  // Bomen gemeente Groningen (npm run fetch:bomen, CC BY 4.0): primaire bron voor boompositie, soort en hoogte; zonder cache OSM-bomen.
  const gemFile = '.cache/bomen/bomen.json';
  const cachedTrees = async (f) => ((await access(f).then(() => true, () => false)) ? JSON.parse(await readFile(f, 'utf8')).trees : []);
  const gemRows = withRows(withRows(await cachedTrees(gemFile), await cachedTrees(PW_CACHE.bomen)), await cachedTrees(HW_CACHE.bomen)); // + corridors
  const gemTrees = gemRows.map((r) => treeFromRow(r, project, (x, z) => insideRing(ring, x, z))).filter(Boolean);
  if (!gemRows.length) console.warn('LET OP: geen gemeentebomen (.cache/bomen/bomen.json); draai npm run fetch:bomen. Alleen OSM-bomen.');
  let nextId = Math.max(0, ...[city.roads, city.buildings, city.water, city.green, city.plazas].flat().map((o) => (typeof o.id === 'number' ? o.id : 0))) + 1;
  const fresh = (items) => items.map((it) => ({ ...it, id: nextId++ }));
  city.roads.push(...fresh(hk.roads));
  city.turnRestrictions.push(...hk.turnRestrictions);
  city.water.push(...fresh(hk.water));
  city.green.push(...fresh(hk.green));
  city.plazas.push(...fresh(hk.plazas));
  city.buildings.push(...fresh(hk.osmBuildings)); // alleen voor naam/kleur-koppeling; withBagBuildings houdt BAG over
  city.props.push(...hk.props);
  // Platteland langs de corridor (lib/countryside.js): OSM-sloten/hekken/heggen/struweel/verhard terrein, schrikdraad
  // om weilanden en bomen langs bomenrijen en hoofdwegen (heuristiek, alleen buiten de binnenstad en in het speelgebied).
  {
    const inCore = (x, z) => x >= core.minX && x <= core.maxX && z >= core.minZ && z <= core.maxZ;
    const accept = (x, z) => !inCore(x, z) && insideRing(ring, x, z);
    const extRoads = hk.roads, extBuildings = [...hk.bag.map((b) => ({ footprint: b.footprint })), ...hk.osmBuildings];
    const rows = hk.rural.filter((r) => r.type === 'treerow');
    const fences = pastureFences(hk.green, { roads: extRoads, buildings: extBuildings, accept });
    city.rural = [...hk.rural.filter((r) => r.type !== 'treerow'), ...fences];
    const existing = city.props.filter((p) => p.kind === 'tree');
    const rowTrees = treeRowTrees(rows).filter((t) => accept(t.x, t.z));
    const roadTrees = roadsideTrees({
      roads: extRoads, buildings: extBuildings, water: hk.water,
      paved: hk.rural.filter((r) => r.type === 'paved').map((r) => r.polygon), existing: [...existing, ...gemTrees, ...rowTrees], accept,
    });
    city.props.push(...rowTrees, ...roadTrees); // dubbelen met gemeentebomen vallen weg bij de samenvoeging na withBagBuildings
    console.log(`platteland: ${city.rural.length} items (${fences.length} schrikdraad), bomen: ${rowTrees.length} uit bomenrijen, ${roadTrees.length} langs hoofdwegen`);
  }
  city.markings.push(...hk.markings);
  bag.push(...hk.bag);
  console.log(`Hoogkerk: speelgebied ${ring.length} hoekpunten; ${JSON.stringify(hk.stats)}`);
  if (!hk.stats.kerkstraat) console.warn('LET OP: Kerkstraat (Hoogkerk) niet gevonden in de uitbreiding');
  const { kept, dropped: inLandmark } = outsideLandmarks(bag, city.buildings.filter((b) => b.landmark));
  // Stapmuren (on_footprint_edge: false, opstanden tussen dakdelen) blijven: zichtbaar en Int16 houdt het < 12 MB.
  const { bin, meta, stats: packStats } = packBuildings(kept, { dropInnerWalls: false });
  const osmCount = city.buildings.length;
  const linked = linkOsmNames(city.buildings, meta); // OSM-namen (Goudkantoor e.d.) op BAG-panden
  const tagCounts = linkOsmTags(city.buildings, meta); // building:colour/material, roof:colour/material
  for (const b of city.buildings) delete b.tags;
  console.log(`OSM-gebouwtags op BAG-panden: ${tagCounts.buildings} panden; kleur ${tagCounts.colour}, materiaal ${tagCounts.material}, `
    + `dakkleur ${tagCounts.roofColour}, dakmateriaal ${tagCounts.roofMaterial}`);
  const { byPand, reason } = await loadGebruiksdoel();
  if (byPand) {
    for (const [k, v] of groupByPand(hk.vboRows)) if (!byPand.has(k)) byPand.set(k, v);
    const pois = [...osmPois(merged), ...hk.osmPoiList];
    console.log(`gebruik (BAG-gebruiksdoel ${byPand.size} panden + ${pois.length} OSM-poi's): ${JSON.stringify(assignUse(meta, byPand, pois))}`);
    city.openTable = internOpening(meta); // OSM-openingstijden van winkel/horeca per pand: m.oh = index (1-based) in city.openTable
    console.log(`openingstijden: ${meta.filter((m) => m.oh).length} panden, ${city.openTable.length} verschillende`);
  } else console.warn(`LET OP: BAG-gebruiksdoel-cache in ${VBO_CACHE} onbruikbaar (${reason}); draai npm run fetch:gebruiksdoel. Panden krijgen GEEN \`use\` (geen winkelpuien).`);
  withBagBuildings(city, meta);
  if (gemTrees.length) {
    // Gemeentebomen leidend: OSM-/heuristische bomen binnen 3 m vervallen; daarna dezelfde opschoning als in het spel
    // (niet in gebouw/water/op de rijbaan, geen dubbelen < 2 m), zodat city.json geen onzichtbare bomen meesleept.
    const osmTrees = city.props.filter((p) => p.kind === 'tree');
    const { trees: merged2, dropped } = mergeTrees(gemTrees, osmTrees);
    const { kept: keptTrees, removed } = filterTrees(merged2, city);
    city.props = [...city.props.filter((p) => p.kind !== 'tree'), ...keptTrees];
    const gemKept = keptTrees.filter((t) => t.src === 'gem').length;
    console.log(`bomen: gemeente ${gemTrees.length} (${gemKept} na opschonen), OSM/heuristisch ${osmTrees.length} (${dropped} dubbel met gemeente, ${osmTrees.length - dropped - (keptTrees.length - gemKept)} weg in gebouw/water/weg); totaal ${keptTrees.length}; weg: ${JSON.stringify(removed)}`);
  }
  // Straatobjecten gemeente (npm run fetch:gemeente-objecten, CC BY 4.0): lantaarnpalen op hun echte plek (OSM-lantaarns binnen 6 m
  // vervallen, buiten de dekking blijven ze), ondergrondse containers, laadpalen, fonteinen. Zonder cache blijft alles OSM.
  {
    const objFile = '.cache/gemeente-objecten/objecten.json';
    if (await access(objFile).then(() => true, () => false)) {
      const layers = JSON.parse(await readFile(objFile, 'utf8')).layers;
      for (const f of [PW_CACHE.objecten, HW_CACHE.objecten]) { // Paterswoldseweg- en Hereweg-corridor (eigen caches, overlap ontdubbeld)
        if (!(await access(f).then(() => true, () => false))) continue;
        for (const [k, rows] of Object.entries(JSON.parse(await readFile(f, 'utf8')).layers)) layers[k] = withRows(layers[k] ?? [], rows);
      }
      const { props, stats } = buildGemeenteObjecten(layers, city, project, (x, z) => insideRing(ring, x, z));
      city.props = props;
      console.log(`gemeente-objecten: ${JSON.stringify(stats)}`);
    } else console.warn('LET OP: geen gemeente-objecten (.cache/gemeente-objecten/objecten.json); draai npm run fetch:gemeente-objecten. Alleen OSM-lantaarns.');
  }
  // Verkeersborden NDW (npm run fetch:verkeersborden; NDW, bronvermelding): borden op hun echte plek met RVV-code, kijkrichting en
  // onderborden; generieke OSM-borden binnen 8 m vervallen. Zonder cache blijven de OSM-borden.
  {
    const bordFile = '.cache/verkeersborden/borden.json';
    if (await access(bordFile).then(() => true, () => false)) {
      const rows = JSON.parse(await readFile(bordFile, 'utf8')).rows;
      const { props, stats } = buildVerkeersborden(rows, city, project, (x, z) => insideRing(ring, x, z), bikeContraLines(merged.ways, merged.nodes, project));
      city.props = props;
      console.log(`verkeersborden: ${JSON.stringify({ ...stats, byKey: undefined })}`);
    } else console.warn('LET OP: geen verkeersborden (.cache/verkeersborden/borden.json); draai npm run fetch:verkeersborden. Alleen OSM-borden.');
  }
  { // Noorderplantsoen: oude bomen in de bosschages, treurwilgen aan het water, solitairen op de gazons (lib/plantsoen.js)
    const inPark = (poly) => poly?.length && pointInPolygon(centroid(poly), PARK_POLY);
    const near = (poly) => poly?.length && poly.some(([x, z]) => x > -980 && x < -300 && z > -980 && z < 60);
    const trees = parkTrees({
      forests: city.green.filter((g) => g.kind === 'forest' && inPark(g.polygon)).map((g) => g.polygon),
      lawns: city.green.filter((g) => !g.kind && inPark(g.polygon)).map((g) => g.polygon),
      waters: city.water.filter((w) => w.polygon && isParkWater(w.polygon)).map((w) => w.polygon),
      paths: city.roads.filter((r) => near(r.points)).map((r) => r.points),
      buildings: city.buildings.filter((b) => near(b.footprint)).map((b) => b.footprint),
      existing: city.props.filter((p) => p.kind === 'tree' && p.x > -1000 && p.x < -280 && p.z > -1000 && p.z < 80),
    });
    city.props.push(...trees);
    // haltes die pas door het park in het speelgebied vallen staan (nog) niet in public/gtfs.json (bbox van de vorige
    // stad): zonder GTFS-koppeling geen abri (geen lijnen/bord). Na `npm run fetch:gtfs` komen ze vanzelf terug.
    try {
      const gtfs = JSON.parse(await readFile('public/gtfs.json', 'utf8'));
      const before = city.props.length;
      city.props = city.props.filter((p) => p.kind !== 'busstop' || !(p.x > -980 && p.x < -300 && p.z > -980 && p.z < 60) || gtfsStopFor(p, gtfs));
      if (city.props.length < before) console.log(`Noorderplantsoen: ${before - city.props.length} bushaltes zonder GTFS-koppeling weggelaten (draai npm run fetch:gtfs)`);
    } catch { /* geen gtfs.json */ }
    const by = {}; for (const t of trees) by[t.genus] = (by[t.genus] ?? 0) + 1;
    console.log(`Noorderplantsoen: ${trees.length} parkbomen ${JSON.stringify(by)}`);
  }
  await addRoofColors(city.buildings);
  console.log(`dakkleuren Hoogkerk-luchtfoto's: ${await addHoogkerkRoofColors(city.buildings)} panden`);
  const monFile = '.cache/rce/monumenten.json'; // npm run fetch:monumenten; zonder cache geen monumenten
  const monuments = [...((await access(monFile).then(() => true, () => false)) ? JSON.parse(await readFile(monFile, 'utf8')) : []), ...hk.monuments];
  const monLinked = linkMonuments(meta, monuments);
  console.log(`rijksmonumenten: ${monuments.length} in register, ${monLinked} gekoppeld aan BAG-panden, ${meta.filter((m) => m.monument?.type).length} met geveltype`);
  {
    // gemeentelijke monumenten (G+GL): lijst uit spikes/gemeentelijke-monumenten (--write); rijksmonumenten houden hun eigen record
    const gmFile = 'public/gemeentelijke-monumenten.json';
    const gm = await access(gmFile).then(() => true, () => false) ? JSON.parse(await readFile(gmFile, 'utf8')) : null;
    console.log(`gemeentelijke monumenten: ${gm ? `${gm.ids.length} in lijst, ${linkGemeentelijkeMonumenten(meta, gm)} gekoppeld` : 'geen lijst'}`);
  }
  console.log(`VCP-overrides toegepast op ${applyVcpOverrides(city.roads)} wegen`);
  console.log(`VCP-afslagverboden: ${applyVcpTurnOverrides(city.roads, city.turnRestrictions)}; OSM-afslagverboden: ${city.turnRestrictions.length} (${city.stats.turnRestrictionsSkipped} overgeslagen)`);
  addFacadeClasses(meta, city.roads, bin);
  // name/landmark: null weglaten (alle lezers testen op truthy); houdt city.json < 2 MB met de v3-binnenmuurvelden.
  for (const m of meta) { if (m.name == null) delete m.name; if (m.landmark == null) delete m.landmark; }
  const gm = city.plazas.filter((p) => p.name === 'Grote Markt').length;
  if (!gm) console.warn('plein "Grote Markt" niet gevonden; gevels rond de Grote Markt vallen terug op bouwperiode');
  console.log(`OSM-namen gekoppeld aan BAG-panden: ${linked}; Goudkantoor: ${meta.some((m) => m.name === 'Goudkantoor') ? 'ja' : 'NEE'}; pleindelen Grote Markt: ${gm}`);
  const gmPlaza = city.plazas.find((p) => p.name === 'Grote Markt');
  const gmCentre = gmPlaza ? centroid(gmPlaza.polygon) : [0, 0];
  city.pois = [...extractPois(merged, city.bounds, { limit: 600, origin: gmCentre }), ...hk.pois];
  console.log(`POI's: ${city.pois.length}`);
  city.buildingsFormat = BUILDINGS_FORMAT;
  console.log(`3D BAG: ${bagStats.total} panden; weg: ${bagStats.noLod22} zonder LoD 2.2, ${bagStats.status} status ≠ in gebruik, `
    + `${bagStats.noFootprint} zonder footprint, ${inLandmark} in landmark, ${bagStats.duplicate} dubbel; over: ${kept.length}`);
  console.log(`driehoeken ${packStats.triangles}, gedegenereerde vlakken ${packStats.degenerate}, binnenmuren weggelaten ${packStats.innerWallsDropped}, panden met binnenmuur-run ${meta.filter((m) => m.innerWallCount).length}`);
  const hs = meta.map((m) => m.height).filter((h) => h != null);
  console.log(`hoogte min ${Math.min(...hs).toFixed(1)} / mediaan ${median(hs).toFixed(1)} / max ${Math.max(...hs).toFixed(1)} m; `
    + `OSM-gebouwen ${osmCount} → ${city.buildings.length - meta.length} landmarks`);

  city.railways = extractRailways(merged, (n) => { const { x, z } = project(n.lat, n.lon); return [x, z]; }, city.bounds);
  const station = city.buildings.filter((b) => b.landmark === 'station').map((b) => b.footprint)
    .sort((a, b) => b.length - a.length)[0];
  if (station) {
    const [sx, sz] = centroid(station);
    const near = (ring) => { const [x, z] = centroid(ring); return Math.hypot(x - sx, z - sz); };
    const others = city.buildings.filter((b) => b.landmark !== 'station' && near(b.footprint) < 250).map((b) => b.footprint);
    const water = city.water.filter((w) => w.polygon && near(w.polygon) < 400).map((w) => w.polygon);
    const roads = city.roads.filter((r) => r.points.some(([x, z]) => Math.hypot(x - sx, z - sz) < 250));
    const { racks, plaza } = stationBikeRacks(station, { buildings: others, roads, water });
    if (plaza) city.plazas.push({ id: Math.max(0, ...[city.roads, city.buildings, city.water, city.green, city.plazas].flat().map((o) => (typeof o.id === 'number' ? o.id : 0))) + 1, name: 'Stationsplein', polygon: plaza });
    city.props.push(...racks);
    console.log(`station: fietsenstalling ${racks.length} rekken`);
  }
  console.log(`spoor: ${city.railways.filter((r) => r.kind === 'rail').length} sporen, ${city.railways.filter((r) => r.kind === 'platform').length} perrons`);
  city.bridges = findBridges(city, [...merged.nodes.values()].filter((n) => n.name === 'Herebrug' || n.name === 'Visserbrug').map((n) => ({ name: n.name, ...project(n.lat, n.lon) })));
  console.log(`bruggen: ${city.bridges.length}`);
  // Waterkant (canals.js, ramps.js): beweegbare bruggen, woonboten en de AHN-kalibratie van kades en brugdekken.
  console.log(`beweegbare brugstukken (OSM): ${markMovable(city.bridges, [...movableBridgeLines(merged), ...hk.movable])}`);
  { // naam, soort en doorvaarthoogte uit de gemeentelaag (lib/gemeenteBruggen.js); zonder cache blijft het OSM
    const f = '.cache/gemeente-objecten/objecten.json', rows = await access(f).then(() => true, () => false) ? JSON.parse(await readFile(f, 'utf8')).layers.bruggen : null;
    console.log(rows ? `gemeentebruggen: ${JSON.stringify(matchBridges(rows, project, city.bridges))}` : 'LET OP: geen gemeentebruggen (npm run fetch:gemeente-objecten)');
  }
  const nearWater = (b) => [[0, 0], [b.w / 2 + 1, 0], [-b.w / 2 - 1, 0], [0, b.w / 2 + 1], [0, -b.w / 2 - 1]]
    .some(([dx, dz]) => city.water.some((w) => inWater([b.x + dx, b.z + dz], w)));
  city.houseboats = [...extractHouseboats(merged, (x, z) => insideRing(ring, x, z)), ...hk.houseboats]
    .filter((b, i, all) => nearWater(b) && all.findIndex((o) => Math.hypot(o.x - b.x, o.z - b.z) < 1) === i);
  console.log(`woonboten: ${city.houseboats.length}`);
  {
    const dtm = cachedSampler('dtm_05m'), dsm = cachedSampler('dsm_05m');
    const cal = calibrate(city, { dtm, dsm });
    if (dtm.stats.tiles) {
      city.quayDrop = cal.quayDrop;
      for (const [wi, s] of cal.banks) city.water[wi].banks = s;
      city.bridges.forEach((br, i) => { if (Number.isFinite(cal.bridgeH[i])) br.h = Math.round(cal.bridgeH[i] * 100) / 100; });
      const hs = cal.bridgeH.filter(Number.isFinite), ds = cal.quayDrop.map((d) => d[2]).sort((a, b) => a - b);
      const taluds = [...cal.banks.values()].join('').split('').filter((c) => c === 't').length;
      console.log(`AHN: ${dtm.stats.tiles} DTM- en ${dsm.stats.tiles} DSM-tegels; ${cal.stats.measured}/${cal.stats.probes} kadepunten, `
        + `kade boven peil mediaan ${ds.length ? ds[Math.floor(ds.length / 2)].toFixed(2) : '–'} m; ${taluds} taludstroken; `
        + `${hs.length}/${city.bridges.length} brugdekken gemeten (mediaan ${hs.length ? hs.sort((a, b) => a - b)[Math.floor(hs.length / 2)].toFixed(2) : '–'} m)`);
      { // Noorderplantsoen: vijvers en gracht op vijverpeil (lage rand), geen kademetingen van de boezem eromheen
        const park = city.water.filter((w) => w.polygon && isParkWater(w.polygon));
        for (const w of park) w.park = 1;
        const near = (x, z) => park.some((w) => pointInPolygon([x, z], w.polygon) || w.polygon.some((p, i) => distToSegment([x, z], p, w.polygon[(i + 1) % w.polygon.length]) < 12));
        city.quayDrop = [...city.quayDrop.filter(([x, z]) => !near(x, z)), ...park.flatMap((w) => vijverSamples(w.polygon))];
        console.log(`Noorderplantsoen: ${park.length} parkwateren op vijverpeil`);
      }
      { // Hoornseplas: recreatieplas met zandstrand, laag peil zonder kade (lib/paterswolde.js); `plas` = geen riet/vogels van het plantsoen
        const plas = city.water.filter((w) => w.polygon && isPlasWater(w.polygon));
        for (const w of plas) { w.park = 1; w.plas = 1; w.banks = 't'.repeat(quayEdges(w).length); } // zandige oever: overal talud
        const near = (x, z) => plas.some((w) => pointInPolygon([x, z], w.polygon) || w.polygon.some((p, i) => distToSegment([x, z], p, w.polygon[(i + 1) % w.polygon.length]) < 15));
        city.quayDrop = [...city.quayDrop.filter(([x, z]) => !near(x, z)), ...plas.flatMap((w) => vijverSamples(w.polygon, 10, PLAS_DROP))];
        console.log(`Hoornseplas: ${plas.length} waterdelen op plaspeil (${PLAS_DROP} m onder het strand)`);
      }
    } else console.warn('LET OP: geen AHN-cache in .cache/ahn (node scripts/fetch-ahn.mjs); kades en bruggen op heuristische standaardhoogtes.');
  }
  // Speelgebied: polygoon i.p.v. rechthoek; bounds = bbox ervan (kaart/grond), core = de oude binnenstad-rechthoek.
  city.playArea = ring;
  { // Buslijnen: alle rijdende GTFS-lijnen (beide richtingen) uit de OSM-routerelaties, geknipt op het speelgebied;
    // lijn 9 (Zernike – Martini Ziekenhuis – Eelde) rijdt over de hele Paterswoldseweg-corridor, lijn 50 (Haren) over
    // de Hereweg-corridor (haltes Vechtstraat, Zuiderplantsoen, Thomsonstraat); max. 32 zodat de rest niet wegvalt
    let gtfs = null;
    try { gtfs = JSON.parse(await readFile('public/gtfs.json', 'utf8')); } catch { /* geen GTFS: oude keuze */ }
    const toXZ = (n) => { const { x, z } = project(n.lat, n.lon); return [x, z]; };
    const data = mergeTiles([merged, hk.osmData]);
    city.busRoutes = buildBusRoutes(data, toXZ, { bounds: city.bounds, ring, ...(gtfs ? { lines: (([top, rest]) => [...top, '075', '315', '163', '9', '50', ...rest])([gtfsBusLines(gtfs).slice(0, 10), gtfsBusLines(gtfs).slice(10)]), max: 32 } : {}) });
    console.log(`buslijnen: ${city.busRoutes.length} routes (${[...new Set(city.busRoutes.map((r) => r.ref))].join(', ')})`);
  }
  const kerk = project(HK_CHURCH.lat, HK_CHURCH.lon);
  city.mapLabels = [{ label: HK_CHURCH.name, x: Math.round(kerk.x), z: Math.round(kerk.z), kind: 'kerk' }];
  city.core = core;
  const rb = ringBounds(ring);
  city.bounds = { minX: Math.floor(rb.minX), maxX: Math.ceil(rb.maxX), minZ: Math.floor(rb.minZ), maxZ: Math.ceil(rb.maxZ) };
  // BGT-grondlaag (npm run fetch:bgt) → public/ground.bin; zonder cache een leeg bestand
  await writeGround(city);
  { // haltes waar geen bushokje past (BGT: fietspad/parkeervak op de plek, geen vrije stoep binnen 15 m): weglaten i.p.v.
    // een hokje op het fietspad (eisen in lib/abriCheck.js, tests/abriCity.test.js). Treft nieuwe haltes uit een
    // verse GTFS (Noorderplantsoen, Paterswoldseweg); de bestaande stad had er 0.
    const ground = decodeGround(await readFile('public/ground.bin'));
    if (ground.length) {
      const stops = city.props.filter((p) => p.kind === 'busstop');
      const view = { ...city, ground };
      const site = createSiteIndex(view);
      const pls = placeAbris(stops, view, site);
      const res = validateAbris(stops, pls, pls.map((p) => p.ref), site);
      const bad = new Set([...Object.values(res.violations).flat().map((e) => e.i), ...res.fallbacks.map((e) => e.i)]);
      if (bad.size) {
        const drop = new Set([...bad].map((i) => stops[i]));
        city.props = city.props.filter((p) => !drop.has(p));
        console.log(`haltes zonder passende abri-plek weggelaten: ${[...drop].map((p) => `${p.name} (${Math.round(p.x)}, ${Math.round(p.z)})`).join(', ')}`);
      }
    }
  }
  { // glooiend maaiveld Noorderplantsoen (AHN4-DTM, lib/plantsoenTerrain.js) → public/plantsoen-terrain.bin; zonder AHN vlak
    const dtm = cachedSampler('dtm_05m');
    if (Number.isFinite(dtm(-716, -660))) {
      const water = city.water.filter((w) => w.polygon && w.polygon.some(([x, z]) => x > -960 && x < -300 && z > -960 && z < 60)).map((w) => w.polygon);
      const t = buildParkTerrain({ dtm, park: PARK_POLY, water, roads: city.roads });
      await writeFile('public/plantsoen-terrain.bin', new Uint8Array(encodeTerrain(t)));
      console.log(`Noorderplantsoen-maaiveld: ${t.nx}×${t.nz} cellen à ${t.cell} m; ${JSON.stringify(t.stats)}`);
    } else console.warn('LET OP: geen AHN-DTM voor het Noorderplantsoen (scratch fetch-ahn); park blijft vlak');
  }
  { // kunstwerken (OSM tourism=artwork): naam/kunstenaar/jaar aanvullen uit de Wikidata-cache (offline; ontbreekt = alleen OSM)
    let wd = [];
    try { wd = JSON.parse(await readFile('.cache/wikidata/raw.json', 'utf8')).items ?? []; } catch { /* geen cache */ }
    console.log(`kunstwerken: ${city.props.filter((p) => p.kind === 'kunst').length} (${enrichArtworks(city.props, wd)} aangevuld uit Wikidata)`);
  }
  const { core: coreCity, tiles } = splitCity(city);
  const json = JSON.stringify(packChecked(coreCity));
  await mkdir('public', { recursive: true });
  for (const [id, doc] of tiles) {
    const file = `public/city-${id}.json`, text = JSON.stringify(packChecked({ id, ...doc }));
    if (text.length > MAX_JSON) throw new Error(`${file} ${(text.length / 1e6).toFixed(2)} MB > budget`);
    await writeFile(`${file}.tmp`, text);
    await rename(`${file}.tmp`, file);
    console.log(`${file}: ${Object.entries(doc).map(([k, v]) => `${k} ${v.length}`).join(', ')}; ${(text.length / 1e6).toFixed(2)} MB`);
  }
  if (json.length > MAX_JSON) throw new Error(`city.json ${(json.length / 1e6).toFixed(2)} MB > budget`);
  await writeFile(`${OUT}.tmp`, json);
  await rename(`${OUT}.tmp`, OUT);
  const v6 = encodeBuildingsV6(new Int16Array(bin), meta); // v6: verliesvrij gecomprimeerd (zie bag.js)
  await writeFile(`${BIN}.tmp`, v6);
  await rename(`${BIN}.tmp`, BIN);
  console.log(`buildings.bin v6 ${(v6.byteLength / 1e6).toFixed(2)} MB (v5-Int16 zou ${(bin.byteLength / 1e6).toFixed(2)} MB zijn)`);
  console.log(`wegen ${city.roads.length}, gebouwen ${city.buildings.length}, water ${city.water.length}, groen ${city.green.length}, pleinen ${city.plazas.length}`);
  console.log(`overgeslagen: open ${city.stats.skippedOpen}, ontbrekende nodes ${city.stats.skippedMissingNodes}, te kort ${city.stats.skippedShort}`);
  console.log(`spawn: ${JSON.stringify(city.spawn)}; grootte ${(json.length / 1e6).toFixed(2)} MB`);
}

main().catch((e) => { console.error('build-city mislukt:', e.message); process.exit(1); });
