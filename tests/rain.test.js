// Regen & natte stad (naar leuven.site, MIT: cities/leuven/tests/{awningRain,tyreSpray,wetHeadlights,windowRain}.test.ts,
// aangepast aan de Groningse aansluiting).
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  WEER, parseWeer, weatherForDate, nextWeer, showerTarget, wetStep, damp, makeNoiseData, sampleNoise, waterDepth,
  wetLampPairs, awningDrop, AWNING_BEADS, GRAVITY, RIPPLE_S,
} from '../src/lib/rain.js';
import { COVER_N, NO_COVER, coverOrigin, fillCover, underCoverAt, createRoofIndex, roofRect, inRoof, inPolygon } from '../src/lib/rainCover.js';
import { umbrellaShare, umbrellaFor, UMBRELLA_COLORS } from '../src/lib/rainwear.js';
import { rainOnDate } from '../src/lib/season.js';
import { RAIN_UNIFORMS as U } from '../src/rainUniforms.js';
import { createStreetRain } from '../src/streetRain.js';
import { createTyreSpray, SPRAY_SPACING, MINI_DROPS } from '../src/tyreSpray.js';
import { createAwningRain } from '../src/awningRain.js';
import { abriRoofs } from '../src/rainExtras.js';
import { umbrellaGeometry } from '../src/rainwear.js';
import { paneRainChunk } from '../src/windowRain.js';
import { WET_PAVING_GLSL } from '../src/lib/wetPaving.js';

afterEach(() => { U.uShower.value = 0; U.uWetLampCount.value = 0; U.uPaneTime.value = 0; });

describe('weer per speldatum en URL', () => {
  it('leest ?weer= en het oude ?weather=, anders de speldatum (vast per datum)', () => {
    const d = { y: 2026, m: 10, d: 9 };
    expect(parseWeer('?weer=regen', d, rainOnDate)).toEqual({ mode: 'regen', forced: true });
    expect(parseWeer('?weer=droog', d, rainOnDate)).toEqual({ mode: 'droog', forced: true });
    expect(parseWeer('?weer=buien', d, rainOnDate).mode).toBe('buien');
    expect(parseWeer('?weather=rain', d, rainOnDate).mode).toBe('regen');
    const auto = parseWeer('?weer=auto', d, rainOnDate);
    expect(auto.forced).toBe(false);
    expect(auto.mode).toBe(weatherForDate(d, rainOnDate));
    expect(parseWeer('', d, rainOnDate)).toEqual(auto);
    // smoke/screenshots zetten 2026-06-23 vast: die dag blijft droog
    expect(weatherForDate({ y: 2026, m: 6, d: 23 }, rainOnDate)).toBe('droog');
    expect(rainOnDate(d)).toBe(true);
    expect(['buien', 'regen']).toContain(weatherForDate(d, rainOnDate));
  });
  it('geeft over een jaar ongeveer de maandkansen, met meer buien dan aanhoudende regen', () => {
    const count = { droog: 0, buien: 0, regen: 0 };
    for (let doy = 0; doy < 365 * 3; doy++) {
      const t = new Date(Date.UTC(2026, 0, 1 + doy));
      count[weatherForDate({ y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }, rainOnDate)]++;
    }
    const wet = count.buien + count.regen;
    expect(wet / (365 * 3)).toBeGreaterThan(0.15);
    expect(wet / (365 * 3)).toBeLessThan(0.35);
    expect(count.buien).toBeGreaterThan(count.regen);
  });
  it('J loopt droog → buien → regen → droog', () => {
    expect(WEER.map(nextWeer)).toEqual(['buien', 'regen', 'droog']);
  });
});

