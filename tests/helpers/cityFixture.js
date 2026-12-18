// Echte stad in Node: public/city.json + tegels, buildings.bin, gevelstijlen en straatreferentie-specs, daarna de
// gevelgenerator (addFacadeAttributes) zodat elk spec-pand zijn `b.g3d` (3D-voorgevel) krijgt, precies zoals in main.js/world.js.
// Alleen voor tests; DOM is niet nodig. Gebakken panden (pand3d) worden gemarkeerd, maar de schil wordt niet verlaagd (geen GLB's).
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { fileURLToPath } from 'node:url';
import { mergeCityTiles } from '../../src/lib/cityTiles.js';
import { decodeBuildings } from '../../src/lib/bag.js';
import { decodeStyles, applyFacadeStyles } from '../../src/lib/facadeStyleData.js';
import { decodeStreetRefs } from '../../src/lib/streetRef.js';
import { applyStreetRefsToCity } from '../../src/straatref.js';
import { markPanden } from '../../src/lib/panden.js';
import { addFacadeAttributes, styleIndexOf, createFootprintIndex } from '../../src/facadegen.js';
import { createStreetIndex } from '../../src/lib/streetWall.js';

const PUB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const json = (f) => JSON.parse(fs.readFileSync(path.join(PUB, f), 'utf8'));
let cached = null;

export function loadCityFixture() {
  if (cached) return cached;
  const core = json('city.json');
  const city = mergeCityTiles(core, (core.tiles ?? []).map((t) => json(t.file)));
  const bin = fs.readFileSync(path.join(PUB, 'buildings.bin'));
  const positions = decodeBuildings(new Uint8Array(bin.buffer, bin.byteOffset, bin.byteLength), city.buildings);
  applyFacadeStyles(city.buildings, decodeStyles(json('facade-styles.json')));
  const idx = json('straatref/index.json');
  const specs = decodeStreetRefs((idx.straten ?? []).map((s) => json(`straatref/${s}.json`)), () => {});
  applyStreetRefsToCity(city, specs);
  markPanden(city, json('models/placements.json').panden);
  // zelfde stap als world.js: per gevelstijl de muurdriehoeken van de BAG-panden → b.g3d
  const streets = createStreetIndex(city.roads);
  const footprints = createFootprintIndex(city.buildings.filter((b) => !b.landmark));
  const groups = new Map();
  for (const b of city.buildings) {
    if (b.landmark || b.source !== 'bag' || b.wallStart == null) continue;
    const si = styleIndexOf(b);
    (groups.get(si) ?? groups.set(si, []).get(si)).push({ range: [b.wallStart, b.wallCount], bld: b });
  }
  for (const entries of groups.values()) {
    let total = 0;
    for (const { range: [, c] } of entries) total += c;
    const arr = new Float32Array(total);
    let off = 0;
    for (const { range: [s, c] } of entries) { arr.set(positions.subarray(s, s + c), off); off += c; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    addFacadeAttributes(geo, entries, { streets, footprints });
  }
  cached = { city, positions };
  return cached;
}
