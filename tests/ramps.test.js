import { describe, it, expect } from 'vitest';
import { deflateSync, inflateSync } from 'node:zlib';
import {
  rampLength, rampProfile, createLiftField, deckHeights, groupBridges, maxGrade, defaultDeckHeight, deckDistance, RAMP_GRADE, DECK_RANGE,
} from '../src/lib/ramps.js';
import { liftTriangles, slopeNormals } from '../src/lib/liftGeometry.js';
import { createWaterLevel, DEFAULT_DROP, DROP_MIN, DROP_MAX } from '../src/lib/waterLevel.js';
import { createWaterIndex, rampGroundTriangles } from '../src/lib/rampGround.js';
import { decodeTiff, rasterSampler, quantile, measureQuay, measureBridge, quayProbes, calibrate, localToRD, tilesFor, coverageUrl, BOEZEM_NAP, boezemNap } from '../src/lib/ahn.js';
import { createSurfaceIndex, footprintPose, footprintY } from '../src/lib/surface.js';
import { ROAD, DECK, GROUND } from '../src/layers.js';
import { extractHouseboats, markMovable, movableBridgeLines } from '../src/lib/osmWaterside.js';
import { ORIGIN } from '../src/lib/coords.js';

// Brug over een gracht langs de x-as: weg langs z, gracht 10 m breed.
const canal = { id: 1, line: [[-200, 0], [200, 0]], width: 10 };
const bridge = { x: 0, z: 0, rot: Math.PI / 2, length: 14, width: 6, movable: true };

describe('rampProfile / rampLength', () => {
  it('H op het dek, 0 vanaf R, monotoon dalend en glad', () => {
    const H = 1.2, R = rampLength(H);
    expect(rampProfile(-1, H, R)).toBe(H);
    expect(rampProfile(0, H, R)).toBe(H);
    expect(rampProfile(R, H, R)).toBe(0);
    expect(rampProfile(R + 5, H, R)).toBe(0);
    let prev = H;
    for (let d = 0; d <= R; d += 0.25) { const y = rampProfile(d, H, R); expect(y).toBeLessThanOrEqual(prev + 1e-12); prev = y; }
  });
  it('helling nergens steiler dan RAMP_GRADE (≤ 6 %)', () => {
    for (const H of [0.5, 1, 1.5, 3]) {
      const R = rampLength(H);
      let worst = 0;
      for (let d = 0; d < R; d += 0.1) worst = Math.max(worst, (rampProfile(d, H, R) - rampProfile(d + 0.1, H, R)) / 0.1);
      expect(worst).toBeLessThanOrEqual(RAMP_GRADE + 1e-3);
      expect(worst).toBeLessThan(0.06);
    }
  });
});

describe('brughoogtes', () => {
  it('heuristiek: beweegbaar 1,2 m, vast 1,0 m, lang vast hoger', () => {
    expect(defaultDeckHeight({ length: 14, movable: true })).toBeCloseTo(1.2);
    expect(defaultDeckHeight({ length: 14 })).toBeCloseTo(1.0);
    expect(defaultDeckHeight({ length: 40 })).toBeGreaterThan(1.2);
    expect(defaultDeckHeight({ length: 10, name: 'Herebrug' })).toBeCloseTo(1.2);
  });
  it('AHN-waarde wint: beweegbaar op de gemeten 2,2–2,5 m (Herebrug/Emmabrug), vast tot 8 m (Laan 1940-1945)', () => {
    const [a, b] = deckHeights([{ ...bridge, h: 2.4 }, { x: 500, z: 0, rot: 0, length: 20, width: 6, h: 7.8 }]);
    expect(a).toBeCloseTo(2.4);
    expect(b).toBeCloseTo(7.8);
    // alleen uitschieters worden begrensd
    const [c, d] = deckHeights([{ ...bridge, h: 9 }, { x: 500, z: 0, rot: 0, length: 20, width: 6, h: 12 }]);
    expect(c).toBe(DECK_RANGE.movable[1]);
    expect(d).toBe(DECK_RANGE.fixed[1]);
  });
  it('oprit sluit naadloos aan op een hoge brug: continu, ≤ 5 % langs de as, geen trede bij het dek', () => {
    for (const h of [2.5, 7.8]) {
      const br = { x: 0, z: 0, rot: 0, length: 10, width: 10, h };
      const f = createLiftField([br]);
      const H = f.ramps[0].H, R = f.ramps[0].R;
      expect(H).toBeCloseTo(h);
      expect(maxGrade(f.lift, [0, 0], [5 + R + 10, 0], 0.25)).toBeLessThanOrEqual(RAMP_GRADE + 1e-3);
      expect(f.lift(5.01, 0)).toBeCloseTo(H, 3); // net naast het dek: geen knik/trede
      expect(f.lift(5 + R + 1, 0)).toBe(0);
    }
  });
  it('stukken van één brug (rijbaan + stoepen) krijgen één hoogte', () => {
    const pieces = [
      { x: 0, z: 0, rot: Math.PI / 2, length: 14, width: 6, h: 1.1 },
      { x: 4.5, z: 0, rot: Math.PI / 2, length: 14, width: 2 },
      { x: 300, z: 0, rot: Math.PI / 2, length: 14, width: 6 },
    ];
    const g = groupBridges(pieces);
    expect(g[0]).toBe(g[1]);
    expect(g[2]).not.toBe(g[0]);
    const H = deckHeights(pieces);
    expect(H[1]).toBeCloseTo(1.1); // gemeten waarde van de groep
    expect(H[2]).toBeCloseTo(1.0);
    // los gemapte stoep naast een beweegbare rijbaan: hele brug in de beweegbare band (≤ DECK_RANGE.movable[1])
    const hb = deckHeights([{ ...pieces[0], movable: true, h: 2.5 }, { ...pieces[1], h: 6 }]);
    expect(hb).toEqual([DECK_RANGE.movable[1], DECK_RANGE.movable[1]]);
  });
});

