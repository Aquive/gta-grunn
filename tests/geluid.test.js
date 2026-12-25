import { describe, it, expect } from 'vitest';
import { PassingSteps, footingOf, strideCounter, FootstepBank, gaitContact, stepVoice, leuvenStride } from '../src/lib/footsteps.js';
import { roadTone, cycleTone } from '../src/lib/roadSound.js';
import { waterLevel, nearestWater, currentBuffer } from '../src/lib/waterSound.js';
import { levelOf, nextLevel, rainGain } from '../src/lib/geluidMix.js';
import { GROUND_CLASSES } from '../src/lib/bgt.js';

const fakeCtx = { createBuffer: (c, n, r) => ({ length: n, sampleRate: r, data: new Float32Array(n), getChannelData() { return this.data; } }) };

describe('footingOf', () => {
  it('kent elke BGT-grondklasse een ondergrond', () => {
    const ok = new Set(['tile', 'street', 'square', 'grass', 'path']);
    for (const c of GROUND_CLASSES) expect(ok.has(footingOf(c.id))).toBe(true);
    expect(footingOf('gras')).toBe('grass');
    expect(footingOf('asfalt')).toBe('street');
    expect(footingOf('rijklinker')).toBe('square');
    expect(footingOf(null)).toBe('tile');
  });
});
describe('strideCounter', () => {
  it('wisselt links en rechts per pasafstand', () => {
    const s = strideCounter(0.72, 1.05, 3), out = [];
    for (let i = 0; i < 40; i++) { const f = s.advance(0.1, 1.4); if (f) out.push(f); }
    expect(out.length).toBe(5);
    expect(out[0]).not.toBe(out[1]);
  });
  it('rennen = langere pas', () => {
    const a = strideCounter(), b = strideCounter();
    let w = 0, r = 0;
    for (let i = 0; i < 100; i++) { if (a.advance(0.1, 1.4)) w++; if (b.advance(0.1, 4)) r++; }
    expect(w).toBeGreaterThan(r);
  });
});
describe('voetcontact op de loopfase', () => {
  it('links op fase 0, rechts op 0,5, ook over de lusgrens', () => {
    expect(gaitContact(0.4, 0.55)).toBe('right');
    expect(gaitContact(0.9, 0.05)).toBe('left');
    expect(gaitContact(0.1, 0.3)).toBe(null);
    expect(gaitContact(null, 0.5)).toBe(null);
    expect(gaitContact(0.3, 0.3)).toBe(null);
  });
  it('precies één stap per halve cyclus, afwisselend, bij elke framesnelheid', () => {
    for (const step of [0.013, 0.05, 0.11]) {
      const out = []; let ph = 0.2;
      for (let i = 0; i < Math.round(3 / step); i++) { const n = (ph + step) % 1; const f = gaitContact(ph, n); if (f) out.push(f); ph = n; }
      expect(out.length).toBe(6);
      for (let i = 1; i < out.length; i++) expect(out[i]).not.toBe(out[i - 1]);
    }
  });
  it('achteruit lopen (fase loopt terug) telt ook', () => {
    expect(gaitContact(0.55, 0.45)).toBe('right');
    expect(gaitContact(0.05, 0.95)).toBe('left');
  });
  it('leuven-pas groeit met de vaart; stapklank: harder en hoger bij rennen, met variatie', () => {
    expect(leuvenStride(5)).toBeGreaterThan(leuvenStride(1.4));
    const walk = stepVoice(1.4, () => 0.5), run = stepVoice(5.4, () => 0.5);
    expect(run.gain).toBeGreaterThan(walk.gain);
    expect(run.rate).toBeGreaterThan(walk.rate);
    expect(stepVoice(1.4, () => 1).rate - stepVoice(1.4, () => 0).rate).toBeCloseTo(0.08);
    expect(run.gain).toBeLessThanOrEqual(0.99);
  });
});
describe('PassingSteps', () => {
  it('geeft niets bij verre of stilstaande voetgangers', () => {
    const p = new PassingSteps(), pos = { x: 0, y: 0, z: 0 };
    p.consider(pos, 12, 1.4, 'left'); expect(p.take(1)).toBeUndefined();
    p.consider(pos, 3, 0.1, 'left'); expect(p.take(2)).toBeUndefined();
  });
  it('dichtbij = luider, en stappen worden gespreid', () => {
    const p = new PassingSteps(), pos = { x: 0, y: 0, z: 0 };
    p.consider(pos, 2, 1.4, 'left'); const near = p.take(10);
    p.consider(pos, 7, 1.4, 'right'); const far = p.take(11);
    expect(near.level).toBeGreaterThan(far.level);
    p.consider(pos, 2, 1.4, 'left'); expect(p.take(11.05)).toBeUndefined();
  });
});
describe('FootstepBank', () => {
  it('synthetiseert eindige buffers en hergebruikt ze', () => {
    const bank = new FootstepBank();
    const b = bank.contact(fakeCtx, 'walker', 'grass', 'left');
    expect(b.length).toBeGreaterThan(500);
    expect(Array.from(b.data).every(Number.isFinite)).toBe(true);
    expect(Math.max(...b.data.map(Math.abs))).toBeGreaterThan(0);
  });
});
describe('roadSound', () => {
  it('auto is stil als hij ver weg is of binnen staat', () => {
    expect(roadTone('car', 10, 50, false).tyre).toBe(0);
    expect(roadTone('car', 10, 8, true).tyre).toBeLessThan(roadTone('car', 10, 8, false).tyre);
    expect(roadTone('bus', 8, 10, false).motor).toBeGreaterThan(roadTone('car', 8, 10, false).motor);
  });
  it('fietstik alleen bij uitrollen', () => {
    expect(cycleTone(3, 5, false, false).tick).toBe(0);
    expect(cycleTone(3, 5, false, true).tick).toBeGreaterThan(0);
  });
});
describe('water', () => {
  it('gekabbel-lus: eindig, niet oversturend, zonder DC', () => {
    const d = currentBuffer(fakeCtx).getChannelData(0);
    let peak = 0, sum = 0;
    for (const x of d) { expect(Number.isFinite(x)).toBe(true); peak = Math.max(peak, Math.abs(x)); sum += x; }
    expect(peak).toBeLessThan(1);
    expect(peak).toBeGreaterThan(0.05);
    expect(Math.abs(sum / d.length)).toBeLessThan(0.002);
  });
  it('niveau neemt af met afstand', () => {
    expect(waterLevel(0)).toBeGreaterThan(waterLevel(8));
    expect(waterLevel(30)).toBe(0);
  });
  it('vindt het dichtstbijzijnde water', () => {
    const wet = (x, z) => x > 9.5 && x < 11;
    const w = nearestWater(0, 0, wet);
    expect(w).not.toBeNull(); expect(w.d).toBeLessThanOrEqual(16);
    expect(nearestWater(100, 0, wet)).toBeNull();
    expect(nearestWater(10, 0, wet).d).toBe(0);
  });
});
describe('volumes', () => {
  it('stand-keuze', () => {
    expect(levelOf(0.6)).toBe(0.5); expect(levelOf('x')).toBe(1);
    expect(nextLevel(1)).toBe(0); expect(nextLevel(0)).toBe(0.25);
  });
  it('regenvolume', () => {
    expect(rainGain(0)).toBe(0); expect(rainGain(1)).toBeGreaterThan(rainGain(0.3));
  });
});

