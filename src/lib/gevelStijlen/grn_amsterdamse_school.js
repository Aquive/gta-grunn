// Amsterdamse School en de Groninger jaren '20–'30 (Korrewegwijk, Oosterpoort-zuid, Rivierenbuurt): donkerrode tot
// paarse baksteen in horizontale banden, brede liggende ramen met roedes in het bovenlicht (glas-in-lood),
// rollagen boven en onder de ramen, een overstekende daklijst, erkers per bouwblok. Afgeronde hoeken: nog niet.
// Naar Volta's stijlbestanden (MIT, Copyright (c) 2026 jcllobet).
import { built } from '../gevelStijl.js';
import { BAND, sills, cornice, floorBands } from '../stijlDress.js';

export const meta = { id: 'grn_amsterdamse_school', name: "Amsterdamse School / jaren '20–'30", years: [1915, 1940], atlas: 'S06' };

export function fits(p) {
  if (p.H < 5 || p.H > 22) return 0;
  return built(p, 1912, 1941, { soft: 6, blind: 0.1, old: 0.2 }) * (p.ring ? 0.8 : 1);
}

const STEEN = ['#5e2f27', '#6a3329', '#4f2a26', '#5a3330', '#6e3a2c', '#4a2b2a', '#633a35'];

export function layout(p, h) {
  // een bouwblok (zelfde bouwjaar, aaneen) deelt kleur, kozijn en erker: { seed: p.base }
  const blok = { seed: p.base };
  const erker = !p.neutraal && p.use === 'wonen' && p.W >= 4.5 && p.W <= 9 && h.chance(blok, 'erker', 0.45);
  return {
    atlas: 'S06', top: 'plat',
    materiaal: 'baksteen', kleur: h.tone(h.pick(blok, 'steen', STEEN), h.range(p, 'var', 0.96, 1.04)),
    kozijn: h.pick(blok, 'kozijn', ['wit', 'wit', 'creme', 'groen']),
    aswijdte: h.range(blok, 'as', 2.3, 2.8),
    band: { code: BAND.lagen, kleur: h.tone(h.pick(blok, 'steen', STEEN), 0.82) },
    erker: erker ? { laag: 1, pos: h.pick(blok, 'erkerpos', ['links', 'rechts']), breedte: Math.min(2.6, p.W * 0.45), diepte: 0.55 } : null,
  };
}

export function dress(f) {
  sills(f);
  floorBands(f);
  cornice(f);
}
