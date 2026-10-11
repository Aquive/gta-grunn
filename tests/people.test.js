import { describe, expect, it } from 'vitest';
import {
  vatLayout, vatTexel, dedupeVertices, clusterDecimate, advancePhase, figureClip, selectLod,
  pickVariant, cellPalette, ATLAS, skinRegion, recolorPixels, recolorCell, PEOPLE_LOD, CYCLE,
} from '../src/lib/people.js';

describe('VAT-indeling', () => {
  it('past alle vertices van een frame in rijen van maximaal maxWidth', () => {
    const l = vatLayout(1029, 36, 512);
    expect(l.width).toBe(512);
    expect(l.rowsPerFrame).toBe(3);
    expect(l.height).toBe(108);
  });
  it('gebruikt één rij per frame als de vertices passen', () => {
    const l = vatLayout(900, 10, 2048);
    expect(l).toEqual({ width: 900, rowsPerFrame: 1, height: 10 });
  });
  it('vertex v in frame f ligt op (v mod W, f·rijen + v div W)', () => {
    const l = vatLayout(1029, 36, 512);
    expect(vatTexel(l, 0, 0)).toEqual([0, 0]);
    expect(vatTexel(l, 513, 2)).toEqual([1, 7]);
    expect(vatTexel(l, 1028, 35)).toEqual([4, 107]);
  });
});

describe('dedupeVertices', () => {
  it('voegt vertices met dezelfde sleutel samen en geeft een index terug', () => {
    const { unique, index } = dedupeVertices(['a', 'b', 'a', 'c', 'b', 'a']);
    expect(unique).toEqual([0, 1, 3]);
    expect(Array.from(index)).toEqual([0, 1, 0, 2, 1, 0]);
  });
});

describe('clusterDecimate (verre LOD)', () => {
  // twee driehoeken vlak naast elkaar + één grote driehoek
  const pos = new Float32Array([
    0, 0, 0, 0.01, 0, 0, 0, 0.01, 0, // klein: valt in één cel → weg
    0, 0, 0, 1, 0, 0, 0, 1, 0, // groot
  ]);
  const idx = new Uint16Array([0, 1, 2, 3, 4, 5]);
  it('verwijdert driehoeken die in één cel samenvallen en hergebruikt bestaande vertex-id\'s', () => {
    const out = clusterDecimate(pos, idx, 0.1);
    expect(out.length).toBe(3);
    for (const v of out) expect(v).toBeLessThan(6);
    // vertex 3 en 0 liggen samen: de representant is de laagste id
    expect(Array.from(out)).toEqual([0, 4, 5]);
  });
  it('houdt groepen (lichaam/tas) gescheiden', () => {
    const groups = new Uint8Array([0, 0, 0, 1, 1, 1]);
    const out = clusterDecimate(pos, idx, 0.1, groups);
    expect(Array.from(out)).toEqual([3, 4, 5]);
  });
});

describe('animatiefase', () => {
  it('loopt rond met afgelegde afstand gedeeld door de cycluslengte', () => {
    expect(advancePhase(0.9, CYCLE.walk * 0.2, CYCLE.walk)).toBeCloseTo(0.1);
    expect(advancePhase(0.25, 0, CYCLE.walk)).toBe(0.25);
    expect(advancePhase(0.1, -CYCLE.walk * 0.2, CYCLE.walk)).toBeCloseTo(0.9);
  });
  it('kiest lopen, staan of fietsen', () => {
    expect(figureClip('ped', 1.3)).toBe('walk');
    expect(figureClip('ped', 0)).toBe('idle');
    expect(figureClip('rider', 0)).toBe('ride');
    expect(figureClip('rider', 4)).toBe('ride');
  });
});

