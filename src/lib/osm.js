import { greenKindOf } from './countryside.js';
import { artworkFromTags } from './kunstwerken.js';
import { XMLParser } from 'fast-xml-parser';
import { project, ORIGIN, BBOX } from './coords.js';
import { classifyWay, buildingHeight } from './classify.js';
import { isClosed, pointInPolygon, centroid, signedArea2 } from './polygon.js';
import { buildingTagsOf, poiKindOf } from './osmBuildingTags.js';
import { openingSpecFor } from './openingHours.js';
import { createRoadIndex, nearestRoadSegment, segmentHeading } from './nearestRoad.js';
import { buildBusRoutes } from './busRoutes.js';
import { parkingSides, flipSide, extractMarkings } from './roadDetails.js';
import { roadAccess, barrierAccess, contraAccess, bikeContra } from './access.js';
import { laneRoadFields, junctionTeeth } from './laneMarkings.js';
import { extractTurnRestrictions } from './turnRestrictions.js';

export { segmentHeading }; // rotation.y langs een segment, in [0, π)

const asArray = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const round1 = (v) => Math.round(v * 10) / 10 + 0; // + 0 maakt -0 tot 0

export function parseOsmXml(xml) {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });
  const doc = parser.parse(xml);
  const osm = doc.osm ?? {};
  const nodes = new Map();
  for (const n of asArray(osm.node)) {
    const node = { lat: parseFloat(n.lat), lon: parseFloat(n.lon) };
    const tagList = asArray(n.tag);
    const name = tagList.find((t) => t.k === 'name');
    if (name) node.name = String(name.v); // POI-naam, o.a. voor landmarks die alleen als punt bestaan
    if (tagList.length) { // alleen nodes met tags, om geheugen te sparen
      node.tags = {};
      for (const t of tagList) node.tags[t.k] = String(t.v);
    }
    if (asArray(n.tag).some((t) => t.k === 'highway' && t.v === 'bus_stop')) node.busStop = true;
    if (node.tags) { const poi = poiKindOf(node.tags); if (poi) { node.poi = poi; node.oh = openingSpecFor(node.tags); } } // winkel/horeca → `use` van het BAG-pand
    nodes.set(String(n.id), node);
  }
  const ways = asArray(osm.way).map((w) => {
    const tags = {};
    for (const t of asArray(w.tag)) tags[t.k] = String(t.v);
    return { id: String(w.id), nodeIds: asArray(w.nd).map((nd) => String(nd.ref)), tags };
  });
  const relations = asArray(osm.relation).map((r) => {
    const tags = {};
    for (const t of asArray(r.tag)) tags[t.k] = String(t.v);
    const members = asArray(r.member).map((m) => ({ type: String(m.type), ref: String(m.ref), role: String(m.role ?? '') }));
    return { id: String(r.id), members, tags };
  });
  return { nodes, ways, relations };
}

/** Voeg meerdere geparste tegels samen; dubbele ids winnen de laatste. */
export function mergeTiles(tiles) {
  const nodes = new Map();
  const ways = new Map();
  const relations = new Map();
  for (const t of tiles) {
    for (const [id, n] of t.nodes) nodes.set(id, n);
    for (const w of t.ways) ways.set(w.id, w);
    for (const r of t.relations ?? []) relations.set(r.id, r);
  }
  return { nodes, ways: [...ways.values()], relations: [...relations.values()] };
}

function toPoints(way, nodes, stats) {
  const pts = [];
  let missing = false;
  for (const id of way.nodeIds) {
    const n = nodes.get(id);
    if (!n) { missing = true; continue; }
    const { x, z } = project(n.lat, n.lon);
    pts.push([round1(x), round1(z)]);
  }
  if (missing) stats.skippedMissingNodes++;
  return { pts, missing };
}

/**
 * @param {{nodes: Map, ways: Array}} data
 * @param {Record<string,string>} landmarkNames  OSM name → landmark-id
 */
