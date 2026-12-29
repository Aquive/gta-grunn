// Groninger grachten- en koopmanshuis, vóór ~1850: smal, hoog, een lijstgevel met roomwitte kroonlijst of (smal pand)
// een klokgevel; gepleisterd (wit, crème, grijs) of donkere handvormsteen; hoge zesruitsvensters (2 × 3) met strek,
// muurankers. Vooral binnen de Diepenring (Oude Boteringestraat, Hoge der A, Turfsingel). Naar Volta's stijlbestanden
// (MIT, Copyright (c) 2026 jcllobet).
import { built } from '../gevelStijl.js';
import { sills, streks, anchors, cornice, plinth } from '../stijlDress.js';

export const meta = { id: 'grn_koopmanshuis', name: 'Grachten-/koopmanshuis', years: [1600, 1850], atlas: 'S03' };

export function fits(p) {
  if (p.H < 5 || p.H > 17 || p.W > 16) return 0;
  // BAG geeft het jaar van de kern: in de binnenstad kreeg bijna alles vóór 1850 later een lijstgevel
  return built(p, 1450, 1850, { soft: 20, blind: 0.1, old: 0.6 }) * (p.ring ? 1 : 0.45) * (p.W > 11 ? 0.7 : 1);
}

const STUC = ['#ece6d6', '#e4dcc8', '#efe9dc', '#d9d2c0', '#e8e0cc', '#c9c5bb', '#b9b6ad', '#dfe1dc'];
const STEEN = ['#6e3b2e', '#5f352b', '#74402f', '#64382c', '#58342c', '#7a4434'];

export function layout(p, h) {
  const stuc = p.monumentMat === 'pleister' || h.chance(p, 'stuc', 0.55);
  const smal = p.W <= 7.5 && p.H <= 13;
  // klokgevel alleen als het register een topgevel noemt of (smal) met 30 % kans; anders lijstgevel
  const top = p.monumentType === 'klokgevel' || p.monumentType === 'halsgevel' ? 'klok' : smal && !p.neutraal && h.chance(p, 'klok', 0.3) ? 'klok' : 'lijst';
  return {
    atlas: 'S03', top,
    materiaal: stuc ? 'pleister' : 'baksteen',
    kleur: stuc ? h.pick(p, 'stuc', STUC) : h.pick(p, 'steen', STEEN),
    kozijn: stuc ? h.pick(p, 'kozijn', ['wit', 'wit', 'creme', 'groen']) : h.pick(p, 'kozijn', ['wit', 'creme', 'creme']),
    accent: stuc ? undefined : '#e8e0cc',
    aswijdte: h.range(p, 'as', 1.9, 2.25),
  };
}

export function dress(f, h) {
  plinth(f);
  sills(f);
  streks(f);
  anchors(f);
  cornice(f, { scale: h.range(f, 'lijst', 0.85, 1.15) });
}
