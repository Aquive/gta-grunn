// Neorenaissance/eclectisch, ~1860–1910: rode baksteen met witte speklagen (banden van pleister of natuursteen),
// segmentbogen met sluitsteen boven T-vensters met bovenlicht, bakgoot op klossen; hier en daar een erker. De
// negentiende-eeuwse schil om de binnenstad (Herebuurt, Oosterpoort, Schildersbuurt) en veel binnenstadspanden.
// Naar Volta's stijlbestanden (MIT, Copyright (c) 2026 jcllobet).
import { built } from '../gevelStijl.js';
import { BAND, sills, archStones, anchors, cornice, plinth, speklagen } from '../stijlDress.js';

export const meta = { id: 'grn_neorenaissance', name: 'Neorenaissance/eclectisch', years: [1860, 1910], atlas: 'S04' };

export function fits(p) {
  if (p.H < 5 || p.H > 21 || p.W > 30) return 0;
  return built(p, 1855, 1912, { soft: 10, blind: 0.15, old: 0.75 }) * (p.ring ? 0.9 : 1);
}

const ROOD = ['#8e4a36', '#9b5038', '#874534', '#7f4232', '#a2573f', '#93503b'];
const GEEL = ['#a88d68', '#b09670', '#9a7f5d'];
const SPEK = ['#e8e2d2', '#ddd5c3', '#e6dfcc'];

export function layout(p, h) {
  const geel = h.chance(p, 'geel', 0.2);
  const spek = !p.neutraal && h.chance(p, 'spek', 0.65); // neutraal (geschat jaar, lib/gevelJaar.js): kale rode gevel
  const erker = !p.neutraal && p.use === 'wonen' && p.W >= 5.5 && p.W <= 10 && h.chance(p, 'erker', 0.22);
  return {
    atlas: 'S04', top: 'lijst',
    materiaal: 'baksteen', kleur: geel ? h.pick(p, 'geel', GEEL) : h.pick(p, 'rood', ROOD),
    kozijn: h.pick(p, 'kozijn', ['wit', 'wit', 'creme']), accent: '#e6e0d2',
    aswijdte: h.range(p, 'as', 1.9, 2.35),
    band: spek ? { code: BAND.spek, kleur: h.pick(p, 'spekkleur', SPEK) } : null,
    erker: erker ? { laag: 1, pos: h.pick(p, 'erkerpos', ['links', 'rechts']), breedte: Math.min(2.6, p.W * 0.42), diepte: 0.6 } : null,
  };
}

export function dress(f, h) {
  plinth(f);
  sills(f);
  archStones(f);
  anchors(f);
  if (f.band?.code === BAND.spek) speklagen(f, f.band.kleur);
  cornice(f, { scale: h.range(f, 'goot', 0.9, 1.1) });
}
