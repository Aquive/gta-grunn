import { describe, it, expect } from 'vitest';
import {
  PAVE_RELIEF, KOPPEN, WAAIER, KOPPEN_METERS, WAAIER_METERS, koppenCell, waaierCell, rowBreaks, roundRectSdf, periodicNoise,
  paintKoppen, paintWaaier, encodePave, decodePave, wetFromColor, reliefFade,
} from '../src/lib/pavingRelief.js';
import { edgeDistance, stoneHeight, paintBaksteen, paintTegel, paintKeper, paintKorrel, BAKSTEEN } from '../src/lib/paving.js';

describe('reliëf in het alfakanaal', () => {
  it('stoneHeight: voeg laag, rand loopt op, kop = top', () => {
    expect(stoneHeight(0)).toBeCloseTo(0.3);
    expect(stoneHeight(1, { bevel: 2 })).toBeGreaterThan(0.3);
    expect(stoneHeight(1, { bevel: 2 })).toBeLessThan(stoneHeight(2, { bevel: 2 }));
    expect(stoneHeight(5, { top: 0.9 })).toBeCloseTo(0.9);
  });
  it('edgeDistance telt pixels tot de voeg', () => {
    const idAt = (x) => (x % 10 === 0 ? -1 : Math.floor(x / 10));
    expect(edgeDistance(idAt, 10, 0)).toBe(0);
    expect(edgeDistance(idAt, 11, 0)).toBe(1);
    expect(edgeDistance(idAt, 12, 0)).toBe(2);
    expect(edgeDistance(idAt, 15, 0)).toBe(3);
  });
  it('baksteen: voegen laag, stenen hoog (alfa = hoogte), kleur ongewijzigd ondoorzichtig gebruikt', () => {
    const t = paintBaksteen();
    let joint = 0, stone = 0, nj = 0, ns = 0;
    for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) {
      const a = t.data[(y * t.width + x) * 4 + 3];
      if (y % BAKSTEEN.row === BAKSTEEN.row - 1) { joint += a; nj++; } else if (y % BAKSTEEN.row === 4) { stone += a; ns++; }
    }
    expect(joint / nj).toBeLessThan(100);
    expect(stone / ns).toBeGreaterThan(180);
  });
  it('tegel en keper hebben reliëf, korrel houdt het scheurmasker', () => {
    for (const t of [paintTegel(), paintKeper()]) {
      let mn = 255, mx = 0;
      for (let i = 3; i < t.data.length; i += 4 * 7) { mn = Math.min(mn, t.data[i]); mx = Math.max(mx, t.data[i]); }
      expect(mx - mn).toBeGreaterThan(120);
    }
    const k = paintKorrel();
    let full = 0;
    for (let i = 3; i < k.data.length; i += 4) if (k.data[i] === 255) full++;
    expect(full / (k.data.length / 4)).toBeGreaterThan(0.95);
  });
  it('reliëfdiepte per soort: kinderkopjes het diepst, asfalt het vlakst', () => {
    expect(PAVE_RELIEF.cobble).toBeGreaterThan(PAVE_RELIEF.baksteen);
    expect(PAVE_RELIEF.waaier).toBeGreaterThan(PAVE_RELIEF.tegel);
    expect(PAVE_RELIEF.asfalt).toBeLessThan(PAVE_RELIEF.tegel);
  });
});

