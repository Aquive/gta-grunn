import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ratio = (n, total) => total ? Math.round((1000 * n) / total) / 10 : 0;

export function summarizeCommons(photos) {
  const refs = new Set(), authors = new Set(), licenses = {}, years = [];
  let attributable = 0, originals = 0;
  for (const p of photos) {
    if (p.refId) refs.add(p.refId);
    if (p.author && p.author !== 'onbekend') { authors.add(p.author); attributable++; }
    if (p.originalUrl) originals++;
    licenses[p.license ?? 'onbekend'] = (licenses[p.license ?? 'onbekend'] ?? 0) + 1;
    const year = Number(String(p.date ?? '').slice(0, 4)); if (year >= 1800 && year <= 2100) years.push(year);
  }
  years.sort((a, b) => a - b);
  return {
    source: 'Wikimedia Commons', photos: photos.length, referenceGroups: refs.size, authors: authors.size,
    completenessPercent: { author: ratio(attributable, photos.length), originalFile: ratio(originals, photos.length), dated: ratio(years.length, photos.length) },
    dateRange: years.length ? [years[0], years.at(-1)] : null,
    licenses: Object.fromEntries(Object.entries(licenses).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))),
    verdict: photos.length ? 'gebruiken-als-geselecteerde-landmarkreferentie' : 'onvoldoende-data',
  };
}

async function main() {
  const file = path.join(ROOT, 'public/references/commons.json');
  if (!fs.existsSync(file)) throw new Error('Geen Commons-index; draai eerst npm run fetch:commons');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  const result = summarizeCommons(doc.photos ?? []);
  fs.mkdirSync(path.join(ROOT, '.cache/spikes'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, '.cache/spikes/wikimedia-commons.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
