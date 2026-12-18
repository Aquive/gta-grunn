// Gebakken Stadhuis en Goudkantoor (scripts/bake/stadhuis.mjs, goudkantoor.mjs; docs/panden/*.md): het model staat
// op de juiste footprint, bordes en trappen blijven binnen het botsvlak (de footprint), en de landmark-koppeling klopt.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parsePlacements, partMatrix, applyMatrix, markPanden, botsingPolygons } from '../src/lib/panden.js';
import { readGlb } from '../src/lib/glb.js';
import { unpackCity } from '../src/lib/cityPack.js';
import { pointInPolygon, distToSegment } from '../src/lib/polygon.js';
import { HERO_PANDEN } from '../src/lib/facade3d.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const file = path.join(ROOT, 'public/models/placements.json');
const has = fs.existsSync(file) && fs.existsSync(path.join(ROOT, 'public/models/stadhuis.glb'));
const distToRing = (p, ring) => {
  if (pointInPolygon(p, ring)) return 0;
  let d = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) d = Math.min(d, distToSegment(p, ring[j], ring[i]));
  return d;
};

describe.skipIf(!has)('gebakken Stadhuis', () => {
  const city = has ? unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8'))) : null;
  const placements = has ? parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8'))) : [];
  const p = placements.find((q) => q.naam === 'stadhuis');
  const lm = city?.buildings.find((b) => b.landmark === 'stadhuis');

  it('hangt aan de landmark-footprint (markPanden zet pand3d, buildStadhuis wijkt)', () => {
    expect(p).toBeTruthy();
    expect(lm).toBeTruthy();
    expect(p.bag).toContain(String(lm.id));
    const c = { buildings: [{ ...lm }], pois: [] };
    markPanden(c, [p]);
    expect(c.buildings[0].pand3d).toBe('stadhuis');
  });

  it('bordes, trappen en souterrain binnen footprint + eigen botsvlak; de rest binnen de kroonlijst-overstek', () => {
    const glb = readGlb(fs.readFileSync(path.join(ROOT, 'public/models/stadhuis.glb')));
    const deel = p.delen[0];
    const node = glb.nodes.find((n) => n.name === deel.knoop);
    const m = partMatrix(deel, 0);
    const extra = botsingPolygons([p]);
    expect(extra.length).toBe(1);
    let low = 0, all = 0, n = 0;
    for (const pr of node.prims) {
      for (let i = 0; i < pr.positions.length; i += 3) {
        const [x, y, z] = applyMatrix(m, [pr.positions[i], pr.positions[i + 1], pr.positions[i + 2]]);
        const d = Math.min(distToRing([x, z], lm.footprint), distToRing([x, z], extra[0]));
        if (y < 4.9) low = Math.max(low, d);
        all = Math.max(all, d);
        n++;
      }
    }
    expect(n).toBeGreaterThan(1000);
    expect(low, 'onderbouw max. buiten het botsvlak (waterlijst van de zijgevel steekt ~0,5 m uit)').toBeLessThan(0.6);
    expect(all, 'kroonlijst/dak max. buiten de footprint').toBeLessThan(1.6);
  });
});

describe.skipIf(!fs.existsSync(path.join(ROOT, 'public/models/goudkantoor.glb')))('gebakken Goudkantoor', () => {
  it('vier gevels op BAG 0014100010938867, en geen generieke 3D-gevel', () => {
    const p = parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8'))).find((q) => q.naam === 'goudkantoor');
    expect(p.delen.map((d) => d.knoop).sort()).toEqual(['goudkantoor-achter', 'goudkantoor-oost', 'goudkantoor-voor', 'goudkantoor-west']);
    expect(p.bag).toEqual(['0014100010938867']);
    expect(HERO_PANDEN.has('0014100010938867')).toBe(true);
  });
});

describe('botsingPolygons', () => {
  it('zet botsvlakken uit modelcoördinaten naar gesloten wereldringen', () => {
    const r = botsingPolygons([{ delen: [{ anker: [10, 0], richting: 0, breedte: 4, botsing: [[[-1, 0], [1, 0], [1, 2]]] }, { anker: [0, 0], richting: 0 }] }]);
    expect(r).toHaveLength(1);
    expect(r[0]).toHaveLength(4);
    expect(r[0][0]).toEqual(r[0][3]);
    expect(r[0][2][1]).toBeCloseTo(-2); // richting 0 = noord: z naar buiten = −z
  });
});
