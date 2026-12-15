import fs from 'node:fs';
import path from 'node:path';
import { parseOsmXml, mergeTiles } from '../../src/lib/osm.js';
import { ROOT, pct, writeResult, runMain } from '../_shared/spike-utils.mjs';

const KEYS = ['building:levels', 'height', 'roof:shape', 'roof:levels', 'roof:height', 'building:material', 'building:colour', 'roof:material', 'roof:colour'];
export function summarizeOsm3d(ways) {
  const buildings = ways.filter((w) => w.tags.building), counts = {};
  for (const k of KEYS) counts[k] = buildings.filter((w) => w.tags[k] != null).length;
  const enriched = buildings.filter((w) => KEYS.some((k) => w.tags[k] != null)).length;
  return { source: 'OpenStreetMap 3D-tags', buildings: buildings.length, enriched, enrichedPercent: pct(enriched, buildings.length), fields: counts, verdict: enriched / Math.max(1, buildings.length) >= 0.25 ? 'gebruiken-als-verrijking' : 'alleen-fallback' };
}

async function main() {
  const dir = path.join(ROOT, '.cache/osm'); const files = fs.readdirSync(dir).filter((f) => f.endsWith('.osm')).sort();
  const data = mergeTiles(files.map((f) => parseOsmXml(fs.readFileSync(path.join(dir, f), 'utf8'))));
  writeResult('openstreetmap-3d', summarizeOsm3d(data.ways));
}
runMain(import.meta.url, main);
