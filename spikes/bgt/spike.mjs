import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyBgt, geometryPolygons } from '../../src/lib/bgt.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ratio = (n, total) => total ? Math.round((1000 * n) / total) / 10 : 0;

export function summarizeBgt(documents) {
  const classes = {}, collections = {};
  let features = 0, current = 0, groundLevel = 0, polygonal = 0, classified = 0;
  for (const { collection, document } of documents) for (const f of document.features ?? []) {
    features++;
    collections[collection] = (collections[collection] ?? 0) + 1;
    const p = f.properties ?? {};
    if (!p.eind_registratie && !p.termination_date && (p.status ?? 'bestaand') === 'bestaand') current++;
    if ((p.relatieve_hoogteligging ?? 0) === 0) groundLevel++;
    if (geometryPolygons(f.geometry).length) polygonal++;
    const cls = classifyBgt(collection, p);
    if (cls) { classified++; classes[cls] = (classes[cls] ?? 0) + 1; }
  }
  return {
    source: 'BGT via PDOK', features, collections,
    completenessPercent: { current: ratio(current, features), groundLevel: ratio(groundLevel, features), polygonal: ratio(polygonal, features), gameClass: ratio(classified, features) },
    gameClasses: Object.fromEntries(Object.entries(classes).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))),
    verdict: classified ? 'gebruiken-voor-zichtbare-grond' : 'onvoldoende-data',
  };
}

export function loadBgtDocuments(cache = path.join(ROOT, '.cache/bgt'), maxPagesPerCollection = 4) {
  if (!fs.existsSync(cache)) return [];
  const out = [];
  for (const collection of fs.readdirSync(cache).sort()) {
    const dir = path.join(cache, collection);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().slice(0, maxPagesPerCollection)) {
      out.push({ collection, document: JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) });
    }
  }
  return out;
}

async function main() {
  const arg = process.argv.indexOf('--max-pages');
  const maxPages = arg >= 0 ? Number(process.argv[arg + 1]) : 4;
  const documents = loadBgtDocuments(undefined, maxPages);
  if (!documents.length) throw new Error('Geen .cache/bgt-data; draai eerst npm run fetch:bgt');
  const result = { sampledPages: documents.length, ...summarizeBgt(documents) };
  fs.mkdirSync(path.join(ROOT, '.cache/spikes'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, '.cache/spikes/bgt.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
