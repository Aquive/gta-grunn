// BGT-grondlaag (src/lib/bgt.js) uit de cache van fetch-bgt.mjs → public/ground.bin.
// Gebruikt door build-city.mjs (aan het eind) en los via `npm run build:ground` (leest dan public/city.json).
// Zonder cache: een lege ground.bin (het spel valt dan terug op de OSM-wegstroken en -vlakken).
import { readdir, readFile, writeFile, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { ORIGIN } from '../src/lib/coords.js';
import { localFrame, rdGridFrame } from '../src/lib/rd.js';
import { BGT_COLLECTIONS, groundFromFeatures, encodeGround } from '../src/lib/bgt.js';
import { CORE_MARGIN } from '../src/lib/cityTiles.js';
import { clipGroundOverlaps } from '../src/lib/groundClip.js';

const CACHE = '.cache/bgt';
export const GROUND_OUT = 'public/ground.bin';

async function* cachedEntries() {
  for (const collection of BGT_COLLECTIONS) {
    let files;
    try { files = (await readdir(`${CACHE}/${collection}`)).filter((f) => /^-?\d+_-?\d+-\d+\.json$/.test(f)).sort(); }
    catch { continue; }
    for (const f of files) {
      const doc = JSON.parse(await readFile(`${CACHE}/${collection}/${f}`, 'utf8'));
      for (const feature of doc.features ?? []) yield { collection, feature };
    }
  }
}

/**
 * Grondvlakken voor `city` (playArea, core, water). Frame zoals de gebouwen: binnenstad localFrame (3D BAG kern),
 * west en zuid daarvan rdGridFrame (Hoogkerk-uitbreiding, Paterswoldseweg); zo sluiten stoepen en gevels aan.
 */
export async function buildGround(city) {
  const coarse = localFrame(ORIGIN), grid = rdGridFrame(ORIGIN);
  const westOf = (city.core?.minX ?? -Infinity) - CORE_MARGIN;
  const southOf = (city.core?.maxZ ?? Infinity) + CORE_MARGIN; // Paterswoldseweg-corridor: zelfde raster-frame als de BAG daar
  const toLocal = (rx, ry) => { const c = coarse.toLocal(rx, ry); return c[0] >= westOf && c[1] <= southOf ? c : grid.toLocal(rx, ry); };
  const entries = [];
  for await (const e of cachedEntries()) entries.push(e);
  const { items: raw, stats } = groundFromFeatures(entries, { toLocal, ring: city.playArea, water: city.water ?? [], margin: 30 });
  // coplanaire overlap tussen vlakken van dezelfde laag en mesh wegsnijden: elk punt één vlak (geen z-fighting, lib/groundClip.js)
  const { items, stats: clip } = clipGroundOverlaps(raw);
  stats.clip = clip;
  return { items, stats, bin: encodeGround(items) };
}

export async function writeGround(city) {
  const { items, stats, bin } = await buildGround(city);
  await writeFile(`${GROUND_OUT}.tmp`, bin);
  await rename(`${GROUND_OUT}.tmp`, GROUND_OUT);
  if (!items.length) console.warn(`LET OP: geen BGT-cache in ${CACHE} (npm run fetch:bgt); ground.bin is leeg`);
  const sorted = Object.fromEntries(Object.entries(stats.classes).sort((a, b) => b[1] - a[1]));
  console.log(`BGT-grond: ${items.length} vlakken uit ${stats.features} objecten (dubbel ${stats.duplicate}, overgeslagen ${stats.skipped}, `
    + `buiten speelgebied ${stats.outside}, in OSM-water ${stats.inOsmWater}, te klein ${stats.tiny}, brugdekken ${stats.bridgeDecks}); `
    + `${(bin.length / 1e6).toFixed(2)} MB`);
  if (stats.clip?.pairs) console.log(`  overlap weggesneden: ${stats.clip.pairs} paren, ${stats.clip.area.toFixed(0)} m², ${stats.clip.clipped} vlakken → ${stats.clip.pieces} stukken`);
  console.log(`  klassen: ${JSON.stringify(sorted)}`);
  return { items, stats, bytes: bin.length };
}

// Los: npm run build:ground (city.json moet al bestaan; water/playArea uit kern + tegels)
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const city = JSON.parse(await readFile('public/city.json', 'utf8'));
  for (const t of city.tiles ?? []) {
    const doc = JSON.parse(await readFile(`public/${t.file}`, 'utf8'));
    city.water.push(...(doc.water ?? []));
  }
  await writeGround(city).catch((e) => { console.error('build-ground mislukt:', e.message); process.exit(1); });
}
