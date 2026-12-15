import fs from 'node:fs';
import path from 'node:path';
import { parseOsmXml } from '../../src/lib/osm.js';
import { ROOT, fetchJson, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeHistory(elements, wayId) {
  const versions = elements.filter((e) => e.type === 'way' && String(e.id) === String(wayId));
  const users = new Set(versions.map((e) => e.user).filter(Boolean));
  return { source: 'OpenStreetMap objecthistorie', sampledWay: String(wayId), versions: versions.length, contributors: users.size, from: versions[0]?.timestamp ?? null, to: versions.at(-1)?.timestamp ?? null, verdict: versions.length > 1 ? 'alleen-voor-historische-scenarios-en-diffs' : 'weinig-meerwaarde' };
}
async function main() {
  const dir = path.join(ROOT, '.cache/osm'); let wayId = null;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.osm')).sort()) {
    const data = parseOsmXml(fs.readFileSync(path.join(dir, file), 'utf8'));
    wayId = data.ways.find((w) => w.tags.building)?.id;
    if (wayId) break;
  }
  if (!wayId) throw new Error('Geen OSM-gebouw in cache');
  const doc = await fetchJson(`https://api.openstreetmap.org/api/0.6/way/${wayId}/history.json`);
  writeResult('openstreetmap-historie', summarizeHistory(doc.elements ?? [], wayId));
}
runMain(import.meta.url, main);
