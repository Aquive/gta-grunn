import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { loadCityFixture } from './helpers/cityFixture.js';
import { planSigns, BAK_MIN, BAK_MAX } from '../src/signPlan.js';
import { signObstacles, reliefOfCity, kitOfCity, modelSegments, nearPois } from '../src/signObstacles.js';
import {
  AWNING_TOP, FLAT_BOTTOM, BLADE_GAP, FRONT_TOL, TOL, signHits, reliefBoxes, reliefSegments, reliefShift, frameObstacles, planeFrame,
} from '../src/lib/signClear.js';
import { createMesh3, box, ledge, profileAt } from '../src/lib/facade3dKit.js';
import { createSegmentIndex, frontAt, MAX_FRONT } from '../src/lib/signFront.js';
import { awningQuads } from '../src/lib/streetRef.js';
import { GENERIC_AWNING } from '../src/buildingDetails.js';
import { HERESTRAAT_AWNING } from '../src/streetstyles.js';
import { parsePlacements } from '../src/lib/panden.js';
import { readGlb } from '../src/lib/glb.js';

// frame: gevel langs +x, naar buiten +z (nx=0,nz=1), u = x, z = z
const FRAME = { ux: 1, uz: 0, nx: 0, nz: 1, uOff: 0, zOff: 0 };
const flat = (o = {}) => ({ cx: 5, cz: 0.15, nx: 0, nz: 1, tx: 1, tz: 0, along: 0, w: 2, y0: 3.7, y1: 4.5, blade: false, ...o });
const obs = (b) => frameObstacles(FRAME, [b]);

describe('bordvrije zone: signHits', () => {
  it('plat bord: lijst die tot het bordvlak reikt snijdt; lijst eronder of ondieper niet', () => {
    const lijst = { u0: 0, u1: 10, y0: 4.0, y1: 4.2, z1: 0.17 };
    expect(signHits(flat(), obs(lijst))).toHaveLength(1);
    expect(signHits(flat({ y0: 4.25, y1: 5 }), obs(lijst))).toHaveLength(0); // boven de lijst
    expect(signHits(flat({ y0: 3.0, y1: 3.95 }), obs(lijst))).toHaveLength(0); // onder de lijst
    expect(signHits(flat(), obs({ ...lijst, z1: 0.12 }))).toHaveLength(0); // ondieper dan het bord
    expect(signHits(flat({ cz: 0.17 + 0.062 }), obs(lijst))).toHaveLength(0); // bord ervoor
    expect(signHits(flat({ cx: 20 }), obs(lijst))).toHaveLength(0); // naast de lijst
  });
  it('plat bord: luifel voor het bord (loopt door tot voorbij het bordvlak) telt', () => {
    expect(signHits(flat({ y0: 2.5, y1: 3.2 }), obs({ u0: 4, u1: 6, y0: 2.9, y1: 3.0, z1: 1.0, z0: 0 }))).toHaveLength(1);
  });
  it('uithangbord: luifel dwars door het bord telt, een bord erboven niet; lijsten < 30 cm raken het niet', () => {
    const blade = (o = {}) => flat({ cz: 0.05, blade: true, w: 1.0, y0: 3.65, y1: 4.55, ...o });
    const luifel = { u0: 4, u1: 6, y0: 3.4, y1: 3.45, z0: 0, z1: 1.2 };
    expect(signHits(blade({ y0: 3.0, y1: 3.9 }), obs(luifel))).toHaveLength(1);
    expect(signHits(blade(), obs(luifel))).toHaveLength(0);
    expect(signHits(blade({ y0: 3.0, y1: 3.9 }), obs({ ...luifel, u0: 8, u1: 9 }))).toHaveLength(0); // naast het bord
    expect(signHits(blade({ y0: 3.0, y1: 3.9 }), obs({ ...luifel, z1: 0.17 }))).toHaveLength(0); // lijst blijft binnen BLADE_GAP
  });
  it('ander gevelvlak (overkant van de straat) telt niet', () => {
    expect(signHits(flat({ cz: 8 }), obs({ u0: 0, u1: 10, y0: 3, y1: 5, z1: 0.3 }))).toHaveLength(0);
    expect(signHits(flat({ nz: -1, nx: 0 }), obs({ u0: 0, u1: 10, y0: 3, y1: 5, z1: 0.3 }))).toHaveLength(0);
  });
});

