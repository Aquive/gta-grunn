import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mergeCityTiles } from '../src/lib/cityTiles.js';
import { decodeGround } from '../src/lib/bgt.js';
import { createSiteIndex } from '../src/lib/abriGround.js';
import { placeAbris } from '../src/lib/abriPlacement.js';
import { validateAbris } from '../src/lib/abriCheck.js';

// Volledige stad (kern + Hoendiep/Hoogkerk-tegels) met BGT-grond: elke halte tegen alle eisen (lib/abriCheck.js).
const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url));
const city = JSON.parse(read('city.json'));
mergeCityTiles(city, city.tiles.map((t) => JSON.parse(read(t.file))));
city.ground = decodeGround(read('ground.bin'));
const stops = city.props.filter((p) => p.kind === 'busstop');

describe('alle bushokjes van de stad', () => {
  const site = createSiteIndex(city);
  const pls = placeAbris(stops, city, site);
  const res = validateAbris(stops, pls, pls.map((p) => p.ref), site);
  it('alle haltes (kern + tegels) worden geplaatst', () => {
    expect(stops.length).toBeGreaterThanOrEqual(50);
    expect(pls.every((p) => Number.isFinite(p.ax) && Number.isFinite(p.az) && Number.isFinite(p.face))).toBe(true);
  });
  it('0 overtredingen per eis (1 plek, 2 evenwijdig, 3 open kant, 4 eigen wegkant, 5 afstand)', () => {
    const lines = Object.values(res.violations).flat().map((e) => `${e.name} (${e.x}, ${e.z}): ${e.why}`);
    expect(lines).toEqual([]);
  });
  it('terugvallen (eis 6) staan hier gelogd; nu geen', () => {
    if (res.fallbacks.length) console.log('abri-terugval:', res.fallbacks);
    expect(res.fallbacks).toEqual([]);
  });
  it('alleen het busstation (Hoofdstation, -26, 1060.8) heeft geen BGT-rijbaan: stoeprand uit de OSM-breedte', () => {
    const noBgt = pls.map((p, i) => (p.bgt ? null : `${stops[i].name} (${stops[i].x}, ${stops[i].z})`)).filter(Boolean);
    expect(noBgt).toEqual(['Hoofdstation (-26, 1060.8)']);
  });
  it('geen abri meer dan 15 m langs de weg verschoven', () => {
    expect(Math.max(...pls.map((p) => Math.abs(p.slide)))).toBeLessThanOrEqual(15);
  });
});
