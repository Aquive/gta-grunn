import { describe, it, expect } from 'vitest';
import { WHEEL_SPEC, wheelFootprint, MODEL_DIMS } from '../src/lib/carModels.js';
import { carProfile, PASSENGER_CAR_KINDS, POLICE_ONLY_KINDS, createCarMesh } from '../src/car-mesh.js';
import { BUS } from '../src/bus-mesh.js';
import { footprintPose } from '../src/lib/surface.js';
import { beamDrape, drapeAt } from '../src/lib/beamDrape.js';

const KINDS = [...PASSENGER_CAR_KINDS, ...POLICE_ONLY_KINDS];

describe('wielmaten per carrosserie (WHEEL_SPEC)', () => {
  it('heeft een rij voor elke carrosserie, bestelbus en bus', () => {
    for (const k of [...KINDS, 'bestelbus', 'bus']) expect(WHEEL_SPEC[k], k).toBeTruthy();
  });
  it('wielen verschillen per carrosserie (niet één maat)', () => {
    const radii = new Set(KINDS.map((k) => WHEEL_SPEC[k].radius));
    expect(radii.size).toBeGreaterThan(5);
    expect(WHEEL_SPEC.bus.radius).toBeGreaterThan(WHEEL_SPEC.suv.radius);
    expect(WHEEL_SPEC.city.radius).toBeLessThan(WHEEL_SPEC.suv.radius);
  });
  it('bodemvrijheid zit binnen de wielkast en de bus komt overeen met BUS', () => {
    for (const k of Object.keys(WHEEL_SPEC)) {
      const w = WHEEL_SPEC[k];
      expect(w.clear, k).toBeLessThan(w.radius * 1.4);
      expect(w.clear, k).toBeGreaterThan(w.radius * 0.5);
    }
    expect(WHEEL_SPEC.bus.radius).toBe(BUS.wheelR);
    expect(WHEEL_SPEC.bus.track).toBeCloseTo(BUS.wheelX, 2);
    expect(WHEEL_SPEC.bus.wheelbase).toBeCloseTo(BUS.axles[1] - BUS.axles[0], 2);
  });
  it('wielen raken de grond: as op wielstraal, onderkant band op y = 0', () => {
    for (const k of [...KINDS, 'bestelbus']) {
      const { group } = createCarMesh(k);
      group.updateMatrixWorld(true);
      let n = 0;
      group.traverse((o) => {
        if (o.isMesh && o.userData.carPart === 'wheel' && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === WHEEL_SPEC[k].radius) {
          n++;
          expect(o.getWorldPosition(o.position.clone()).y - WHEEL_SPEC[k].radius, k).toBeCloseTo(0, 5);
        }
      });
      expect(n, k).toBe(4);
    }
  });
  it('wielbasis en track van de mesh volgen de tabel', () => {
    for (const k of KINDS) {
      const p = carProfile(k);
      expect(p.L - p.axleF - p.axleR, k).toBeCloseTo(WHEEL_SPEC[k].wheelbase, 6);
      expect(p.R).toBe(WHEEL_SPEC[k].radius);
      expect(p.track).toBe(WHEEL_SPEC[k].track);
      expect(p.track, k).toBeLessThan((MODEL_DIMS[k]?.width ?? 2) / 2);
    }
  });
  it('voetafdruk op een helling: voor- en achterbanden raken het wegdek, per carrosserie', () => {
    const slope = 0.1, ground = (x, z) => -z * slope; // helling omhoog naar -z
    for (const k of KINDS) {
      const { hl, hw } = wheelFootprint(k);
      const f = footprintPose(0, 0, 0, hl, hw, ground);
      expect(f.y + hl * Math.tan(f.pitch), k).toBeCloseTo(ground(0, -hl), 2);
      expect(f.y - hl * Math.tan(f.pitch), k).toBeCloseTo(ground(0, hl), 2);
    }
  });
});

describe('lichtvlek volgt het wegdek (beamDrape)', () => {
  it('vlak terrein, vlakke auto: geen afwijking', () => {
    for (const v of beamDrape(() => 0, 0, 0, 0, 0, 0, 2, 16)) expect(v).toBeCloseTo(0, 6);
  });
  it('zelfde helling als de auto: bijna geen afwijking', () => {
    const d = beamDrape((x, z) => -z * 0.08, 0, 0, 0, 0, Math.atan(0.08), 2, 16);
    for (const v of d) expect(Math.abs(v)).toBeLessThan(0.02);
  });
  it('weg stijgt voor de bumper (brugoprit): vlek gaat omhoog mee', () => {
    const g = (x, z) => (z < -4 ? (-4 - z) * 0.1 : 0);
    const d = beamDrape(g, 0, 0, 0, 0, 0, 2, 16);
    expect(d[0]).toBeCloseTo(0, 2);
    expect(d[2]).toBeGreaterThan(d[1]);
    expect(d[3]).toBeGreaterThan(d[2]);
    expect(d[3]).toBeCloseTo(1.4, 1);
    expect(drapeAt(d, 1)).toBeCloseTo(d[3], 6);
    expect(drapeAt(d, 0)).toBeCloseTo(d[0], 6);
  });
  it('de weg zakt weg: vlek zakt mee (zweeft niet)', () => {
    const d = beamDrape((x, z) => (z < -4 ? (z + 4) * 0.1 : 0), 0, 0, 0, 0, 0, 2, 16);
    expect(d[3]).toBeLessThan(-1);
  });
  it('volgt de rijrichting en kapt sprongen af', () => {
    const d = beamDrape((x) => (x > 3 ? 50 : 0), 0, 0, Math.PI / 2, 0, 0, 2, 16);
    expect(d[3]).toBe(3);
    expect(d[0]).toBe(0);
  });
});