describe('buien en natheid', () => {
  it('buien wisselen tussen droog en hard (Leuvense sinusmenging), regen = 1, droog = 0', () => {
    expect(showerTarget('regen', 50)).toBe(1);
    expect(showerTarget('droog', 50)).toBe(0);
    const s = Array.from({ length: 2000 }, (_, i) => showerTarget('buien', i * 0.5));
    expect(Math.min(...s)).toBe(0);
    expect(Math.max(...s)).toBeGreaterThan(0.9);
    expect(s.filter((v) => v === 0).length / s.length).toBeGreaterThan(0.05);
  });
  it('de straat wordt snel nat en droogt in minuten op', () => {
    let wet = 0;
    for (let i = 0; i < 10 * 60; i++) wet = wetStep(wet, 1, 1 / 60);
    expect(wet).toBeGreaterThan(0.9);
    for (let i = 0; i < 60 * 60; i++) wet = wetStep(wet, 0, 1 / 60);
    expect(wet).toBeGreaterThan(0.5); // na een minuut nog nat
    for (let i = 0; i < 4 * 60 * 60; i++) wet = wetStep(wet, 0, 1 / 60);
    expect(wet).toBe(0);
    expect(damp(0, 1, 2.4, 1)).toBeCloseTo(1 - Math.exp(-2.4));
  });
});

describe('plassen (Leuven makeNoise + waterDepth)', () => {
  const image = makeNoiseData();
  it('is tegelbaar en vult het hele bereik', () => {
    expect(image.data.length).toBe(256 * 256);
    expect(Math.min(...image.data)).toBe(0);
    expect(Math.max(...image.data)).toBe(255);
    expect(sampleNoise(image, 0.25, 0.75)).toBeCloseTo(sampleNoise(image, 1.25, -0.25), 9);
  });
  it('gebruikt de plassen aan beide kanten van de textuurgrens (zelfde punten als Leuven)', () => {
    const depth = (x, z) => waterDepth(image, x, z, 1);
    expect(depth(995, -140.63)).toBe(0);
    expect(depth(995, -139.17)).toBe(1);
    expect(depth(996.5, -140.63)).toBeCloseTo(0.28, 2);
    expect(depth(-3.5, -140.63)).toBeCloseTo(depth(996.5, -140.63), 9);
    expect(depth(0.000001, 0)).toBeCloseTo(depth(-0.000001, 0), 4);
    expect(waterDepth(image, 995, -139.17, 0)).toBe(0);
  });
});

describe('koplampen op nat wegdek (wetLampPairs)', () => {
  const car = (x, z, heading = Math.PI / 2, extra = {}) => ({ x, z, y: 0, heading, nose: 2, rear: 2, lampX: 0.6, lampY: 0.62, tailX: 0.65, tailY: 0.85, braking: false, ...extra });
  const clear = () => true;
  const out = () => ({ count: 0, lamps: [], lines: [] });
  const eye = { x: 12, y: 1.64, z: 0 };
  it('zet beide koplampen van een auto die naar je toe rijdt, met de lijn naar het oog', () => {
    const o = wetLampPairs([car(0, 0)], eye, clear, 1, out()); // heading π/2 = oost, naar het oog
    expect(o.count).toBe(2);
    const [lx, ly, lz, w] = o.lamps[0];
    expect(lx).toBeCloseTo(2);
    expect(Math.abs(lz)).toBeCloseTo(0.6);
    expect(ly).toBeCloseTo(0.62);
    expect(w).toBeGreaterThan(0);
    const [dx, dz, len] = o.lines[0];
    expect(lx + dx * len).toBeCloseTo(eye.x, 5);
    expect(lz + dz * len).toBeCloseTo(eye.z, 5);
  });
  it('achter de auto rood, remmen feller; muur breekt de lijn; overdag of droog niets', () => {
    const behind = { x: -12, y: 1.6, z: 0 };
    const tail = wetLampPairs([car(0, 0)], behind, clear, 1, out()).lamps[0][3];
    const brake = wetLampPairs([car(0, 0, Math.PI / 2, { braking: true })], behind, clear, 1, out()).lamps[0][3];
    expect(tail).toBeLessThan(0);
    expect(brake).toBeLessThan(4 * tail);
    expect(wetLampPairs([car(0, 0)], eye, (x, z) => x < 6 || x > 6.5 || z < 0, 1, out()).count).toBe(1);
    expect(wetLampPairs([car(0, 0)], eye, (x) => x < 6 || x > 6.5, 1, out()).count).toBe(0);
    expect(wetLampPairs([car(0, 0)], eye, clear, 0, out()).count).toBe(0);
  });
  it('hooguit twee voertuigen (de dichtstbijzijnde), niet als je er pal naast staat of ver weg', () => {
    const o = wetLampPairs([car(-8, 0), car(-4, 0), car(4, 0), car(0, 0, Math.PI / 2, { visible: false }), car(-40, 0)], eye, clear, 1, out());
    expect(o.count).toBe(4);
    expect(o.lamps[0][0]).toBeGreaterThan(5); // dichtstbij eerst: de auto op x = 4
    expect(wetLampPairs([car(12, 1.5)], eye, clear, 1, out()).count).toBe(0);
  });
});

