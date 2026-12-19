import { describe, it, expect } from 'vitest';
import { createPrismIndex, prismHit, rayClear, clipDistance, smoothDistance, wallClearance, createCamClip, cameraEntries, camClipEnabled, ringBase } from '../src/lib/camClip.js';

const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

describe('camClip: stralen tegen gebouwprisma\'s', () => {
  // muur achter de speler: pand van z = 4 tot 14, 12 m hoog
  const wall = createPrismIndex([{ ring: box(-10, 4, 10, 14), base: 0, top: 12 }]);

  it('korte afstand bij een muur achter de speler', () => {
    const o = { x: 0, y: 1.55, z: 0 }, p = { x: 0, y: 2.65, z: 5.5 };
    const t = rayClear(wall, o.x, o.y, o.z, p.x, p.y, p.z);
    expect(t).toBeCloseTo(4 / 5.5, 3);
    const r = clipDistance(wall, o, p, { margin: 0.4 });
    expect(r.hit).toBe(true);
    // raakpunt op 4 m horizontaal → langs de straal 4/5.5 van de lengte, minus de marge
    expect(r.dist).toBeCloseTo((4 / 5.5) * r.len - 0.4, 2);
    expect(r.dist).toBeLessThan(r.len);
  });

  it('vrij zicht: volle afstand', () => {
    const o = { x: 0, y: 1.55, z: 0 }, p = { x: 0, y: 2.65, z: -5.5 };
    const r = clipDistance(wall, o, p);
    expect(r.hit).toBe(false);
    expect(r.dist).toBeCloseTo(r.len, 6);
  });

  it('hoek: een straal langs de hoek raakt via de zijstraal (dikte), een ruim vrije niet', () => {
    // pand rechts achter; camera schuin achter langs de hoek op (10, z=4)
    const corner = createPrismIndex([{ ring: box(10.2, 4, 30, 30), base: 0, top: 10 }]);
    const o = { x: 6, y: 1.55, z: 0 }, p = { x: 8, y: 2.65, z: 8 };
    expect(clipDistance(corner, o, p, { radius: 0.35 }).hit).toBe(false); // ruim links van de hoek
    // rakelings langs de hoek (camera net vóór de zijgevel): middenstraal mist, de dikte raakt
    const q = { x: 14, y: 2.65, z: 3.8 };
    expect(rayClear(corner, o.x, o.y, o.z, q.x, q.y, q.z)).toBe(1);
    expect(clipDistance(corner, o, q, { radius: 0.35 }).hit).toBe(true);
  });

  it('camera boven een laag pand: geen inkorting; lager dan de dakrand wel', () => {
    const low = createPrismIndex([{ ring: box(-5, 3, 5, 8), base: 0, top: 2.2 }]);
    const o = { x: 0, y: 1.75, z: 0 };
    // bij z = 3 is de straal al hoger dan 2,2 m
    expect(clipDistance(low, o, { x: 0, y: 4.1, z: 10 }).hit).toBe(false);
    // te laag: raakt de gevel
    expect(clipDistance(low, o, { x: 0, y: 2.0, z: 10 }).hit).toBe(true);
  });

  it('van boven het dak naar beneden: raakt het dak', () => {
    const it = { ring: box(-5, 2, 5, 12), base: 0, top: 6 };
    // speler op 10 m (toren), camera 4 m lager achter boven het dak
    const t = prismHit(it, 0, 10, 0, 0, 2, 10);
    expect(t).toBeGreaterThan(0);
    expect(t).toBeLessThan(1);
    expect(t).toBeCloseTo(0.5, 6); // y = 6 bij t = 0,5 (z = 5, binnen het dak)
  });

  it('speler binnen een pand (Forum): dat pand telt niet, buren wel', () => {
    const idx = createPrismIndex([{ ring: box(-20, -20, 20, 20), base: 0, top: 30 }]);
    expect(rayClear(idx, 0, 1.5, 0, 0, 2.6, 5.5)).toBe(1);
  });

  it('wallClearance: afstand tot de dichtstbijzijnde gevel, lage panden onder de camera tellen niet', () => {
    const idx = createPrismIndex([{ ring: box(1, -10, 5, 10), base: 0, top: 10 }, { ring: box(-5, -10, -0.5, 10), base: 0, top: 1 }]);
    expect(wallClearance(idx, 0, 3, 0, 1.5)).toBeCloseTo(1, 6);
  });

  it('lazy grondhoogte via baseOf en height', () => {
    const idx = createPrismIndex([{ ring: box(-1, 4, 1, 6), height: 5 }], { baseOf: () => 3 });
    // straal op 7,5 m hoog gaat over het pand (top 8) heen? nee, 7,5 < 8: raakt
    expect(rayClear(idx, 0, 7.5, 0, 0, 7.5, 10)).toBeLessThan(1);
    expect(rayClear(idx, 0, 8.5, 0, 0, 8.5, 10)).toBe(1);
  });

  it('ringBase: hoogste van een paar hoekpunten', () => {
    expect(ringBase(box(0, 0, 10, 10), (x) => x / 10)).toBe(1);
  });
});