export function buildCity(data, landmarkNames = {}) {
  const { nodes, ways } = data;
  const stats = { skippedOpen: 0, skippedMissingNodes: 0, skippedShort: 0 };
  const city = { origin: null, bounds: null, roads: [], buildings: [], water: [], green: [], plazas: [], props: [], spawn: null, stats };
  let seq = 1;

  for (const way of ways) {
    const cls = classifyWay(way.tags);
    const gardenLm = !cls && way.tags.leisure === 'garden' && way.tags.name && landmarkNames[way.tags.name];
    if (!cls && !gardenLm) continue;
    const { pts, missing } = toPoints(way, nodes, stats);
    const id = seq++;
    const name = way.tags.name ?? null;
    if (gardenLm) { // genoemde landmark-tuin (Prinsentuin): groenvlak met landmark-id
      if (!missing && isClosed(pts)) city.green.push({ id, polygon: pts, name, landmark: gardenLm });
      else stats.skippedOpen++;
      continue;
    }

    if (cls.kind === 'road' || cls.kind === 'pedestrian' || cls.kind === 'cycleway') {
      if (pts.length < 2) { stats.skippedShort++; continue; }
      const road = { id, kind: way.tags.highway, group: cls.kind, width: cls.width, name, points: pts };
      const ow = way.tags.oneway;
      if (ow === '-1') pts.reverse();
      if (ow === 'yes' || ow === '1' || ow === 'true' || ow === '-1' || (way.tags.junction === 'roundabout' && ow !== 'no')) road.oneway = true;
      if (way.tags.surface) road.surface = way.tags.surface;
      Object.assign(road, roadAccess(way.tags)); // access (+ accessBack als de terugrichting afwijkt)
      if (road.oneway) delete road.accessBack;
      if (road.oneway && cls.kind === 'road') { const c = contraAccess(way.tags); if (c) road.contra = c; } // busbaan tegen de eenrichting in
      if (cls.kind === 'road') { // paaltjes, bussluizen, slagbomen op de weg: [x, z, toegang erlangs]
        const bars = [];
        for (const nid of way.nodeIds) {
          const n = nodes.get(nid);
          const a = n?.tags?.barrier ? barrierAccess(n.tags) : null;
          if (!a) continue;
          const { x, z } = project(n.lat, n.lon);
          bars.push([round1(x), round1(z), a]);
        }
        if (bars.length) road.bars = bars;
      }
      if (road.oneway && cls.kind === 'road' && bikeContra(way.tags)) road.bikeContra = true; // fietsers mogen tegen de eenrichting in
      if (cls.kind === 'cycleway' && isRedCycleway(way.tags)) road.red = true;
      if (cls.kind === 'road') {
        const side = parkingSides(way.tags);
        if (side) road.parking = ow === '-1' ? flipSide(side) : side; // punten zijn bij oneway=-1 omgekeerd
      }
      if (cls.kind === 'road') Object.assign(road, laneRoadFields(way.tags, ow === '-1')); // lanes, fietsstroken, busstrook, rotonde
      const layer = roadLayer(way.tags); // onderdoorgangen onder hoge bruggen (lib/ramps.js underpasses)
      if (layer) road.layer = layer;
      if (isBridgeTag(way.tags)) road.bridge = 1;
      city.roads.push(road);
      continue;
    }
    if (cls.kind === 'water' && cls.width) {
      if (pts.length < 2) { stats.skippedShort++; continue; }
      city.water.push({ id, line: pts, width: cls.width });
      continue;
    }
    if (missing || !isClosed(pts)) { stats.skippedOpen++; continue; }
    if (cls.kind === 'building') {
      const landmark = name && landmarkNames[name] ? landmarkNames[name] : null;
      const b = { id, name, height: buildingHeight(way.tags, Number(way.id)), landmark, footprint: pts };
      const tags = buildingTagsOf(way.tags); // kleur/materiaal; linkOsmTags zet ze op het BAG-pand en ruimt `tags` op
      if (Object.keys(tags).length) b.tags = tags;
      city.buildings.push(b);
    } else if (cls.kind === 'water') {
      city.water.push({ id, polygon: pts });
    } else if (cls.kind === 'green') {
      const kind = greenKindOf(way.tags); // grassoort voor de grasshader (lawn = standaard, weggelaten)
      city.green.push(kind === 'lawn' ? { id, polygon: pts } : { id, polygon: pts, kind });
    } else if (cls.kind === 'plaza') {
      city.plazas.push({ id, name, polygon: pts, wayId: way.id });
    }
  }

  // Multipolygon-relaties die een plein zijn (o.a. de Grote Markt: relatie 15568627 met een ongetagde buitenring).
  const plazaWays = new Set(city.plazas.map((p) => p.wayId));
  for (const ring of relationPlazaRings(data, plazaWays)) {
    const { pts, missing } = toPoints({ nodeIds: ring.nodeIds }, nodes, stats);
    if (missing || !isClosed(pts)) { stats.skippedOpen++; continue; }
    city.plazas.push({ id: seq++, name: ring.name, polygon: pts });
  }
  for (const p of city.plazas) delete p.wayId;

  // Multipolygon-gebouwen (building=* op de relatie): buitenringen als losse gebouwen; naam-match zoals bij ways.
  const buildingWays = new Set(ways.filter((w) => w.tags.building).map((w) => w.id));
  for (const ring of relationRings(data, (t) => classifyWay(t)?.kind === 'building', buildingWays)) {
    const { pts, missing } = toPoints({ nodeIds: ring.nodeIds }, nodes, stats);
    if (missing || !isClosed(pts)) { stats.skippedOpen++; continue; }
    const landmark = ring.name && landmarkNames[ring.name] ? landmarkNames[ring.name] : null;
    city.buildings.push({ id: seq++, name: ring.name, height: buildingHeight(ring.tags, Number(ring.relId)), landmark, footprint: pts });
  }

  // Landmarks die in OSM alleen als genoemd punt bestaan: markeer het gebouw eromheen.
  for (const n of nodes.values()) {
    const id = n.name && landmarkNames[n.name];
    if (!id || city.buildings.some((b) => b.landmark === id)) continue;
    const { x, z } = project(n.lat, n.lon);
    const host = city.buildings.find((b) => !b.landmark && pointInPolygon([x, z], b.footprint));
    if (host) { host.landmark = id; host.name = host.name ?? n.name; }
  }

  const sw = project(BBOX.minLat, BBOX.minLon);
  const ne = project(BBOX.maxLat, BBOX.maxLon);
  city.origin = { lat: ORIGIN.lat, lon: ORIGIN.lon };
  city.bounds = { minX: round1(sw.x), maxX: round1(ne.x), minZ: round1(ne.z), maxZ: round1(sw.z) };
  city.props = extractProps(data, city.roads, city.bounds);
  city.spawn = findSpawn(city);
  const taggedNodes = [...nodes.values()].filter((n) => n.tags).map((n) => ({ ...project(n.lat, n.lon), tags: n.tags }));
  // footway=crossing-ways zonder tags op hun knopen: de way-tags gelden voor de knopen die op een autoweg liggen
  const crossingNodes = [];
  for (const w of ways) {
    if (w.tags.footway !== 'crossing' && w.tags.cycleway !== 'crossing') continue;
    const wt = { highway: 'crossing', ...(w.tags.crossing ? { crossing: w.tags.crossing } : {}), ...(w.tags['crossing:markings'] ? { 'crossing:markings': w.tags['crossing:markings'] } : {}) };
    for (const nid of w.nodeIds) { const n = nodes.get(nid); if (n && !n.tags?.crossing) crossingNodes.push({ ...project(n.lat, n.lon), tags: { ...n.tags, ...wt } }); }
  }
  city.markings = extractMarkings([...taggedNodes, ...crossingNodes], city.roads);
  city.markings.push(...junctionTeeth(city.roads, taggedNodes.filter((n) => ['give_way', 'stop', 'traffic_signals'].includes(n.tags.highway) || n.tags.crossing === 'traffic_signals')));
  city.busRoutes = buildBusRoutes(data, (n) => { const { x, z } = project(n.lat, n.lon); return [x, z]; }, { bounds: city.bounds });
  const turns = extractTurnRestrictions(data, project);
  city.turnRestrictions = turns.list;
  stats.turnRestrictionsSkipped = turns.skipped;
  return city;
}

