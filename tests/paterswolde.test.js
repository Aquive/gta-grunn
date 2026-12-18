import { describe, it, expect } from 'vitest';
import { unionOutline, insideRing, insideShapes, ringEdgeDistance } from '../src/lib/playArea.js';
import { playShapes } from '../src/lib/hoogkerk.js';
import { project, BBOX } from '../src/lib/coords.js';
import {
  pwShapes, pwTiles, pwAerialNeeded, PW_ROAD, PW_PLAS, PW_STRAND, PW_MARTINI, PW_KIOSK, PW_PLAY_BBOX, PW_REGIONS,
} from '../src/lib/paterswolde.js';
import { aerialTiles } from '../src/lib/aerial.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { tileOf } from '../src/lib/cityTiles.js';

const ring = unionOutline(playShapes(project, BBOX));
const P = (lat, lon) => { const { x, z } = project(lat, lon); return [x, z]; };

describe('Paterswoldseweg-corridor in het speelgebied', () => {
  it('de hele weg, het strand, de plas, de kiosk en het Martini Ziekenhuis liggen erin', () => {
    for (const [x, z] of PW_ROAD) expect(insideRing(ring, x, z)).toBe(true);
    for (const [x, z] of PW_STRAND) expect(insideRing(ring, x, z)).toBe(true);
    for (const [x, z] of PW_PLAS) expect(insideRing(ring, x, z)).toBe(true);
    for (const [x, z] of PW_MARTINI) expect(insideRing(ring, x, z)).toBe(true);
    expect(insideRing(ring, PW_KIOSK.x, PW_KIOSK.z)).toBe(true);
    expect(insideRing(ring, ...P(53.19163, 6.55100))).toBe(true); // Martini Ziekenhuis (OSM-knoop)
    expect(insideRing(ring, ...P(53.1768, 6.5516))).toBe(true); // midden Hoornseplas (Nominatim)
  });
  it('bebouwing aan beide kanten (±60 m) erin, geen hele wijken (±250 m) erbij', () => {
    let side = 0, far = 0, n = 0;
    for (let i = 3; i < PW_ROAD.length - 4; i++) {
      const [ax, az] = PW_ROAD[i], [bx, bz] = PW_ROAD[i + 1];
      const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      for (const s of [-1, 1]) {
        n++;
        if (insideRing(ring, mx + s * 60 * nx, mz + s * 60 * nz)) side++;
        const fx = mx + s * 250 * nx, fz = mz + s * 250 * nz;
        if (insideRing(ring, fx, fz) && !insideShapes(pwShapes().filter((sh) => sh.id !== 'paterswoldseweg'), fx, fz)) far++;
      }
    }
    expect(side).toBe(n);
    expect(far).toBe(0);
  });
  it('sluit aan op de binnenstad: geen gat tussen kern en corridor', () => {
    for (let z = 1000; z <= 1500; z += 10) {
      const [x] = PW_ROAD.reduce((best, p) => (Math.abs(p[1] - z) < Math.abs(best[1] - z) ? p : best));
      expect(insideRing(ring, x, z)).toBe(true);
    }
  });
  it('Corpus den Hoorn-oost, de Piccardthofplas en de Hoornsemeer zelf vallen buiten', () => {
    expect(insideRing(ring, -100, 2900)).toBe(false); // Corpus den Hoorn, 650 m oost
    expect(insideRing(ring, -1700, 3270)).toBe(false); // Piccardthofplas
    expect(insideRing(ring, 0, 4500)).toBe(false); // Hoornsemeer (het grote meer oostelijk)
  });
  it('omtrek volgt de vormen binnen 6 m (gaten in de unie worden dichtgemaakt)', () => {
    const shapes = playShapes(project, BBOX);
    let wrong = 0;
    for (let x = -1800; x < -300; x += 23) for (let z = 1000; z < 5100; z += 31) {
      if (insideShapes(shapes, x, z) && !insideRing(ring, x, z) && Math.abs(ringEdgeDistance(ring, x, z)) > 6) wrong++;
    }
    expect(wrong).toBe(0);
    expect(ring.length).toBeLessThan(1600);
  });
  it('corridor ligt in zuidtegels (s<k>), niet in de westtegels', () => {
    const core = { ...(() => { const sw = project(BBOX.minLat, BBOX.minLon), ne = project(BBOX.maxLat, BBOX.maxLon); return { minX: sw.x, maxX: ne.x, minZ: ne.z, maxZ: sw.z }; })() };
    const ids = new Set(PW_ROAD.filter(([, z]) => z > core.maxZ + 200).map(([x, z]) => tileOf(x, core, z)));
    for (const id of ids) expect(id).toMatch(/^s\d$/);
    expect(tileOf(PW_KIOSK.x, core, PW_KIOSK.z)).toBe('s4');
  });
});

