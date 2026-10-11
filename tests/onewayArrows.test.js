import { describe, it, expect } from 'vitest';
import { onewayArrows, arrowTris, arrowRoad, onewayMapArrows } from '../src/lib/onewayArrows.js';

const road = (o) => ({ group: 'road', kind: 'residential', width: 6, access: 'all', oneway: true, surface: 'asphalt', ...o });

describe('eenrichtingspijlen', () => {
  it('begint kort na het kruispunt, herhaalt en stopt voor het einde', () => {
    const a = road({ points: [[0, 0], [200, 0]] });
    const cross = { group: 'road', kind: 'residential', points: [[0, -20], [0, 0]] }; // kruispunt in het beginpunt
    const arrows = onewayArrows([a, cross]);
    expect(arrows.map((p) => Math.round(p.x))).toEqual([9, 64, 119, 174]);
    expect(arrows.every((p) => p.dx === 1 && p.dz === 0 && p.z === 0)).toBe(true);
  });
  it('wijst in de rijrichting (puntvolgorde) en volgt bochten', () => {
    const [p] = onewayArrows([road({ points: [[50, 0], [0, 0]] })]);
    expect(p.dx).toBe(-1);
    const arrows = onewayArrows([road({ points: [[0, 0], [20, 0], [20, 100]] })]);
    expect(arrows.some((q) => q.dz === 1 && q.x === 20)).toBe(true);
  });
  it('splitst op kruispunten tussenin', () => {
    const arrows = onewayArrows([road({ points: [[0, 0], [60, 0], [120, 0]] }), { group: 'road', kind: 'residential', points: [[60, 0], [60, 40]] }]);
    expect(arrows.map((p) => Math.round(p.x))).toEqual([9, 69]);
  });
  it('korte stukken: één pijl in het midden of geen', () => {
    expect(onewayArrows([road({ points: [[0, 0], [20, 0]] })])).toHaveLength(1);
    expect(onewayArrows([road({ points: [[0, 0], [10, 0]] })])).toHaveLength(0);
  });
  it('geen pijlen op klinkers, woonerf, busbaan, service, tweerichting of fietspad', () => {
    for (const o of [{ surface: 'paving_stones' }, { surface: 'sett' }, { kind: 'living_street' }, { kind: 'busway' }, { kind: 'service' }, { oneway: false }, { group: 'cycleway' }, { access: 'none' }]) {
      expect(arrowRoad(road({ points: [[0, 0], [100, 0]], ...o }))).toBe(false);
    }
    expect(arrowRoad(road({ points: [[0, 0], [100, 0]], surface: undefined }))).toBe(true);
  });
  it('pijl: 3 driehoeken, punt vooruit, binnen 3,4 m lengte', () => {
    const t = arrowTris({ x: 10, z: 5, dx: 0, dz: 1 });
    expect(t).toHaveLength(3);
    const pts = t.flat();
    expect(Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]))).toBeCloseTo(3.4, 5);
    expect(t[2][1]).toEqual([10, 5 + 1.7]);
  });
  it('kaartpijltjes: gelijkmatig verdeeld, ook op klinkers; niet op tweerichting of kort', () => {
    const a = onewayMapArrows([road({ surface: 'paving_stones', points: [[0, 0], [270, 0]] })], 90);
    expect(a.map((p) => p.x)).toEqual([45, 135, 225]);
    expect(onewayMapArrows([road({ oneway: false, points: [[0, 0], [270, 0]] }), road({ points: [[0, 0], [10, 0]] })])).toHaveLength(0);
  });
});