describe('createLiftField', () => {
  const field = createLiftField([bridge]);
  const H = field.ramps[0].H;
  it('dek op H, ver weg 0, continu', () => {
    expect(field.lift(0, 0)).toBeCloseTo(H);
    expect(field.lift(0, 6.9)).toBeCloseTo(H); // tot het einde van het dek (2 m oplegging)
    expect(field.lift(0, 200)).toBe(0);
    expect(field.lift(500, 500)).toBe(0);
    expect(Math.abs(field.lift(0, 7.01) - field.lift(0, 7))).toBeLessThan(0.01);
  });
  it('oprit langs de weg en langs de kade ≤ 6 %', () => {
    expect(maxGrade(field.lift, [0, 0], [0, 80])).toBeLessThan(0.06);
    expect(maxGrade(field.lift, [-80, 6], [80, 6])).toBeLessThan(0.06);
    expect(maxGrade(field.lift, [-60, -60], [60, 60])).toBeLessThan(0.06);
  });
  it('touches: zones rond de brug', () => {
    expect(field.touches(-1, 1, -1, 1)).toBe(true);
    expect(field.touches(300, 310, 300, 310)).toBe(false);
    expect(field.zones).toHaveLength(1);
  });
  it('hoge vaste brug: lang langs de weg, korter opzij', () => {
    const f = createLiftField([{ x: 0, z: 0, rot: 0, length: 20, width: 6, h: 3 }]);
    const r = f.ramps[0];
    expect(r.H).toBe(3);
    expect(f.lift(10 + r.R * 0.9, 0)).toBeGreaterThan(0); // langs de weg nog op de oprit
    expect(f.lift(0, 3.6 + r.R * 0.6)).toBe(0); // dwars al beneden
    expect(maxGrade(f.lift, [0, 0], [100, 0])).toBeLessThan(0.06);
    expect(deckDistance(0, 10, { x: 0, z: 0, rot: 0, length: 20, width: 6 }, 2)).toBeCloseTo((10 - 3.6) * 2);
  });
});

describe('surfaceY met oprit', () => {
  const city = { roads: [{ group: 'road', width: 6, points: [[0, -80], [0, 80]] }], bridges: [bridge] };
  const f = createSurfaceIndex(city);
  const H = createLiftField([bridge]).ramps[0].H;
  it('laaghoogte + oprit', () => {
    expect(f(0, 0)).toBeCloseTo(DECK + H > ROAD + H ? DECK + H : ROAD + H); // rijbaan op het dek
    expect(f(0, 0)).toBeCloseTo(ROAD + H);
    expect(f(0, 79)).toBeCloseTo(ROAD);
    expect(f(30, 79)).toBeCloseTo(GROUND);
  });
  it('rijden over de oprit: hoogte verandert per frame weinig (geen glitches)', () => {
    let prev = f(0, 80), worst = 0;
    for (let z = 80; z >= -80; z -= 0.4) { const y = f(0, z); worst = Math.max(worst, Math.abs(y - prev)); prev = y; } // ~24 m/s bij 60 fps
    expect(worst).toBeLessThan(0.03);
  });
  it('footprintPose: neus omhoog op de oprit, vlak erbuiten', () => {
    const R = createLiftField([bridge]).ramps[0].R;
    const up = footprintPose(0, 7 + R / 2, 0, 1.3, 0.8, f); // heading 0 = −z = richting brug
    expect(up.pitch).toBeGreaterThan(0.01);
    expect(up.pitch).toBeLessThan(Math.atan(0.06));
    expect(up.y).toBeLessThanOrEqual(up.max);
    const flat = footprintPose(0, 79, 0, 1.3, 0.8, f);
    expect(flat.pitch).toBe(0);
    expect(footprintY(0, 79, 0, 1.3, 0.8, f)).toBeCloseTo(ROAD);
  });
});

