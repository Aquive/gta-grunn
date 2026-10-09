import { describe, it, expect } from 'vitest';
import { createRoadIndex, nearestRoadName } from '../src/lib/nearestRoad.js';

const roads = [
  { id: 1, group: 'road', name: 'Oude Boteringestraat', points: [[0, 0], [0, -100]] },
  { id: 2, group: 'pedestrian', name: 'Herestraat', points: [[50, 0], [50, 100]] },
  { id: 3, group: 'road', name: null, points: [[200, 0], [300, 0]] },
  { id: 4, group: 'cycleway', name: 'Fietspad', points: [[-500, -500], [-500, -400]] },
];
const idx = createRoadIndex(roads, 50);

describe('nearestRoadName', () => {
  it('vindt de dichtstbijzijnde benoemde weg', () => {
    expect(nearestRoadName(idx, 2, -50)).toBe('Oude Boteringestraat');
    expect(nearestRoadName(idx, 48, 50)).toBe('Herestraat');
  });
  it('negeert wegen zonder naam', () => {
    expect(nearestRoadName(idx, 250, 1)).toBeNull();
  });
  it('geeft null buiten maxDist', () => {
    expect(nearestRoadName(idx, 20, -50, 12)).toBeNull();
    expect(nearestRoadName(idx, 20, -50, 25)).toBe('Oude Boteringestraat');
  });
  it('meet afstand tot het segment, niet tot de eindpunten', () => {
    expect(nearestRoadName(idx, 1, -50)).toBe('Oude Boteringestraat');
    expect(nearestRoadName(idx, 1, -150)).toBeNull();
  });
  it('werkt over celgrenzen', () => {
    expect(nearestRoadName(idx, -499, -450)).toBe('Fietspad');
  });
});

import { nearestRoadSegment } from '../src/lib/nearestRoad.js';

describe('nearestRoadSegment', () => {
  it('geeft segment, dichtstbijzijnd punt en rot (lokale +z langs de weg)', () => {
    const s = nearestRoadSegment(idx, 3, -50);
    expect(s.name).toBe('Oude Boteringestraat');
    expect(s.point[0]).toBeCloseTo(0);
    expect(s.point[1]).toBeCloseTo(-50);
    expect(s.dist).toBeCloseTo(3);
    expect(s.rot).toBeCloseTo(0); // noord-zuid weg: +z langs de weg
  });
  it('oost-west weg geeft rot π/2; null buiten maxDist', () => {
    const i2 = createRoadIndex([{ name: 'X', points: [[0, 0], [100, 0]] }], 50);
    expect(nearestRoadSegment(i2, 50, 4).rot).toBeCloseTo(Math.PI / 2);
    expect(nearestRoadSegment(i2, 50, 40, 12)).toBeNull();
  });
});