const NOT_RED_SURFACE = new Set(['paving_stones', 'sett', 'cobblestone', 'gravel', 'fine_gravel', 'pebblestone', 'ground', 'dirt', 'unpaved', 'grass']);
/**
 * Rood asfalt voor echte fietspaden: cycleway=*, cycleway:*=*, bicycle=designated of colour=red; highway=cycleway is zelf
 * al bicycle=designated, maar alleen op asfalt/beton (of onbekend) rood: klinker- en grindpaden blijven grijs.
 */
/** OSM bridge=* (niet 'no'): het weggedeelte ligt op een brug/viaduct. */
export function isBridgeTag(tags) {
  return !!tags.bridge && tags.bridge !== 'no';
}

/**
 * Effectieve OSM-laag van een weg: `layer` als getal, anders 1 voor een brug en −1 voor een tunnel/duiker
 * (tunnel=building_passage is een doorgang door een pand op maaiveld: 0). 0 = maaiveld.
 */
export function roadLayer(tags) {
  const n = Number.parseInt(tags.layer, 10);
  if (Number.isFinite(n)) return Math.max(-5, Math.min(5, n));
  if (isBridgeTag(tags)) return 1;
  if (tags.tunnel && tags.tunnel !== 'no' && tags.tunnel !== 'building_passage') return -1;
  return 0;
}

