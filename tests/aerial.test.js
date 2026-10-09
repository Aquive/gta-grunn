import { describe, it, expect } from 'vitest';
import { deflateSync } from 'node:zlib';
import { decodePng, averageFootprintColor, makeAerialSampler, aerialTiles, toHex } from '../src/lib/aerial.js';

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const byte of buf) { c = (crc ^ byte) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(name, body) {
  const out = Buffer.alloc(12 + body.length);
  out.writeUInt32BE(body.length, 0); out.write(name, 4, 'latin1'); body.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + body.length)), 8 + body.length);
  return out;
}
function png(w, h, type, scanlines) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = type;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.from(scanlines))), chunk('IEND', Buffer.alloc(0))]);
}

describe('decodePng', () => {
  it('decodeert een 2x2 RGB-fixture (filter 0 en Sub)', () => {
    // rij 0: filter 0: rood, groen; rij 1: filter 1 (Sub): blauw, dan blauw + (10,20,30)
    const file = png(2, 2, 2, [0, 255, 0, 0, 0, 255, 0, 1, 0, 0, 255, 10, 20, 30]);
    const { width, height, data } = decodePng(file);
    expect([width, height]).toEqual([2, 2]);
    expect([...data]).toEqual([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 10, 20, 29, 255]);
  });
  it('past Up-, Average- en Paeth-filters toe (RGBA)', () => {
    // 1 pixel breed, 4 rijen
    const file = png(1, 4, 6, [0, 10, 20, 30, 255, 2, 5, 5, 5, 0, 3, 10, 10, 10, 0, 4, 1, 1, 1, 0]);
    const { data } = decodePng(file);
    expect([...data.subarray(0, 4)]).toEqual([10, 20, 30, 255]);
    expect([...data.subarray(4, 8)]).toEqual([15, 25, 35, 255]);           // Up
    expect([...data.subarray(8, 12)]).toEqual([17, 22, 27, 127]);          // Average: floor((0 + boven) / 2) + x
    expect([...data.subarray(12, 16)]).toEqual([18, 23, 28, 127]);         // Paeth kiest boven
  });
  it('weigert niet-PNG', () => {
    expect(() => decodePng(Buffer.from('JFIFxxxxxxxx'))).toThrow();
  });
});

describe('averageFootprintColor', () => {
  // testraster 4x4 m: links (x<2) rood, rechts blauw
  const sample = (x) => (x >= 0 && x < 4 ? (x < 2 ? [200, 0, 0] : [0, 0, 100]) : null);
  it('middelt over de pixels binnen de footprint', () => {
    const left = [[0, 0], [2, 0], [2, 4], [0, 4], [0, 0]];
    expect(averageFootprintColor(left, sample, 0.5)).toEqual([200, 0, 0]);
    const all = [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]];
    const [r, , b] = averageFootprintColor(all, sample, 0.5);
    expect(r).toBeCloseTo(100); expect(b).toBeCloseTo(50);
  });
  it('geeft null buiten beeld', () => {
    expect(averageFootprintColor([[10, 0], [12, 0], [12, 2], [10, 2], [10, 0]], sample)).toBeNull();
  });
});

describe('sampler en tegels', () => {
  const bbox = { minLon: 0, minLat: 0, maxLon: 2, maxLat: 2 };
  it('dekt de bbox met 4x4 tegels, noord-west eerst', () => {
    const t = aerialTiles(bbox);
    expect(t).toHaveLength(16);
    expect(t[0].bbox).toEqual([0, 1.5, 0.5, 2]);
    expect(t[15].bbox).toEqual([1.5, 0, 2, 0.5]);
  });
  it('kiest pixel via lon/lat', () => {
    const img = (v) => ({ width: 1, height: 1, data: new Uint8Array([v, 0, 0, 255]) });
    const images = Array.from({ length: 16 }, (_, i) => img(i * 10));
    const s = makeAerialSampler(images, bbox, (x, z) => [x, -z]);
    expect(s(0.1, -1.9)[0]).toBe(0);   // noordwest
    expect(s(1.9, -0.1)[0]).toBe(150); // zuidoost
    expect(s(5, 0)).toBeNull();
  });
  it('toHex', () => expect(toHex([255, 0, 16.4])).toBe('#ff0010'));
});
