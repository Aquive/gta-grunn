import { describe, it, expect } from 'vitest';
import { tileOf, tileXRange, splitCity, mergeCityTiles, activeTiles, itemPoint, TILE_WIDTH, CORE_MARGIN } from '../src/lib/cityTiles.js';

const core = { minX: -699.1, maxX: 765.6, minZ: -511.5, maxZ: 1061.9 };

describe('tegelselectie', () => {
  it('kern (incl. 150 m strook) → null; daarna stroken van 800 m naar het westen', () => {
    expect(tileOf(0, core)).toBeNull();
    expect(tileOf(core.minX - CORE_MARGIN + 1, core)).toBeNull();
    expect(tileOf(core.minX - CORE_MARGIN - 1, core)).toBe('w0');
    expect(tileOf(-4400, core)).toBe('w4'); // Kerkstraat Hoogkerk
    const r = tileXRange('w4', core);
    expect(r.maxX - r.minX).toBeCloseTo(TILE_WIDTH, 6);
    expect(-4400).toBeGreaterThan(r.minX); expect(-4400).toBeLessThan(r.maxX);
  });
  it('representatief punt per soort item', () => {
    expect(itemPoint({ x: 1, z: 2 })).toEqual([1, 2]);
    expect(itemPoint({ points: [[0, 0], [5, 5], [9, 9]] })).toEqual([5, 5]);
    expect(itemPoint({ footprint: [[0, 0], [2, 0], [2, 2], [0, 2]] })).toEqual([1, 1]);
  });
  it('actieve tegels: alleen nabij, met hysterese', () => {
    const tiles = [{ id: 'w0', bounds: { minX: -1650, maxX: -850, minZ: 0, maxZ: 900 } }, { id: 'w4', bounds: { minX: -4850, maxX: -4050, minZ: -100, maxZ: 700 } }];
    expect([...activeTiles(tiles, 0, 0)]).toEqual([]); // Grote Markt: niets extra
    expect([...activeTiles(tiles, -700, 500)]).toEqual(['w0']);
    expect([...activeTiles(tiles, -4400, 300)]).toEqual(['w4']);
    const prev = new Set(['w0']);
    expect(activeTiles(tiles, -850 + 480, 500, prev).has('w0')).toBe(true); // 480 m: nog actief door hysterese
    expect(activeTiles(tiles, -850 + 480, 500).has('w0')).toBe(false);
  });
});

describe('splitsen en samenvoegen', () => {
  const city = {
    core, bounds: { ...core, minX: -4900 },
    roads: [{ id: 1, points: [[0, 0], [10, 0]] }, { id: 2, points: [[-4400, 300], [-4400, 400], [-4400, 500]] }],
    buildings: [{ id: 'a', footprint: [[0, 0], [1, 0], [1, 1]] }, { id: 'b', footprint: [[-2000, 0], [-1990, 0], [-1990, 10]] }],
    props: [{ kind: 'tree', x: -4300, z: 10 }],
    water: [], green: [], plazas: [], pois: [], bridges: [], markings: [], spawn: { x: 1, z: 2 },
  };
  it('kern houdt de binnenstad, tegels de rest; samenvoegen herstelt alles', () => {
    const { core: c, tiles } = splitCity(city);
    expect(c.roads.map((r) => r.id)).toEqual([1]);
    expect(c.buildings.map((b) => b.id)).toEqual(['a']);
    expect(c.tiles.map((t) => t.id)).toEqual(['w1', 'w4']);
    expect(c.tiles[1].file).toBe('city-w4.json');
    expect(c.spawn).toEqual({ x: 1, z: 2 });
    const docs = [...tiles].map(([id, d]) => JSON.parse(JSON.stringify({ id, ...d })));
    const merged = mergeCityTiles(JSON.parse(JSON.stringify(c)), docs);
    expect(merged.roads.map((r) => r.id).sort()).toEqual([1, 2]);
    expect(merged.buildings.find((b) => b.id === 'b').tile).toBe('w1');
    expect(merged.props[0].tile).toBe('w4');
    expect(merged.roads.find((r) => r.id === 1).tile).toBeUndefined();
  });
});