export function isRedCycleway(tags) {
  if (Object.keys(tags).some((k) => k === 'cycleway' || ['cycleway:left', 'cycleway:right', 'cycleway:both'].includes(k)) || tags.bicycle === 'designated' || tags.colour === 'red') return true;
  return tags.highway === 'cycleway' && !NOT_RED_SURFACE.has(tags.surface);
}

// Veiligheidsgrens voor city.json (<= 2 MB); in de huidige data (761 bomen) niet bereikt.
export const MAX_TREES = 1500;

/** Soortgegevens van een OSM-boom (alleen wat er is): species, genus, height (m); leaf_type is op 426 van 1267 bomen aanwezig maar zegt niets over de soort. */
export function treeTags(t) {
  const out = {};
  if (t.species) out.species = String(t.species);
  if (t.genus) out.genus = String(t.genus);
  const h = parseFloat(String(t.height ?? '').replace(',', '.'));
  if (Number.isFinite(h) && h > 0) out.height = h;
  return Object.keys(out).length ? out : undefined;
}

/** capacity-tag → 1..60; "20;30" → 20; ontbrekend of onleesbaar → 10. */
export function parseCapacity(v) {
  const n = parseInt(String(v ?? '').split(';')[0], 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 60) : 10;
}

/** Eerste waarde van een traffic_sign-tag ("NL:B6;NL:C1" → "NL:B6"); leeg → null. */
export function firstSignCode(v) {
  const c = String(v ?? '').split(';')[0].trim();
  return c || null;
}

export const FLOWERBED_MAX_AREA = 400; // m²

/** Kunstwerk als way: middelpunt van de omhullende en omvang `sz` (langste zijde, m); niet als er al een node-kunstwerk <8 m ligt. */
function artworkWay(w, data, add, existing) {
  const a = artworkFromTags(w.tags);
  const pts = w.nodeIds.map((id) => data.nodes.get(id)).filter(Boolean);
  if (!a || !pts.length) return;
  const xy = pts.map((n) => project(n.lat, n.lon));
  const xs = xy.map((p) => p.x), zs = xy.map((p) => p.z);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  if (existing.some((e) => Math.hypot(e.x - cx, e.z - cz) < 8)) return;
  const sz = Math.round(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)));
  const lat = (Math.min(...pts.map((n) => n.lat)) + Math.max(...pts.map((n) => n.lat))) / 2;
  const lon = (Math.min(...pts.map((n) => n.lon)) + Math.max(...pts.map((n) => n.lon))) / 2;
  add('kunst', lat, lon, sz >= 2 ? { ...a, sz } : a);
}

