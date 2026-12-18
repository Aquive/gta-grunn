import { describe, it, expect } from 'vitest';
import { createInteractables, pickTarget, chooseContext, angleTo } from '../src/lib/interactables.js';
import { createViewState, framingPose, zoomAfterWheel, ZOOM_MIN, ZOOM_MAX, VIEW_BLEND_S, BASE_FOV, SPEED_FOV, drivingFov } from '../src/lib/viewMode.js';
import { facadeAnchors, createFootprintIndex } from '../src/lib/facadeAnchors.js';
import { abriItems, facadeItems, abriWorld } from '../src/lib/interactSources.js';

const N = 0, E = Math.PI / 2, S = Math.PI; // heading: 0 = noord (-z), π/2 = oost (+x)

describe('registry', () => {
  it('voegt toe, vervangt op id en verwijdert', () => {
    const r = createInteractables();
    expect(r.add({ id: 'a', x: 1, z: 1, label: 'A' })).toBe(true);
    expect(r.add({ id: 'a', x: 50, z: 50, label: 'A2' })).toBe(true);
    expect(r.size).toBe(1);
    expect(r.near(1, 1, 3)).toHaveLength(0);
    expect(r.near(50, 50, 3)[0].label).toBe('A2');
    expect(r.remove('a')).toBe(true);
    expect(r.size).toBe(0);
    expect(r.add({ id: 'x', x: NaN, z: 0 })).toBe(false);
  });
  it('near vindt ook over celgrenzen en negatieve coördinaten', () => {
    const r = createInteractables({ cell: 8 });
    r.add({ id: 'p', x: -0.5, z: 7.9 });
    r.add({ id: 'q', x: 0.5, z: 8.1 });
    expect(r.near(0, 8, 2).map((i) => i.id).sort()).toEqual(['p', 'q']);
    expect(r.near(0, 8, 0.2)).toHaveLength(0);
  });
});

describe('pickTarget', () => {
  const reg = () => { const r = createInteractables(); r.add({ id: 'k', x: 0, z: -2, label: 'Kerk' }); return r; };
  it('kijkrichting telt', () => {
    expect(pickTarget(reg(), 0, 0, N)?.id).toBe('k');
    expect(pickTarget(reg(), 0, 0, S)).toBeNull();
    expect(pickTarget(reg(), 0, 0, E)).toBeNull();
  });
  it('bereik', () => {
    expect(pickTarget(reg(), 0, 2, N)).toBeNull(); // 4 m
    expect(pickTarget(reg(), 0, 1, N)?.id).toBe('k');
  });
  it('normaal: alleen aan de voorkant', () => {
    const r = createInteractables();
    r.add({ id: 'p', x: 0, z: -2, nx: 0, nz: 1 }); // kijkt naar +z (zuid)
    expect(pickTarget(r, 0, 0, N)?.id).toBe('p');
    const r2 = createInteractables();
    r2.add({ id: 'p', x: 0, z: -2, nx: 0, nz: -1 }); // speler staat erachter
    expect(pickTarget(r2, 0, 0, N)).toBeNull();
  });
  it('kiest de beste: dichtbij en recht voor', () => {
    const r = createInteractables();
    r.add({ id: 'ver', x: 0, z: -2.8 });
    r.add({ id: 'zij', x: 2, z: -0.8 });
    r.add({ id: 'dicht', x: 0.1, z: -1 });
    expect(pickTarget(r, 0, 0, N).id).toBe('dicht');
    r.remove('dicht');
    expect(pickTarget(r, 0, 0, N).id).toBe('ver');
  });
  it('eigen range per item', () => {
    const r = createInteractables();
    r.add({ id: 'gevel', x: 0, z: -3.8, range: 4 });
    expect(pickTarget(r, 0, 0, N)?.id).toBe('gevel');
  });
  it('angleTo', () => {
    expect(angleTo(0, 0, N, 0, -5)).toBeCloseTo(0);
    expect(angleTo(0, 0, N, 5, 0)).toBeCloseTo(Math.PI / 2);
    expect(angleTo(0, 0, N, 0, 5)).toBeCloseTo(Math.PI);
  });
});

describe('chooseContext: auto vs. bekijken', () => {
  const target = { label: 'Martinikerk', verb: 'Bekijk' };
  it('auto binnen bereik wint: instappen', () => {
    expect(chooseContext({ onFoot: true, carInRange: true, target }).action).toBe('enter');
    expect(chooseContext({ onFoot: true, carInRange: true, target }).prompt).toBe('Stap in');
  });
  it('alleen auto: instappen zonder prompt (bestaand gedrag)', () => {
    const c = chooseContext({ onFoot: true, carInRange: true, target: null });
    expect(c.action).toBe('enter');
    expect(c.prompt).toBeNull();
  });
  it('geen auto: bekijken met prompt', () => {
    const c = chooseContext({ onFoot: true, carInRange: false, target });
    expect(c.action).toBe('view');
    expect(c.prompt).toBe('Bekijk — Martinikerk');
    expect(c.target).toBe(target);
  });
  it('werkwoord van het item', () => {
    expect(chooseContext({ onFoot: true, carInRange: false, target: { label: 'Abri Zuiderdiep', verb: 'Bekijk poster' } }).prompt).toBe('Bekijk poster — Abri Zuiderdiep');
  });
  it('in de auto of tijdens in/uitstappen niets', () => {
    expect(chooseContext({ onFoot: false, carInRange: false, target }).action).toBe('none');
    expect(chooseContext({ onFoot: true, carInRange: false, target, busy: true }).action).toBe('none');
    expect(chooseContext({ onFoot: true, carInRange: false, target: null }).action).toBe('none');
  });
});