describe('camClip: vloeiend gedrag', () => {
  it('inzoomen direct, uitzoomen pas na de wachttijd en geleidelijk', () => {
    const s = { cur: -1, hold: 0 };
    expect(smoothDistance(s, 6, 6, 1 / 60)).toBe(6);
    expect(smoothDistance(s, 2, 6, 1 / 60)).toBe(2); // muur: meteen
    expect(smoothDistance(s, 6, 6, 0.1)).toBe(2); // vrij, maar nog wachten
    let d = 2;
    for (let i = 0; i < 30; i++) d = smoothDistance(s, 6, 6, 1 / 60);
    expect(d).toBeGreaterThan(2);
    expect(d).toBeLessThan(6);
    for (let i = 0; i < 600; i++) d = smoothDistance(s, 6, 6, 1 / 60);
    expect(d).toBeCloseTo(6, 2);
  });
});

describe('camClip: createCamClip', () => {
  const cam = () => ({
    near: 1, position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
    looked: null, lookAt(x, y, z) { this.looked = [x, y, z]; }, updateProjectionMatrix() {},
  });

  it('schuift de camera vóór de muur, zet near lager, en geeft de ongeklemde positie terug', () => {
    const idx = createPrismIndex([{ ring: box(-10, 4, 10, 14), base: 0, top: 12 }]);
    const cc = createCamClip(() => idx);
    const c = cam();
    c.position.set(0, 2.65, 5.5);
    const moved = cc.apply(c, { x: 0, y: 1.55, z: 0 }, { x: 0, y: 1.55, z: -0.5 }, 1 / 60);
    expect(moved).toBe(true);
    expect(c.position.z).toBeLessThan(4 - 0.2);
    expect(c.position.z).toBeGreaterThan(2.5);
    expect(c.looked).toEqual([0, 1.55, -0.5]);
    expect(c.near).toBeLessThan(1);
    cc.restore(c);
    expect(c.position.z).toBe(5.5);
    cc.idle(c);
    expect(c.near).toBe(1);
  });

  it('vrij zicht: niets verplaatst, near blijft', () => {
    const cc = createCamClip(() => createPrismIndex([]));
    const c = cam();
    c.position.set(0, 2.65, 5.5);
    expect(cc.apply(c, { x: 0, y: 1.55, z: 0 }, null, 1 / 60)).toBe(false);
    expect(c.position.z).toBe(5.5);
    expect(c.near).toBe(1);
  });
});

describe('camClip: invoer', () => {
  it('cameraEntries: gebouwen met hoogte, botsvlakken zonder band/open', () => {
    const banded = box(0, 0, 1, 1); banded.maxY = 2;
    const e = cameraEntries([{ footprint: box(0, 0, 5, 5), height: 9 }, { footprint: box(0, 0, 1, 1), height: 0 }], [box(0, 0, 2, 2), banded]);
    expect(e.length).toBe(2);
    expect(e[0].height).toBeCloseTo(9.6);
    expect(e[1].height).toBe(1.5);
  });
  it('?camclip=0 zet het uit', () => {
    expect(camClipEnabled('?camclip=0')).toBe(false);
    expect(camClipEnabled('?x=1')).toBe(true);
  });
});
