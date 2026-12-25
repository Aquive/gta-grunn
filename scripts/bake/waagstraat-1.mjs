// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Waagstraat, plak 1: het Waagstraatcomplex (1996), oostwand, vijf BAG-panden van 5,7 m naast elkaar, van het zuidelijke
// einde (links gezien vanaf de straat) naar de Waagplein: 913454 (smalle boog, hoek), 934603 (brede boog, logo), 955915
// (pijlertravee), 948870 (boog), 941666 (pijlertravee). Eén doorlopend ontwerp, per BAG-pand een knoop. Zie docs/panden/waagstraat-1.md.
// Bakken: node scripts/bake/waagstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, schijf } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
// Kleuren: baksteen paarsbruin (foto ~#8b5a50, shader maakt ~1,6× lichter), zandsteen crème, kozijnen zwart/crème.
const C = { brick: '945a4d', brickArch: 'ae6d5e', stone: 'b9aa88', frame: '1b1c1e', glass: '3c4c58', sash: 'e6e2d4', sashGlass: '2f3a40', dak: '4a4f4b' };
// Hoogtes (m): boogaanzet, kroon, plint, banden, vensterrijen, goot en nok (BAG ~17 m). Geschat uit Mapillary 457768058648736/305804674478583.
const H = { plint: 1.7, spring: 6.2, rise: 1.0, beam: 4.1, band1: 8.4, rowA: [9.2, 11.7], band2: 12.3, rowB: [13.0, 15.4], cb: 15.9, top: 17.0 };