describe('bordvrije zone: reliëf → muurstukken', () => {
  it('reliefBoxes: alleen uitsteeksels vanaf 10 cm, gededupliceerd', () => {
    const M = createMesh3();
    ledge(M, 0, 4, profileAt('cordon', 3.4, 0.26, 0.17), '#eeeeee');
    box(M, 0, 4, 5, 5.2, 0, 0.05, '#ffffff'); // ondiepe lijst telt niet
    const boxes = reliefBoxes(M);
    expect(boxes.length).toBeGreaterThan(0);
    expect(Math.max(...boxes.map((b) => b.z1))).toBeCloseTo(0.17, 2);
    expect(boxes.every((b) => b.y1 < 4)).toBe(true);
  });
  it('liftSign-semantiek: een lijst die het bordvlak raakt tilt het bord tot FRONT_TOL + TOL ervoor, een ondiepe niet', () => {
    const pl = { dx: 1, dz: 0, nx: 0, nz: 1, d: 0, u0: 0 };
    const idx = (z1) => createSegmentIndex(reliefSegments(pl, [{ u0: 0, u1: 10, y0: 3.8, y1: 4.0, z1 }], reliefShift(0.15)));
    const at = { x: 5, z: 0, nx: 0, nz: 1, half: 1, y0: 3.7, y1: 4.5 };
    expect(frontAt(idx(0.12), at)).toBe(0); // ligt onder het bord
    const lift = frontAt(idx(0.17), at);
    expect(lift).toBeGreaterThan(0);
    expect(0.15 + lift - 0.17).toBeCloseTo(FRONT_TOL + TOL, 6); // bord staat 6,2 cm voor de lijst
    expect(signHits(flat({ cz: 0.15 + lift }), frameObstacles(planeFrame(pl), [{ u0: 0, u1: 10, y0: 3.8, y1: 4.0, z1: 0.17 }]))).toHaveLength(0);
  });
});

describe('luifelhoogte', () => {
  it('geen luifel steekt boven AWNING_TOP uit en geen plat bord begint eronder', () => {
    expect(GENERIC_AWNING.y + GENERIC_AWNING.thick / 2).toBeLessThanOrEqual(AWNING_TOP);
    expect(HERESTRAAT_AWNING.y + HERESTRAAT_AWNING.thick / 2).toBeLessThanOrEqual(AWNING_TOP);
    const edge = { a: [0, 0], u: [1, 0], n: [0, 1], length: 6 };
    for (const l of [{ type: 'luifel', kleur: '#222222' }, { type: 'zonnescherm', kleur: '#aa0000', streep: '#ffffff' }, { kleur: '#aa0000' }]) {
      const top = Math.max(...awningQuads(edge, l).flatMap(({ pos }) => [pos[1], pos[4], pos[7], pos[10]]));
      expect(top).toBeLessThanOrEqual(AWNING_TOP);
    }
    expect(FLAT_BOTTOM).toBeGreaterThan(AWNING_TOP);
  });
});

