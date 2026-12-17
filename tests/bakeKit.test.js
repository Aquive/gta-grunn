// Bouwkit voor gebakken panden (scripts/bake/kit.mjs) en de GLB-schrijver/-lezer (src/lib/glb.js).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createKit, polygonNormal, steppedProfile, hexRgb, MATERIALS, gableOutline } from '../scripts/bake/kit.mjs';
import { ShapeUtils } from 'three';
import { parseTtf, contourPath, BAKE_FONTS } from '../scripts/bake/ttf.mjs';
import { writeGlb, readGlb } from '../src/lib/glb.js';

/** Aantal driehoeken waarvan de winding tegen de vertexnormaal in wijst. */
function windingDisagrees(prim) {
  const P = prim.positions, N = prim.normals, I = prim.indices;
  let bad = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (Math.hypot(nx, ny, nz) < 1e-9) continue;
    if (nx * N[a * 3] + ny * N[a * 3 + 1] + nz * N[a * 3 + 2] < 0) bad++;
  }
  return bad;
}

describe('bouwkit', () => {
  it('doos: 12 driehoeken, normalen naar buiten', () => {
    const k = createKit();
    k.node('t').box(0, 1, 0, 2, 2, 2, 'ff0000');
    const p = k.build().nodes[0].prims[0];
    expect(p.indices.length / 3).toBe(12);
    expect(windingDisagrees(p)).toBe(0);
    expect([...p.colors.slice(0, 3)]).toEqual([255, 0, 0]);
  });

  it('muur met gat: dagkanten en voorvlak naar buiten, geen vlak in het gat', () => {
    const k = createKit();
    k.node('t').slab([[0, 0], [4, 0], [4, 3], [0, 3]], 0, 0.2, '884422', { holes: [[[1, 1], [2, 1], [2, 2], [1, 2]]] });
    const p = k.build().nodes[0].prims[0];
    expect(windingDisagrees(p)).toBe(0);
    const P = p.positions, I = p.indices;
    for (let t = 0; t < I.length; t += 3) {
      const ids = [I[t], I[t + 1], I[t + 2]];
      if (ids.some((i) => Math.abs(P[i * 3 + 2] - 0.2) > 1e-6)) continue;
      const cx = ids.reduce((s, i) => s + P[i * 3], 0) / 3, cy = ids.reduce((s, i) => s + P[i * 3 + 1], 0) / 3;
      expect(cx > 1 && cx < 2 && cy > 1 && cy < 2).toBe(false);
    }
  });

  it('lijst, staaf, draaiprofiel, schuine lijst en spiegelen houden de winding goed', () => {
    const k = createKit();
    k.node('t');
    k.ledge(0, 3, 1, steppedProfile([[0.1, 0.1], [0.3, 0.2]]), 'eeeeee');
    k.rod([0, 0, 0], [0, 2, 0.5], 0.05, '111111');
    k.turned(1, 0, 0, [[0, 0.2], [0.3, 0.1], [0.5, 0]], '333333');
    k.mirror(0, () => k.box(1, 1, 0, 0.5, 0.5, 0.5, '00ff00'));
    k.ledgeAlong(0, 0, 2, 1, [[0, 0], [0.2, 0], [0.2, 0.1], [0, 0.1]], 'cccccc');
    for (const p of k.build().nodes[0].prims) expect(windingDisagrees(p)).toBe(0);
  });

  it('venster: kozijn en roeden in schrijnwerk, één glasvlak, materiaal terug', () => {
    const k = createKit();
    k.node('t').pane(0, 1, 2.5, 1.2, { cols: 3, rows: 4, rail: 1.75 });
    const byMat = Object.fromEntries(k.build().nodes[0].prims.map((p) => [p.material, p]));
    expect(byMat.glas.indices.length / 3).toBe(2);
    expect(byMat.schrijnwerk.indices.length / 3).toBeGreaterThan(12 * 8);
    expect(k.material).toBe('baksteen');
  });

  it('knopen en materialen, hexRgb, Newell-normaal', () => {
    const k = createKit();
    k.node('a').box(0, 0, 0, 1, 1, 1, 'ffffff');
    k.node('b').mat('glas').box(0, 0, 0, 1, 1, 1, '000000');
    const m = k.build();
    expect(m.nodes.map((n) => n.name)).toEqual(['a', 'b']);
    expect(m.nodes[1].prims[0].material).toBe('glas');
    expect(() => k.mat('chocola')).toThrow();
    expect(hexRgb('#0a0b0c')).toEqual([10, 11, 12]);
    expect(polygonNormal([[0, 0, 0], [1, 0, 0], [1, 1, 0]])).toEqual([0, 0, 1]);
    expect(Object.keys(MATERIALS)).toEqual(expect.arrayContaining(['baksteen', 'natuursteen', 'schrijnwerk', 'glas', 'ijzer']));
  });
});