describe('liftTriangles', () => {
  const field = createLiftField([bridge]);
  it('driehoeken buiten de zones blijven ongewijzigd', () => {
    const pos = new Float32Array([500, 0.1, 500, 510, 0.1, 500, 500, 0.1, 510]);
    const res = liftTriangles(pos, {}, field.lift, field.touches);
    expect(res.changed).toBe(false);
    expect(res.pos).toBe(pos);
  });
  it('lange strook over de oprit wordt verdeeld en volgt het veld; attributen meegeïnterpoleerd', () => {
    // rijbaan (3 m breed) van z = −60 tot 60 als twee driehoeken
    const pos = new Float32Array([-3, ROAD, -60, 3, ROAD, -60, 3, ROAD, 60, -3, ROAD, -60, 3, ROAD, 60, -3, ROAD, 60]);
    const uv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
    const res = liftTriangles(pos, { uv: { array: uv, itemSize: 2 } }, field.lift, field.touches, 2);
    expect(res.changed).toBe(true);
    expect(res.pos.length / 9).toBeGreaterThan(100);
    for (let i = 0; i < res.pos.length; i += 3) {
      const x = res.pos[i], y = res.pos[i + 1], z = res.pos[i + 2];
      expect(y).toBeCloseTo(ROAD + field.lift(x, z), 5);
    }
    expect(res.attrs.uv.array.length / 2).toBe(res.pos.length / 3);
    for (const v of res.attrs.uv.array) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
    // horizontale randen in de zone ≤ 2 m
    for (let t = 0; t < res.pos.length; t += 9) {
      const xs = [res.pos[t], res.pos[t + 3], res.pos[t + 6]], zs = [res.pos[t + 2], res.pos[t + 5], res.pos[t + 8]];
      if (!field.touches(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs))) continue;
      for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) {
        const d = Math.hypot(res.pos[t + a] - res.pos[t + b], res.pos[t + a + 2] - res.pos[t + b + 2]);
        expect(d).toBeLessThanOrEqual(2 + 1e-6);
      }
    }
  });
  it('slopeNormals: hellende vlakken krijgen hun vlaknormaal (omhoog)', () => {
    const pos = new Float32Array([0, 0, 0, 0, 1, -10, 1, 0, 0]);
    const n = slopeNormals(pos, new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]));
    expect(n[1]).toBeGreaterThan(0.99);
    expect(n[2]).toBeGreaterThan(0.05); // kantelt naar +z (helling loopt op naar −z)
  });
});

describe('waterLevel', () => {
  it('zonder metingen overal het standaardpeil', () => {
    const f = createWaterLevel();
    expect(f(0, 0)).toBe(-DEFAULT_DROP);
    expect(f.constant).toBe(true);
  });
  it('glad veld uit metingen, begrensd tot 1,5–3 m', () => {
    const f = createWaterLevel([[0, 0, 2.8], [100, 0, 2.8], [2000, 0, 1.0]]);
    expect(f(50, 0)).toBeCloseTo(-2.8, 1);
    expect(f(2000, 0)).toBeCloseTo(-DROP_MIN, 1);
    for (let x = -300; x < 2500; x += 37) {
      const y = f(x, 40);
      expect(-y).toBeGreaterThanOrEqual(DROP_MIN - 1e-6);
      expect(-y).toBeLessThanOrEqual(DROP_MAX + 1e-6);
      expect(Math.abs(f(x + 1, 40) - y)).toBeLessThan(0.05); // geen treden in het water
    }
  });
});

