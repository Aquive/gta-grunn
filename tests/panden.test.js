// Gebakken panden: placements lezen, plaatsen en markeren (src/lib/panden.js), camerapose (src/lib/camPose.js),
// en een rooktest dat de echte GLB's uit public/models laden en bij placements.json passen.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parsePlacements, markPanden, edgePlacement, partMatrix, applyMatrix, normalFromBearing, bearingFromNormal } from '../src/lib/panden.js';
import { parseCamPose, applyCamPose, poseFromOpenSfm } from '../src/lib/camPose.js';
import { readGlb } from '../src/lib/glb.js';
import { HERO_PANDEN } from '../src/lib/facade3d.js';

const sq = [[0, 0], [10, 0], [10, 8], [0, 8], [0, 0]]; // pand 10 × 8 m, straat aan de noordkant (z < 0)

describe('plaatsing', () => {
  it('kompasrichting ↔ normaal', () => {
    expect(normalFromBearing(0)[1]).toBeCloseTo(-1);
    expect(normalFromBearing(90)[0]).toBeCloseTo(1);
    expect(bearingFromNormal([0, -1])).toBe(0);
    expect(bearingFromNormal([-1, 0])).toBe(270);
  });

  it('straatgevel: anker in het midden, normaal naar buiten, ongeacht de volgorde', () => {
    for (const [a, b] of [[[0, 0], [10, 0]], [[10, 0], [0, 0]]]) {
      const e = edgePlacement(a, b, sq);
      expect(e.anker).toEqual([5, 0]);
      expect(e.breedte).toBe(10);
      expect(e.richting).toBe(0);
      expect(e.rechts[0]).toBeCloseTo(-1); // naar het zuiden kijkend ligt rechts het westen
    }
  });

  it('modelassen: x = rechts gezien vanaf de straat, z = de straat in, y omhoog', () => {
    const m = partMatrix({ anker: [5, 0], richting: 0 }, 1.5);
    expect(applyMatrix(m, [0, 0, 0])).toEqual([5, 1.5, 0]);
    expect(applyMatrix(m, [0, 0, 1])[2]).toBeCloseTo(-1);
    expect(applyMatrix(m, [0, 2, 0])[1]).toBeCloseTo(3.5);
    expect(applyMatrix(m, [1, 0, 0])[0]).toBeCloseTo(4);
  });

  it('placements.json: ongeldige delen gemeld en overgeslagen, BAG-ids verzameld', () => {
    const warns = [];
    const p = parsePlacements({ v: 1, panden: [
      { naam: 'a', glb: 'a.glb', delen: [{ knoop: 'v', bag: '1', anker: [1, 2], richting: 10, breedte: 5 }, { knoop: 'x', anker: [1], richting: 0, breedte: 1 }] },
      { naam: 'b', glb: 'b.glb', delen: [] },
    ] }, (m) => warns.push(m));
    expect(p).toHaveLength(1);
    expect(p[0].bag).toEqual(['1']);
    expect(p[0].delen).toHaveLength(1);
    expect(warns.length).toBe(1);
    expect(parsePlacements({ v: 2, panden: [] }, () => {})).toEqual([]);
  });

  it('markPanden: pand en pois erin krijgen pand3d, de rest niet', () => {
    const city = {
      buildings: [{ id: '1', footprint: sq }, { id: '2', footprint: sq.map(([x, z]) => [x + 20, z]) }],
      pois: [{ x: 5, z: 4, name: 'Café' }, { x: 25, z: 4, name: 'Buur' }],
    };
    expect(markPanden(city, [{ naam: 'pilot', bag: ['1'], delen: [] }])).toBe(1);
    expect(city.buildings[0].pand3d).toBe('pilot');
    expect(city.buildings[1].pand3d).toBeUndefined();
    expect(city.pois[0].pand3d).toBe('pilot');
    expect(city.pois[1].pand3d).toBeUndefined();
  });
});

describe('camerapose', () => {
  it('?campos/look/up/fov lezen en toepassen boven de grond', () => {
    const pose = parseCamPose('?campos=1,1.6,2&look=3,2,4&fov=55&up=0,1,0');
    expect(pose).toEqual({ pos: [1, 1.6, 2], look: [3, 2, 4], up: [0, 1, 0], fov: 55 });
    expect(parseCamPose('?campos=1,2')).toBeNull();
    const cam = { position: { set(...v) { this.v = v; } }, up: { set(...v) { this.v = v; } }, fov: 60, updateProjectionMatrix() {}, lookAt(...v) { this.look = v; } };
    applyCamPose(cam, pose, () => 0.5);
    expect(cam.position.v).toEqual([1, 2.1, 2]);
    expect(cam.look).toEqual([3, 2.5, 4]);
    expect(cam.fov).toBe(55);
  });
  it('OpenSfM: camera die naar het noorden kijkt', () => {
    const R = [1, 0, 0, 0, 0, -1, 0, 1, 0]; // camera-x = oost, camera-y = omlaag, camera-z = noord
    const p = poseFromOpenSfm({ x: 0, z: 0, h: 1.6, R, focal: 0.8, width: 4000, height: 3000 });
    expect(p.campos).toBe('0,1.6,0');
    expect(p.look).toBe('0,1.6,-10');
    expect(p.up).toBe('0,1,0');
    expect(p.fov).toBeGreaterThan(40);
  });
});

describe('rooktest: public/models', () => {
  const dir = path.resolve(import.meta.dirname, '../public/models');
  const file = path.join(dir, 'placements.json');
  it.skipIf(!fs.existsSync(file))('elke GLB laadt en heeft alle knopen uit placements.json', () => {
    const placements = parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8')), (m) => { throw new Error(m); });
    expect(placements.length).toBeGreaterThan(0);
    for (const p of placements) {
      const glb = readGlb(new Uint8Array(fs.readFileSync(path.join(dir, p.glb))));
      for (const d of p.delen) {
        const node = glb.nodes.find((n) => n.name === d.knoop);
        expect(node, `${p.naam}: knoop ${d.knoop}`).toBeTruthy();
        let maxX = 0;
        for (const pr of node.prims) {
          for (let i = 0; i < pr.positions.length; i += 3) maxX = Math.max(maxX, Math.abs(pr.positions[i]));
          expect(pr.colors.length).toBe(pr.positions.length);
        }
        expect(maxX, `${d.knoop} past (± 1 m) binnen de gevelbreedte`).toBeLessThan(d.breedte / 2 + 1.0);
      }
    }
  });
  it.skipIf(!fs.existsSync(file))('elk HERO_PANDEN-pand (geen generieke 3D-gevel) heeft een gebakken model', () => {
    const placements = parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8')));
    const built = new Set(placements.flatMap((p) => p.delen.map((d) => d.bag)));
    for (const id of HERO_PANDEN) expect(built.has(id), `BAG ${id}`).toBe(true);
  });
});
