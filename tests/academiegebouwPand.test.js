// Gebakken Academiegebouw (scripts/bake/academiegebouw.mjs; docs/panden/academiegebouw.md): het model vervangt zowel de
// landmark 'academiegebouw' (OSM 4755) als de BAG-schil van Broerstraat 5, de toren staat op ~60 m en het geheel
// blijft op de footprint (alleen de bordestrap steekt uit, met een eigen botsvlak).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parsePlacements, partMatrix, applyMatrix, markPanden, shellPlanes, botsingPolygons } from '../src/lib/panden.js';
import { HERO_PANDEN } from '../src/lib/facade3d.js';
import { readGlb } from '../src/lib/glb.js';
import { unpackCity } from '../src/lib/cityPack.js';
import { pointInPolygon } from '../src/lib/polygon.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const file = path.join(ROOT, 'public/models/placements.json');
const glbFile = path.join(ROOT, 'public/models/academiegebouw.glb');
const has = fs.existsSync(file) && fs.existsSync(glbFile);
const BAG = '0014100010960215';

describe.skipIf(!has)('gebakken Academiegebouw', () => {
  const city = has ? unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8'))) : null;
  const placements = has ? parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8'))) : [];
  const p = placements.find((q) => q.naam === 'academiegebouw');
  const lm = city?.buildings.find((b) => b.landmark === 'academiegebouw');
  const bag = city?.buildings.find((b) => String(b.id) === BAG);

  it('markeert de landmark én de BAG-schil, en staat in HERO_PANDEN', () => {
    expect(p && lm && bag).toBeTruthy();
    const c = { buildings: [{ ...lm }, { ...bag }], pois: [] };
    expect(markPanden(c, [p])).toBe(2);
    expect(c.buildings.every((b) => b.pand3d === 'academiegebouw')).toBe(true);
    expect(HERO_PANDEN.has(BAG)).toBe(true);
  });

  it('drukt de hele BAG-schil plat (het model is het hele pand)', () => {
    const glbs = new Map([[p.glb, readGlb(fs.readFileSync(glbFile))]]);
    const planes = shellPlanes([p], glbs).get(BAG);
    expect(planes?.length).toBe(1);
    expect(planes[0].hoogte).toBe(0);
    expect(planes[0].helling).toBe(0);
  });

  it('toren ~60 m, alles op de footprint (trap uitgezonderd), budget gehaald', () => {
    const buf = fs.readFileSync(glbFile);
    expect(buf.length, 'GLB ≤ 3 MB').toBeLessThan(3e6);
    const glb = readGlb(buf);
    expect(p.delen.map((d) => d.knoop)).toEqual(['academiegebouw', 'academiegebouw-achter']);
    const stairs = botsingPolygons([p]);
    expect(stairs.length).toBe(1);
    let top = -Infinity, tris = 0, outside = 0, n = 0;
    for (const deel of p.delen) for (const pr of glb.nodes.find((q) => q.name === deel.knoop).prims) {
      const m = partMatrix(deel, 0);
      tris += (pr.indices ? pr.indices.length : pr.positions.length / 3) / 3;
      for (let i = 0; i < pr.positions.length; i += 9) { // elke derde vertex is genoeg
        const [x, y, z] = applyMatrix(m, [pr.positions[i], pr.positions[i + 1], pr.positions[i + 2]]);
        top = Math.max(top, y);
        if (y > 1) continue; // alleen de voet: daar telt de footprint
        n++;
        const inFp = [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([dx, dz]) => pointInPolygon([x + dx, z + dz], lm.footprint));
        if (!inFp && !stairs.some((r) => pointInPolygon([x, z], r))) outside++;
      }
    }
    expect(tris, 'driehoeken ≤ 45k').toBeLessThan(45000);
    expect(top).toBeGreaterThan(56);
    expect(top).toBeLessThan(64);
    expect(outside / n, 'voet buiten footprint + trap (torenhoek: BAG heeft een afgeschuinde hoek)').toBeLessThan(0.04);
  });
});