describe('rampGroundTriangles', () => {
  const field = createLiftField([bridge]);
  const water = createWaterIndex([canal]);
  const tris = rampGroundTriangles(field.zones, field.lift, water, { cell: 2 });
  it('bedekt het land rond de oprit, hoogte = veld, niet boven het water', () => {
    expect(tris.length).toBeGreaterThan(9 * 100);
    for (let i = 0; i < tris.length; i += 3) {
      const x = tris[i], y = tris[i + 1], z = tris[i + 2];
      expect(y).toBeCloseTo(field.lift(x, z), 5);
      expect(Math.abs(z)).toBeGreaterThanOrEqual(5 - 1e-3); // gracht: |z| < 5 is water
    }
  });
  it('normalen omhoog (tegen de klok in van boven)', () => {
    for (let t = 0; t < Math.min(tris.length, 900); t += 9) {
      const ux = tris[t + 3] - tris[t], uz = tris[t + 5] - tris[t + 2], vx = tris[t + 6] - tris[t], vz = tris[t + 8] - tris[t + 2];
      expect(uz * vx - ux * vz).toBeGreaterThanOrEqual(-1e-6);
    }
  });
  it('waterindex: in het water en dichtstbijzijnde oever', () => {
    expect(water.inWater(10, 2)).toBe(true);
    expect(water.inWater(10, 7)).toBe(false);
    const s = water.nearestShore(10, 3.5);
    expect(Math.abs(s[1])).toBeCloseTo(5, 5);
  });
});

/** Minimale TIFF (float32, 1 strip) voor de lezer: ongecomprimeerd of Deflate + predictor 3. */
function makeTiff(w, h, values, { deflate = false } = {}) {
  let body;
  if (deflate) {
    const rows = [];
    for (let y = 0; y < h; y++) {
      const bytes = new Uint8Array(w * 4), dv = new DataView(new ArrayBuffer(4));
      for (let x = 0; x < w; x++) { dv.setFloat32(0, values[y * w + x], false); for (let b = 0; b < 4; b++) bytes[b * w + x] = dv.getUint8(b); }
      for (let i = bytes.length - 1; i > 0; i--) bytes[i] = (bytes[i] - bytes[i - 1]) & 0xff;
      rows.push(bytes);
    }
    const raw = new Uint8Array(w * h * 4);
    rows.forEach((r, i) => raw.set(r, i * w * 4));
    body = new Uint8Array(deflateSync(raw));
  } else {
    body = new Uint8Array(w * h * 4);
    const dv = new DataView(body.buffer);
    values.forEach((v, i) => dv.setFloat32(i * 4, v, true));
  }
  const tags = [[256, 3, w], [257, 3, h], [258, 3, 32], [259, 3, deflate ? 8 : 1], [273, 4, 0], [277, 3, 1], [278, 3, h], [279, 4, body.length], [317, 3, deflate ? 3 : 1], [339, 3, 3]];
  const ifdSize = 2 + tags.length * 12 + 4, dataOff = 8 + ifdSize;
  const buf = new Uint8Array(dataOff + body.length), dv = new DataView(buf.buffer);
  dv.setUint16(0, 0x4949); dv.setUint16(2, 42, true); dv.setUint32(4, 8, true); dv.setUint16(8, tags.length, true);
  tags.forEach(([tag, type, val], i) => {
    const e = 10 + i * 12;
    dv.setUint16(e, tag, true); dv.setUint16(e + 2, type, true); dv.setUint32(e + 4, 1, true);
    const v = tag === 273 ? dataOff : val;
    if (type === 3) dv.setUint16(e + 8, v, true); else dv.setUint32(e + 8, v, true);
  });
  buf.set(body, dataOff);
  return buf;
}

