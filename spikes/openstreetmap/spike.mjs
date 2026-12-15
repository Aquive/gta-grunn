import fs from 'node:fs';
import path from 'node:path';
import { parseOsmXml, mergeTiles } from '../../src/lib/osm.js';
import { ROOT, pct, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeOsm(data) {
  const taggedNodes = [...data.nodes.values()].filter((n) => n.tags);
  const roads = data.ways.filter((w) => w.tags.highway);
  const named = data.ways.filter((w) => w.tags.name);
  const pois = taggedNodes.filter((n) => n.poi || n.tags.amenity || n.tags.shop || n.tags.tourism);
  return { source: 'OpenStreetMap', nodes: data.nodes.size, ways: data.ways.length, relations: data.relations.length, roads: roads.length, pois: pois.length, namedWays: named.length, namedWayPercent: pct(named.length, data.ways.length), verdict: roads.length ? 'gebruiken-voor-netwerk-en-pois' : 'onvoldoende-data' };
}

async function main() {
  const dir = path.join(ROOT, '.cache/osm');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.osm')).sort() : [];
  if (!files.length) throw new Error('Geen .cache/osm; draai eerst npm run build:city of haal OSM-tegels op');
  const data = mergeTiles(files.map((f) => parseOsmXml(fs.readFileSync(path.join(dir, f), 'utf8'))));
  writeResult('openstreetmap', { files: files.length, ...summarizeOsm(data) });
}
runMain(import.meta.url, main);
