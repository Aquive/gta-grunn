// Afleiden zonder netwerk: public/parkeervakken.json uit de ruwe parkeervakken-caches (stad: fetch-parkeervakken.mjs
// → .cache/parkeervakken/parkeervakken.json; corridors: fetch-pw-gemeente.mjs [--hw] → .cache/{pw,hw}/parkeervakken.json),
// dubbelen (zelfde geometrie; de WFS-fid verschilt per verzoek) één keer, gefilterd op city.playArea. Gebruik: node scripts/derive-parkeervakken.mjs
import { readFile, writeFile, access } from 'node:fs/promises';
import { deriveBays } from '../src/lib/parkeervakken.js';
import { insideRing } from '../src/lib/playArea.js';

const RAWS = ['.cache/parkeervakken/parkeervakken.json', '.cache/pw/parkeervakken.json', '.cache/hw/parkeervakken.json'];
const features = [], seen = new Set();
for (const f of RAWS) {
  if (!(await access(f).then(() => true, () => false))) continue;
  let n = 0;
  for (const ft of JSON.parse(await readFile(f, 'utf8')).features ?? []) {
    const key = JSON.stringify(ft.geometry?.coordinates);
    if (seen.has(key)) continue;
    seen.add(key); features.push(ft); n++;
  }
  console.log(`${f}: ${n} nieuwe vakken`);
}
const ring = JSON.parse(await readFile('public/city.json', 'utf8')).playArea;
const { bays, stats } = deriveBays(features, { inside: (x, z) => insideRing(ring, x, z) });
await writeFile('public/parkeervakken.json', JSON.stringify({ source: 'Parkeervakken gemeente Groningen (CC BY 4.0)', bays }));
console.log(`${bays.length} vakken → public/parkeervakken.json`, JSON.stringify(stats));
