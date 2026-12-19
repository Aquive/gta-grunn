import { describe, it, expect } from 'vitest';
import { unionOutline, insideRing, insideShapes, ringEdgeDistance } from '../src/lib/playArea.js';
import { playShapes } from '../src/lib/hoogkerk.js';
import { project, BBOX } from '../src/lib/coords.js';
import { hwShapes, hwTiles, hwAerialNeeded, HW_ROAD, HW_STERREBOS, HW_PLAY_BBOX, HW_REGIONS, HW_AERIAL } from '../src/lib/hereweg.js';
import { PW_REGIONS } from '../src/lib/paterswolde.js';
import { ringBbox } from '../src/lib/contextRing.js';
import { aerialTiles } from '../src/lib/aerial.js';
import { tileOf } from '../src/lib/cityTiles.js';

const ring = unionOutline(playShapes(project, BBOX));
const P = (lat, lon) => { const { x, z } = project(lat, lon); return [x, z]; };
const core = (() => { const sw = project(BBOX.minLat, BBOX.minLon), ne = project(BBOX.maxLat, BBOX.maxLon); return { minX: sw.x, maxX: ne.x, minZ: ne.z, maxZ: sw.z }; })();

describe('Hereweg-corridor in het speelgebied', () => {
  it('de hele weg, het Sterrebos en de voorkant van de Van Mesdagkliniek liggen erin', () => {
    for (const [x, z] of HW_ROAD) expect(insideRing(ring, x, z)).toBe(true);
    for (const [x, z] of HW_STERREBOS) expect(insideRing(ring, x, z)).toBe(true);
    expect(insideRing(ring, 488, 1475)).toBe(true); // kruising Waterloolaan
    expect(insideRing(ring, 511, 1545)).toBe(true); // kruising Máximaweg (ringweg in de tunnel eronder)
    expect(insideRing(ring, 690, 1918)).toBe(true); // Van Mesdagkliniek, gevel aan de Hereweg (OSM way 1358371789)
    expect(insideRing(ring, 770, 2085)).toBe(true); // Verlengde Hereweg / Helper Westsingel
  });
  it('bebouwing aan beide kanten (±60 m) erin, geen hele wijken (±250 m) erbij', () => {
    let side = 0, far = 0, n = 0;
    for (let i = 1; i < HW_ROAD.length - 1; i++) {
      const [ax, az] = HW_ROAD[i], [bx, bz] = HW_ROAD[i + 1];
      const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      for (const s of [-1, 1]) {
        n++;
        if (insideRing(ring, mx + s * 60 * nx, mz + s * 60 * nz)) side++;
        const fx = mx + s * 250 * nx, fz = mz + s * 250 * nz;
        const inCore = fx >= core.minX && fx <= core.maxX && fz >= core.minZ && fz <= core.maxZ;
        if (!inCore && insideRing(ring, fx, fz) && !insideShapes(hwShapes().filter((sh) => sh.id !== 'hereweg'), fx, fz)) far++;
      }
    }
    expect(side).toBe(n);
    expect(far).toBe(0);
  });
  it('sluit aan op de binnenstad: geen gat tussen kern en corridor', () => {
    for (let z = 1000; z <= 1300; z += 10) {
      const [x] = HW_ROAD.reduce((best, p) => (Math.abs(p[1] - z) < Math.abs(best[1] - z) ? p : best));
      expect(insideRing(ring, x, z)).toBe(true);
    }
  });
  it('de Zuiderbegraafplaats, het hele Zuiderplantsoen, de kliniek achterin en Helpman vallen buiten', () => {
    expect(insideRing(ring, 260, 1500)).toBe(false); // Zuiderbegraafplaats, westelijk deel
    expect(insideRing(ring, 950, 1450)).toBe(false); // Zuiderplantsoen (deksel ringweg), oostelijk
    expect(insideRing(ring, 880, 1850)).toBe(false); // binnenterrein Van Mesdagkliniek
    expect(insideRing(ring, 700, 2300)).toBe(false); // Helpman voorbij de Helper Westsingel
    expect(insideRing(ring, 0, 1600)).toBe(false); // tussen Hereweg- en Paterswoldseweg-corridor
  });
  it('omtrek volgt de vormen binnen 6 m', () => {
    const shapes = playShapes(project, BBOX);
    let wrong = 0;
    for (let x = 250; x < 900; x += 13) for (let z = 1000; z < 2200; z += 17) {
      if (insideShapes(shapes, x, z) && !insideRing(ring, x, z) && Math.abs(ringEdgeDistance(ring, x, z)) > 6) wrong++;
    }
    expect(wrong).toBe(0);
  });
  it('corridor ligt in Herewegtegels (h<k>) ten zuiden van de kernstrook', () => {
    const ids = new Set(HW_ROAD.filter(([, z]) => z > core.maxZ + 160).map(([x, z]) => tileOf(x, core, z)));
    expect([...ids].sort()).toEqual(['h0', 'h1']);
  });
});

describe('ophalen', () => {
  it('eigen OSM/BAG-tegels onder de API-grens; samen met ring en Paterswoldseweg dekken ze de hele corridor', () => {
    const tiles = hwTiles();
    for (const t of tiles) {
      expect(t.bbox[2] - t.bbox[0]).toBeLessThanOrEqual(0.0095 + 1e-9);
      expect(t.bbox[3] - t.bbox[1]).toBeLessThanOrEqual(0.0075 + 1e-9);
    }
    const rect = (r) => { const [x0, z1] = P(r.minLat, r.minLon), [x1, z0] = P(r.maxLat, r.maxLon); return { x0, x1, z0, z1 }; };
    const boxes = [ringBbox(), ...PW_REGIONS, ...HW_REGIONS].map(rect);
    const covered = (x, z) => boxes.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1);
    for (const sh of hwShapes()) for (const [x, z] of sh.points) {
      for (const [dx, dz] of [[0, 0], [sh.r, 0], [-sh.r, 0], [0, sh.r], [0, -sh.r]]) expect(covered(x + dx, z + dz)).toBe(true);
    }
  });
  it('speelbbox (gebruiksdoel, luchtfoto, gemeente) omvat de hele corridor; alleen tegels langs de weg', () => {
    const b = rect(HW_PLAY_BBOX);
    for (const [x, z] of HW_ROAD.filter(([, z]) => z > core.maxZ)) {
      expect(x - 60).toBeGreaterThan(b.x0); expect(x + 60).toBeLessThan(b.x1); expect(z + 60).toBeLessThan(b.z1);
    }
    const tiles = aerialTiles(HW_PLAY_BBOX, HW_AERIAL.cols, HW_AERIAL.rows);
    expect(tiles.filter((t) => hwAerialNeeded(t.bbox)).length).toBeGreaterThan(3);
    function rect(r) { const [x0, z1] = P(r.minLat, r.minLon), [x1, z0] = P(r.maxLat, r.maxLon); return { x0, x1, z0, z1 }; }
  });
});