describe('ophalen', () => {
  it('tegels dekken de corridor en blijven onder de OSM-API-grens', () => {
    const tiles = pwTiles();
    for (const t of tiles) {
      expect(t.bbox[2] - t.bbox[0]).toBeLessThanOrEqual(0.0095 + 1e-9);
      expect(t.bbox[3] - t.bbox[1]).toBeLessThanOrEqual(0.0075 + 1e-9);
    }
    expect(new Set(tiles.map((t) => t.name)).size).toBe(tiles.length);
    const inRegion = (x, z) => PW_REGIONS.some((r) => {
      const [x0, z1] = P(r.minLat, r.minLon), [x1, z0] = P(r.maxLat, r.maxLon);
      return x >= x0 && x <= x1 && z >= z0 && z <= z1;
    });
    for (const [x, z] of [...PW_ROAD.filter(([, z]) => z > 1580), ...PW_PLAS]) expect(inRegion(x, z)).toBe(true);
  });
  it('luchtfoto: alleen tegels langs de corridor, wel die met het strand', () => {
    const tiles = aerialTiles(PW_PLAY_BBOX, 4, 12);
    const need = tiles.filter((t) => pwAerialNeeded(t.bbox));
    expect(need.length).toBeGreaterThan(10);
    expect(need.length).toBeLessThan(tiles.length);
    const [kx, kz] = [PW_KIOSK.x, PW_KIOSK.z];
    const hit = need.some((t) => { const [x0, z1] = P(t.bbox[1], t.bbox[0]), [x1, z0] = P(t.bbox[3], t.bbox[2]); return kx >= x0 && kx <= x1 && kz >= z0 && kz <= z1; });
    expect(hit).toBe(true);
  });
  it('plas en strand zijn geldige ringen (strand grenst aan de plas)', () => {
    expect(PW_PLAS.length).toBeGreaterThan(20);
    const nearPlas = PW_STRAND.filter(([x, z]) => pointInPolygon([x, z], PW_PLAS) || PW_PLAS.some(([px, pz]) => Math.hypot(px - x, pz - z) < 15));
    expect(nearPlas.length).toBeGreaterThan(2);
  });
});

describe('Hoornseplas: peil en strandleven', async () => {
  const { isPlasWater, beachLife, spotsIn, edgeDistance, PW_LIGWEIDE, PW_ZWEMZONE, PLAS_DROP } = await import('../src/lib/paterswolde.js');
  it('plaswater herkend, ander water niet', () => {
    expect(isPlasWater(PW_PLAS)).toBe(true);
    expect(isPlasWater([[-1825, 3305], [-1489, 3238], [-1600, 3350]])).toBe(false); // Piccardthofplas
    expect(PLAS_DROP).toBeGreaterThanOrEqual(0.3); // ondergrens vijverpeil (lib/waterLevel.js VIJVER_MIN)
  });
  it('drukte: zomermiddag vol, winter/nacht/regen leeg; bootjes ook in het voorjaar', () => {
    expect(beachLife(7, 15).people).toBeCloseTo(1, 5);
    expect(beachLife(1, 15).people).toBe(0);
    expect(beachLife(7, 23).people).toBe(0);
    expect(beachLife(7, 15, 1).people).toBe(0);
    expect(beachLife(5, 15).people).toBeGreaterThan(0);
    expect(beachLife(4, 12).boats).toBeGreaterThan(0);
    expect(beachLife(12, 12).boats).toBe(0);
  });
  it('plekken liggen in de polygoon en zijn deterministisch', () => {
    const a = spotsIn(PW_STRAND, 3.2, () => true, 11), b = spotsIn(PW_STRAND, 3.2, () => true, 11);
    expect(a.length).toBeGreaterThan(50);
    expect(a).toEqual(b);
    const swim = spotsIn(PW_ZWEMZONE, 4.5, (x, z) => edgeDistance(x, z, PW_PLAS) > 3, 31);
    expect(swim.length).toBeGreaterThan(10);
    for (const s of swim) expect(pointInPolygon([s.x, s.z], PW_PLAS)).toBe(true);
    expect(spotsIn(PW_LIGWEIDE, 5.5, () => true, 12).length).toBeGreaterThan(50);
  });
});

describe('zandstrand', () => {
  it('BGT strand en strandwal → materiaal zand, ander halfverhard (ook los zand) blijft grind', async () => {
    const { materialFor, SURFACE_MATERIALS } = await import('../src/lib/groundSurface.js');
    expect(materialFor('halfverhard', { surf: 'strand en strandwal' })).toBe('zand');
    expect(materialFor('halfverhard', { surf: 'zand' })).toBe('grind');
    expect(materialFor('halfverhard', { surf: 'onverhard' })).toBe('grind');
    expect(SURFACE_MATERIALS.zand.pave).toBe('korrel');
  });
});
