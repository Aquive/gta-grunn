import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { rand, gableKind, stepCount, chimneyCount, wantsDormer, doorColor, streetEdge, buildFacadeDetails, DOOR_COLORS } from '../src/facades.js';
import { createRoadIndex } from '../src/lib/nearestRoad.js';
import { BUILDINGS_FORMAT } from '../src/lib/bag.js';

describe('deterministische keuzes per id', () => {
  it('rand is stabiel, in [0, 1) en verschilt per salt', () => {
    expect(rand('0014100010903956', 'a')).toBe(rand('0014100010903956', 'a'));
    expect(rand('x', 'a')).not.toBe(rand('x', 'b'));
    for (let i = 0; i < 200; i++) { const r = rand(String(i)); expect(r).toBeGreaterThanOrEqual(0); expect(r).toBeLessThan(1); }
  });
  it('geveltop: < 1700 trap, 1700–1800 ~40 % klok, later/onbekend geen', () => {
    expect(gableKind({ id: '1', bouwjaar: 1650 })).toBe('trap');
    expect(gableKind({ id: '1', bouwjaar: 1850 })).toBeNull();
    expect(gableKind({ id: '1', bouwjaar: null })).toBeNull();
    let klok = 0;
    for (let i = 0; i < 1000; i++) { const k = gableKind({ id: `p${i}`, bouwjaar: 1750 }); if (k) { expect(k).toBe('klok'); klok++; } }
    expect(klok / 1000).toBeGreaterThan(0.33);
    expect(klok / 1000).toBeLessThan(0.47);
  });
  it('trapgevel 3–5 treden', () => {
    const seen = new Set();
    for (let i = 0; i < 100; i++) seen.add(stepCount(`t${i}`));
    expect([...seen].sort()).toEqual([3, 4, 5]);
  });
  it('1 schoorsteen per 8 m nok, minstens 1', () => {
    expect(chimneyCount(0)).toBe(1);
    expect(chimneyCount(8)).toBe(1);
    expect(chimneyCount(16)).toBe(2);
    expect(chimneyCount(24)).toBe(3);
  });
  it('dakkapel alleen bij slanted 40–200 m², ~50 %', () => {
    expect(wantsDormer({ id: 'a', dakType: 'horizontal' }, 100)).toBe(false);
    for (let i = 0; i < 50; i++) expect(wantsDormer({ id: `a${i}`, dakType: 'slanted' }, 300)).toBe(false);
    let n = 0;
    for (let i = 0; i < 1000; i++) if (wantsDormer({ id: `d${i}`, dakType: 'slanted' }, 100)) n++;
    expect(n / 1000).toBeGreaterThan(0.43);
    expect(n / 1000).toBeLessThan(0.57);
  });
  it('deurkleur uit het palet', () => {
    expect(DOOR_COLORS).toContain(doorColor('abc'));
    expect(doorColor('abc')).toBe(doorColor('abc'));
  });
});

// Pand 6 × 10 m (x 0..6, z 0..10), weg langs z = -6 (noordkant)
const fp = [[0, 0], [6, 0], [6, 10], [0, 10], [0, 0]];
const roads = [{ name: 'Hoge der A', points: [[-50, -6], [50, -6]] }];

describe('streetEdge', () => {
  it('kiest de zijde naar de weg met naar buiten gerichte normaal', () => {
    const e = streetEdge(fp, createRoadIndex(roads));
    expect(e.length).toBeCloseTo(6);
    expect(e.mid).toEqual([3, 0]);
    expect(e.n[0]).toBeCloseTo(0);
    expect(e.n[1]).toBeCloseTo(-1);
    expect(e.dist).toBeCloseTo(5);
  });
  it('omgekeerde ringrichting geeft dezelfde zijde', () => {
    const e = streetEdge([...fp].reverse(), createRoadIndex(roads));
    expect(e.mid).toEqual([3, 0]);
    expect(e.n[1]).toBeCloseTo(-1);
  });
  it('geen weg binnen bereik → null', () => {
    expect(streetEdge(fp, createRoadIndex([{ name: 'Ver', points: [[0, -200], [10, -200]] }]))).toBeNull();
  });
});

/** Doos-pand met zadeldak (nok evenwijdig aan x, hoogte 6 → 10 m) als Int16-runs. */
function boxBuilding() {
  const q = (v) => Math.round(v / BUILDINGS_FORMAT.scale);
  const tris = [];
  const quad = (a, b, c, d) => tris.push(a, b, c, a, c, d);
  // muren
  quad([0, 0, 0], [6, 0, 0], [6, 6, 0], [0, 6, 0]);
  quad([6, 0, 10], [0, 0, 10], [0, 6, 10], [6, 6, 10]);
  quad([0, 0, 10], [0, 0, 0], [0, 6, 0], [0, 6, 10]);
  quad([6, 0, 0], [6, 0, 10], [6, 6, 10], [6, 6, 0]);
  const wallCount = tris.length * 3;
  // dak: nok op z = 5, y = 10
  quad([0, 6, 0], [6, 6, 0], [6, 10, 5], [0, 10, 5]);
  quad([6, 6, 10], [0, 6, 10], [0, 10, 5], [6, 10, 5]);
  const pos = new Int16Array(tris.flatMap((p) => p.map(q)));
  return { pos, meta: { wallStart: 0, wallCount, roofStart: wallCount, roofCount: pos.length - wallCount } };
}