/**
 * Straatobjecten uit OSM-punten: bomen, fietsenrekken (nodes en ways), lantaarns, bushaltes met naam, taxistandplaatsen.
 * rot = rotation.y waarmee lokale +z langs de dichtstbijzijnde benoemde weg wijst (0..π); voor bikes/busstop/bench/signal/sign.
 */
export function extractProps(data, roads, bounds) {
  const index = createRoadIndex(roads);
  // bounds.contains(x, z): optioneel eigen filter (speelgebied-polygoon van de Hoogkerk-uitbreiding)
  const inside = bounds.contains ?? ((x, z) => x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ);
  const rotAt = (x, z) => {
    const seg = nearestRoadSegment(index, x, z, 30);
    return seg ? Math.round(seg.rot * 100) / 100 : 0;
  };
  const out = { tree: [], bikes: [], lamp: [], busstop: [], bench: [], bin: [], signal: [], sign: [], flowerbed: [], taxi: [], kunst: [] };
  const ROTATED = new Set(['bikes', 'busstop', 'bench', 'signal', 'sign']);
  const add = (kind, lat, lon, extra) => {
    const p = project(lat, lon);
    const x = round1(p.x), z = round1(p.z);
    if (!inside(x, z)) return;
    const prop = { kind, x, z };
    if (ROTATED.has(kind)) prop.rot = rotAt(x, z);
    out[kind].push(Object.assign(prop, extra));
  };
  for (const n of data.nodes.values()) {
    const t = n.tags;
    if (!t) continue;
    if (t.natural === 'tree') add('tree', n.lat, n.lon, treeTags(t));
    else if (t.amenity === 'bicycle_parking') add('bikes', n.lat, n.lon, { capacity: parseCapacity(t.capacity) });
    else if (t.highway === 'street_lamp') add('lamp', n.lat, n.lon);
    else if (t.highway === 'bus_stop' && t.name) add('busstop', n.lat, n.lon, { name: t.name });
    else if (t.amenity === 'bench') add('bench', n.lat, n.lon);
    else if (t.amenity === 'waste_basket') add('bin', n.lat, n.lon);
    else if (t.highway === 'traffic_signals') add('signal', n.lat, n.lon);
    else if (t.traffic_sign || t.highway === 'stop' || t.highway === 'give_way') {
      const code = firstSignCode(t.traffic_sign) ?? (t.highway === 'stop' ? 'NL:B7' : t.highway === 'give_way' ? 'NL:B6' : null);
      if (code) add('sign', n.lat, n.lon, { code });
    }
    else if (t.tourism === 'artwork') { const a = artworkFromTags(t); if (a) add('kunst', n.lat, n.lon, a); } // kunstwerk (lib/kunstwerken.js)
    else if (t.amenity === 'taxi') add('taxi', n.lat, n.lon, t.name ? { name: t.name } : undefined); // taxistandplaats
  }
  for (const w of data.ways) {
    if (w.tags.landuse === 'flowerbed' || w.tags.leisure === 'garden') {
      const ring = w.nodeIds.map((id) => data.nodes.get(id));
      if (ring.length < 4 || ring.some((n) => !n) || w.nodeIds[0] !== w.nodeIds[w.nodeIds.length - 1]) continue;
      const poly = ring.map((n) => { const p = project(n.lat, n.lon); return [round1(p.x), round1(p.z)]; });
      const area = Math.abs(signedArea2(poly)) / 2;
      const c = centroid(poly);
      if (area < 1 || area >= FLOWERBED_MAX_AREA || !inside(c[0], c[1])) continue;
      out.flowerbed.push({ kind: 'flowerbed', x: round1(c[0]), z: round1(c[1]), polygon: poly });
      continue;
    }
    if (w.tags.tourism === 'artwork') { artworkWay(w, data, add, out.kunst); continue; } // kunstwerk als way (Wuivend Riet): middelpunt + omvang
    if (w.tags.amenity !== 'bicycle_parking') continue;
    const pts = w.nodeIds.map((id) => data.nodes.get(id)).filter(Boolean).map((n) => [n.lat, n.lon]);
    if (!pts.length) continue;
    const c = centroid(pts);
    add('bikes', c[0], c[1], { capacity: parseCapacity(w.tags.capacity) });
  }
  if (out.tree.length > MAX_TREES) {
    out.tree.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    out.tree.length = MAX_TREES;
  }
  return [...out.tree, ...out.bikes, ...out.lamp, ...out.busstop, ...out.bench, ...out.bin, ...out.signal, ...out.sign, ...out.flowerbed, ...out.taxi, ...out.kunst];
}

