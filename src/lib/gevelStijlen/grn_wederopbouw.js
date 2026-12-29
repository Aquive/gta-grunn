// Wederopbouw, ~1945–1965 (binnenstad-noord na 1945, Oosterparkwijk-zuid, Selwerd): lichte, gele tot beige baksteen,
// regelmatige stalen ramen in een betonnen raster, betonnen vloerbanden en lateien, plat dak met betonnen daktrim.
// Naar Volta's stijlbestanden (MIT, Copyright (c) 2026 jcllobet).
import { built } from '../gevelStijl.js';
import { sills, cornice, floorBands } from '../stijlDress.js';

export const meta = { id: 'grn_wederopbouw', name: 'Wederopbouw', years: [1945, 1965], atlas: 'S07' };

export function fits(p) {
  if (p.H < 5 || p.H > 30) return 0;
  return built(p, 1942, 1966, { soft: 5, blind: 0.08 });
}

const STEEN = ['#b59a72', '#a88d68', '#c2a77c', '#9c8a6e', '#b8a58a', '#a39280', '#c4b08e'];

export function layout(p, h) {
  const blok = { seed: p.base };
  return {
    atlas: 'S07', top: 'plat',
    materiaal: 'baksteen', kleur: h.tone(h.pick(blok, 'steen', STEEN), h.range(p, 'var', 0.96, 1.04)),
    kozijn: h.chance(blok, 'wit', 0.4) ? 'wit' : undefined,
    aswijdte: h.range(blok, 'as', 2.6, 3.2),
  };
}

export function dress(f) {
  sills(f);
  floorBands(f);
  cornice(f);
}
