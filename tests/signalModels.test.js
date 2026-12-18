import { describe, it, expect } from 'vitest';
import {
  signalVariant, signalVariants, signalRotation, SIGNAL_ARM_SPACING, signalInstanceColour, lampOn, SLOT, WAIT_DOTS,
  signalPoleGeometry, signalLampGeometry, SIGNAL_ARM_MIN_WIDTH, SIGNAL_ARM_LENGTH,
} from '../src/lib/signalModels.js';
import { trafficSignalState, signalRedLeft, SIGNAL_CYCLE } from '../src/lib/trafficSignals.js';

describe('keuzes', () => {
  it('bovenarm alleen bij brede rijbanen', () => {
    expect(signalVariant(SIGNAL_ARM_MIN_WIDTH)).toBe('arm');
    expect(signalVariant(6)).toBe('post');
    expect(signalVariant(undefined)).toBe('post');
  });
  it('armmasten uitgedund: niet binnen SIGNAL_ARM_SPACING van elkaar', () => {
    const w = SIGNAL_ARM_MIN_WIDTH;
    const v = signalVariants([{ x: 0, z: 0, roadWidth: w }, { x: 5, z: 0, roadWidth: w }, { x: SIGNAL_ARM_SPACING + 1, z: 0, roadWidth: w }, { x: 100, z: 0, roadWidth: 6 }]);
    expect(v).toEqual(['arm', 'post', 'arm', 'post']);
  });
  it('lokale +x wijst naar de rijbaan, ±z langs de weg', () => {
    for (const [fx, fz, nx, nz] of [[1, 0, 0, 1], [1, 0, 0, -1], [0, 1, 1, 0], [0, 1, -1, 0]]) {
      const r = signalRotation(fx, fz, nx, nz);
      const lx = [Math.cos(r), -Math.sin(r)], lz = [Math.sin(r), Math.cos(r)];
      expect(lx[0] * -nx + lx[1] * -nz).toBeCloseTo(1); // naar de weg
      expect(Math.abs(lz[0] * fx + lz[1] * fz)).toBeCloseTo(1); // langs de weg
    }
  });
});

describe('fasen in de lampenshader', () => {
  const red = signalInstanceColour('red', 1), amber = signalInstanceColour('amber'), green = signalInstanceColour('green');
  it('auto- en fietslampen volgen de fase', () => {
    expect([lampOn(SLOT.red, red), lampOn(SLOT.amber, red), lampOn(SLOT.green, red)]).toEqual([1, 0, 0]);
    expect([lampOn(SLOT.red, amber), lampOn(SLOT.amber, amber), lampOn(SLOT.green, amber)]).toEqual([0, 1, 0]);
    expect([lampOn(SLOT.red, green), lampOn(SLOT.amber, green), lampOn(SLOT.green, green)]).toEqual([0, 0, 1]);
  });
  it('voetgangers: groen als de auto rood heeft, anders rood (en het WACHT-lampje)', () => {
    expect(lampOn(SLOT.pedGreen, red)).toBe(1);
    expect(lampOn(SLOT.pedRed, red)).toBe(0);
    expect(lampOn(SLOT.pedRed, green)).toBe(1);
    expect(lampOn(SLOT.pedRed, amber)).toBe(1);
    expect(lampOn(SLOT.pedGreen, green)).toBe(0);
  });
  it('wachttijdvoorspeller: stippen lopen leeg met de resterende roodtijd', () => {
    const lit = (left) => Array.from({ length: WAIT_DOTS }, (_, d) => lampOn(SLOT.red, signalInstanceColour('red', left), (d + 0.5) / WAIT_DOTS)).reduce((a, b) => a + b);
    expect(lit(1)).toBe(WAIT_DOTS);
    expect(lit(0.5)).toBe(WAIT_DOTS / 2);
    expect(lit(0)).toBe(0);
    expect(lampOn(SLOT.red, green, 0.1)).toBe(0);
  });
  it('signalRedLeft: 1 bij het begin van rood, daalt naar 0, buiten rood 0', () => {
    let prev = 2, seen = 0;
    for (let t = 0; t < SIGNAL_CYCLE; t += 0.25) {
      const s = trafficSignalState(t, 0), l = signalRedLeft(t, 0);
      if (s !== 'red') { expect(l).toBe(0); prev = 2; continue; }
      seen++;
      expect(l).toBeGreaterThanOrEqual(0); expect(l).toBeLessThanOrEqual(1);
      expect(l).toBeLessThan(prev); prev = l;
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('geometrie', () => {
  const ext = (g) => { g.computeBoundingBox(); return g.boundingBox; };
  it('lampen dragen aSlot (vec4) en aDot, zonder uv; mast heeft vertexkleuren', () => {
    for (const arm of [false, true]) {
      const l = signalLampGeometry({ arm }), p = signalPoleGeometry({ arm });
      expect(l.attributes.aSlot.itemSize).toBe(4);
      expect(l.attributes.aDot.count).toBe(l.attributes.position.count);
      expect(l.attributes.color).toBeTruthy();
      expect(p.attributes.color).toBeTruthy();
      expect(p.attributes.uv).toBeUndefined();
    }
  });
  it('armmast reikt over de rijbaan (+x), gewone paal niet', () => {
    expect(ext(signalPoleGeometry({ arm: true })).max.x).toBeGreaterThan(SIGNAL_ARM_LENGTH - 0.1);
    expect(ext(signalPoleGeometry()).max.x).toBeLessThan(0.5);
    expect(ext(signalLampGeometry({ arm: true })).max.x).toBeGreaterThan(SIGNAL_ARM_LENGTH - 0.6);
  });
  it('blijft licht: < 2500 driehoeken per paal (mast + lampen)', () => {
    for (const arm of [false, true]) {
      const tris = (signalPoleGeometry({ arm }).attributes.position.count + signalLampGeometry({ arm }).attributes.position.count) / 3;
      expect(tris).toBeLessThan(2500);
    }
  });
});
