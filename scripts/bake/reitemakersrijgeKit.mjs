// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedeelde bouwsteen voor de zeven rijhuizen Reitemakersrijge 6 (BAG 0014100022190024-30, 2016): één gevelknoop per huis
// uit een lijst openingen. Assen: x rechts gezien vanaf de straat (0 = linkerrand van het huis), y omhoog (0 = stoep), z naar buiten.
// Maten: afgelezen uit Mapillary 2021-04-20 (zie docs/panden/reitemakersrijge-1.md/-2.md), 5,3 m per huis ≈ 72 px/m.
import { WALL, rect, roofBack, zuinigePane } from './huisKit.mjs';

export const RR = {
  baksteen: '876d54', // gemeten (docs/panden/reitemakersrijge-2.md)
  wit: 'ece8de', // kozijn (overbelicht op de foto: geschat)
  creme: 'e2dcc8', // deurstijl (overbelicht: geschat)
  donker: '15181b', // open loggia/balkondeur, deurnis
  glas: '2a3540',
  gordijn: 'a3a8a0', // begane grond: glas met vitrage
  bruin: '5c4a3c', // kozijn begane grond
  voeg: '8a3a2a', // rode voeglijn tussen de huizen
  pijp: '8a8d8f', // regenpijp
  deksel: '3d3d40',
  dak: '6a6e66',
};
// Vaste hoogten (m): begane grond-kop, bovenverdiepingen (onderkant/bovenkant), dakrand.
export const H = { grondKop: 2.9, grondRaam: 0.55, lagen: [[3.6, 5.5], [6.2, 8.0], [8.7, 10.5]], dakrand: 11.1, nok: 12.5 };

/**
 * h = { knoop, W, links (true: voeglijn links), lagen: [ [ {x0,x1,soort:'wit'|'donker'} ... ] x3 (verdieping 2, 3, 4) ],
 *   grond: { raam:[x0,x1], deur:[x0,x1], stijl:'l'|'r'|'b' (crème stijl links/rechts/beide), bruinRaam? } }
 */
export function rijHuis(k, h, { dakTop = H.nok } = {}) {
  const { W } = h, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.node(h.knoop);
  const holes = [];
  const clamp = (a, b) => [Math.max(0.12, a), Math.min(W - 0.12, b)];
  const g = h.grond;
  const [wx0, wx1] = clamp(...g.raam), [dx0, dx1] = clamp(...g.deur);
  holes.push(rect(s(wx0), H.grondRaam, s(wx1), H.grondKop), rect(s(dx0), 0, s(dx1), H.grondKop - 0.25));
  h.lagen.forEach((rij, i) => {
    const [y0, y1] = H.lagen[i];
    for (const o of rij) { const [a, b] = clamp(o.x0, o.x1); o.a = a; o.b = b; holes.push(rect(s(a), y0, s(b), y1)); }
  });
  k.mat('baksteen').slab(rect(L, 0, R, H.dakrand), 0, WALL, h.col ?? RR.baksteen, { holes });

  // bovenverdiepingen: witte kozijnen (ruit + kader) of donkere open loggia/balkondeur
  h.lagen.forEach((rij, i) => {
    const [y0, y1] = H.lagen[i];
    for (const o of rij) {
      const w = o.b - o.a;
      if (o.soort === 'donker') k.mat('schrijnwerk').block(s(o.a), y0, 0, s(o.b), y1, 0.03, RR.donker);
      else k.pane(s((o.a + o.b) / 2), y0, y1, w, { z: WALL - 0.06, frame: 0.07, depth: 0.07, colour: RR.wit, glass: RR.glas, cols: w > 1.6 ? 2 : 1, rows: 1 });
    }
  });

  // begane grond: raam met bruin kozijn en vitrage, deurnis met crème stijl
  k.mat('schrijnwerk');
  { const w = wx1 - wx0, cx = s((wx0 + wx1) / 2);
    k.pane(cx, H.grondRaam, H.grondKop, w, { z: WALL - 0.06, frame: 0.08, depth: 0.08, colour: RR.bruin, glass: RR.gordijn, cols: w > 1.8 ? 2 : 1, rows: 1 });
    k.mat('baksteen').block(s(wx0) - 0.04, H.grondRaam - 0.07, 0, s(wx1) + 0.04, H.grondRaam - 0.005, WALL + 0.05, '6e5440'); } // rollaag/dorpel
  k.mat('schrijnwerk').block(s(dx0), 0, 0, s(dx1), H.grondKop - 0.25, 0.03, RR.donker); // deurnis (achterwand)
  k.block(s(dx0), 0, 0.03, s(dx1), 0.12, 0.7, '2a2c2e'); // drempel/trede
  { const st = g.stijl ?? 'b', sw = 0.4;
    if (st === 'l' || st === 'b') k.mat('pleister').block(s(dx0), 0, 0, s(dx0) + sw, H.grondKop - 0.25, WALL + 0.03, RR.creme);
    if (st === 'r' || st === 'b') k.mat('pleister').block(s(dx1) - sw, 0, 0, s(dx1), H.grondKop - 0.25, WALL + 0.03, RR.creme); }

  // voeglijn (rood, versprongen baksteen) tussen de huizen en regenpijp op de begane grond
  if (h.links) {
    k.mat('baksteen').block(L, 0.2, 0, L + 0.07, H.dakrand - 0.05, WALL + 0.03, RR.voeg);
    k.mat('ijzer').block(L + 0.09, 0, WALL, L + 0.19, 3.3, WALL + 0.07, RR.pijp);
  }
  // dakrand met zinken deksel en het dak erachter (BAG: helling, nok 12,5 m)
  k.mat('natuursteen').block(L - 0.03, H.dakrand - 0.02, 0, R + 0.03, H.dakrand + 0.09, WALL + 0.1, RR.deksel);
  roofBack(k, L + 0.05, R - 0.05, H.dakrand + 0.05, dakTop, 7, RR.dak, { uit: 0.05 });
}
export { zuinigePane };
