#!/usr/bin/env node
// Interieurtype per pand (etalages, fsShop) uit de OSM-cache (.cache/osm/tile-*.osm) en de panden in public/city*.json
// → public/winkelbinnen.json. Draai na build-city: `node scripts/build-winkelbinnen.mjs` (npm run build:winkelbinnen).
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { parseOsmXml, mergeTiles } from '../src/lib/osm.js';
import { project } from '../src/lib/coords.js';
import { centroid } from '../src/lib/polygon.js';
import { unpackCity } from '../src/lib/cityPack.js';
import { interiorOfTags, assignInteriors, encodeInteriors, INTERIOR_NAMES } from '../src/lib/shopInterior.js';

const OSM = '.cache/osm';
const files = (await readdir(OSM)).filter((f) => /^tile-\d+\.osm$/.test(f));
const merged = mergeTiles(await Promise.all(files.map(async (f) => parseOsmXml(await readFile(`${OSM}/${f}`, 'utf8')))));
const pois = [];
for (const n of merged.nodes.values()) {
  const t = n.tags ? interiorOfTags(n.tags) : null;
  if (t == null) continue;
  const { x, z } = project(n.lat, n.lon);
  pois.push([x, z, t]);
}
for (const w of merged.ways) {
  const t = interiorOfTags(w.tags);
  if (t == null) continue;
  const pts = w.nodeIds.map((id) => merged.nodes.get(id)).filter(Boolean).map((n) => { const p = project(n.lat, n.lon); return [p.x, p.z]; });
  if (pts.length < 3) continue;
  pois.push([...centroid(pts), t]);
}
const buildings = [];
for (const f of (await readdir('public')).filter((f) => /^city(-w\d+)?\.json$/.test(f))) {
  const doc = unpackCity(JSON.parse(await readFile(`public/${f}`, 'utf8')));
  for (const b of doc.buildings ?? []) if (b.use === 'winkel' || b.use === 'horeca' || b.use === 'kantoor' || b.use === 'overig') buildings.push(b);
}
const map = assignInteriors(buildings, pois);
const counts = {};
for (const t of map.values()) counts[INTERIOR_NAMES[t]] = (counts[INTERIOR_NAMES[t]] ?? 0) + 1;
await writeFile('public/winkelbinnen.json', JSON.stringify(encodeInteriors(map)));
console.log(`winkelbinnen: ${pois.length} poi's, ${buildings.length} panden met winkel/horeca/kantoor/overig, ${map.size} met type: ${JSON.stringify(counts)}`);