/**
 * Voeg de ways van een relatie aaneen tot gesloten ringen (op gedeelde eindnodes, zo nodig omgekeerd).
 * @param {string[][]} parts  node-id-lijsten
 * @returns {string[][]} gesloten ringen (eerste === laatste); onsluitbare stukken vallen weg
 */
export function joinRings(parts) {
  const rest = parts.filter((p) => p.length >= 2).map((p) => [...p]);
  const rings = [];
  while (rest.length) {
    let ring = rest.shift();
    let grown = true;
    while (ring[0] !== ring[ring.length - 1] && grown) {
      grown = false;
      const end = ring[ring.length - 1];
      const i = rest.findIndex((p) => p[0] === end || p[p.length - 1] === end);
      if (i >= 0) {
        const [p] = rest.splice(i, 1);
        ring = ring.concat((p[0] === end ? p : p.reverse()).slice(1));
        grown = true;
      }
    }
    if (ring.length >= 4 && ring[0] === ring[ring.length - 1]) rings.push(ring);
  }
  return rings;
}

/**
 * Buitenringen van multipolygon-relaties waarvan de tags `match` voldoen; een relatie met één buitenring die al
 * als losse way in `skipWays` zit, valt weg (die is al verwerkt).
 */
export function relationRings(data, match, skipWays = new Set()) {
  const byId = new Map(data.ways.map((w) => [w.id, w]));
  const out = [];
  for (const rel of data.relations ?? []) {
    if (rel.tags.type !== 'multipolygon' || !match(rel.tags)) continue;
    const outer = rel.members.filter((m) => m.type === 'way' && (m.role === 'outer' || m.role === '') && byId.has(m.ref));
    if (outer.length === 1 && skipWays.has(outer[0].ref)) continue;
    for (const nodeIds of joinRings(outer.map((m) => byId.get(m.ref).nodeIds))) out.push({ name: rel.tags.name ?? null, nodeIds, tags: rel.tags, relId: rel.id });
  }
  return out;
}
const relationPlazaRings = (data, plazaWays) => relationRings(data, (t) => classifyWay(t)?.kind === 'plaza', plazaWays);

/**
 * Zet de OSM-naam op BAG-panden: per genoemd OSM-gebouw het BAG-pand waarvan de footprint het OSM-centroid
 * bevat. Landmarks worden overgeslagen (die blijven OSM-gebouwen). Muteert bagMeta; geeft het aantal koppelingen.
 */
export function linkOsmNames(osmBuildings, bagMeta, { log = console.log } = {}) {
  let linked = 0;
  const unlinked = [];
  for (const o of osmBuildings) {
    if (!o.name || o.landmark) continue;
    const c = centroid(o.footprint);
    const host = bagMeta.find((b) => !b.name && pointInPolygon(c, b.footprint));
    if (host) { host.name = o.name; linked++; } else unlinked.push(o.name);
  }
  if (unlinked.length) log(`${unlinked.length} OSM-namen niet gekoppeld: ${unlinked.join(', ')}`);
  return linked;
}