describe('spawnpool rond de speler (nearPool)', () => {
  it('alleen items binnen de straal; gewichten cumulatief; gecachet per cel', async () => {
    const { createNearPool, boxOfPoints } = await import('../src/lib/nearPool.js');
    const lines = [[[0, 0], [100, 0]], [[-4400, 300], [-4400, 400]], [[-2000, 500], [-1900, 500]]];
    const near = createNearPool([0, 1, 2], (i) => boxOfPoints(lines[i]), { radius: 550, weightOf: (i) => i + 1 });
    const a = near(-4390, 350);
    expect(a.idx).toEqual([1]);
    expect(a.total).toBe(2);
    expect(near(-4391, 351)).toBe(a);
    expect(near(50, 0).idx).toEqual([0]);
  });
  it('verkeer op een net van 5 km: na een stap rijden alle auto’s binnen 450 m van een speler in Hoogkerk', async () => {
    const { createTraffic, mulberry32 } = await import('../src/lib/traffic.js');
    const { buildRoadGraph } = await import('../src/lib/roadGraph.js');
    const roads = [];
    let id = 1;
    for (let z = 0; z <= 400; z += 100) roads.push({ id: id++, kind: 'residential', group: 'road', width: 6, name: `r${z}`, points: Array.from({ length: 51 }, (_, i) => [-4800 + i * 100, z]) });
    for (let x = -4800; x <= 200; x += 100) roads.push({ id: id++, kind: 'residential', group: 'road', width: 6, name: `c${x}`, points: [[x, 0], [x, 100], [x, 200], [x, 300], [x, 400]] });
    const player = { x: -4400, z: 200, heading: 0 };
    const tr = createTraffic(buildRoadGraph(roads), { cars: 30, bikes: 0, rng: mulberry32(7), center: null });
    tr.step(1 / 60, player);
    const cars = tr.agents.filter((a) => a.kind !== 'bus');
    expect(cars.length).toBeGreaterThan(10);
    for (const a of cars) expect(Math.hypot(a.x - player.x, a.z - player.z)).toBeLessThan(450);
  });
});

describe('zuidtegels (Paterswoldseweg)', () => {
  it('ten zuiden van de kern + 150 m: s<k> per 800 m, ook als x ten westen van de kern ligt', async () => {
    const { tileBit, SOUTH_FIRST_BIT } = await import('../src/lib/cityTiles.js');
    expect(tileOf(-600, core, core.maxZ + CORE_MARGIN - 1)).toBeNull();
    expect(tileOf(-600, core, core.maxZ + CORE_MARGIN + 1)).toBe('s0');
    expect(tileOf(-1500, core, 3800)).toBe('s3'); // Paterswoldseweg-zuid, x in de w0-strook
    expect(tileOf(-1500, core, 500)).toBe('w0'); // westtegels ongewijzigd
    expect(tileOf(-1500, core)).toBe('w0'); // zonder z: oude aanroep
    expect(tileBit('w3')).toBe(3);
    expect(tileBit('s2')).toBe(SOUTH_FIRST_BIT + 2);
  });
  it('splitCity zet zuiditems in s-tegels en sorteert w vóór s', () => {
    const city = { core, roads: [{ points: [[-600, 2000], [-600, 2010]] }, { points: [[-1500, 300], [-1500, 310]] }, { points: [[0, 0], [1, 1]] }] };
    const { core: c, tiles } = splitCity(city);
    expect(c.roads).toHaveLength(1);
    expect([...tiles.keys()]).toEqual(['w0', 's0']);
    expect(c.tiles.map((t) => t.id)).toEqual(['w0', 's0']);
  });
});

describe('Herewegtegels (h<k>): ten zuiden van de kern, oostelijk van de Paterswoldseweg', () => {
  it('Hereweg (x ≈ 480, z ≈ 1450) in h0, Paterswoldseweg in s0, kernstrook blijft kern', async () => {
    const { tileBit, HEREWEG_FIRST_BIT } = await import('../src/lib/cityTiles.js');
    expect(tileOf(480, core, 1450)).toBe('h0');
    expect(tileOf(700, core, 2100)).toBe('h1');
    expect(tileOf(-450, core, 1980)).toBe('s0');
    expect(tileOf(350, core, core.maxZ + CORE_MARGIN - 1)).toBeNull(); // spoorviaduct-zuidoprit: kern
    expect(tileBit('h1')).toBe(HEREWEG_FIRST_BIT + 1);
    expect(tileBit('h3')).toBeLessThan(24); // context.js: uActiveBits is een float-uniform (exact tot 2^24)
  });
});
