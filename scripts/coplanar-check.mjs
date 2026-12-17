// Controle op coplanaire, overlappende vlakken (z-fighting) in de gebakken data. Zie src/lib/coplanar.js.
//   node scripts/coplanar-check.mjs            rapport: gebouwen (wanden/daken) en BGT-grond
//   node scripts/coplanar-check.mjs --write    schrijft src/lib/buildingOverlapFixes.js (dubbele panden + schuiflijst)
//   node scripts/coplanar-check.mjs --fail     exitcode 1 als er (na de fixes) nog overlap is
import fs from 'node:fs';
import { decodeBuildings } from '../src/lib/bag.js';
import { decodeGround } from '../src/lib/bgt.js';
import { findCoplanarOverlaps } from '../src/lib/coplanar.js';
import { buildingMeshes, computeBuildingFixes, applyBuildingFixes } from '../src/lib/buildingOverlap.js';
import { groundOverlapReport } from '../src/lib/groundClip.js';
import { unpackCity } from '../src/lib/cityPack.js';

const arg = (a) => process.argv.includes(a);
const city = unpackCity(JSON.parse(fs.readFileSync('public/city.json', 'utf8')));
const raw = fs.readFileSync('public/buildings.bin');
const load = () => decodeBuildings(new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2), city.buildings);

if (arg('--write')) {
  const fixes = computeBuildingFixes(city.buildings, load());
  const n = Object.keys(fixes.nudge).length;
  const body = `// Gegenereerd door scripts/coplanar-check.mjs --write (BAG-ids; lib/buildingOverlap.js past ze toe). Niet met de hand bewerken.\n`
    + `export const BUILDING_FIXES = ${JSON.stringify(fixes)};\n`;
  fs.writeFileSync('src/lib/buildingOverlapFixes.js', body);
  console.log(`geschreven: ${fixes.skip.length} dubbel(e) pand(en), ${n} panden met geschoven driehoeken`);
}

let left = 0;
{
  const { BUILDING_FIXES } = await import('../src/lib/buildingOverlapFixes.js').catch(() => ({ BUILDING_FIXES: { skip: [], nudge: {} } }));
  const positions = load();
  const skip = applyBuildingFixes(city.buildings, positions, BUILDING_FIXES);
  const live = city.buildings.filter((b) => !skip.has(b.id));
  const r = findCoplanarOverlaps(buildingMeshes(live, positions), { eps: 0.005, minArea: 0.05 });
  console.log(`gebouwen (na fixes): ${r.pairs.length} driehoekparen, ${r.totalArea.toFixed(1)} m²`);
  left += r.pairs.length;
}
try {
  const items = decodeGround(fs.readFileSync('public/ground.bin'));
  const g = groundOverlapReport(items);
  console.log(`BGT-grond: ${g.pairs} driehoekparen, ${g.area.toFixed(1)} m² (waarvan binnen één vlak: ${g.selfArea.toFixed(1)} m²)`);
  for (const [k, v] of Object.entries(g.byPair).sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`  ${k}: ${v.toFixed(1)} m²`);
  left += g.pairs - g.selfPairs;
} catch (e) { console.log('BGT-grond overgeslagen:', e.message); }
if (arg('--fail') && left) process.exit(1);