describe('druppels van een luifelrand (awningDrop)', () => {
  it('valt onder de zwaartekracht, blijft stil aan de rand bij reduced motion en geeft een spatring', () => {
    const a = awningDrop(0, 0.9, 1, false), b = awningDrop(0, 1, 1, false), c = awningDrop(0, 1.1, 1, false);
    if (a.size > 0 && c.size > 0) expect((c.y - 2 * b.y + a.y) / 0.01).toBeCloseTo(-GRAVITY);
    for (let i = 0; i < AWNING_BEADS; i++) {
      const d = awningDrop(i, 1.395, 1, false);
      expect(Math.abs(d.x)).toBeLessThan(1.99);
      expect(d.y).toBeGreaterThan(-1e-9);
      expect(awningDrop(i, 1.395, 1, true).y).toBeCloseTo(2.284);
      expect(awningDrop(i, 1.395, 0, false).size).toBe(0);
    }
    let rings = 0;
    for (let t = 0; t < 6; t += 0.01) { const d = awningDrop(3, t, 1, false); if (d.ripple > 0) { rings++; expect(d.size).toBe(0); expect(d.ripple).toBeLessThan(1); } }
    expect(rings).toBeGreaterThan(RIPPLE_S / 0.01 - 3);
  });
});

describe('daken (rainCover)', () => {
  it('vult een veld van 32×32 m rond de camera en test of een punt overdekt is', () => {
    const roof = roofRect(10.5, 20.5, Math.PI / 6, 2, 0.8, 2.4);
    expect(inRoof(roof, 10.5, 20.5)).toBe(true);
    expect(inRoof(roof, 10.5 + Math.cos(Math.PI / 6) * 1.9, 20.5 - Math.sin(Math.PI / 6) * 1.9)).toBe(true);
    expect(inRoof(roof, 10.5, 22)).toBe(false);
    const idx = createRoofIndex([roof]);
    const [ox, oz] = coverOrigin(12, 18);
    const field = fillCover(new Float32Array(COVER_N * COVER_N), ox, oz, (x, z) => idx.topAt(x, z));
    expect(underCoverAt(field, ox, oz, 10.5, 1, 20.5)).toBe(true);
    expect(underCoverAt(field, ox, oz, 10.5, 2.6, 20.5)).toBe(false);
    expect(underCoverAt(field, ox, oz, 0, 1, 0)).toBe(false);
    expect(underCoverAt(field, ox, oz, 100, 1, 0)).toBe(false);
    expect(field.filter((v) => v > NO_COVER).length).toBeGreaterThan(2);
    expect(idx.topAt(10.5, 20.5, () => false)).toBe(NO_COVER);
    expect(inPolygon([[0, 0], [4, 0], [4, 4], [0, 4]], 2, 2)).toBe(true);
  });
  it('legt het dak en de voorrand van een bushokje op de plaatsing (abriRing-conventie)', () => {
    const { roofs, edges } = abriRoofs([{ ax: 100, az: 50, face: 0.4 }], () => 1);
    expect(roofs[0].top).toBeCloseTo(1 + 2.37);
    expect(inRoof(roofs[0], 100, 50)).toBe(true);
    const e = edges[0];
    expect(e.groundY).toBe(1);
    // voorrand: 0,8 m voor de hartlijn (lokale +z = (sin f, cos f))
    const fx = e.x + Math.sin(0.4) * e.out, fz = e.z + Math.cos(0.4) * e.out;
    expect(inRoof(roofs[0], fx - Math.sin(0.4) * 0.05, fz - Math.cos(0.4) * 0.05)).toBe(true);
    expect(inRoof(roofs[0], fx + Math.sin(0.4) * 0.1, fz + Math.cos(0.4) * 0.1)).toBe(false);
  });
});

