// Zithouding en bewegende delen van de eigen fiets (lib/bikeSeat.js, bikeRideGeometries/bikeRideShader in lib/bikeModels.js).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BIKE_FIT, pedal, pedalFoot, crankRotation, grip, rotateSteer, steerMatrix, steerAngle, seatLean } from '../src/lib/bikeSeat.js';
import { bikeRideGeometries, bikeRideShader, bikeRideUniforms, SPIN } from '../src/lib/bikeModels.js';

/** Middelpunt (gemiddelde hoekpunt) van alle hoekpunten met bspin = spin. */
function centroid(geo, spin, filter = () => true) {
  const p = geo.attributes.position, s = geo.attributes.bspin, c = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < p.count; i++) if (s.getX(i) === spin && filter(p.getX(i))) { c.x += p.getX(i); c.y += p.getY(i); c.z += p.getZ(i); n++; }
  return n ? c.divideScalar(n) : null;
}

/** Wat de vertexshader met een punt doet (zelfde formules als bikeRideShader). */
function shade(v, spin, crank, steer) {
  const a = crankRotation(crank), c = Math.cos(a), s = Math.sin(a);
  const rot = (y, z) => [c * y - s * z, s * y + c * z];
  const bb = [BIKE_FIT.bb.y, BIKE_FIT.bb.z], pc = [-0.116, -0.105];
  if (spin === SPIN.crank) { const [y, z] = rot(v.y - bb[0], v.z - bb[1]); return { x: v.x, y: bb[0] + y, z: bb[1] + z }; }
  if (spin === SPIN.pedalR || spin === SPIN.pedalL) {
    const k = spin === SPIN.pedalR ? 1 : -1, [y, z] = rot(k * pc[0], k * pc[1]);
    return { x: v.x, y: v.y + y - k * pc[0], z: v.z + z - k * pc[1] };
  }
  if (spin === SPIN.steer) {
    const m = new THREE.Matrix3().fromArray(steerMatrix(steer)), o = BIKE_FIT.steerPivot;
    const w = new THREE.Vector3(v.x - o.x, v.y - o.y, v.z - o.z).applyMatrix3(m);
    return { x: w.x + o.x, y: w.y + o.y, z: w.z + o.z };
  }
  return v;
}

describe('bikeSeat: maten kloppen met het fietsmodel', () => {
  const { frame, wheel } = bikeRideGeometries();

  it('heeft het bspin-attribuut op frame en wiel, met crank, beide pedalen en stuur', () => {
    expect(frame.attributes.bspin).toBeTruthy();
    expect(wheel.attributes.bspin).toBeTruthy();
    for (const spin of [SPIN.crank, SPIN.pedalR, SPIN.pedalL, SPIN.steer]) expect(centroid(frame, spin), `spin ${spin}`).not.toBeNull();
  });

  it('de pedalen van het model liggen in crankfase phase0 op pedal() (rechts) en een halve slag verder (links)', () => {
    const r = centroid(frame, SPIN.pedalR), l = centroid(frame, SPIN.pedalL);
    const pr = pedal(1, BIKE_FIT.phase0), pl = pedal(-1, BIKE_FIT.phase0);
    expect(Math.hypot(r.y - pr.y, r.z - pr.z)).toBeLessThan(0.006);
    expect(Math.hypot(l.y - pl.y, l.z - pl.z)).toBeLessThan(0.006);
    expect(r.x).toBeCloseTo(BIKE_FIT.pedalX, 2);
    expect(l.x).toBeCloseTo(-BIKE_FIT.pedalX, 2);
  });

  it('de shader brengt de pedalen naar pedal(side, crank) voor elke fase; de crank draait om de trapas', () => {
    const r = centroid(frame, SPIN.pedalR), l = centroid(frame, SPIN.pedalL);
    for (let i = 0; i < 8; i++) {
      const crank = (i / 8) * Math.PI * 2;
      const sr = shade(r, SPIN.pedalR, crank, 0), sl = shade(l, SPIN.pedalL, crank, 0);
      const pr = pedal(1, crank), pl = pedal(-1, crank);
      expect(Math.hypot(sr.y - pr.y, sr.z - pr.z)).toBeLessThan(0.006);
      expect(Math.hypot(sl.y - pl.y, sl.z - pl.z)).toBeLessThan(0.006);
    }
    // fase 0: rechterpedaal boven, links onder; een kwart verder staat rechts vóór (−z)
    expect(pedal(1, 0).y).toBeGreaterThan(pedal(-1, 0).y);
    expect(pedal(1, Math.PI / 2).z).toBeLessThan(BIKE_FIT.bb.z - 0.1);
  });

  it('stuur: as door het balhoofd, + = naar links; handvat volgt de shader', () => {
    const g0 = grip(1, 0);
    expect(g0.x).toBeCloseTo(BIKE_FIT.grip.x, 6);
    const left = rotateSteer({ x: 0, y: 0.337, z: -0.9 }, 0.3); // punt vóór het voorwiel
    expect(left.x).toBeLessThan(-0.05);
    const p = { x: 0.2, y: 1, z: -0.25 }, a = rotateSteer(p, 0.4), b = shade(p, SPIN.steer, 0, 0.4);
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(1e-9);
    const pivot = rotateSteer(BIKE_FIT.steerPivot, 0.4);
    expect(Math.hypot(pivot.x - BIKE_FIT.steerPivot.x, pivot.y - BIKE_FIT.steerPivot.y, pivot.z - BIKE_FIT.steerPivot.z)).toBeLessThan(1e-12);
    expect(steerAngle(10)).toBe(BIKE_FIT.maxSteer);
    expect(steerAngle(-10)).toBe(-BIKE_FIT.maxSteer);
    // stuurdelen staan rond het balhoofd/handvat, niet bij het achterwiel
    expect(centroid(frame, SPIN.steer).z).toBeLessThan(-0.2);
  });

  it('enkel boven/achter het pedaal; tenen omlaag onderin de slag', () => {
    for (const crank of [0, 1, 2, 3, 4, 5]) {
      const f = pedalFoot(1, crank), p = pedal(1, crank);
      expect(f.target.y).toBeGreaterThan(p.y + 0.04);
      expect(f.target.z).toBeGreaterThan(p.z);
    }
    expect(pedalFoot(1, Math.PI).pitch).toBeGreaterThan(pedalFoot(1, 0).pitch);
  });

  it('seatLean: meer voorover bij kortere armen', () => {
    const base = { hipY: 0.96, hipZ: 0.165, shoulderUp: 0.69, pivotUp: 0.23 };
    expect(seatLean({ ...base, armLen: 0.53 })).toBeGreaterThan(seatLean({ ...base, armLen: 0.62 }));
  });

  it('bikeRideShader patcht kleur- en dieptemateriaal met gedeelde uniforms', () => {
    const uniforms = bikeRideUniforms();
    for (const m of [new THREE.MeshStandardMaterial({ vertexColors: true }), new THREE.MeshDepthMaterial()]) {
      bikeRideShader(m, 'x', uniforms);
      const sh = { uniforms: {}, vertexShader: THREE.ShaderLib[m.isMeshDepthMaterial ? 'depth' : 'standard'].vertexShader };
      m.onBeforeCompile(sh, null);
      expect(sh.uniforms.uCrank).toBe(uniforms.uCrank);
      expect(sh.vertexShader).toContain('attribute float bspin');
      expect(sh.vertexShader).toContain('uSteerMat * (transformed - uSteerPivot)');
      expect(sh.vertexShader).toContain('bikeMask()'); // variantmasker blijft
    }
  });
});
