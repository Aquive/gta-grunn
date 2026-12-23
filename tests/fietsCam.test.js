import { describe, it, expect } from 'vitest';
import { FP, G, leanTarget, smoothToward, angleDelta, fpFov, pedalBob, lookAngles, viewAngles, shoulderOf, camModeFrom, turnLookTarget } from '../src/lib/fietsCam.js';
import { BIKE_FIT, grip } from '../src/lib/bikeSeat.js';

const deg = (r) => (r * 180) / Math.PI;

describe('leanTarget (fietsfysica)', () => {
  it('tan φ = v·ω/g', () => {
    expect(leanTarget(5, 0.5)).toBeCloseTo(Math.atan((5 * 0.5) / G), 6);
  });
  it('linksaf = naar links hellen (+), rechtsaf = −', () => {
    expect(leanTarget(6, 0.3)).toBeGreaterThan(0);
    expect(leanTarget(6, -0.3)).toBeLessThan(0);
  });
  it('rechtdoor of stilstaand = rechtop', () => {
    expect(leanTarget(8, 0)).toBe(0);
    expect(leanTarget(0, 1)).toBe(0);
    expect(leanTarget(NaN, 1)).toBe(0);
  });
  it('begrensd op ~27°', () => {
    expect(deg(leanTarget(12, 3))).toBeCloseTo(deg(FP.maxLean), 6);
    expect(deg(FP.maxLean)).toBeGreaterThanOrEqual(25);
    expect(deg(FP.maxLean)).toBeLessThanOrEqual(30);
  });
});

describe('smoothToward / angleDelta', () => {
  it('nadert het doel en schiet niet door', () => {
    let v = 0;
    for (let i = 0; i < 60; i++) v = smoothToward(v, 1, 1 / 60, 5);
    expect(v).toBeGreaterThan(0.99);
    expect(v).toBeLessThanOrEqual(1);
    expect(smoothToward(0.3, 1, 0, 5)).toBe(0.3);
  });
  it('kleinste hoekverschil over ±π heen', () => {
    expect(angleDelta(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(-0.2, 6);
  });
});

describe('fpFov', () => {
  it('basis bij stilstand, ruimer bij snelheid, vast bij reduced', () => {
    expect(fpFov(0)).toBe(FP.baseFov);
    expect(fpFov(FP.fovFull * 2)).toBe(FP.baseFov + FP.speedFov);
    expect(fpFov(5)).toBeGreaterThan(FP.baseFov);
    expect(fpFov(12, true)).toBe(FP.baseFov);
  });
});

describe('pedalBob', () => {
  it('stil bij stilstand en bij reduced', () => {
    expect(pedalBob(1, 0)).toEqual({ y: 0, roll: 0 });
    expect(pedalBob(1, 8, { reduced: true })).toEqual({ y: 0, roll: 0 });
  });
  it('klein: hooguit ~1–2 cm en ~1,5°', () => {
    for (let c = 0; c < 6.3; c += 0.1) {
      const b = pedalBob(c, 10, { sprint: true });
      expect(Math.abs(b.y)).toBeLessThanOrEqual(0.0121);
      expect(Math.abs(deg(b.roll))).toBeLessThanOrEqual(1.5);
    }
  });
  it('uitrollen dempt de beweging', () => {
    expect(Math.abs(pedalBob(0, 6, { pedaling: false }).y)).toBeLessThan(Math.abs(pedalBob(0, 6).y));
  });
});

describe('lookAngles', () => {
  it('muis naar rechts slepen (yaw −) = rechts kijken (−), slepen omlaag (pitch −) = omhoog kijken', () => {
    expect(lookAngles(-0.5, 0).yaw).toBe(-0.5);
    expect(lookAngles(0, -0.3).pitch).toBeCloseTo(0.3, 6);
  });
  it('rechterstick en grenzen', () => {
    expect(lookAngles(0, 0, 1, 0).yaw).toBeLessThan(0);
    expect(lookAngles(-9, 0).yaw).toBe(-FP.maxLookYaw);
    expect(lookAngles(0, 9).pitch).toBe(-FP.maxLookDown);
  });
});

describe('oogpunt: stuur, handen en mand in beeld', () => {
  const halfV = (FP.baseFov / 2) * (Math.PI / 180);
  it('handvatten liggen in de onderste helft van het beeld, met marge tot de rand', () => {
    for (const side of [-1, 1]) for (const steer of [-0.3, 0, 0.3]) {
      const { down } = viewAngles(grip(side, steer));
      expect(down).toBeGreaterThan(0.1); // onder het midden
      expect(down).toBeLessThan(halfV - (3 * Math.PI) / 180); // niet tegen de onderrand
    }
  });
  it('bovenrand van de mand (vóór het stuur) in beeld', () => {
    const { down } = viewAngles({ x: 0, y: 0.96, z: -0.44 });
    expect(down).toBeGreaterThan(0);
    expect(down).toBeLessThan(halfV);
  });
  it('oog op 1,5–1,7 m, achter het zadel maar niet ver', () => {
    expect(FP.eye.y).toBeGreaterThanOrEqual(1.5);
    expect(FP.eye.y).toBeLessThanOrEqual(1.7);
    expect(FP.eye.z - BIKE_FIT.saddle.z).toBeLessThan(0.35);
  });
  it('near-vlak ruim vóór het stuur', () => {
    const g = grip(1, 0), e = FP.eye;
    expect(Math.hypot(g.x - e.x, g.y - e.y, g.z - e.z)).toBeGreaterThan(FP.near * 5);
  });
  it('schouders onder en naast het oog, arm schouder→handvat ~0,6–0,8 m', () => {
    for (const side of [-1, 1]) {
      const s = shoulderOf(side), g = grip(side, 0);
      expect(s.y).toBeLessThan(FP.eye.y);
      const len = Math.hypot(g.x - s.x, g.y - s.y, g.z - s.z);
      expect(len).toBeGreaterThan(0.55); expect(len).toBeLessThan(0.85);
    }
  });
});

describe('camModeFrom', () => {
  it('URL gaat voor, dan bewaarde keuze, standaard derde persoon', () => {
    expect(camModeFrom('?fietscam=fp', 'tp')).toBe('fp');
    expect(camModeFrom('?fietscam=tp', 'fp')).toBe('tp');
    expect(camModeFrom('', 'fp')).toBe('fp');
    expect(camModeFrom('', null)).toBe('tp');
    expect(camModeFrom('?fietscam=raar', null)).toBe('tp');
  });
});

describe('turnLookTarget (de bocht in kijken)', () => {
  it('kijkt de bocht in, begrensd, 0 bij rechtdoor of onzin', () => {
    expect(turnLookTarget(1)).toBeCloseTo(FP.turnLook, 9);
    expect(turnLookTarget(-1)).toBeLessThan(0);
    expect(turnLookTarget(50)).toBe(FP.maxTurnLook);
    expect(turnLookTarget(0)).toBe(0);
    expect(turnLookTarget(NaN)).toBe(0);
  });
});
