// Gebakken Martinitoren en Martinikerk (scripts/bake/martinitoren.mjs; docs/panden/martinitoren.md): één model op beide
// landmark-footprints, beide hand-gebouwde landmarks wijken, de top staat op ~97 m en het geheel blijft rond de footprints.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parsePlacements, partMatrix, applyMatrix, markPanden } from '../src/lib/panden.js';
import { readGlb } from '../src/lib/glb.js';
import { unpackCity } from '../src/lib/cityPack.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const file = path.join(ROOT, 'public/models/placements.json');
const has = fs.existsSync(file) && fs.existsSync(path.join(ROOT, 'public/models/martinitoren.glb'));

describe.skipIf(!has)('gebakken Martinitoren', () => {
  const city = has ? unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8'))) : null;
  const placements = has ? parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8'))) : [];
  const p = placements.find((q) => q.naam === 'martinitoren');
  const toren = city?.buildings.find((b) => b.landmark === 'martinitoren');
  const kerk = city?.buildings.find((b) => b.landmark === 'martinikerk');

  it('markeert toren én kerk, zodat beide hand-gebouwde versies wijken', () => {
    expect(p && toren && kerk).toBeTruthy();
    expect(p.bag).toEqual(expect.arrayContaining([String(toren.id), String(kerk.id)]));
    const c = { buildings: [{ ...toren }, { ...kerk }], pois: [] };
    markPanden(c, [p]);
    expect(c.buildings.map((b) => b.pand3d)).toEqual(['martinitoren', 'martinitoren']);
  });

  it('top ~97 m boven maaiveld, binnen de omhullende van beide footprints, budget gehaald', () => {
    const buf = fs.readFileSync(path.join(ROOT, 'public/models/martinitoren.glb'));
    expect(buf.length, 'GLB ≤ 3 MB').toBeLessThan(3e6);
    const glb = readGlb(buf);
    const deel = p.delen[0];
    const node = glb.nodes.find((n) => n.name === deel.knoop);
    const m = partMatrix(deel, 0);
    const ring = [...toren.footprint, ...kerk.footprint];
    const xs = ring.map((q) => q[0]), zs = ring.map((q) => q[1]);
    let top = -Infinity, out = 0, tris = 0;
    for (const pr of node.prims) {
      tris += (pr.indices ? pr.indices.length : pr.positions.length / 3) / 3;
      for (let i = 0; i < pr.positions.length; i += 3) {
        const [x, y, z] = applyMatrix(m, [pr.positions[i], pr.positions[i + 1], pr.positions[i + 2]]);
        top = Math.max(top, y);
        out = Math.max(out, Math.min(xs[0], ...xs) - x, x - Math.max(...xs), Math.min(...zs) - z, z - Math.max(...zs));
      }
    }
    expect(tris, 'driehoeken ≤ 60k').toBeLessThan(60000);
    expect(top - (deel.y ?? 0)).toBeGreaterThan(90);
    expect(top - (deel.y ?? 0)).toBeLessThan(100);
    expect(out, 'max. buiten de omhullende van de footprints').toBeLessThan(3);
  });
});
