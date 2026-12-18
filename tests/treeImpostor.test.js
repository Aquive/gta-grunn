import { describe, it, expect } from 'vitest';
import {
  atlasLayout, atlasBytes, tileRect, impostorView, lodFade, nearLod, failLod, FAIL_SHOW, FAIL_HIDE, treeDist, modelBox, crownNormal, ditherNoise,
  IMPOSTOR_VIEWS, FADE_START, FADE_END, NEAR_SHOW, NEAR_HIDE,
} from '../src/lib/treeImpostor.js';
import { TREE_TYPE_NAMES } from '../src/lib/treeTypes.js';
import { TREE_VARIANTS } from '../src/lib/treeGen.js';

describe('atlasLayout', () => {
  it('alle soorten × varianten × 8 aanzichten passen binnen ~10 MB GPU', () => { // 15 soorten (treurwilg/beuk/rodebeuk, Noorderplantsoen): 9,4 MB
    const L = atlasLayout(TREE_TYPE_NAMES.length * TREE_VARIANTS);
    expect(L.cols * L.rows).toBeGreaterThanOrEqual(TREE_TYPE_NAMES.length * TREE_VARIANTS * IMPOSTOR_VIEWS);
    expect(L.bytes).toBeLessThan(10 * 1024 * 1024);
  });
  it('mipketen ≈ 4/3 van niveau 0', () => {
    expect(atlasBytes(256, 256) / (256 * 256 * 4)).toBeCloseTo(4 / 3, 2);
    expect(atlasBytes(1, 1)).toBe(4);
  });
  it('tegels overlappen niet en blijven binnen 0..1', () => {
    const L = atlasLayout(5);
    const seen = new Set();
    for (let m = 0; m < 5; m++) for (let v = 0; v < IMPOSTOR_VIEWS; v++) {
      const [u0, v0, u1, v1] = tileRect(L, m, v);
      expect(u0).toBeGreaterThanOrEqual(0); expect(v1).toBeLessThanOrEqual(1);
      expect(u1).toBeGreaterThan(u0); expect(v1).toBeGreaterThan(v0);
      const key = `${Math.floor(u0 * L.cols)},${Math.floor(v0 * L.rows)}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });
});

describe('impostorView', () => {
  it('camera op +z van een ongedraaide boom = aanzicht 0', () => {
    expect(impostorView(0, 10, 0)).toMatchObject({ a: 0, t: 0 });
  });
  it('camera op +x = aanzicht 2 (90°), halverwege blendt 50/50', () => {
    expect(impostorView(10, 0, 0).a).toBe(2);
    const h = impostorView(Math.sin(Math.PI / 8), Math.cos(Math.PI / 8), 0);
    expect(h.a).toBe(0); expect(h.b).toBe(1); expect(h.t).toBeCloseTo(0.5, 5);
  });
  it('draaiing van de boom telt mee en wikkelt rond', () => {
    // boom 90° gedraaid, camera op +x → lokaal weer vanaf +z
    expect(impostorView(10, 0, Math.PI / 2).a).toBe(0);
    const w = impostorView(-Math.sin(0.1), Math.cos(0.1), 0); // net links van 0 → tussen 7 en 0
    expect(w.a).toBe(7); expect(w.b).toBe(0);
  });
});

describe('overgang', () => {
  it('fade 0 vóór FADE_START, 1 na FADE_END, monotoon', () => {
    expect(lodFade(FADE_START - 1)).toBe(0);
    expect(lodFade(FADE_END + 1)).toBe(1);
    expect(lodFade((FADE_START + FADE_END) / 2)).toBeCloseTo(0.5);
  });
  it('vertakt model staat aan zolang de shader het nog (deels) toont, ook na 2 m camerastap', () => {
    // verborgen pas boven NEAR_HIDE; tonen al onder NEAR_SHOW (> FADE_END + 2)
    expect(NEAR_SHOW - 2).toBeGreaterThan(FADE_END);
    expect(nearLod(NEAR_HIDE - 0.1, 0)).toBe(0);
    expect(nearLod(NEAR_HIDE + 0.1, 0)).toBe(1);
    expect(nearLod(NEAR_SHOW + 0.1, 1)).toBe(1);
    expect(nearLod(NEAR_SHOW - 0.1, 1)).toBe(0);
  });
  it('treeDist telt camerahoogte half', () => {
    expect(treeDist(3, 4, 0, 0, 0)).toBe(5);
    expect(treeDist(0, 0, 0, 20, 0)).toBe(10);
  });
  it('dither is complementair: model en impostor dekken elke pixel precies één keer', () => {
    for (const f of [0, 0.3, 0.7, 1]) {
      let both = 0, none = 0;
      for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) {
        const n = ditherNoise(x + 0.5, y + 0.5);
        const near = n >= f, imp = n < f;
        if (near && imp) both++; if (!near && !imp) none++;
      }
      expect(both).toBe(0); expect(none).toBe(0);
    }
    // ongeveer uniform verdeeld
    let lo = 0;
    for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) if (ditherNoise(x + 0.5, y + 0.5) < 0.5) lo++;
    expect(lo / 4096).toBeGreaterThan(0.4); expect(lo / 4096).toBeLessThan(0.6);
  });
});

describe('modelBox en crownNormal', () => {
  it('omhullende over alle richtingen met marge', () => {
    const b = modelBox([new Float32Array([0, 0, 0, 3, 5, 4, -1, 10, 0])], 0);
    expect(b.r).toBe(5); expect(b.y0).toBe(0); expect(b.y1).toBe(10);
    expect(modelBox([new Float32Array([1, 2, 0])]).r).toBeGreaterThan(1);
  });
  it('bolnormaal: midden naar de camera, rand opzij/omhoog', () => {
    expect(crownNormal(0, 0, 2, 3)[2]).toBeCloseTo(1);
    expect(crownNormal(2, 0, 2, 3)[0]).toBeCloseTo(1);
    expect(crownNormal(0, 3, 2, 3)[1]).toBeCloseTo(1);
    const out = crownNormal(10, 0, 2, 3); // buiten de ellips: geklemd
    expect(out[0]).toBeCloseTo(1);
  });
});

describe('failLod (noodterugval zonder impostors)', () => {
  it('straal is ruim maar begrensd, ver voorbij de gewone LOD', () => {
    expect(FAIL_SHOW).toBeGreaterThanOrEqual(250);
    expect(FAIL_HIDE).toBeLessThanOrEqual(300);
    expect(FAIL_SHOW).toBeGreaterThan(NEAR_HIDE);
  });
  it('tekent dichtbij, verbergt voorbij de straal', () => {
    expect(failLod(100, 1)).toBe(0);
    expect(failLod(FAIL_HIDE + 1, 0)).toBe(1);
    expect(failLod(1000, 0)).toBe(1);
  });
  it('hysterese: tussen show en hide blijft de vorige stand', () => {
    const mid = (FAIL_SHOW + FAIL_HIDE) / 2;
    expect(failLod(mid, 0)).toBe(0);
    expect(failLod(mid, 1)).toBe(1);
  });
});
