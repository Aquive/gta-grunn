// Comprimeert de gebakken panden in public/models (meshopt + quantize, src/lib/glb.js writeGlbCompressed): alle GLB's
// uit placements.json die nog ongecomprimeerd zijn (bv. gebakken op een branch van vóór de perf-ronde). Idempotent.
// Gebruik: node scripts/panden-compress.mjs [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptEncoder } from 'meshoptimizer';
import { readGlb, writeGlb, glbCompressed } from '../src/lib/glb.js';

await MeshoptEncoder.ready;
const dir = path.resolve(import.meta.dirname, '../public/models');
const dry = process.argv.includes('--dry');
const doc = JSON.parse(fs.readFileSync(path.join(dir, 'placements.json'), 'utf8'));
let before = 0, after = 0, n = 0;
for (const name of [...new Set(doc.panden.map((p) => p.glb))].sort()) {
  const f = path.join(dir, name);
  if (!fs.existsSync(f)) continue;
  const buf = fs.readFileSync(f);
  if (glbCompressed(buf)) continue;
  const g = readGlb(buf);
  const model = {
    materials: Object.fromEntries(g.materials.map((m) => [m.name, { roughness: m.roughness, metalness: m.metalness, ...(m.emissive ? { emissive: m.emissive } : {}) }])),
    ...(g.json.extras ? { extras: g.json.extras } : {}),
    nodes: g.nodes,
  };
  const out = writeGlb(model, { encoder: MeshoptEncoder });
  before += buf.length; after += out.length; n++;
  console.log(`${name}: ${(buf.length / 1024).toFixed(0)} → ${(out.length / 1024).toFixed(0)} kB`);
  if (!dry) fs.writeFileSync(f, out);
}
console.log(`${n} GLB's: ${(before / 1e6).toFixed(1)} → ${(after / 1e6).toFixed(1)} MB${dry ? ' (--dry)' : ''}`);