/**
 * Winkel-/horeca-poi's als [x, z, kind, openingstijden]: getagde nodes plus gesloten ways (centroid), bv. een gebouw met shop=*.
 */
export function osmPois(data) {
  const out = [];
  for (const n of data.nodes.values()) {
    if (!n.poi) continue;
    const { x, z } = project(n.lat, n.lon);
    out.push([x, z, n.poi, n.oh]);
  }
  for (const w of data.ways) {
    const kind = poiKindOf(w.tags);
    if (!kind) continue;
    const pts = w.nodeIds.map((id) => data.nodes.get(id)).filter(Boolean).map((n) => project(n.lat, n.lon));
    if (pts.length < 3) continue;
    const [x, z] = centroid(pts.map((p) => [p.x, p.z]));
    out.push([x, z, kind, openingSpecFor(w.tags)]);
  }
  return out;
}

/** BAG-panden waarvan het footprint-zwaartepunt in een (handgemaakte) landmark valt, vervallen. */
export function outsideLandmarks(bagBuildings, landmarks) {
  const kept = bagBuildings.filter((b) => {
    const c = centroid(b.footprint);
    return !landmarks.some((l) => pointInPolygon(c, l.footprint));
  });
  return { kept, dropped: bagBuildings.length - kept.length };
}

/** OSM-gebouwen blijven alleen voor landmarks; de rest komt uit 3D BAG. Spawn opnieuw bepalen. */
export function withBagBuildings(city, bagMeta) {
  city.buildings = [...city.buildings.filter((b) => b.landmark), ...bagMeta];
  city.spawn = findSpawn(city);
  return city;
}

function blocked(city, x, z) {
  for (const b of city.buildings) if (pointInPolygon([x, z], b.footprint)) return true;
  for (const w of city.water) if (w.polygon && pointInPolygon([x, z], w.polygon)) return true;
  return false;
}

function corridorFree(city, x, z, heading) {
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  const rx = Math.cos(heading), rz = Math.sin(heading);
  for (let t = -5; t <= 45; t += 2) {
    for (const side of [-1.2, 1.2]) {
      if (blocked(city, x + fx * t + rx * side, z + fz * t + rz * side)) return false;
    }
  }
  return true;
}

/** Spawn op het midden van een autoweg-segment met vrije corridor (45 m vooruit), het dichtst bij (0, 30). */
export function findSpawn(city) {
  const start = { x: 0, z: 30 };
  let best = null, bestD = Infinity;
  for (const r of city.roads) {
    if (r.group !== 'road' || r.kind === 'busway') continue; // busbanen sinds de toegangsregels in roads; spawn ongewijzigd
    for (let i = 0; i + 1 < r.points.length; i++) {
      const [x0, z0] = r.points[i], [x1, z1] = r.points[i + 1];
      const dx = x1 - x0, dz = z1 - z0;
      if (dx === 0 && dz === 0) continue;
      const x = round1((x0 + x1) / 2), z = round1((z0 + z1) / 2);
      const d = Math.hypot(x - start.x, z - start.z);
      if (d >= bestD) continue;
      const h = Math.atan2(dx, -dz);
      for (const heading of [h, h + Math.PI]) {
        if (corridorFree(city, x, z, heading)) {
          best = { x, z, heading: Math.round(heading * 1000) / 1000 };
          bestD = d;
          break;
        }
      }
    }
  }
  if (best) return best;
  for (let r = 0; r < 200; r += 5) {
    for (let a = 0; a < 360; a += 30) {
      const x = round1(start.x + r * Math.cos((a * Math.PI) / 180));
      const z = round1(start.z + r * Math.sin((a * Math.PI) / 180));
      if (!blocked(city, x, z)) return { x, z, heading: 0 };
    }
  }
  return { x: start.x, z: start.z, heading: 0 };
}