import { marketMix, callPlan, callInterval, MARKET_REACH } from '../src/lib/marketSound.js';
describe('warenmarkt-geluid', () => {
  const crowd = (n, hidden = false) => Array.from({ length: n }, (_, i) => ({ id: i < 5 ? i : 3000 + i, x: (i % 6) * 2, z: Math.floor(i / 6) * 2, hidden }));
  it('stil buiten marktijd (figuren verborgen) of te ver weg', () => {
    expect(marketMix({ x: 0, y: 1.6, z: 0 }, crowd(30, true))).toBe(null);
    expect(marketMix({ x: MARKET_REACH + 20, y: 1.6, z: 0 }, crowd(30))).toBe(null);
  });
  it('dichtbij en druk = luider; dichtstbijzijnde koopman roept', () => {
    const near = marketMix({ x: 4, y: 1.6, z: 4 }, crowd(30)), far = marketMix({ x: 34, y: 1.6, z: 4 }, crowd(30));
    expect(near.level).toBeGreaterThan(far.level);
    expect(near.level).toBeLessThanOrEqual(1);
    expect(near.vendor.id).toBeLessThan(1000);
    expect(marketMix({ x: 4, y: 1.6, z: 4 }, crowd(4)).level).toBeLessThan(near.level);
  });
  it('roep: oplopende lettergrepen, toon zakt op de laatste, binnen ~1,5 s; vaker roepen als het druk is', () => {
    for (let k = 0; k < 20; k++) {
      const p = callPlan();
      expect(p.syl.length).toBeGreaterThanOrEqual(3);
      expect(p.duration).toBeLessThan(1.6);
      const last = p.syl.at(-1);
      expect(last.f1).toBeLessThan(last.f0);
      for (let i = 1; i < p.syl.length; i++) expect(p.syl[i].t).toBeGreaterThan(p.syl[i - 1].t);
    }
    expect(callInterval(1, () => 0.5)).toBeLessThan(callInterval(0, () => 0.5));
  });
});