describe('alle borden van de stad (public/city.json + tegels, buildings.bin, straatreferentie, facade3d)', () => {
  const { city, positions } = loadCityFixture();
  const measure = (text) => text.length * 0.55; // tekstbreedte in em, benaderd (geen canvas in Node)
  const relief = reliefOfCity(city);
  const placements = parsePlacements(JSON.parse(fs.readFileSync('public/models/placements.json', 'utf8')));
  const glbs = new Map();
  for (const p of placements) if (!glbs.has(p.glb)) { const b = fs.readFileSync(`public/models/${p.glb}`); glbs.set(p.glb, readGlb(new Uint8Array(b.buffer, b.byteOffset, b.byteLength))); }
  const extraWalls = modelSegments(placements, glbs, { near: nearPois(city) });
  const kit = kitOfCity(city);
  const obstacles = signObstacles(city, relief, kit);
  const run = (clear) => {
    const { kept, stats } = planSigns(city, positions, { measure, clear, relief, kit, extraWalls });
    const hits = kept.map((c) => ({ c, h: signHits(c, obstacles) })).filter((x) => x.h.length);
    // gebakken model vóór/door het bord: voorste driehoek langs het bord (zelfde meetlat als liftSign, maar zonder tolerantie)
    const idx = createSegmentIndex(extraWalls);
    const model = kept.filter((c) => {
      const dist = (c.cx - c.mx) * c.nx + (c.cz - c.mz) * c.nz;
      const x = c.cx + c.tx * c.along - c.nx * dist, z = c.cz + c.tz * c.along - c.nz * dist;
      return frontAt(idx, { x, z, nx: c.nx, nz: c.nz, half: c.blade ? 0.1 : c.w / 2, y0: c.y0, y1: c.y1 }, -1) > dist - TOL;
    });
    return { kept, stats, hits, model };
  };
  const before = run(false), after = run(true);

  it('de meting ziet het probleem: vóór de fix snijdt een lijst of luifel door tientallen borden', () => {
    console.info(`borden ${before.kept.length}; botsingen vóór: ${before.hits.length} (plat ${before.hits.filter((x) => !x.c.blade).length}, uithangbord ${before.hits.filter((x) => x.c.blade).length}), model ${before.model.length}`);
    // drempel daalt vanzelf naarmate meer panden gebakken zijn (gebakken gevels vervangen procedurele lijsten/luifels)
    expect(before.hits.length).toBeGreaterThan(20);
  });
  it('na de fix staat geen enkele lijst of luifel in of voor een bord', () => {
    console.info(`borden ${after.kept.length}; botsingen ná: ${after.hits.length}, model ${after.model.length}; gelift ${after.stats.lifted} (door reliëf/kit ${after.stats.reliefLifted}), op bordbak ${after.stats.bak}, omhoog ${after.stats.risen}, geblokkeerd ${after.stats.blocked}`);
    expect(after.hits.map((x) => `${x.c.poi.name} (${x.c.cx.toFixed(0)},${x.c.cz.toFixed(0)})`)).toEqual([]);
  });
  it('gebakken panden steken niet door buurborden', () => {
    expect(after.model.map((c) => `${c.poi.name} (${c.cx.toFixed(0)},${c.cz.toFixed(0)})`)).toEqual([]);
  });
  it('de fix laat geen bord verdwijnen en tilt nooit verder dan een bordbak (BAK_MAX)', () => {
    const zonderModel = planSigns(city, positions, { measure, clear: true, relief, kit }); // alleen de lijst-/luifelfix
    expect(zonderModel.stats.blocked).toBeLessThanOrEqual(before.stats.blocked);
    expect(zonderModel.kept.length).toBeGreaterThanOrEqual(before.kept.length);
    // een bord dat geheel achter een gebakken gevel valt (model > MAX_FRONT ervoor) vervalt: hooguit een handvol
    expect(after.stats.blocked - zonderModel.stats.blocked).toBeLessThanOrEqual(3);
    for (const c of after.kept) {
      const lift = (c.cx - c.mx) * c.nx + (c.cz - c.mz) * c.nz - (c.blade ? 0.05 : 0.15);
      expect(lift).toBeLessThanOrEqual(BAK_MAX + 0.02);
      if (lift > BAK_MIN) expect(c.lift).toBeCloseTo(lift, 6); // staat op een bordbak (signs.js)
    }
  });
  it('platte borden beginnen boven de luifels, uithangborden ook', () => {
    for (const c of after.kept) expect(c.y0).toBeGreaterThanOrEqual(FLAT_BOTTOM - 1e-9);
  });
  it('BLADE_GAP klopt met de tekenroutine', () => {
    expect(BLADE_GAP).toBe(0.3);
  });
});