describe('LOD-selectie', () => {
  it('dichtbij volledig model, verder vereenvoudigd, heel ver weg niets', () => {
    expect(selectLod(10)).toBe(0);
    expect(selectLod(PEOPLE_LOD.near - 1)).toBe(0);
    expect(selectLod(PEOPLE_LOD.near + 1)).toBe(1);
    expect(selectLod(PEOPLE_LOD.far + 1)).toBe(-1);
  });
});

describe('variaties', () => {
  it('is deterministisch per id', () => {
    expect(pickVariant(17)).toEqual(pickVariant(17));
  });
  it('spreidt over cellen, lengtes binnen ±8 % en een deel met tas of rugzak', () => {
    const cells = new Set(); let bags = 0, packs = 0, lo = Infinity, hi = -Infinity;
    for (let id = 0; id < 400; id++) {
      const v = pickVariant(id);
      cells.add(v.cell);
      lo = Math.min(lo, v.scale); hi = Math.max(hi, v.scale);
      if (v.accessory === 1) packs++;
      if (v.accessory === 2) bags++;
      expect(v.cell).toBeGreaterThanOrEqual(0);
      expect(v.cell).toBeLessThan(ATLAS.cells);
      expect(v.accessoryColor).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(cells.size).toBe(ATLAS.groups.adult[1] - ATLAS.groups.adult[0]); // standaard: volwassenen
    expect(lo).toBeGreaterThanOrEqual(0.92);
    expect(hi).toBeLessThanOrEqual(1.08);
    expect(hi - lo).toBeGreaterThan(0.12);
    expect(packs).toBeGreaterThan(60);
    expect(bags).toBeGreaterThan(20);
    expect(packs + bags).toBeLessThan(250);
  });
  it('geeft elke cel een basisskin en een eigen kleurset; huidtinten zijn divers', () => {
    const skins = new Set(), bases = new Set();
    for (let c = 0; c < ATLAS.cells; c++) {
      const p = cellPalette(c);
      bases.add(p.base); skins.add(p.skin);
      for (const k of ['skin', 'hair', 'top', 'accent', 'pants', 'shoes']) expect(p[k]).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(bases.size).toBe(ATLAS.bases.length);
    expect(skins.size).toBeGreaterThanOrEqual(5);
  });
});

describe('skin-hertinten', () => {
  it('deelt de Kenney-textuur in in hoofd, romp, broek en schoenen', () => {
    expect(skinRegion(0.1, 0.2)).toBe('head');
    expect(skinRegion(0.3, 0.2)).toBe('face');
    expect(skinRegion(0.3, 0.7)).toBe('torso');
    expect(skinRegion(0.8, 0.9)).toBe('pants');
    expect(skinRegion(0.7, 0.3)).toBe('shoes');
    expect(skinRegion(0.8, 0.05)).toBe('shoes');
    expect(skinRegion(0.9, 0.3)).toBe('other');
  });
  it('vervangt huid en kleding op basis van referentiekleuren, laat andere pixels staan', () => {
    // 4×1 pixels: huid (hoofd), haar (hoofd), shirt (romp), oog-wit (romp, geen referentie)
    const w = 4, h = 1;
    const px = new Uint8ClampedArray([245, 148, 111, 255, 32, 16, 16, 255, 255, 255, 255, 255, 30, 160, 120, 255]);
    const regionAt = (x) => (x < 2 ? 'head' : 'torso');
    const refs = { skin: [245, 148, 111], hair: [32, 16, 16], top: [255, 255, 255], accent: [0, 0, 255], pants: [0, 0, 0], shoes: [0, 0, 0] };
    const target = { skin: '#6b4430', hair: '#d8b25a', top: '#203a6b', accent: '#000000', pants: '#000000', shoes: '#000000' };
    recolorPixels(px, w, h, refs, target, (x) => regionAt(x));
    expect(Array.from(px.slice(0, 3))).toEqual([0x6b, 0x44, 0x30]);
    expect(Array.from(px.slice(4, 7))).toEqual([0xd8, 0xb2, 0x5a]);
    expect(Array.from(px.slice(8, 11))).toEqual([0x20, 0x3a, 0x6b]);
    expect(Array.from(px.slice(12, 15))).toEqual([30, 160, 120]);
    expect(px[15]).toBe(255);
  });
  it('maakt haarkleurige pixels in het gezicht (wenkbrauwen) een donkere haartint', () => {
    const px = new Uint8ClampedArray([32, 16, 16, 255]);
    const refs = { skin: [245, 148, 111], hair: [32, 16, 16], top: [0, 0, 0], accent: [0, 0, 0], pants: [0, 0, 0], shoes: [0, 0, 0] };
    recolorPixels(px, 1, 1, refs, { skin: '#000000', hair: '#d8b25a', top: '#000000', accent: '#000000', pants: '#000000', shoes: '#000000' }, () => 'face');
    expect(Array.from(px.slice(0, 3))).toEqual([86, 71, 36]);
  });
});

describe('recolorCell (atlas-worker)', () => {
  it('geeft dezelfde pixels als recolorPixels met de gutter-regio', () => {
    const cell = 32, gutter = 2, inner = cell - 2 * gutter;
    const refs = { skin: [200, 160, 130], hair: [60, 40, 20], top: [30, 90, 200] };
    const pal = { base: 'x', skin: '#8d5524', hair: '#d8b25a', top: '#cc2222' };
    const mk = () => { const a = new Uint8ClampedArray(cell * cell * 4); for (let i = 0; i < a.length; i++) a[i] = (i * 37 + (i >> 5) * 11) % 256; for (let p = 0; p < a.length; p += 12) { a[p] = 200; a[p + 1] = 160; a[p + 2] = 130; } return a; };
    const clamp01 = (v) => Math.min(0.999, Math.max(0, v));
    const want = recolorPixels(mk(), cell, cell, refs, pal, (x, y) => skinRegion(clamp01((x + 0.5 - gutter) / inner), clamp01((y + 0.5 - gutter) / inner)));
    const got = recolorCell(mk(), refs, pal, { cell, gutter });
    expect(Array.from(got)).toEqual(Array.from(want));
    expect(Array.from(got)).not.toEqual(Array.from(mk()));
  });
});

describe('rok en benen (lib + gebakken meting)', () => {
  const leg = (x, kz = 0) => [{ x, y: 0.57, z: 0 }, { x, y: 0.37, z: kz }, { x, y: 0.09, z: kz }];
  it('legClearance: punt in het been negatief, ver ervan positief', async () => {
    const { legClearance } = await import('../src/lib/people.js');
    expect(legClearance({ x: 0.1, y: 0.4, z: 0 }, [leg(0.1)])).toBeLessThan(0);
    expect(legClearance({ x: 0.5, y: 0.4, z: 0 }, [leg(0.1)])).toBeGreaterThan(0.2);
  });
  it('triangleClearance ziet een driehoek die dwars door een been loopt, ook als de hoekpunten vrij zijn', async () => {
    const { triangleClearance } = await import('../src/lib/people.js');
    const tri = [{ x: 0.1, y: 0.4, z: 0.2 }, { x: 0.1, y: 0.4, z: -0.2 }, { x: 0.1, y: 0.5, z: 0.2 }];
    expect(triangleClearance(tri, [leg(0.1)])).toBeLessThan(0);
    expect(triangleClearance(tri.map((p) => ({ ...p, x: 0.4 })), [leg(0.1)])).toBeGreaterThan(0);
  });
  it('gebakken VAT: rok snijdt niet door de benen (LOD 0 > 0, LOD 1 hooguit 5 cm op afstand)', async () => {
    const { readFileSync } = await import('node:fs');
    const meta = JSON.parse(readFileSync(new URL('../public/models/people/people.json', import.meta.url), 'utf8'));
    expect(meta.skirtClearance.lod0).toBeGreaterThan(0);
    expect(meta.skirtClearance.lod1).toBeGreaterThan(-0.05);
  });
});