import { stepSet, pickStep, STEP_KINDS, STEP_VARIANTS } from '../src/lib/footsteps.js';
describe('echte stappen: ondergrond -> opname', () => {
  it('mapping per ondergrond, sneeuw en hout gaan voor', () => {
    for (const f of ['tile', 'street', 'square']) expect(stepSet(f).kind).toBe('concrete');
    expect(stepSet('street').gain).toBeLessThan(stepSet('tile').gain);
    expect(stepSet('grass').kind).toBe('grass');
    expect(stepSet('path').cutoff).toBeGreaterThan(0);
    expect(stepSet('grass', { snow: true }).kind).toBe('snow');
    expect(stepSet('tile', { wood: true }).kind).toBe('wood');
    expect(stepSet('onbekend').kind).toBe('concrete');
  });
  it('pickStep blijft binnen variant- en toonhoogtegrenzen', () => {
    for (let i = 0; i < 200; i++) {
      const p = pickStep(stepSet('grass'));
      expect(STEP_KINDS).toContain(p.kind);
      expect(p.variant).toBeGreaterThanOrEqual(0); expect(p.variant).toBeLessThan(STEP_VARIANTS);
      expect(p.rate).toBeGreaterThanOrEqual(0.9); expect(p.rate).toBeLessThanOrEqual(1.1);
    }
    expect(pickStep(stepSet('tile'), () => 0.999).variant).toBe(4);
  });
});

import { shelteredAt, rainMuffle, rollTone, roughnessOf } from '../src/lib/geluidCover.js';
import { NO_COVER } from '../src/lib/rainCover.js';
describe('geluidCover', () => {
  it('shelteredAt: onder het dak ja, erboven/geen dak nee', () => {
    const top = (x) => (x < 5 ? 2.4 : NO_COVER);
    expect(shelteredAt(top, 1, 0.5, 0)).toBe(true);
    expect(shelteredAt(top, 1, 3, 0)).toBe(false);
    expect(shelteredAt(top, 9, 0.5, 0)).toBe(false);
  });
  it('rainMuffle: dak dempt het sterkst, auto matig, open niet', () => {
    const a = rainMuffle({ sheltered: true }), c = rainMuffle({ inCar: true }), o = rainMuffle({});
    expect(a.mul).toBeLessThan(c.mul); expect(c.mul).toBeLessThan(o.mul);
    expect(a.cutoff).toBeLessThan(c.cutoff); expect(rainMuffle({ sheltered: true, inCar: true }).mul).toBe(a.mul);
  });
  it('rollTone: stil stilstaand/in de lucht, schaalt met snelheid, klinkers ruwer dan asfalt', () => {
    expect(rollTone('bike', 0.1, 'street').gain).toBe(0);
    expect(rollTone('board', 5, 'street', true).gain).toBe(0);
    expect(rollTone('bike', 6, 'street').gain).toBeGreaterThan(rollTone('bike', 2, 'street').gain);
    expect(rollTone('board', 6, 'square').gain).toBeGreaterThan(rollTone('board', 6, 'street').gain);
    expect(rollTone('board', 6, 'street').gain).toBeGreaterThan(rollTone('bike', 6, 'street').gain);
    expect(rollTone('bike', 6, 'grass').gain).toBeLessThan(rollTone('bike', 6, 'street').gain);
    expect(roughnessOf('onbekend')).toBeGreaterThan(0);
  });
});