describe('paraplu\'s', () => {
  it('niets bij motregen, ruim de helft bij een bui, fietsers minder, vast per figuur', () => {
    expect(umbrellaShare(0.05)).toBe(0);
    expect(umbrellaShare(1)).toBeCloseTo(0.58);
    let ped = 0, rider = 0;
    for (let id = 0; id < 2000; id++) { if (umbrellaFor(id, 0.58) >= 0) ped++; if (umbrellaFor(id, 0.58, true) >= 0) rider++; }
    expect(ped / 2000).toBeGreaterThan(0.5);
    expect(ped / 2000).toBeLessThan(0.66);
    expect(rider).toBeLessThan(ped / 2);
    expect(umbrellaFor(7, 0.58)).toBe(umbrellaFor(7, 0.58));
    expect(umbrellaFor(7, 0)).toBe(-1);
    for (let id = 0; id < 50; id++) expect(umbrellaFor(id, 1)).toBeLessThan(UMBRELLA_COLORS.length);
    const g = umbrellaGeometry();
    expect(g.attributes.aTint).toBeTruthy();
    g.computeBoundingBox();
    expect(g.boundingBox.max.y).toBeGreaterThan(0.9);
    expect(g.boundingBox.max.x).toBeCloseTo(0.52, 1);
  });
});

describe('straatregen (streetRain, port van de windowRain-test)', () => {
  it('telt de ruitsporen alleen bij regen, staat stil bij reduced motion en ruimt op', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    try {
      const scene = new THREE.Scene();
      const rain = createStreetRain(scene, { count: 100 });
      rain.update(0.5, 0, false);
      expect(U.uPaneTime.value).toBe(0);
      rain.update(0.5, 1);
      expect(U.uShower.value).toBeGreaterThan(0.5);
      expect(U.uPaneTime.value).toBe(0);
      rain.update(0.5, 1, false);
      expect(U.uPaneTime.value).toBe(0.5);
      expect(rain.mesh.geometry.instanceCount).toBe(Math.floor(100 * U.uShower.value));
      rain.update(0.5, 1, true);
      expect(U.uPaneTime.value).toBe(0.5);
      rain.update(4, 0, false);
      expect(U.uShower.value).toBeLessThan(0.01);
      expect(rain.mesh.visible).toBe(false);
      rain.dispose();
      expect(U.uPaneTime.value).toBe(0);
      expect(scene.children).toHaveLength(0);
    } finally { vi.unstubAllGlobals(); }
  });
  it('GLSL-stukken bevatten de Leuvense functies', () => {
    expect(WET_PAVING_GLSL).toContain('vec3 wetHeadlights(');
    expect(WET_PAVING_GLSL).toContain('bool underCover(');
    expect(paneRainChunk('vWall')).toContain('vec2 vPaneR = vWall;');
  });
});

