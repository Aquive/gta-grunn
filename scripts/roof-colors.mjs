import { readFile, writeFile, rename } from 'node:fs/promises';
import { BBOX, ORIGIN } from '../src/lib/coords.js';
import { decodePng, averageFootprintColor, makeAerialSampler, aerialTiles, toHex } from '../src/lib/aerial.js';
import { tileFile } from './fetch-aerial.mjs';

/** Dakkleur per BAG-pand uit de gecachte PDOK-luchtfoto (npm run fetch:aerial). Ontbreekt de cache: waarschuwing, geen roofColor. */
export async function addRoofColors(buildings) {
  const tiles = aerialTiles(BBOX);
  const images = [];
  for (const t of tiles) {
    try { images.push(decodePng(await readFile(tileFile(t)))); } catch { images.push(null); }
  }
  if (!images.some(Boolean)) { console.warn('geen luchtfoto-cache in .cache/aerial; draai npm run fetch:aerial. Dakkleuren blijven op helling-kleur.'); return; }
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
  const file = 'public/city.json';
  const city = JSON.parse(await readFile(file, 'utf8'));
  await addRoofColors(city.buildings);
  await writeFile(`${file}.tmp`, JSON.stringify(city));
  await rename(`${file}.tmp`, file);
}
