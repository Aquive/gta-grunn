// Modern, na ~1990 (Ebbingekwartier, Westerhaven, Damsterdiep, Europapark): grote glasvlakken met dunne donkere
// kozijnen, gevels van zink(grijs), lichte natuursteen, lichte of donkere baksteen of wit stucwerk; vlakke daktrim.
// Naar Volta's stijlbestanden (MIT, Copyright (c) 2026 jcllobet).
import { built } from '../gevelStijl.js';
import { sills, cornice, floorBands } from '../stijlDress.js';

export const meta = { id: 'grn_modern', name: 'Modern (na 1990)', years: [1990, 2026], atlas: 'S08' };

export function fits(p) {
  if (p.H < 4 || p.H > 80) return 0;
  return built(p, 1990, 2030, { soft: 5, blind: 0.05 });
}

const LOOK = [
  ['geverfd', ['#8d9396', '#7b8285', '#a3a8aa']], // zink
  ['natuursteen', ['#d6d0c2', '#cbc4b4', '#ddd8cc']], // lichte steen
  ['baksteen', ['#c9bfae', '#b8ab98', '#5a4a42', '#3f3a38']], // lichte of donkere baksteen
  ['pleister', ['#e6e4de', '#dcdad3', '#efede8']], // wit stucwerk
];

export function layout(p, h) {
  const [materiaal, kleuren] = h.pick(p, 'look', LOOK);
  return {
    atlas: 'S08', top: 'plat', materiaal, kleur: h.pick(p, 'kleur', kleuren),
    kozijn: 'donker', aswijdte: h.range(p, 'as', 2.8, 3.6),
  };
}

export function dress(f) {
  sills(f);
  floorBands(f);
  cornice(f);
}
