// Gebakken Korenbeurs (scripts/bake/korenbeurs.mjs, docs/panden/korenbeurs.md): hangt aan de landmark-footprint.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parsePlacements, markPanden } from '../src/lib/panden.js';
import { readGlb } from '../src/lib/glb.js';
import { unpackCity } from '../src/lib/cityPack.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const has = fs.existsSync(path.join(ROOT, 'public/models/korenbeurs.glb'));

describe.skipIf(!has)('gebakken Korenbeurs', () => {
  const city = unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8')));
  const p = parsePlacements(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/placements.json'), 'utf8'))).find((q) => q.naam === 'korenbeurs');
  const lm = city.buildings.find((b) => b.landmark === 'korenbeurs');
  it('markeert de landmark (de handgebouwde versie wijkt)', () => {
    expect(p && lm).toBeTruthy();
    const c = { buildings: [{ ...lm }], pois: [] };
    markPanden(c, [p]);
    expect(c.buildings[0].pand3d).toBe('korenbeurs');
  });
  it('heeft een knoop en blijft zuinig', () => {
    const glb = readGlb(fs.readFileSync(path.join(ROOT, 'public/models/korenbeurs.glb')));
    const node = glb.nodes.find((n) => n.name === p.delen[0].knoop);
    expect(node).toBeTruthy();
    const tris = node.prims.reduce((s, q) => s + q.indices.length / 3, 0);
    expect(tris).toBeLessThan(30000);
  });
});
