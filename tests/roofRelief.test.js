import { describe, expect, it } from 'vitest';
import { roofReliefNormals, CREASE } from '../src/lib/roofRelief.js';

// zadeldak: nok langs x op y = 3, dakvlakken naar z = ±4 (y = 0); 45°-ish helling. Losse driehoeken, CCW van boven.
function gable() {
  const A = [0, 3, 0], B = [6, 3, 0], C = [6, 0, 4], D = [0, 0, 4], E = [6, 0, -4], F = [0, 0, -4];
  return Float32Array.from([...A, ...D, ...C, ...A, ...C, ...B, ...A, ...B, ...E, ...A, ...E, ...F]);
}
const nAt = (n, v) => [n[v * 3], n[v * 3 + 1], n[v * 3 + 2]];

describe('roofReliefNormals', () => {
  it('houdt de nok van een zadeldak scherp (knik > CREASE)', () => {
    const n = roofReliefNormals(gable());
    const south = nAt(n, 0), north = nAt(n, 6);
    expect(south[2]).toBeGreaterThan(0.5);
    expect(north[2]).toBeLessThan(-0.5);
    // binnen één vlak gelijk aan de vlakke normaal (op Int8-afronding na)
    const flat = 3 / 5; // normaal (0, 4, 3) / 5
    expect(south[2]).toBeCloseTo(flat, 1);
  });
  it('met crease 180 middelt het als leuven.site (nok wordt rond)', () => {
    const n = roofReliefNormals(gable(), { crease: 180 });
    const ridge = nAt(n, 0);
    expect(Math.abs(ridge[2])).toBeLessThan(0.05);
    expect(ridge[1]).toBeGreaterThan(0.99);
  });
  it('maakt licht geknikte facetten glad', () => {
    // vlak 1 (y = 0) op x 0..4, vlak 2 stijgt 10° naar −x op x −4..0; gedeelde rand x = 0
    const t = Math.tan((10 * Math.PI) / 180) * 4;
    const P = Float32Array.from([
      0, 0, 0, 0, 0, 4, 4, 0, 0, 4, 0, 0, 0, 0, 4, 4, 0, 4,
      -4, t, 0, -4, t, 4, 0, 0, 0, 0, 0, 0, -4, t, 4, 0, 0, 4,
    ]);
    const n = roofReliefNormals(P);
    expect(CREASE).toBeGreaterThan(10);
    const a = nAt(n, 0); // (0,0,0) in vlak 1: gedeeld met vlak 2 → helt naar +x
    expect(a[0]).toBeGreaterThan(0.02);
    expect(nAt(n, 3)[0]).toBeCloseTo(0, 5); // (4,0,0) alleen in vlak 1
    expect(a[1]).toBeGreaterThan(0.98);
  });
  it('laat naar beneden gerichte driehoeken hun vlakke normaal', () => {
    const P = Float32Array.from([0, 0, 0, 4, 0, 0, 0, 0, 4]); // CW van boven: normaal naar beneden
    const n = roofReliefNormals(P);
    expect(n[1]).toBeCloseTo(-1, 5);
  });
  it('is snel genoeg voor een tegel (200 000 driehoeken)', () => {
    const N = 200000, P = new Float32Array(N * 9);
    for (let i = 0; i < N; i++) {
      const x = (i % 1000) * 2, z = Math.floor(i / 1000) * 2;
      P.set([x, 5, z, x, 5, z + 2, x + 2, 5.1, z], i * 9);
    }
    const t0 = performance.now();
    roofReliefNormals(P);
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});