describe('viewMode', () => {
  it('rijbeeldhoek: normaal bij stilstand, breder met snelheid (ook achteruit), begrensd', () => {
    expect(drivingFov(0)).toBe(BASE_FOV);
    expect(drivingFov(14)).toBeCloseTo(BASE_FOV + SPEED_FOV / 4);
    expect(drivingFov(-8)).toBe(drivingFov(8));
    expect(drivingFov(40)).toBe(BASE_FOV + SPEED_FOV);
  });
  it('framing recht voor het object langs de normaal, zoom binnen grenzen', () => {
    const item = { x: 10, y: 1, z: 20, nx: 0, nz: 1, framing: { dist: 2, height: 1.5, lookY: 1, fov: 50 } };
    const p = framingPose(item, 1);
    expect(p.pos).toEqual([10, 2.5, 22]);
    expect(p.look).toEqual([10, 2, 20]);
    expect(p.fov).toBe(50);
    expect(framingPose(item, 100).pos[2]).toBeCloseTo(20 + 2 * ZOOM_MAX);
    expect(framingPose(item, 0.01).pos[2]).toBeCloseTo(20 + 2 * ZOOM_MIN);
  });
  it('zonder normaal: vanaf de speler', () => {
    const p = framingPose({ x: 0, z: 0, framing: { dist: 4 } }, 1, { x: 3, z: 0 });
    expect(p.pos[0]).toBeCloseTo(4);
  });
  it('wiel: uitzoomen vergroot, begrensd', () => {
    expect(zoomAfterWheel(1, 100)).toBeGreaterThan(1);
    expect(zoomAfterWheel(1, -100)).toBeLessThan(1);
    expect(zoomAfterWheel(ZOOM_MAX, 400)).toBe(ZOOM_MAX);
  });
  it('overgang ~0,6 s in en uit', () => {
    const v = createViewState();
    expect(v.engaged).toBe(false);
    v.enter({ id: 'a' });
    expect(v.active).toBe(true);
    expect(v.update(VIEW_BLEND_S / 2)).toBeCloseTo(0.5);
    expect(v.update(1)).toBe(1);
    v.exit();
    expect(v.active).toBe(false);
    expect(v.engaged).toBe(true);
    expect(v.update(VIEW_BLEND_S / 2)).toBeCloseTo(0.5);
    expect(v.update(1)).toBe(0);
    expect(v.engaged).toBe(false);
  });
});

describe('facadeAnchors', () => {
  const sq = (x, z, s) => ({ id: `${x},${z}`, height: 8, footprint: [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]] });
  it('ankers buiten de gevel met uitwaartse normaal, ongeacht windingsrichting', () => {
    for (const fp of [sq(0, 0, 10).footprint, sq(0, 0, 10).footprint.slice().reverse()]) {
      const b = { id: 'b', footprint: fp };
      const a = facadeAnchors(b, createFootprintIndex([b]));
      expect(a.length).toBeGreaterThanOrEqual(12);
      for (const p of a) {
        const outside = p.x < 0 || p.x > 10 || p.z < 0 || p.z > 10;
        expect(outside).toBe(true);
        expect(Math.hypot(p.nx, p.nz)).toBeCloseTo(1);
      }
    }
  });
  it('gemeenschappelijke muur vervalt', () => {
    const a = sq(0, 0, 10), b = sq(10, 0, 10);
    const idx = createFootprintIndex([a, b]);
    const anchors = facadeAnchors(a, idx);
    expect(anchors.some((p) => p.x > 10)).toBe(false);
    expect(anchors.some((p) => p.x < 0)).toBe(true);
  });
});

describe('bronnen', () => {
  it('abriWorld: normaal wijst waar lokaal +z heen draait', () => {
    expect(abriWorld(0, 0, 0, 0, 1)).toMatchObject({ x: 0, z: 1, nx: 0, nz: 1 });
    const w = abriWorld(0, 0, Math.PI / 2, 0, 1);
    expect(w.x).toBeCloseTo(1); expect(w.z).toBeCloseTo(0); expect(w.nx).toBeCloseTo(1);
  });
  it('abri: 3 items per halte, poster aan weg- en achterkant tegengesteld', () => {
    const items = abriItems([{ name: 'Zuiderdiep' }], [{ ax: 5, az: 5, face: 0 }], () => 0.2);
    expect(items).toHaveLength(3);
    const [v, a, i] = items;
    expect(v.nz).toBe(1); expect(a.nz).toBe(-1);
    expect(v.label).toBe('Abri Zuiderdiep');
    expect(v.info().titel).toContain('Zuiderdiep');
    expect(i.info().bron).toMatch(/GTFS/);
    expect(v.y).toBe(0.2);
  });
  it('gevels: alleen panden met info', () => {
    const b1 = { id: 'k', height: 30, footprint: [[0, 0], [20, 0], [20, 20], [0, 20], [0, 0]] };
    const b2 = { id: 'x', height: 6, footprint: [[100, 0], [110, 0], [110, 10], [100, 10], [100, 0]] };
    const api = { infoForBuilding: (b) => (b.id === 'k' ? { titel: 'Martinikerk', bron: 'Wikidata' } : null) };
    const items = facadeItems([b1, b2], api, () => 0);
    expect(items.length).toBeGreaterThan(8);
    expect(items.every((i) => i.label === 'Martinikerk' && i.id.startsWith('gevel:k:'))).toBe(true);
    expect(items[0].info().bron).toBe('Wikidata');
    const reg = createInteractables(); reg.addMany(items);
    expect(reg.pick(10, -2, S)?.label).toBe('Martinikerk'); // staat ten noorden, kijkt zuid? nee: noord is -z
  });
});
