import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { ROOT, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeAerial(files) {
  let pixels = 0, valid = 0;
  for (const file of files) {
    try { const img = jpeg.decode(fs.readFileSync(file), { useTArray: true, formatAsRGBA: true }); pixels += img.width * img.height; valid++; } catch { /* kapotte tegel */ }
  }
  return { source: 'PDOK Luchtfoto RGB', tiles: files.length, validJpeg: valid, pixels, verdict: valid ? 'gebruiken-voor-kleurclassificatie' : 'onvoldoende-data' };
}

async function main() {
  const dir = path.join(ROOT, '.cache/aerial');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).map((f) => path.join(dir, f)) : [];
  writeResult('pdok-luchtfoto', summarizeAerial(files));
}
runMain(import.meta.url, main);
