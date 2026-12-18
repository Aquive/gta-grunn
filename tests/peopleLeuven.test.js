import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  boneLayout, boneTexel, writeBone, framePair, packRGB, unpackRGB, leuvenLook, riderLook, riderBits, riderClip,
  pickPortrait, peopleModel, PED_PARTS, RIDER_PARTS, RIDE_CYCLE, BIKE,
} from '../src/lib/peopleLeuven.js';
import { pickVariant, PARTS } from '../src/lib/people.js';

describe('bottextuur', () => {
  it('drie texels per bot, één rij per frame', () => {
    expect(boneLayout(58, 156)).toEqual({ width: 174, height: 156 });
    expect(boneTexel(2, 5, 1)).toEqual([7, 5]);
  });
  it('writeBone schrijft de bovenste drie matrixrijen (kolom-major bron)', () => {
    const layout = boneLayout(2, 1), data = new Float32Array(layout.width * layout.height * 4);
    // kolom-major: translatie (7, 8, 9), schaal 2
    const e = [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 7, 8, 9, 1];
    writeBone(data, layout, 1, 0, e);
    expect(Array.from(data.slice(12, 16))).toEqual([2, 0, 0, 7]);
    expect(Array.from(data.slice(16, 20))).toEqual([0, 2, 0, 8]);
    expect(Array.from(data.slice(20, 24))).toEqual([0, 0, 2, 9]);
  });
  it('framePair loopt rond', () => {
    expect(framePair(0, 16)).toEqual([0, 1, 0]);
    const [a, b, t] = framePair(0.99, 16);
    expect(a).toBe(15); expect(b).toBe(0); expect(t).toBeCloseTo(0.84, 2);
    expect(framePair(1.25, 4)[0]).toBe(1);
  });
});

describe('modelkeuze', () => {
  it('standaard Leuven, ?mensen=0 = Kenney', () => {
    expect(peopleModel('')).toBe('leuven'); expect(peopleModel('?x=1&mensen=0')).toBe('kenney'); expect(peopleModel('?mensen=1')).toBe('leuven');
  });
});

describe('kleuren verpakken', () => {
  it('drie bytes in één exacte float', () => {
    const p = packRGB([1, 0.5, 0]);
    expect(Number.isInteger(p)).toBe(true);
    expect(p).toBeLessThan(2 ** 24);
    const [r, g, b] = unpackRGB(p);
    expect(r).toBe(1); expect(g).toBeCloseTo(0.5, 2); expect(b).toBe(0);
    expect(new Float32Array([p])[0]).toBe(p); // overleeft een Float32-attribuut
  });
});

describe('uiterlijk', () => {
  it('voetganger: portret 0..3, ouderen portret 2, kleuren lineair', () => {
    for (let id = 0; id < 200; id++) {
      const v = pickVariant(id), L = leuvenLook(v, id);
      expect([0, 1, 2, 3]).toContain(L.portrait);
      for (const c of [...L.coatRGB, ...L.pantsRGB]) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(1); }
    }
    expect(pickPortrait({ ...pickVariant(3, { age: 'elder' }), age: 'elder' }, 3)).toBe(2);
  });
  it('Groningen: een flink deel draagt een regenjas, deterministisch op id', () => {
    let rain = 0;
    for (let id = 0; id < 1000; id++) rain += leuvenLook(pickVariant(id), id).rain ? 1 : 0;
    expect(rain).toBeGreaterThan(200); expect(rain).toBeLessThan(400);
    expect(leuvenLook(pickVariant(42), 42)).toEqual(leuvenLook(pickVariant(42), 42));
  });
  it('fietser: vier berijders, drie fietsen, tassen en framekleuren gespreid', () => {
    const styles = new Set(), bikes = new Set(); let pannier = 0;
    for (let id = 0; id < 400; id++) {
      const r = riderLook(id); styles.add(r.style); bikes.add(r.bike); pannier += r.pannier ? 1 : 0;
      const bits = riderBits(r);
      expect(bits % 4).toBe(r.bike); expect(Boolean(bits & 4)).toBe(r.pannier); expect(Boolean(bits & 8)).toBe(r.rain);
    }
    expect([...styles].sort()).toEqual([0, 1, 2, 3]);
    expect([...bikes].sort()).toEqual([0, 1, 2]);
    expect(pannier).toBeGreaterThan(120); expect(pannier).toBeLessThan(240);
  });
  it('stilstaande fietser zet een voet neer', () => {
    expect(riderClip(0)).toBe('stop'); expect(riderClip(4)).toBe('ride');
  });
  it('accessoire-onderdelen houden de Kenney-maskerbits; fietswielen draaien naadloos', () => {
    for (const k of Object.keys(PARTS)) expect(PED_PARTS[k]).toBe(PARTS[k]);
    expect(new Set(Object.values(RIDER_PARTS)).size).toBe(Object.keys(RIDER_PARTS).length);
    expect(RIDE_CYCLE / (2 * Math.PI * BIKE.wheelR)).toBeCloseTo(BIKE.wheelTurns, 10);
  });
});

describe('gebakken bestanden', () => {
  const load = (name) => {
    const meta = JSON.parse(readFileSync(new URL(`../public/models/people/${name}.json`, import.meta.url)));
    const bin = readFileSync(new URL(`../public/models/people/${name}.bin`, import.meta.url));
    return { meta, bin };
  };
  for (const name of ['leuven-peds', 'leuven-riders']) {
    it(`${name}: buffers passen, indices en botten binnen bereik`, () => {
      const { meta, bin } = load(name);
      const size = { Float32: 4, Uint16: 2, Uint32: 4, Uint8: 1, Int8: 1 };
      for (const b of Object.values(meta.buffers)) expect(b.offset + b.length * size[b.type]).toBeLessThanOrEqual(bin.length);
      const view = (k) => { const b = meta.buffers[k]; const T = { Float32: Float32Array, Uint16: Uint16Array, Uint32: Uint32Array, Uint8: Uint8Array, Int8: Int8Array }[b.type]; return new T(bin.buffer.slice(bin.byteOffset + b.offset, bin.byteOffset + b.offset + b.length * size[b.type])); };
      for (const k of ['index0', 'index1']) expect(view(k).reduce((m, x) => Math.max(m, x), 0)).toBeLessThan(meta.vertexCount);
      expect(view("skinIndex").reduce((m, x) => Math.max(m, x), 0)).toBeLessThan(meta.bones);
      const sw = view('skinWeight');
      for (let v = 0; v < meta.vertexCount; v += 37) expect(sw[v * 4] + sw[v * 4 + 1] + sw[v * 4 + 2] + sw[v * 4 + 3]).toBe(255);
      expect(view('bones').length).toBe(meta.bones * 3 * meta.frames * 4);
      for (const c of Object.values(meta.clips)) expect(c.start + c.frames).toBeLessThanOrEqual(meta.frames);
    });
  }
  it('voetgangers: alle clips van het Kenney-model, pas van leuven.site', () => {
    const { meta } = load('leuven-peds');
    for (const c of ['walk', 'idle', 'push', 'hold', 'drink']) expect(meta.clips[c]).toBeTruthy();
    expect(meta.cycle.walk).toBeCloseTo(1.53, 2);
  });
});
