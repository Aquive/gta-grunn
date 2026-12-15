import fs from 'node:fs';
import path from 'node:path';
import { ROOT, pct, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeBag(rows) {
  const uses = {}, buildings = new Set();
  for (const [id, use] of rows) { if (id) buildings.add(String(id)); uses[use ?? 'onbekend'] = (uses[use ?? 'onbekend'] ?? 0) + 1; }
  return { source: 'BAG verblijfsobjecten via PDOK', verblijfsobjecten: rows.length, buildings: buildings.size, linkedPercent: pct(rows.filter((r) => r[0]).length, rows.length), uses: Object.fromEntries(Object.entries(uses).sort((a, b) => b[1] - a[1])), verdict: rows.length ? 'gebruiken-voor-gebouwfunctie' : 'onvoldoende-data' };
}

async function main() {
  const dir = path.join(ROOT, '.cache/bag-vbo');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^page-\d+\.json$/.test(f)).sort() : [];
  const rows = files.flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).rows ?? []);
  writeResult('bag', { pages: files.length, ...summarizeBag(rows) });
}
runMain(import.meta.url, main);
