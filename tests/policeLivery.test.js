import { describe, it, expect } from 'vitest';
import { POLICE_KINDS, ATLAS, RECTS, policeVariant, atlasUV, faceClass, livUV, lampLayout, flashState, BAR_WIDTH } from '../src/lib/policeLivery.js';
import { createPoliceBodyGeometry, policeLampMatrices, drawPoliceAtlas } from '../src/police-mesh.js';
import { carProfile } from '../src/car-mesh.js';

describe('politie: wagenpark', () => {
  it('carrosserie en lichtbalk zijn deterministisch en geldig', () => {
    for (let id = 0; id < 20; id++) {
      const a = policeVariant(id), b = policeVariant(id);
      expect(a).toEqual(b);
      expect(POLICE_KINDS).toContain(a.kind);
      expect(BAR_WIDTH[a.bar]).toBeGreaterThan(0);
    }
  });
  it('de drie eenheden zijn niet allemaal dezelfde auto en alle carrosserieën komen voor', () => {
    const three = new Set([0, 1, 2].map((i) => { const v = policeVariant(i); return `${v.kind}/${v.bar}`; }));
    expect(three.size).toBeGreaterThan(1);
    const kinds = new Set(Array.from({ length: 200 }, (_, i) => policeVariant(i).kind));
    expect(kinds.size).toBe(POLICE_KINDS.length);
  });
});

describe('politie: atlas en UV', () => {
  it('UV blijft binnen de eigen tegel en rechthoek', () => {
    POLICE_KINDS.forEach((kind, ki) => {
      const p = carProfile(kind);
      for (const cls of ['side', 'rear', 'hood', 'plain']) for (const x of [-0.9, 0.9]) for (const z of [-2.4, 0, 2.4]) {
        const [u, v] = livUV(ki, cls, x, 0.5, z, p, kind);
        expect(u).toBeGreaterThanOrEqual(0); expect(u).toBeLessThanOrEqual(1);
        const py = (1 - v) * ATLAS.h;
        expect(py).toBeGreaterThanOrEqual(ki * ATLAS.tileH); expect(py).toBeLessThanOrEqual((ki + 1) * ATLAS.tileH);
      }
    });
  });
  it('rechts- en linkerflank gebruiken verschillende tegels (tekst nooit gespiegeld)', () => {
    const p = carProfile('wagon');
    const r = livUV(0, 'side', 0.9, 0.5, 0, p, 'wagon'), l = livUV(0, 'side', -0.9, 0.5, 0, p, 'wagon');
    expect(r[1]).not.toBeCloseTo(l[1], 2);
    // voorkant: rechts staat de voorkant aan de rechterkant van de tegel, links aan de linkerkant
    expect(livUV(0, 'side', 0.9, 0.5, -2.3, p, 'wagon')[0]).toBeGreaterThan(livUV(0, 'side', 0.9, 0.5, 2.3, p, 'wagon')[0]);
    expect(livUV(0, 'side', -0.9, 0.5, -2.3, p, 'wagon')[0]).toBeLessThan(livUV(0, 'side', -0.9, 0.5, 2.3, p, 'wagon')[0]);
  });
  it('vlakklassen', () => {
    const p = carProfile('wagon');
    expect(faceClass([1, 0, 0], { y: 0.6, z: 0 }, p)).toBe('side');
    expect(faceClass([0, 0, 1], { y: 0.6, z: 2 }, p)).toBe('rear');
    expect(faceClass([0, 1, 0], { y: 0.9, z: -p.L / 2 + 0.5 }, p)).toBe('hood');
    expect(faceClass([0, 1, 0], { y: 1.5, z: 0 }, p)).toBe('plain');
  });
});

describe('politie: geometrie en lampen', () => {
  it.each(POLICE_KINDS)('%s: geometrie met uv + kleur, lengte volgt het profiel, laag aantal driehoeken', (kind) => {
    const g = createPoliceBodyGeometry(kind, 'full');
    for (const a of ['position', 'normal', 'uv', 'color']) expect(g.attributes[a]).toBeTruthy();
    const b = g.boundingBox, p = carProfile(kind);
    expect(b.max.z - b.min.z).toBeCloseTo(p.L, 0);
    expect(g.attributes.position.count / 3).toBeLessThan(9000);
  });
  it('lichtbalk volgt het type en staat op het dak; links en rechts wisselen', () => {
    const p = carProfile('wagon');
    const full = lampLayout(p, 'full').find((l) => l.part === 'roof'), slim = lampLayout(p, 'slim').find((l) => l.part === 'roof');
    expect(full.size[0]).toBeGreaterThan(slim.size[0]);
    expect(full.pos[1]).toBeGreaterThan(p.H);
    const sides = policeLampMatrices('mpv', 'slim').map((l) => l.side);
    expect(sides.filter((s) => s === 'L').length).toBe(sides.filter((s) => s === 'R').length);
    const states = Array.from({ length: 20 }, (_, i) => flashState(i * 50));
    expect(states.some(([l]) => l)).toBe(true); expect(states.some(([, r]) => r)).toBe(true);
    expect(states.every(([l, r]) => !(l && r))).toBe(true);
  });
  it('atlas tekent POLITIE en blokken op alle tegels', () => {
    const calls = [];
    const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => { t[k] = v; return true; } });
    drawPoliceAtlas(ctx);
    expect(calls.filter(([k, t]) => k === 'fillText' && t === 'POLITIE').length).toBe(POLICE_KINDS.length * 4);
    expect(calls.filter(([k]) => k === 'fillRect').length).toBeGreaterThan(100);
    expect(atlasUV(2, RECTS.plain, 0.5, 0.5)[1]).toBeGreaterThan(0);
  });
});

import { POLICE_DIMS, glowLayout } from '../src/lib/policeLivery.js';
import { createPolice } from '../src/lib/police.js';
describe('politie: botsmaat en lichten', () => {
  it('bestelbus is langer dan de stationwagon', () => { expect(POLICE_DIMS.transporter.length).toBeGreaterThan(POLICE_DIMS.wagon.length); });
  it('glowLayout: 2 koplampen en 2 achterlichten', () => {
    const g = glowLayout({ W: 1.8, L: 4.7, nose: 0.7, belt: 0.96, rearBase: 0.08 });
    expect(g.filter((l) => l.tail).length).toBe(2); expect(g.filter((l) => !l.tail).length).toBe(2);
  });
  it('elke eenheid heeft botsmaat uit haar carrosserie', () => {
    const sim = createPolice({ nodes: [], edges: [], out: [] }, {});
    for (const c of sim.cops) { expect(c.len).toBeGreaterThan(4); expect(c.wid).toBeGreaterThan(1.8); }
  });
});
