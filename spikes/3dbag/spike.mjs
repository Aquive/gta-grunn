import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const ratio = (n, total) => total ? Math.round((1000 * n) / total) / 10 : 0;
const median = (values) => {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  return sorted.length ? Math.round(sorted[Math.floor(sorted.length / 2)] * 10) / 10 : null;
};

export function summarize3dBag(pages) {
  const buildings = [];
  for (const page of pages) for (const feature of page.features ?? []) {
    const objects = Object.values(feature.CityObjects ?? feature.feature?.CityObjects ?? {});
    const building = objects.find((o) => o.type === 'Building');
    if (!building) continue;
    const a = building.attributes ?? {};
    const parts = objects.filter((o) => o.type === 'BuildingPart');
    buildings.push({
      year: a.oorspronkelijkbouwjaar,
      levels: a.b3_bouwlagen,
      height: Number.isFinite(a.b3_h_dak_50p) && Number.isFinite(a.b3_h_maaiveld) ? a.b3_h_dak_50p - a.b3_h_maaiveld : null,
      roof: a.b3_dak_type,
      quality: a.b3_kwaliteitsindicator === true,
      lod22: parts.some((p) => (p.geometry ?? []).some((g) => String(g.lod) === '2.2')),
    });
  }
  const count = buildings.length;
  const roofs = {};
  for (const b of buildings) roofs[b.roof ?? 'onbekend'] = (roofs[b.roof ?? 'onbekend'] ?? 0) + 1;
  return {
    source: '3DBAG', buildings: count,
    completenessPercent: {
      lod22: ratio(buildings.filter((b) => b.lod22).length, count),
      height: ratio(buildings.filter((b) => Number.isFinite(b.height)).length, count),
      constructionYear: ratio(buildings.filter((b) => Number.isFinite(b.year)).length, count),
      levels: ratio(buildings.filter((b) => Number.isFinite(b.levels)).length, count),
      qualityIndicator: ratio(buildings.filter((b) => b.quality).length, count),
    },
    medianHeightM: median(buildings.map((b) => b.height)),
    roofTypes: Object.fromEntries(Object.entries(roofs).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))),
    verdict: count && buildings.some((b) => b.lod22) ? 'gebruiken' : 'onvoldoende-data',
  };
}

export function load3dBagPages(cache = path.join(ROOT, '.cache/bag'), maxPages = Infinity) {
  if (!fs.existsSync(cache)) return [];
  return fs.readdirSync(cache).filter((f) => /^page-\d+\.json$/.test(f)).sort().slice(0, maxPages)
    .map((f) => JSON.parse(fs.readFileSync(path.join(cache, f), 'utf8')));
}

async function main() {
  const maxArg = process.argv.indexOf('--max-pages');
  const maxPages = maxArg >= 0 ? Number(process.argv[maxArg + 1]) : Infinity;
  const pages = load3dBagPages(undefined, maxPages);
  if (!pages.length) throw new Error('Geen .cache/bag-pagina’s; draai eerst npm run fetch:bag');
  const result = { pages: pages.length, ...summarize3dBag(pages) };
  fs.mkdirSync(path.join(ROOT, '.cache/spikes'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, '.cache/spikes/3dbag.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
