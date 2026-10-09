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