describe('buildFacadeDetails', () => {
  const { pos, meta } = boxBuilding();
  const city = (extra) => ({
    roads, plazas: [],
    buildings: [{ id: 'oud', source: 'bag', bouwjaar: 1650, dakType: 'slanted', height: 10, footprint: fp, ...meta, ...extra }],
  });
  it('oud pand: trapgevel, deur, schoorsteen; ≤ 2 objecten (draw calls)', () => {
    const g = buildFacadeDetails(city(), pos);
    const { counts } = g.userData;
    expect(counts.trap).toBe(1);
    expect(counts.deur).toBe(1);
    expect(counts.schoorsteen).toBe(1);
    expect(g.children.length).toBeLessThanOrEqual(2);
    const mesh = g.children.find((c) => c.isMesh);
    mesh.geometry.computeBoundingBox();
    const bb = mesh.geometry.boundingBox;
    expect(bb.max.y).toBeGreaterThan(10); // schoorsteen/trapgevel boven de nok
    expect(bb.min.z).toBeLessThan(0); // deur/trede vóór de gevel aan de straatkant
    expect(bb.min.z).toBeGreaterThan(-1);
  });
  it('monument.type bepaalt de gevelvorm, ook bij modern pand; ankers en materiaalkleur', () => {
    for (const [type, key] of [['trapgevel', 'trap'], ['klokgevel', 'klok'], ['halsgevel', 'hals'], ['lijstgevel', 'lijst'], ['puntgevel', 'punt']]) {
      const { counts } = buildFacadeDetails(city({ bouwjaar: 1990, monument: { nr: 1, type } }), pos).userData;
      expect(counts[key], type).toBe(1);
    }
    const g = buildFacadeDetails(city({ monument: { nr: 1, type: 'lijstgevel', ankers: true } }), pos);
    expect(g.userData.counts.anker).toBe(4);
    expect(g.userData.counts.trap).toBe(0);
  });
  it('deterministisch: tweemaal bouwen geeft dezelfde vertices', () => {
    const a = buildFacadeDetails(city(), pos).children[0].geometry.attributes.position.array;
    const b = buildFacadeDetails(city(), pos).children[0].geometry.attributes.position.array;
    expect([...a]).toEqual([...b]);
  });
  it('landmarks en panden zonder straatzijde worden overgeslagen', () => {
    expect(buildFacadeDetails(city({ landmark: 'aakerk' }), pos).children.length).toBe(0);
    const far = buildFacadeDetails({ ...city(), roads: [] }, pos).userData.counts;
    expect(far.deur).toBe(0);
    expect(far.trap).toBe(0);
  });
  it('modern plat dak: alleen een deur', () => {
    const { counts } = buildFacadeDetails(city({ bouwjaar: 1990, dakType: 'horizontal' }), pos).userData;
    expect(counts).toMatchObject({ trap: 0, klok: 0, schoorsteen: 0, dakkapel: 0, deur: 1 });
  });
  it('taak 45: met fc kiest de classificatie de geveltop; geen losse deur (begane grondmodule tekent die)', () => {
    // fc = [B, S, G, top, roof, floors, orn]; top-index: 0 lijst, 1 trap, 2 tuit, 3 klok, 4 ornamentaal, 5 modern recht
    const fc = (top, b = 0) => ({ fc: [b, 2, 0, top, 1, 3, 1] });
    expect(buildFacadeDetails(city({ bouwjaar: 1990, ...fc(1) }), pos).userData.counts).toMatchObject({ trap: 1, deur: 0 });
    expect(buildFacadeDetails(city({ bouwjaar: 1650, ...fc(5) }), pos).userData.counts).toMatchObject({ trap: 0, lijst: 0 });
    expect(buildFacadeDetails(city(fc(0)), pos).userData.counts.lijst).toBe(1);
    expect(buildFacadeDetails(city(fc(3)), pos).userData.counts.klok).toBe(1);
    expect(buildFacadeDetails(city(fc(4)), pos).userData.counts.orn).toBe(1);
    expect(buildFacadeDetails(city(fc(2)), pos).userData.counts.punt).toBe(1);
  });
  it('taak 45: pakhuis (B04) krijgt een hijsbalk; monumenttype wint van fc', () => {
    expect(buildFacadeDetails(city({ fc: [3, 1, 5, 2, 1, 3, 1] }), pos).userData.counts.hijsbalk).toBe(1);
    expect(buildFacadeDetails(city({ fc: [0, 1, 0, 2, 1, 3, 1], monument: { nr: 1, type: 'trapgevel' } }), pos).userData.counts.trap).toBe(1);
  });
  it('geveltop uit fc via gableKind', () => {
    expect(gableKind({ id: 'x', bouwjaar: 1990, fc: [0, 7, 0, 1, 1, 3, 0] })).toBe('trap');
    expect(gableKind({ id: 'x', bouwjaar: 1650, fc: [0, 7, 0, 5, 1, 3, 0] })).toBeNull();
    expect(gableKind({ id: 'x', bouwjaar: 1900, fc: [6, 4, 0, 4, 1, 3, 2] })).toBe('orn');
  });
  it('vertexkleuren voor één materiaal', () => {
    const mesh = buildFacadeDetails(city(), pos).children.find((c) => c.isMesh);
    expect(mesh.material).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(mesh.material.vertexColors).toBe(true);
    expect(mesh.geometry.attributes.color).toBeDefined();
  });
});