describe('opspattend water (tyreSpray)', () => {
  const full = { width: 1, height: 1, data: new Uint8Array([255]) };
  const dry = { width: 1, height: 1, data: new Uint8Array([0]) };
  const van = (x) => ({ x, z: 0, gy: 3, heading: Math.PI / 2, hl: 1.4, hw: 0.8 });
  it.each([30, 60, 120])('legt bij %i Hz op gelijke afstanden druppels langs alle vier de sporen, vooruit en achteruit', (hz) => {
    for (const dir of [-1, 1]) {
      const scene = new THREE.Scene(), spray = createTyreSpray(scene, { noise: full });
      const v = van(0), eye = new THREE.Vector3();
      for (let i = 0; i <= hz / 2; i++) { v.x = (dir * 6 * i) / hz; spray.update([v], null, eye, 1 / hz, 1); }
      const g = spray.mesh.geometry, spawn = g.attributes.spawn, launch = g.attributes.launch;
      expect(g.instanceCount).toBe(4 * Math.floor(3 / SPRAY_SPACING));
      for (let i = 0; i < g.instanceCount; i++) {
        expect(Math.abs(spawn.getZ(i))).toBeCloseTo(0.8, 5);
        expect(spawn.getY(i)).toBeCloseTo(3.015, 5);
        expect(launch.getX(i) * dir).toBeLessThan(0); // naar achteren
        expect(launch.getZ(i) * spawn.getZ(i)).toBeGreaterThan(0); // naar buiten
        expect(launch.getY(i)).toBeGreaterThan(0);
      }
      for (let i = 0; i < hz; i++) spray.update([v], null, eye, 1 / hz, 1); // stilstand: alles valt neer
      expect(spray.mesh.visible).toBe(false);
      spray.dispose();
      expect(scene.children).toHaveLength(0);
    }
  });
  it('niets op droge grond, bij een sprong, ver weg of zonder regen; mini blijft in zijn ring', () => {
    const scene = new THREE.Scene(), spray = createTyreSpray(scene, { noise: dry }), eye = new THREE.Vector3();
    const v = van(0);
    for (let i = 0; i < 30; i++) { v.x = i * 0.1; spray.update([v], null, eye, 1 / 60, 1); }
    expect(spray.mesh.geometry.instanceCount).toBe(0);
    const wet = createTyreSpray(scene, { noise: full }), w = van(0);
    wet.update([w], null, eye, 1 / 60, 1); w.x = 8; wet.update([w], null, eye, 1 / 60, 1);
    expect(wet.mesh.geometry.instanceCount).toBe(0);
    eye.x = 60; w.x = 8.15; wet.update([w], null, eye, 1 / 60, 1); w.x = 8.3; wet.update([w], null, eye, 1 / 60, 1);
    expect(wet.mesh.geometry.instanceCount).toBe(0);
    eye.x = 0; w.x = 8.45; wet.update([w], null, eye, 1 / 60, 0);
    expect(wet.mesh.visible).toBe(false);
    for (let i = 0; i < 170; i++) { w.x = -17 + i * 0.2; wet.update([w], null, eye, 1 / 60, 1, false, true); }
    expect(wet.mesh.geometry.instanceCount).toBe(MINI_DROPS);
  });
});

describe('luifeldruppels (awningRain)', () => {
  it('alleen bij regen en vlakbij een rand; ringen op de stoep', () => {
    const scene = new THREE.Scene();
    const edge = { x: 5, z: 5, face: 0, half: 1.9, hem: 2.4, groundY: 0.5, out: 0.8 };
    const aw = createAwningRain(scene, [edge, { ...edge, x: 400, stall: true }], { enabled: (e) => !e.stall });
    aw.update(0.1, 5, 5);
    expect(aw.drops.visible || aw.splash.visible).toBe(false);
    U.uShower.value = 1;
    let drops = 0, rings = 0;
    for (let i = 0; i < 300; i++) { aw.update(1 / 60, 5, 7); drops = Math.max(drops, aw.drops.count); rings = Math.max(rings, aw.splash.count); }
    expect(drops).toBeGreaterThan(0);
    expect(rings).toBeGreaterThan(0);
    aw.update(0.1, 60, 60);
    expect(aw.drops.visible).toBe(false);
    aw.update(0.1, 400, 5);
    expect(aw.drops.visible || aw.splash.visible).toBe(false);
    aw.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
