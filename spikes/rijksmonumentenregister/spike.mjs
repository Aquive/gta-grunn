import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanNaam, facadeTypeFrom, materialFrom, hasYearAnchors } from '../../src/lib/monumenten.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ratio = (n, total) => total ? Math.round((1000 * n) / total) / 10 : 0;

export function summarizeMonuments(monuments) {
  const facadeTypes = {}, materials = {};
  let named = 0, described = 0, typed = 0, materialized = 0, anchors = 0, positioned = 0;
  for (const m of monuments) {
    if (cleanNaam(m.naam)) named++;
    if (m.omschrijving?.trim()) described++;
    if (Number.isFinite(m.lat) && Number.isFinite(m.lon)) positioned++;
    const type = facadeTypeFrom(m.omschrijving);
    if (type) { typed++; facadeTypes[type] = (facadeTypes[type] ?? 0) + 1; }
    const material = materialFrom(m.omschrijving);
    if (material) { materialized++; materials[material] = (materials[material] ?? 0) + 1; }
    if (hasYearAnchors(m.omschrijving)) anchors++;
  }
  const count = monuments.length;
  return {
    source: 'Rijksmonumentenregister (RCE)', monuments: count,
    completenessPercent: { position: ratio(positioned, count), usableName: ratio(named, count), description: ratio(described, count), facadeType: ratio(typed, count), materialHint: ratio(materialized, count), yearAnchors: ratio(anchors, count) },
    facadeTypes, materials,
    verdict: count && described ? 'gebruiken-voor-monumentverrijking' : 'onvoldoende-data',
  };
}

async function main() {
  const file = path.join(ROOT, '.cache/rce/monumenten.json');
  if (!fs.existsSync(file)) throw new Error('Geen monumentencache; draai eerst npm run fetch:monumenten');
  const result = summarizeMonuments(JSON.parse(fs.readFileSync(file, 'utf8')));
  fs.mkdirSync(path.join(ROOT, '.cache/spikes'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, '.cache/spikes/rijksmonumentenregister.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
