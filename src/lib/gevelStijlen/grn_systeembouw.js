// Jaren '60–'80: systeembouw en strokenbouw (Paddepoel, Vinkhuizen, Lewenborg, de flats aan de Oosterpoort): betonnen
// gevels of bruine baksteen, een raster van stijlen en vloerbanden, gekleurde borstweringpanelen onder de ramen.
// Naar Volta's stijlbestanden (MIT, Copyright (c) 2026 jcllobet).
import { built } from '../gevelStijl.js';
import { BAND, sills, cornice, floorBands, panelen } from '../stijlDress.js';

export const meta = { id: 'grn_systeembouw', name: "Systeembouw jaren '60–'80", years: [1965, 1990], atlas: 'S07' };

export function fits(p) {
  if (p.H < 5 || p.H > 60) return 0;
  return built(p, 1964, 1990, { soft: 4, blind: 0.12 }) * (p.H > 9 ? 1 : 0.75) * (p.ring ? 0.85 : 1);
}

const BETON = ['#a9a69e', '#b3afa6', '#9c9890', '#c1bcb2', '#8f8c86'];
const BRUIN = ['#7a5040', '#8a5a44', '#6f4a3c', '#83604c'];
const PANEEL = ['#5b6b73', '#7a6a58', '#3f4a47', '#8a8f86', '#c9c3b4', '#6d5040', '#a35a3a', '#4f6b5a'];

export function layout(p, h) {
  const blok = { seed: p.base };
  const beton = h.chance(blok, 'beton', 0.6);
  return {
    atlas: 'S07', top: 'plat',
    materiaal: beton ? 'beton' : 'baksteen', kleur: beton ? h.pick(blok, 'beton', BETON) : h.pick(blok, 'bruin', BRUIN),
    aswijdte: h.range(blok, 'as', 3.0, 3.7),
    band: h.chance(blok, 'paneel', 0.75) ? { code: BAND.paneel, kleur: h.pick(blok, 'paneel', PANEEL) } : null,
  };
}

export function dress(f) {
  sills(f);
  floorBands(f);
  if (f.band?.code === BAND.paneel) panelen(f, f.band.kleur);
  cornice(f);
}
