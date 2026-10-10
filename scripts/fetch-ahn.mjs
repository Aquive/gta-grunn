// Download AHN4-tegels (PDOK WCS, DTM en DSM 0,5 m) rond de kades en bruggen naar .cache/ahn/ (gitignored).
// Gebruik: node scripts/fetch-ahn.mjs  (na npm run build:city; daarna build:city opnieuw voor de kalibratie)
import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { AHN_CACHE } from './ahn-cache.mjs';
import { coverageUrl, localToRD, quayProbes, tilesFor, tileName, tileWindow } from '../src/lib/ahn.js';
import { mergeCityTiles } from '../src/lib/cityTiles.js';

const UA = 'gta-grun/0.1 (hackathon project)';
const exists = (f) => access(f).then(() => true, () => false);

async function loadCity() {
  const core = JSON.parse(await readFile('public/city.json', 'utf8'));
  const docs = [];
  for (const t of core.tiles ?? []) docs.push({ id: t.id, ...JSON.parse(await readFile(`public/${t.file ?? `city-${t.id}.json`}`, 'utf8')) });
  return docs.length ? mergeCityTiles(core, docs) : core;
}

async function main() {
  const city = await loadCity();
  await mkdir(AHN_CACHE, { recursive: true });
  const quayPts = quayProbes(city.water ?? []).flatMap((p) => [localToRD(p.x + p.nx * 3, p.z + p.nz * 3)]);
  const bridgePts = (city.bridges ?? []).flatMap((b) => [-1, 0, 1].map((k) => localToRD(b.x + Math.cos(b.rot) * k * (b.length / 2 + 14), b.z + Math.sin(b.rot) * k * (b.length / 2 + 14))));
  const jobs = [
    ...tilesFor([...quayPts, ...bridgePts], 8).map(([tx, ty]) => ['dtm_05m', tx, ty]),
    ...tilesFor(bridgePts.filter((_, i) => i % 3 === 1), 20).map(([tx, ty]) => ['dsm_05m', tx, ty]),
  ];
  console.log(`AHN: ${jobs.length} tegels nodig (${jobs.filter((j) => j[0] === 'dtm_05m').length} DTM, ${jobs.filter((j) => j[0] === 'dsm_05m').length} DSM)`);
  let done = 0, fetched = 0;
  const queue = [...jobs];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const [cov, tx, ty] = job, file = `${AHN_CACHE}/${tileName(cov, tx, ty)}`;
      if (!(await exists(file))) {
        for (let attempt = 1; ; attempt++) {
          try {
            const res = await fetch(coverageUrl(cov, tileWindow(tx, ty)), { headers: { 'User-Agent': UA } });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const buf = new Uint8Array(await res.arrayBuffer());
            if (buf[0] !== 0x49 && buf[0] !== 0x4d) throw new Error('geen TIFF');
            await writeFile(file, buf);
            fetched++;
            break;
          } catch (e) {
            if (attempt >= 3) { console.warn(`${file}: ${e.message}`); break; }
            await new Promise((r) => setTimeout(r, 1500 * attempt));
          }
        }
      }
      if (++done % 20 === 0) console.log(`  ${done}/${jobs.length}`);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  console.log(`AHN: ${fetched} nieuw gedownload, ${jobs.length - fetched} uit cache. Draai nu: npm run build:city`);
}

main().catch((e) => { console.error('fetch-ahn mislukt:', e.message); process.exit(1); });
