import fs from 'node:fs';
import path from 'node:path';
import { ROOT, pct, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeImgeo(features) {
  let plusPhysical = 0, plusFunction = 0, stableId = 0;
  const values = {};
  for (const f of features) {
    const p = f.properties ?? {};
    if (p.plus_fysiek_voorkomen) { plusPhysical++; values[p.plus_fysiek_voorkomen] = (values[p.plus_fysiek_voorkomen] ?? 0) + 1; }
    if (p.plus_functie) plusFunction++;
    if (p.lokaal_id) stableId++;
  }
  return { source: 'BGT IMGeo-attributen', features: features.length, completenessPercent: { plusPhysical: pct(plusPhysical, features.length), plusFunction: pct(plusFunction, features.length), stableId: pct(stableId, features.length) }, topPlusPhysical: Object.fromEntries(Object.entries(values).sort((a, b) => b[1] - a[1]).slice(0, 12)), verdict: plusPhysical || plusFunction ? 'gebruiken-als-bgt-verrijking' : 'weinig-meerwaarde' };
}

async function main() {
  const root = path.join(ROOT, '.cache/bgt'); const features = [];
  if (fs.existsSync(root)) for (const coll of fs.readdirSync(root).sort()) {
    const dir = path.join(root, coll); if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().slice(0, 4)) features.push(...(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).features ?? []));
  }
  writeResult('bgt-imgeo', summarizeImgeo(features));
}
runMain(import.meta.url, main);
