import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodeTiff } from '../../src/lib/ahn.js';
import { ROOT, pct, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeAhn(rasters) {
  let samples = 0, finite = 0, min = Infinity, max = -Infinity;
  for (const r of rasters) for (const v of r.data) { samples++; if (Number.isFinite(v)) { finite++; min = Math.min(min, v); max = Math.max(max, v); } }
  return { source: 'AHN4', rasters: rasters.length, samples, validPercent: pct(finite, samples), rangeNapM: finite ? [Math.round(min * 100) / 100, Math.round(max * 100) / 100] : null, verdict: finite ? 'gebruiken-voor-terrein-kades-en-bruggen' : 'onvoldoende-data' };
}

async function main() {
  const dir = path.join(ROOT, '.cache/ahn');
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.tif')).sort() : [];
  const sample = names.slice(0, 12).map((f) => decodeTiff(fs.readFileSync(path.join(dir, f)), zlib.inflateSync));
  writeResult('ahn', { cachedTiles: names.length, sampledTiles: sample.length, ...summarizeAhn(sample) });
}
runMain(import.meta.url, main);