describe('AHN', () => {
  const vals = Array.from({ length: 12 }, (_, i) => (i === 5 ? 3.4028234663852886e38 : i * 0.25 - 1));
  it('decodeTiff: ongecomprimeerd en Deflate met floating-point predictor', () => {
    for (const deflate of [false, true]) {
      const t = decodeTiff(makeTiff(4, 3, vals, { deflate }), (b) => new Uint8Array(inflateSync(b)));
      expect([t.width, t.height]).toEqual([4, 3]);
      expect(t.data[0]).toBeCloseTo(-1);
      expect(t.data[11]).toBeCloseTo(1.75);
      expect(Number.isNaN(t.data[5])).toBe(true); // nodata
    }
  });
  it('rasterSampler: rij 0 = noord', () => {
    const s = rasterSampler({ width: 2, height: 2, data: new Float32Array([1, 2, 3, 4]) }, [0, 0, 2, 2]);
    expect(s(0.5, 1.5)).toBe(1);
    expect(s(1.5, 0.5)).toBe(4);
    expect(Number.isNaN(s(5, 5))).toBe(true);
  });
  it('quantile negeert NaN', () => {
    expect(quantile([NaN, 1, 3, 2], 0.5)).toBe(2);
    expect(Number.isNaN(quantile([NaN], 0.5))).toBe(true);
  });
  it('localToRD: oorsprong in Groningen, oost = +x, zuid = −y', () => {
    const o = localToRD(0, 0), e = localToRD(100, 0), s = localToRD(0, 100);
    expect(o.x).toBeGreaterThan(232000); expect(o.x).toBeLessThan(236000);
    expect(o.y).toBeGreaterThan(580000); expect(o.y).toBeLessThan(584000);
    expect(e.x - o.x).toBeCloseTo(100, -1);
    expect(o.y - s.y).toBeCloseTo(100, -1);
    expect(ORIGIN.lat).toBeGreaterThan(53);
    expect(tilesFor([o], 1).length).toBeGreaterThanOrEqual(1);
    expect(coverageUrl('dtm_05m', [0, 0, 250, 250])).toContain('COVERAGEID=dtm_05m');
  });
  // synthetische stad: kade op NAP +1,8 (muur) aan de noordkant, talud aan de zuidkant
  const dtm = (x, z) => (Math.abs(z) < 5 ? NaN : z < 0 ? 1.8 : Math.min(1.8, -0.9 + (z - 5) * 0.6));
  it('measureQuay: muur vs talud, kade boven het peil', () => {
    const north = measureQuay({ x: 0, z: -5, nx: 0, nz: -1 }, dtm);
    const south = measureQuay({ x: 0, z: 5, nx: 0, nz: 1 }, dtm);
    expect(north.kind).toBe('w');
    expect(south.kind).toBe('t');
    expect(north.drop).toBeCloseTo(1.8 - BOEZEM_NAP.eems, 2); // (0, −5) ligt in de Diepenring: Eemsboezem
    expect(measureQuay({ x: -1000, z: 0, nx: 0, nz: -1 }, (x, z) => dtm(x + 1000, z)).drop).toBeCloseTo(1.8 + 0.93, 2); // Hoendiep: Electra
    expect(measureQuay({ x: 0, z: 0, nx: 0, nz: 0 }, () => NaN)).toBeNull();
  });
  it('measureBridge: dek (DSM) min kade', () => {
    const dsm = (x, z) => (Math.abs(x) < 3 && Math.abs(z) < 7 ? 3.0 : dtm(x, z));
    expect(measureBridge(bridge, dsm, dtm, 1.8)).toBeCloseTo(1.2, 5);
    expect(Number.isNaN(measureBridge(bridge, () => NaN, dtm, 1.8))).toBe(true);
  });
  it('calibrate: oevertypes per strook, kadepunten, brughoogte', () => {
    const city = { water: [canal], bridges: [bridge] };
    const dsm = (x, z) => (Math.abs(x) < 3 && Math.abs(z) < 7 ? 3.0 : dtm(x, z));
    const cal = calibrate(city, { dtm, dsm });
    expect(cal.banks.get(0)).toMatch(/^[tw]+$/);
    expect(cal.banks.get(0)).toContain('t');
    expect(cal.banks.get(0)).toContain('w');
    expect(cal.quayDrop.length).toBeGreaterThan(5);
    expect(cal.bridgeH[0]).toBeGreaterThan(1.1); // dek 3,0 − kademediaan (muur 1,8 / taludtop ~1,5)
    expect(cal.bridgeH[0]).toBeLessThan(1.5);
    expect(quayProbes([canal]).length).toBeGreaterThan(20);
  });
});

describe('OSM aan de waterkant', () => {
  const nodes = new Map([[1, { lat: 53.2194, lon: 6.5665 }], [2, { lat: 53.2194, lon: 6.5667 }], [3, { lat: 53.21945, lon: 6.5667 }], [4, { lat: 53.21945, lon: 6.5665 }]]);
  it('woonboot als georiënteerde rechthoek', () => {
    const data = { nodes, ways: [{ id: 9, tags: { building: 'houseboat' }, nodeIds: [1, 2, 3, 4, 1] }, { id: 10, tags: { building: 'yes' }, nodeIds: [1, 2, 3, 1] }] };
    const [hb, ...rest] = extractHouseboats(data);
    expect(rest).toHaveLength(0);
    expect(hb.l).toBeGreaterThan(hb.w);
    expect(hb.l).toBeCloseTo(13.3, 0);
    expect(Math.abs(Math.cos(hb.rot))).toBeCloseTo(1, 3);
  });
  it('beweegbare brug markeren', () => {
    const data = { nodes, ways: [{ id: 1, tags: { highway: 'primary', bridge: 'movable', 'bridge:movable': 'bascule' }, nodeIds: [1, 2] }] };
    const lines = movableBridgeLines(data);
    const brs = [{ x: 6, z: 0 }, { x: 6, z: 40 }];
    expect(markMovable(brs, lines)).toBe(1);
    expect(brs[0].movable).toBe(true);
    expect(brs[1].movable).toBeUndefined();
  });
});
