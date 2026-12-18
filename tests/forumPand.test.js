// Gebakken Groninger Forum (scripts/bake/forum.mjs; docs/panden/forum.md): het model ligt op beide landmark-footprints
// 'forum', de oude extrusie wijkt, de dakrand ligt op ~48 m en het eigen botsvlak (3D BAG) vervangt de OSM-footprint.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parsePlacements, partMatrix, applyMatrix, markPanden, botsingPolygons, botsingVervangt } from '../src/lib/panden.js';
import { readGlb } from '../src/lib/glb.js';
import { unpackCity } from '../src/lib/cityPack.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const file = path.join(ROOT, 'public/models/placements.json');
const has = fs.existsSync(file) && fs.existsSync(path.join(ROOT, 'public/models/forum.glb'));

describe.skipIf(!has)('gebakken Forum', () => {
  const city = has ? unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8'))) : null;
  const placements = has ? parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8'))) : [];
  const p = placements.find((q) => q.naam === 'forum');
  const lm = city?.buildings.filter((b) => b.landmark === 'forum') ?? [];

  it('markeert alle landmark-footprints, zodat de oude extrusie wijkt', () => {
    expect(p).toBeTruthy();
    expect(lm.length).toBeGreaterThan(0);
    const c = { buildings: lm.map((b) => ({ ...b })), pois: [] };
    markPanden(c, [p]);
    for (const b of c.buildings) expect(b.pand3d).toBe('forum');
  });

  it('dakrand ~48 m, balustrade en pergola erboven, binnen het 3D BAG-volume, budget gehaald', () => {
    const buf = fs.readFileSync(path.join(ROOT, 'public/models/forum.glb'));
    expect(buf.length, 'GLB ≤ 3 MB').toBeLessThan(3e6);
    const glb = readGlb(buf);
    const deel = p.delen[0];
    const node = glb.nodes.find((n) => n.name === deel.knoop);
    const m = partMatrix(deel, 0);
    let top = -Infinity, tris = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const pr of node.prims) {
      tris += pr.indices.length / 3;
      for (let i = 0; i < pr.positions.length; i += 3) {
        const [x, y, z] = applyMatrix(m, [pr.positions[i], pr.positions[i + 1], pr.positions[i + 2]]);
        top = Math.max(top, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
      }
    }
    expect(tris, 'driehoeken ≤ 60k').toBeLessThan(60000);
    expect(top).toBeGreaterThan(51);
    expect(top).toBeLessThan(54);
    // 3D BAG-footprint: x 212,8–298,1, z 28,0–70,3
    expect(minX).toBeGreaterThan(211); expect(maxX).toBeLessThan(300);
    expect(minZ).toBeGreaterThan(26); expect(maxZ).toBeLessThan(72);
  });

  it('eigen botsvlak vervangt de footprint', () => {
    expect(botsingVervangt(placements).has('forum')).toBe(true);
    const ring = botsingPolygons([p])[0];
    expect(ring.length).toBeGreaterThan(10);
    const xs = ring.map((q) => q[0]), zs = ring.map((q) => q[1]);
    expect(Math.min(...xs)).toBeCloseTo(212.8, 0);
    // overhellende noordoostrand (forum-vorm.mjs): de onderste hoek ligt ~9 m binnen de dakrand (z 28,0)
    expect(Math.min(...zs)).toBeCloseTo(36.7, 0);
  });

  it('glasbanden lopen als één figuur over de knik (veel ruiten), steen in platen, balustrade licht', () => {
    const glb = readGlb(fs.readFileSync(path.join(ROOT, 'public/models/forum.glb')));
    const node = glb.nodes.find((n) => n.name === p.delen[0].knoop);
    const byMat = Object.fromEntries(node.prims.map((pr) => [pr.material, pr.indices.length / 3]));
    expect(byMat.steenplaat, 'gevels in steenplaat').toBeGreaterThan(300);
    expect(byMat.glas, 'glasbanden').toBeGreaterThan(1000);
    expect(byMat.schrijnwerk, 'balustrade').toBeGreaterThan(20);
  });
});
