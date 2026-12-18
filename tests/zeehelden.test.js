import { describe, it, expect } from 'vitest';
import { unionOutline, insideRing, insideShapes, ringEdgeDistance } from '../src/lib/playArea.js';
import { playShapes } from '../src/lib/hoogkerk.js';
import { project, BBOX } from '../src/lib/coords.js';
import { zeeheldenShapes, ZH_HEEMSKERCK, ZH_TASMAN, ZH_KADE, ZH_BLOK } from '../src/lib/zeehelden.js';
import { tileOf } from '../src/lib/cityTiles.js';

const ring = unionOutline(playShapes(project, BBOX));
const core = (() => {
  const sw = project(BBOX.minLat, BBOX.minLon), ne = project(BBOX.maxLat, BBOX.maxLon);
  return { minX: sw.x, maxX: ne.x, minZ: ne.z, maxZ: sw.z };
})();

describe('Hoendiep stadskant: Van Heemskerckstraat en de kade naar het station', () => {
  it('de hele Van Heemskerckstraat en de route Abel Tasmanplein → Abel Tasmanstraat liggen erin', () => {
    for (const [x, z] of ZH_HEEMSKERCK) expect(insideRing(ring, x, z)).toBe(true);
    for (const [x, z] of ZH_TASMAN) expect(insideRing(ring, x, z)).toBe(true);
  });
  it('bebouwing aan beide kanten van de Van Heemskerckstraat (±35 m) erin', () => {
    for (let i = 0; i + 1 < ZH_HEEMSKERCK.length; i++) {
      const [ax, az] = ZH_HEEMSKERCK[i], [bx, bz] = ZH_HEEMSKERCK[i + 1];
      const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      expect(insideRing(ring, mx + nx * 35, mz + nz * 35)).toBe(true);
      expect(insideRing(ring, mx - nx * 35, mz - nz * 35)).toBe(true);
    }
  });
  it('kade richting het station: zuidelijke Eendrachtskade, Paterswoldseweg-noord en Eelderstraat erin', () => {
    expect(insideRing(ring, -850, 601)).toBe(true); // Eendrachtskade-zuid
    expect(insideRing(ring, -720, 711)).toBe(true); // Paterswoldseweg-noord (x < kern)
    expect(insideRing(ring, -729, 799)).toBe(true);
    expect(insideRing(ring, -712, 721)).toBe(true); // Eelderstraat
    expect(insideRing(ring, -821, 678)).toBe(true); // Witte de Withstraat
    expect(insideRing(ring, -320, 800)).toBe(true); // Emmasingel bij het station (kern)
    const P = (lat, lon) => { const { x, z } = project(lat, lon); return [x, z]; };
    expect(insideRing(ring, ...P(53.2108, 6.5645))).toBe(true); // Hoofdstation
  });
  it('geen hele wijk: Piet Heinstraat, Van Brakelvijver en de Admiraal de Ruyterlaan-zuid blijven buiten', () => {
    expect(insideRing(ring, -930, 976)).toBe(false); // Piet Heinstraat
    expect(insideRing(ring, -1050, 800)).toBe(false); // Van Brakelvijver
    expect(insideRing(ring, -1200, 935)).toBe(false); // Admiraal de Ruyterlaan bij het spoor
  });
  it('geen reep buiten het speelgebied tussen het Hoendiep en de Van Heemskerckstraat', () => {
    for (let x = -1550; x <= -1000; x += 25) {
      // tussen de canal-as en de straat (lineair geïnterpoleerd over ZH_BLOK) ligt alles binnen
      for (let z = 560; z <= 800; z += 20) {
        if (insideShapes([{ type: 'poly', points: ZH_BLOK, r: 0 }], x, z)) expect(insideRing(ring, x, z)).toBe(true);
      }
    }
  });
  it('omtrek volgt de vormen (afwijking ≤ 6 m van de rand)', () => {
    const shapes = zeeheldenShapes();
    let wrong = 0;
    for (let x = -1650; x < -680; x += 13) for (let z = 480; z < 920; z += 11) {
      if (insideShapes(shapes, x, z) && !insideRing(ring, x, z) && Math.abs(ringEdgeDistance(ring, x, z)) > 6) wrong++;
    }
    expect(wrong).toBe(0);
  });
  it('kade-polygoon sluit aan op de binnenstad-rechthoek (geen inham bij x = core.minX)', () => {
    const east = Math.max(...ZH_KADE.map(([x]) => x));
    expect(east).toBeGreaterThan(core.minX);
    for (let z = 610; z <= 890; z += 20) expect(insideRing(ring, core.minX - 5, z)).toBe(true);
  });
  it('tegels: de straat valt in w0, de kadestrook bij de kern in de kerntegel', () => {
    expect(tileOf(-1200, core, 720)).toBe('w0');
    expect(tileOf(-720, core, 720)).toBe(null);
  });
});
