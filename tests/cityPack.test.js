import { describe, it, expect } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { packBuildings, packCity, unpackCity } from '../src/lib/cityPack.js';
import { mergeCityTiles } from '../src/lib/cityTiles.js';

const b = (id, ws, wc, iwc, rc, fp) => ({
  id, footprint: fp, wallStart: ws, wallCount: wc,
  ...(iwc !== undefined ? { innerWallStart: ws + wc, innerWallCount: iwc } : {}),
  roofStart: ws + wc + (iwc ?? 0), roofCount: rc,
});

describe('cityPack', () => {
  const list = [
    b('a', 100, 10, undefined, 5, [[-176.3, 296.6], [-177.6, 297.1], [0, 0], [-0.1, 12.5]]),
    b('b', 115, 20, 6, 4, [[1.5, 2.5], [3, 4]]),
    b('c', 500, 8, undefined, 3, [[10, 10], [11, 11]]), // sprong in buildings.bin
    { id: 'd', footprint: [[1, 1]], height: 4 }, // geen muurdata
  ];

  it('rondreis is verliesvrij en laat sluitende starts weg', () => {
    const doc = packCity({ buildings: list, other: [1] });
    expect(doc.buildingsPacked).toBe(1);
    expect(doc.buildings[0].footprint).toBeUndefined();
    expect(doc.buildings[1].wallStart).toBeUndefined();
    expect(doc.buildings[1].innerWallStart).toBeUndefined();
    expect(doc.buildings[1].roofStart).toBeUndefined();
    expect(doc.buildings[0].wallStart).toBe(100); // eerste van een reeks houdt zijn start
    expect(doc.buildings[2].wallStart).toBe(500); // sprong
    expect(doc.buildings[2].roofStart).toBeUndefined();
    const back = unpackCity(JSON.parse(JSON.stringify(doc)));
    expect(back.buildings).toEqual(list);
    expect(back.buildingsPacked).toBeUndefined();
    expect(back.other).toEqual([1]);
  });

  it('muteert de invoer niet en unpack is idempotent', () => {
    const copy = JSON.parse(JSON.stringify(list));
    const packed = packBuildings(list);
    expect(list).toEqual(copy);
    const doc = { buildings: packed, buildingsPacked: 1 };
    unpackCity(doc); unpackCity(doc);
    expect(doc.buildings).toEqual(list);
  });

  it('onregelmatige starts blijven expliciet; footprint buiten 0,1 m blijft ongewijzigd', () => {
    const odd = [b('x', 0, 4, undefined, 2, [[0.123, 1]]), { ...b('y', 6, 4, undefined, 2, [[1, 1]]), roofStart: 99 }];
    const doc = packCity({ buildings: odd });
    expect(doc.buildings[0].footprint).toEqual([[0.123, 1]]);
    expect(doc.buildings[1].roofStart).toBe(99);
    expect(unpackCity(JSON.parse(JSON.stringify(doc))).buildings).toEqual(odd);
  });

  it('mergeCityTiles pakt kern en tegels uit', () => {
    const core = packCity({ buildings: [list[0]], core: {} });
    const tile = packCity({ id: 'w0', buildings: [list[1]] });
    const city = mergeCityTiles(JSON.parse(JSON.stringify(core)), [JSON.parse(JSON.stringify(tile))]);
    expect(city.buildings[0]).toEqual(list[0]);
    expect(city.buildings[1]).toEqual({ ...list[1], tile: 'w0' });
  });

  it('public/city.json is verpakt en ruim onder het budget', () => {
    const size = statSync(new URL('../public/city.json', import.meta.url)).size;
    expect(size).toBeLessThan(3.7e6); // Noorderplantsoen + Hortusbuurt: ~3,45 MB; + Hereweg-kernstrook en lijn 50: ~3,61 MB
    const doc = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8'));
    expect(doc.buildingsPacked).toBe(1);
    const c = unpackCity(doc);
    expect(c.buildings.every((x) => Array.isArray(x.footprint) && x.footprint.length >= 3)).toBe(true);
  });
});