const archHole = (x, y0, w, spring, rise) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, spring], ...k.roundTop(x, spring, w, { rise, n: 10 }).slice(1, -1).reverse(), [x - w / 2, spring]];
const dak = (L, R, CB, top) => k.mat('dak').add([[L, CB + 0.3, WALL + 0.3], [R, CB + 0.3, WALL + 0.3], [R, top, WALL - 1.0], [L, top, WALL - 1.0], [L, CB + 0.3, -3.5], [R, CB + 0.3, -3.5]],
  [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C.dak);
/** Crème impost (vijfhoek met schuine bovenkant) op een pijler, midden x, breedte w. */
const impost = (x, w) => k.mat('natuursteen').slab([[x - w / 2, H.spring - 0.6], [x + w / 2, H.spring - 0.6], [x + w / 2, H.spring + 0.7], [x, H.spring + 1.35], [x - w / 2, H.spring + 0.7]], WALL - 0.02, WALL + 0.08, C.stone);

/** Bovenverdiepingen: twee vensters per travee (2 × 3 ruiten, bovenlicht) met crème omlijsting, twee bandlijsten en kroonlijst. */
function boven(L, R, W, s, { quoin = false } = {}) {
  const holes = [], ax = [W / 2 - 1.45, W / 2 + 1.45];
  for (const [y0, y1] of [H.rowA, H.rowB]) for (const x of ax) holes.push(rect(s(x) - 0.7, y0, s(x) + 0.7, y1));
  for (const [y0, y1] of [H.rowA, H.rowB]) for (const x of ax) {
    k.mat('schrijnwerk').pane(s(x), y0, y1, 1.4, { colour: C.sash, glass: C.sashGlass, cols: 2, rows: 2, transom: y1 - 0.6, top: { cols: 2 }, frame: 0.07 });
    k.mat('natuursteen').block(s(x) - 0.82, y1, 0, s(x) + 0.82, y1 + 0.18, WALL + 0.07, C.stone);
    k.block(s(x) - 0.78, y0 - 0.12, 0, s(x) + 0.78, y0, WALL + 0.09, C.stone);
  }
  k.mat('natuursteen');
  for (const y of [H.band1, H.band2]) k.ledge(L - 0.03, R + 0.03, y, prof([[0.08, 0.1], [0.2, 0.18]]), C.stone);
  k.ledge(L - 0.05, R + 0.05, H.cb, prof([[0.1, 0.12], [0.28, 0.22], [0.42, 0.3]]), C.stone);
  if (quoin) k.block(L, 0, 0, L + 0.6, H.cb, WALL + 0.06, C.stone);
  return holes;
}

/** Waagplein-straatnaambord (blauw, witte letters). */
function straatnaam(x, y, z) {
  k.mat('schrijnwerk').block(x - 0.42, y, z, x + 0.42, y + 0.2, z + 0.03, '1f4f9a');
  k.mat('neon'); letters(k, 'Waagplein', x, y + 0.1, z + 0.03, 0.74, 0.1, { font: 'archivo', colour: 'f2f2ee', depth: 0.005 });
}

/** Boogtravee: glazen boog (zwart kozijn, onderpui, middenbalk, bovenboog) tussen bakstenen penanten met crème plint. */
function boogtravee(id, name, a, b, { span, xc = null, quoin = false, logo = null, naam = null }) {
  const g = gevel(id, a, b);
  k.node(name);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, x = xc == null ? 0 : s(xc);
  const hole = archHole(x, 0.05, span, H.spring, H.rise);
  k.mat('baksteen').slab(rect(L, 0, R, H.cb), 0, WALL, C.brick, { holes: [hole, ...boven(L, R, W, s, { quoin })] });
  // boogband (rollaag) boven de boog
  k.mat('baksteen').arch(x, H.spring, span + 0.1, H.rise, 0.36, WALL - 0.02, WALL + 0.05, C.brickArch);
  // pui: onderdeel tot de balk (deur + zijlichten), balk, bovenboog met bovenlicht
  k.mat('schrijnwerk');
  k.pane(x, 0.05, H.beam, span, { z: WALL - 0.06, colour: C.frame, glass: '1f262b', frame: 0.09, cols: 3, rows: 1, transom: 2.6, depth: 0.1 });
  k.block(x - span / 2, H.beam, WALL - 0.04, x + span / 2, H.beam + 0.45, WALL + 0.06, C.frame);
  k.pane(x, H.beam + 0.45, H.spring, span, { z: WALL - 0.06, colour: C.frame, glass: C.glass, frame: 0.08, cols: 3, rows: 1, arched: H.rise, depth: 0.1 });
  // penant-plint en imposten
  k.mat('natuursteen');
  if (x - span / 2 > L + 0.05) k.block(L, 0, 0, x - span / 2, H.plint, WALL + 0.05, C.stone);
  if (x + span / 2 < R - 0.05) k.block(x + span / 2, 0, 0, R, H.plint, WALL + 0.05, C.stone);
  impost(L, 1.8); impost(R, 1.8);
  if (logo) { // rond logo (wit, donkere letters) naast de middenbalk
    k.mat('neon'); schijf(k, x, H.beam + 0.2, WALL + 0.1, 0.37, 'ecebe6', 0.02);
    letters(k, logo, x, H.beam + 0.2, WALL + 0.13, 0.5, 0.26, { font: 'pacifico', colour: '1c1d1f', depth: 0.01 });
  }
  if (naam) straatnaam(s(naam), 2.7, WALL);
  dak(L, R, H.cb + 0.3, H.top);
  return g;
}

/** Pijlertravee: bakstenen vlak met crème plint, een smal hoog raam en imposten aan de randen. */
function pijlertravee(id, name, a, b, { raam = 0.5 }) {
  const g = gevel(id, a, b);
  k.node(name);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const wx = s(W * raam);
  k.mat('baksteen').slab(rect(L, 0, R, H.cb), 0, WALL, C.brick, { holes: [rect(wx - 0.4, 2.7, wx + 0.4, 4.9), ...boven(L, R, W, s)] });
  k.mat('schrijnwerk').pane(wx, 2.7, 4.9, 0.8, { colour: C.frame, glass: C.glass, frame: 0.06, cols: 1, rows: 2, transom: 4.3 });
  k.mat('natuursteen').block(L, 0, 0, R, H.plint, WALL + 0.05, C.stone);
  k.block(wx - 0.5, 2.55, 0, wx + 0.5, 2.7, WALL + 0.07, C.stone);
  impost(L, 1.8); impost(R, 1.8);
  dak(L, R, H.cb + 0.3, H.top);
  return g;
}

const g913 = boogtravee('0014100010913454', 'w913-voor', [-4.5, 142.7], [-7.5, 137.7], { span: 2.4, xc: 2.2, quoin: true, naam: 4.6 });
const g934 = boogtravee('0014100010934603', 'w934-voor', [-7.5, 137.7], [-10.5, 132.8], { span: 3.5, logo: 'vc' });
const g955 = pijlertravee('0014100010955915', 'w955-voor', [-10.5, 132.8], [-13.5, 127.9], { raam: 0.55 });
const g948 = boogtravee('0014100010948870', 'w948-voor', [-13.5, 127.9], [-16.5, 122.9], { span: 3.5 });
const g941 = pijlertravee('0014100010941666', 'w941-voor', [-16.5, 122.9], [-19.4, 118.0], { raam: 0.7 });

save('waagstraat-1', k, [
  { knoop: 'w913-voor', bag: '0014100010913454', gevel: g913 },
  { knoop: 'w934-voor', bag: '0014100010934603', gevel: g934 },
  { knoop: 'w955-voor', bag: '0014100010955915', gevel: g955 },
  { knoop: 'w948-voor', bag: '0014100010948870', gevel: g948 },
  { knoop: 'w941-voor', bag: '0014100010941666', gevel: g941 },
], { bron: 'docs/panden/waagstraat-1.md', append: true });
for (const [n, g] of Object.entries({ g913, g934, g955, g948, g941 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