describe('GLB', () => {
  it('schrijven en teruglezen geeft dezelfde knopen, materialen en geometrie', () => {
    const k = createKit();
    k.node('gevel').box(0, 1, 0, 2, 2, 0.2, 'a0522d');
    k.mat('glas').box(0, 1, 0.2, 1, 1, 0.01, '223344');
    const model = k.build();
    const glb = writeGlb(model);
    expect(new DataView(glb.buffer).getUint32(0, true)).toBe(0x46546c67);
    expect(glb.length % 4).toBe(0);
    const back = readGlb(glb);
    expect(back.nodes.map((n) => n.name)).toEqual(['gevel']);
    expect(back.materials.map((m) => m.name)).toEqual(Object.keys(MATERIALS));
    const src = model.nodes[0].prims, got = back.nodes[0].prims;
    expect(got.map((p) => p.material)).toEqual(src.map((p) => p.material));
    for (let i = 0; i < src.length; i++) {
      expect([...got[i].positions]).toEqual([...src[i].positions]);
      expect([...got[i].indices]).toEqual([...src[i].indices]);
      expect([...got[i].colors]).toEqual([...src[i].colors]);
    }
    expect(back.json.bufferViews.some((v) => v.byteStride === 4)).toBe(true);
  });
});

describe('TrueType', () => {
  const file = path.resolve(import.meta.dirname, '../.cache/fonts', BAKE_FONTS.lobster.file);
  it.skipIf(!fs.existsSync(file))('Lobster: o heeft een gat, tekst wordt letters op de gevraagde breedte', () => {
    const f = parseTtf(new Uint8Array(fs.readFileSync(file)));
    expect(f.contours(f.glyphIndex('o')).length).toBe(2);
    expect(f.advance(f.glyphIndex('m'))).toBeGreaterThan(f.advance(f.glyphIndex('i')));
    const k = createKit();
    k.node('t').mat('neon');
    expect(k.sign('Drie', 0, 0, 0, { font: f, fit: 2 }).width).toBeCloseTo(2, 5);
    expect(k.stats().tris).toBeGreaterThan(100);
  });
  it('contourPath: impliciete punten tussen twee krommepunten', () => {
    const cmds = contourPath([{ x: 0, y: 0, on: true }, { x: 1, y: 1, on: false }, { x: 2, y: 1, on: false }, { x: 3, y: 0, on: true }]);
    expect(cmds[0]).toEqual(['M', 0, 0]);
    expect(cmds[1]).toEqual(['Q', 1, 1, 1.5, 1]);
    expect(cmds[2]).toEqual(['Q', 2, 1, 3, 0]);
  });
});

describe('geveltoppen', () => {
  for (const kind of ['klok', 'hals', 'trap']) {
    it(`${kind}: tegen de klok in, binnen de breedte, top op de gevraagde hoogte, bruikbaar als plaat`, () => {
      const o = gableOutline(kind, { x0: 0, x1: 7, y0: 12, top: 17, neck: 3 });
      expect(ShapeUtils.area(o.map(([x, y]) => ({ x, y })))).toBeGreaterThan(0);
      expect(Math.max(...o.map((p) => p[1]))).toBeCloseTo(17, 5);
      expect(Math.min(...o.map((p) => p[1]))).toBeCloseTo(12, 5);
      for (const [x] of o) { expect(x).toBeGreaterThanOrEqual(-1e-9); expect(x).toBeLessThanOrEqual(7 + 1e-9); }
      const k = createKit();
      k.node('t').mat('baksteen').slab(o, 0, 0.14, '804030');
      const prim = k.build().nodes[0].prims[0];
      expect(windingDisagrees(prim)).toBe(0);
    });
  }
});
