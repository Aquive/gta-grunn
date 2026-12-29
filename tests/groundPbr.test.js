import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { PBR_SCANS, PBR_LAYERS, pbrLayerOf, pbrFiles, pbrRatio, hexLinear, meanLinearRgba, budgetCheck } from '../src/lib/groundPbr.js';
import { ANCHORS, PROC_TEX, patchPavingFragment, scanUniformArrays, SCAN_GLSL } from '../src/lib/groundPbrShader.js';

const paving = readFileSync(new URL('../src/groundPaving.js', import.meta.url), 'utf8');
const count = (s, a) => s.split(a).length - 1;

describe('PBR-grond: scans', () => {
  it('elk type hoogstens één laag; winkel, visgraat, korrel en waaier blijven procedureel', () => {
    const seen = PBR_LAYERS.flatMap((n) => PBR_SCANS[n].kinds);
    expect(new Set(seen).size).toBe(seen.length);
    expect(pbrLayerOf(7)).toBe(PBR_LAYERS.indexOf('keper'));
    expect(pbrLayerOf(6)).toBe(PBR_LAYERS.indexOf('asfalt'));
    for (const k of [1, 2, 5, 8]) expect(pbrLayerOf(k)).toBe(-1);
  });
  it('elke scan heeft een bron, maat, gemiddelde en de drie webp-bestanden', () => {
    for (const n of PBR_LAYERS) {
      const s = PBR_SCANS[n];
      expect(s.id).toMatch(/^[a-z0-9_]+$/);
      expect(s.author.length).toBeGreaterThan(2);
      expect(s.meters.every((m) => m > 0.5 && m < 5)).toBe(true);
      expect(s.mean.every((v) => v > 0 && v < 1)).toBe(true);
      for (const f of pbrFiles(n)) expect(existsSync(new URL(`../public/${f}`, import.meta.url))).toBe(true);
    }
  });
  it('kleurfactor brengt het scangemiddelde op het procedurele gemiddelde', () => {
    const mean = [0.1, 0.08, 0.06], r = pbrRatio(mean, '#808080'), p = hexLinear('#808080');
    r.forEach((v, i) => expect(v * mean[i]).toBeCloseTo(p[i], 6));
    expect(pbrRatio([0, 0, 0], '#ffffff').every((v) => v <= 8)).toBe(true);
    expect(pbrRatio([0.1, 0.1, 0.1], [0.2, 0.1, 0.05])).toEqual([2, 1, 0.5]);
    const px = new Uint8Array([255, 0, 255, 255, 0, 0, 0, 255]);
    expect(meanLinearRgba(px)).toEqual([0.5, 0, 0.5]);
  });
  it('uniformarrays: schaal = 1 / meters, keper 45° gedraaid', () => {
    const ratios = Object.fromEntries(PBR_LAYERS.map((n) => [n, [1, 1, 1]]));
    const { xf, ratio } = scanUniformArrays(ratios);
    expect(xf).toHaveLength(PBR_LAYERS.length);
    expect(ratio).toHaveLength(PBR_LAYERS.length);
    const k = xf[PBR_LAYERS.indexOf('keper')];
    expect(k[0]).toBeCloseTo(1 / PBR_SCANS.keper.meters[0]);
    expect(k[2]).toBeCloseTo(Math.SQRT1_2);
    expect(k[3]).toBeCloseTo(Math.SQRT1_2);
  });
  it('budgetcontrole', () => {
    expect(budgetCheck({ fps: 60, ms: 10, calls: 300 }, { fps: 58, ms: 10.6, calls: 302 }).ok).toBe(true);
    expect(budgetCheck({ fps: 60, ms: 10, calls: 300 }, { fps: 55, ms: 10.6, calls: 302 }).ok).toBe(false);
    expect(budgetCheck({ fps: 60, ms: 10, calls: 300 }, { fps: 60, ms: 11.5, calls: 300 }).ok).toBe(false);
  });
});

describe('PBR-grond: shaderpatch', () => {
  it('alle ankers staan precies één keer in groundPaving.js', () => {
    for (const [name, a] of Object.entries(ANCHORS)) expect(count(paving, a), name).toBe(1);
    for (const [k, a] of Object.entries(PROC_TEX)) expect(count(paving, a), `paveTex ${k}`).toBe(1);
  });
  it('patch op de reliëfbron: alle vervangingen gedaan, scancode na paveBlob', () => {
    const out = patchPavingFragment(paving);
    expect(out).toContain('int pL = scanLayer( pk );');
    expect(out).toContain('pScan ? scanH( pL, pmP, pgx, pgy )');
    expect(out).toContain('scanSample( pL, pmP, pgx, pgy, vPaveP.xz, sc, pScanN );');
    expect(out).toContain('} else if ( pDetail > 0.0 ) {');
    expect(out).toContain('pScan ? clamp( pScanN.w, 0.3, 1.0 )');
    // procedurele samplers van de gescande typen zijn weg (textuureenheden), de rest blijft
    expect(out).not.toContain('textureGrad( uPaveKeper, t, tx, ty )');
    expect(out).not.toContain('textureGrad( uPaveKW, vec3( t, 0.0 ), tx, ty )');
    expect(out).toContain('textureGrad( uPaveKW, vec3( t, 1.0 ), tx, ty )'); // boogverband deelt de array met de kinderkopjes
    expect(out.indexOf('float paveBlob( vec2 w ) {')).toBeLessThan(out.indexOf('void scanSample('));
    expect(out.indexOf('void scanSample(')).toBeLessThan(out.indexOf('int pL = scanLayer'));
  });
  it('ontbrekend anker gooit', () => {
    expect(() => patchPavingFragment('void main() {}')).toThrow(/anker/);
  });
  it('scanLayer kent alle typen met een scan', () => {
    for (const n of PBR_LAYERS) for (const k of PBR_SCANS[n].kinds) expect(SCAN_GLSL).toContain(`if ( k == ${k} ) return ${PBR_LAYERS.indexOf(n)};`);
  });
});
