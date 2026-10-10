import { describe, it, expect } from 'vitest';
import { rotationMatrix, createCamera, projectToPixel, distortRadius, undistortRadius, cameraForward } from '../src/lib/photoCamera.js';

// Hulp: angle-axis (OpenSfM: wereld ENU -> camera) voor een camera die horizontaal in kompasrichting `deg` kijkt.
function rotationLooking(deg) {
  // Camera-assen in ENU: z vooruit = (sin, cos, 0), x rechts = (cos, -sin, 0), y omlaag = (0, 0, -1).
  const t = (deg * Math.PI) / 180;
  const R = [[Math.cos(t), -Math.sin(t), 0], [0, 0, -1], [Math.sin(t), Math.cos(t), 0]];
  // matrix -> angle-axis
  const tr = R[0][0] + R[1][1] + R[2][2];
  const th = Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
  const s = 2 * Math.sin(th);
  return [(R[2][1] - R[1][2]) / s * th, (R[0][2] - R[2][0]) / s * th, (R[1][0] - R[0][1]) / s * th];
}

describe('rotationMatrix', () => {
  it('nul-vector is identiteit', () => {
    expect(rotationMatrix([0, 0, 0])).toEqual([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  });
  it('90 graden om z draait x naar y', () => {
    const R = rotationMatrix([0, 0, Math.PI / 2]);
    // R * [1,0,0] = kolom 0
    expect(R[0]).toBeCloseTo(0); expect(R[3]).toBeCloseTo(1); expect(R[6]).toBeCloseTo(0);
  });
});

describe('createCamera / projectToPixel', () => {
  const base = { focal: 0.5, k1: 0, k2: 0, type: 'perspective', width: 2000, height: 1000 };
  it('kijkrichting volgt uit de rotatie (kompas)', () => {
    for (const deg of [0, 90, 231.8]) {
      const cam = createCamera({ ...base, rotation: rotationLooking(deg), position: [0, 2, 0] });
      const f = cameraForward(cam); // game-coords: x oost, z zuid
      const bearing = ((Math.atan2(f[0], -f[2]) * 180) / Math.PI + 360) % 360;
      expect(bearing).toBeCloseTo(deg, 4);
    }
  });
  it('punt recht vooruit landt in het beeldmidden', () => {
    const cam = createCamera({ ...base, rotation: rotationLooking(0), position: [0, 2, 0] });
    const p = projectToPixel(cam, [0, 2, -10]); // noorden = -z
    expect(p[0]).toBeCloseTo(999.5); expect(p[1]).toBeCloseTo(499.5);
  });
  it('bekende pixel: 1 m rechts en 1 m hoger op 10 m afstand', () => {
    const cam = createCamera({ ...base, rotation: rotationLooking(0), position: [0, 2, 0] });
    const p = projectToPixel(cam, [1, 3, -10]);
    // u = f * x/z * max(w,h) = 0.5 * 0.1 * 2000 = 100 px rechts; omhoog = kleinere y
    expect(p[0]).toBeCloseTo(1099.5); expect(p[1]).toBeCloseTo(399.5);
  });
  it('punt achter de camera geeft null', () => {
    const cam = createCamera({ ...base, rotation: rotationLooking(0), position: [0, 2, 0] });
    expect(projectToPixel(cam, [0, 2, 10])).toBeNull();
  });
  it('oost kijkende camera: punt in het oosten centraal', () => {
    const cam = createCamera({ ...base, rotation: rotationLooking(90), position: [5, 1.6, 5] });
    const p = projectToPixel(cam, [25, 1.6, 5]);
    expect(p[0]).toBeCloseTo(999.5); expect(p[1]).toBeCloseTo(499.5);
  });
  it('radiale distorsie verschuift naar buiten bij k1 > 0', () => {
    const cam = createCamera({ ...base, k1: 0.1, rotation: rotationLooking(0), position: [0, 2, 0] });
    const p = projectToPixel(cam, [3, 2, -10]);
    const r = 0.3, d = 1 + 0.1 * r * r;
    expect(p[0]).toBeCloseTo(999.5 + 0.5 * r * d * 2000, 6);
  });
  it('punten buiten het monotone bereik van de distorsie worden verworpen', () => {
    const cam = createCamera({ ...base, k1: -0.3, rotation: rotationLooking(0), position: [0, 2, 0] });
    expect(projectToPixel(cam, [40, 2, -10])).toBeNull();
  });
  it('fisheye-model: punt op de as centraal, schuin punt binnen beeld', () => {
    const cam = createCamera({ ...base, type: 'fisheye', rotation: rotationLooking(0), position: [0, 2, 0] });
    expect(projectToPixel(cam, [0, 2, -5])[0]).toBeCloseTo(999.5);
    const p = projectToPixel(cam, [5, 2, -5]); // 45 graden: theta = pi/4
    expect(p[0]).toBeCloseTo(999.5 + 0.5 * (Math.PI / 4) * 2000, 6);
  });
  it('spherical: equirectangulair, oost-kijkend punt op 3/4 breedte bij kijkrichting noord', () => {
    const cam = createCamera({ ...base, type: 'spherical', rotation: rotationLooking(0), position: [0, 2, 0] });
    const p = projectToPixel(cam, [10, 2, 0]);
    expect(p[0]).toBeCloseTo(1500 - 0.5, 6); expect(p[1]).toBeCloseTo(500 - 0.5, 6);
  });
});

describe('distorsie round-trip', () => {
  it('undistortRadius(distortRadius(r)) = r', () => {
    for (const [k1, k2] of [[0, 0], [-0.05, 0.002], [-0.29, 0.06], [0.1, 0.01]]) {
      for (const r of [0, 0.1, 0.4, 0.8]) {
        const rd = distortRadius(r, k1, k2, 'perspective');
        expect(undistortRadius(rd, k1, k2, 'perspective')).toBeCloseTo(r, 6);
      }
    }
  });
  it('fisheye round-trip', () => {
    for (const r of [0.05, 0.5, 1.5]) {
      const rd = distortRadius(r, -0.02, 0.001, 'fisheye');
      expect(undistortRadius(rd, -0.02, 0.001, 'fisheye')).toBeCloseTo(r, 6);
    }
  });
});