describe('kinderkopjes: rijen en boogverband', () => {
  it('rowBreaks sluit elke rij precies op de periode', () => {
    const b = rowBreaks(16, 512, 25, 43, 1);
    expect(b).toHaveLength(16);
    for (const r of b) {
      expect(r[0]).toBe(0); expect(r[r.length - 1]).toBe(512);
      for (let i = 1; i < r.length; i++) expect(r[i] - r[i - 1]).toBeGreaterThan(15);
    }
  });
  it('roundRectSdf: binnen negatief, buiten positief', () => {
    expect(roundRectSdf(0, 0, 10, 5, 2)).toBeLessThan(0);
    expect(roundRectSdf(12, 0, 10, 5, 2)).toBeCloseTo(2);
  });
  it('periodicNoise herhaalt naadloos', () => {
    for (const [x, y] of [[3, 7], [100.5, 20.25], [511, 0]]) expect(periodicNoise(x + 512, y, 8, 512)).toBeCloseTo(periodicNoise(x, y, 8, 512));
  });
  it('koppenCell: rijen langs de straat (u), steen herhaalt met de textuurmaat', () => {
    const a = koppenCell(10, 40), b = koppenCell(10 + KOPPEN.size, 40 + KOPPEN.size);
    expect(a.row).toBe(1); expect(b.row).toBe(a.row); expect(b.i).toBe(a.i);
    expect(Math.abs(a.ly)).toBeLessThanOrEqual(KOPPEN.row / 2);
    expect(KOPPEN_METERS[0]).toBeCloseTo(2.048);
  });
  it('waaierCell: rijen volgen een boog (aan de boogeinden hoger dan in het midden) en herhalen per 1,6 m', () => {
    expect(WAAIER_METERS[0]).toBeCloseTo(1.6);
    // zelfde rij-index: midden op y, aan de rand lager in y (boog buigt naar voren)
    const mid = waaierCell(256, 100), edge = waaierCell(20, 100);
    expect(edge.row).not.toBe(mid.row);
    const c = waaierCell(30, 77), d = waaierCell(30 + WAAIER.size, 77 - WAAIER.size);
    expect(d.row).toBe(c.row); expect(d.i).toBe(c.i);
    expect(edge.cos).toBeLessThan(mid.cos);
  });
  it('geschilderde kinderkopjes: bolle koppen (hoog) en voegen (laag), naadloos aan de randen', () => {
    for (const t of [paintKoppen(), paintWaaier()]) {
      const A = (x, y) => t.data[(y * t.width + x) * 4 + 3];
      let lo = 0, hi = 0;
      for (let i = 0; i < t.width * t.height; i += 13) { const a = t.data[i * 4 + 3]; if (a < 60) lo++; if (a > 180) hi++; }
      expect(lo).toBeGreaterThan(100); expect(hi).toBeGreaterThan(1000);
      // naad: gemiddeld hoogteverschil tussen kolom 0 en 511 niet groter dan tussen twee buurkolommen binnenin
      let seam = 0, inner = 0;
      for (let y = 0; y < t.height; y++) { seam += Math.abs(A(0, y) - A(t.width - 1, y)); inner += Math.abs(A(200, y) - A(201, y)); }
      expect(seam).toBeLessThan(inner * 2.5 + 2000);
    }
  });
});

describe('aPave-codering, natheid en uitdoving', () => {
  it('encodePave/decodePave: type + rust; oude drempels (x,5) blijven kloppen', () => {
    for (let k = 0; k <= 8; k++) for (const q of [false, true]) {
      const v = encodePave(k, q);
      expect(decodePave(v)).toEqual({ kind: k, quiet: q });
      expect(Math.round(v)).toBe(k);
    }
  });
  it('wetFromColor: wit = droog, ×0,72 = nat, begrensd', () => {
    expect(wetFromColor(1)).toBe(0);
    expect(wetFromColor(0.72)).toBeCloseTo(1);
    expect(wetFromColor(0.86)).toBeCloseTo(0.5);
    expect(wetFromColor(0.3)).toBe(1);
  });
  it('reliefFade: vol dichtbij, weg op afstand of bij grove pixels', () => {
    expect(reliefFade(5, 0.002)).toBe(1);
    expect(reliefFade(50, 0.002)).toBe(0);
    expect(reliefFade(5, 0.1)).toBe(0);
    expect(reliefFade(27, 0.002)).toBeGreaterThan(0);
    expect(reliefFade(27, 0.002)).toBeLessThan(1);
  });
});
