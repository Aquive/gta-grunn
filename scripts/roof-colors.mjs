import { readFile, writeFile, rename } from 'node:fs/promises';
import jpeg from 'jpeg-js';
import { BBOX, ORIGIN } from '../src/lib/coords.js';
import { averageFootprintColor, makeAerialSampler, aerialTiles, toHex } from '../src/lib/aerial.js';
import { packCity, unpackCity } from '../src/lib/cityPack.js';
import { tileFile } from './fetch-aerial.mjs';

const CITY = 'public/city.json';

/** Had de vorige city.json al dakkleuren? Dan mogen die nooit stil verdwijnen. */
async function previousHadColors() {
  try { return JSON.parse(await readFile(CITY, 'utf8')).buildings.some((b) => b.roofColor); } catch { return false; }
}

/**
 * Dakkleur per BAG-pand uit de gecachte PDOK-luchtfoto (npm run fetch:aerial). Ontbreken tegels en stonden er
 * dakkleuren in de vorige city.json, dan gooit dit een fout, tenzij `--no-aerial` (dan: bewuste waarschuwing, geen roofColor).
 */
export async function addRoofColors(buildings, { skip = process.argv.includes('--no-aerial'), hadColors = null } = {}) {
  if (skip) { console.warn('--no-aerial: dakkleuren overgeslagen (roofColor ontbreekt in city.json)'); return; }
  const had = hadColors ?? await previousHadColors();
  const images = [];
  const problems = [];
  for (const t of aerialTiles(BBOX)) {
    try { images.push(jpeg.decode(await readFile(tileFile(t)), { useTArray: true, maxMemoryUsageInMB: 512 })); }
    catch (e) { images.push(null); problems.push(`${tileFile(t)}: ${e.code === 'ENOENT' ? 'ontbreekt' : e.message}`); }
  }
  if (problems.length) {
    const msg = `luchtfoto-tegels onbruikbaar (${problems.length}/${images.length}): ${problems.join('; ')}. Draai npm run fetch:aerial`;
    if (had || images.some(Boolean)) throw new Error(`${msg}. Gebruik --no-aerial om dakkleuren bewust weg te laten.`);
    console.warn(`waarschuwing: ${msg}. Dakkleuren blijven op helling-kleur.`);
    return;
  }
  const R = 6371000, DEG = Math.PI / 180;
  const toLonLat = (x, z) => [ORIGIN.lon + x / (R * DEG * Math.cos(ORIGIN.lat * DEG)), ORIGIN.lat - z / (R * DEG)];
  const sample = makeAerialSampler(images, BBOX, toLonLat);
  let n = 0;
  for (const b of buildings) {
    if (b.source !== 'bag') continue;
    const c = averageFootprintColor(b.footprint, sample, 0.5);
    if (c) { b.roofColor = toHex(c); n++; }
  }
  console.log(`dakkleuren uit luchtfoto (PDOK, CC BY 4.0): ${n} panden`);
}

// Zelfstandig: `node scripts/roof-colors.mjs` zet roofColor in het bestaande public/city.json (zonder BAG-herbouw).
if (process.argv[1]?.endsWith('roof-colors.mjs')) {
  const city = unpackCity(JSON.parse(await readFile(CITY, 'utf8')));
  await addRoofColors(city.buildings, { hadColors: true });
  await writeFile(`${CITY}.tmp`, JSON.stringify(packCity(city)));
  await rename(`${CITY}.tmp`, CITY);
}
