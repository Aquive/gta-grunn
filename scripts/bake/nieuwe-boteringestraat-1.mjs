// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Nieuwe Boteringestraat, plak 1: het rode baksteengebouw Guyotplein 1 (BAG 910951) met schuine glaswand beneden, langs de
// Nieuwe Boteringestraat (62,8 m) en aan het Guyotplein (24,3 m), en de hoek Nieuwe Boteringestraat 11 (BAG 960295, wit
// beneden, rode baksteen boven). Bakken: node scripts/bake/nieuwe-boteringestraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten; v = afstand vanaf de linkerhoek.
// Maten: breedtes/hoogtes uit de BAG, vensterritme uit schuine Mapillary-beelden (± 0,3 m, geschat). Zie docs/panden/nieuwe-boteringestraat-1.md.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const roofBack = (x0, x1, y0, y1, diep, col, uit = 0.2) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const BRICK = '8a5a50'; // geschat (gevel in de schaduw, foto 483015306368571: 674a4b; zon-foto overbelicht)

/** Guyotplein 1-gevel: betonnen plint, schuine glaswand, drie bakstenen verdiepingen met drieraamgroepen. */
function guyotGevel(g, nm) {
  k.node(nm);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: BRICK, plint: 'a8a39a', glass: '39505e', frame: '2a2a2c', sill: 'b9b2a6' };
  const MOD = 5.3, GW = 1.15, GAP = 0.45;
  const n = Math.max(1, Math.round((W - 0.8) / MOD)), mod = (W - 0.8) / n;
  const ROWS = [[6.1, 8.3], [9.8, 12.0], [13.4, 15.2]];
  const wins = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) wins.push(0.4 + i * mod + (mod - 3 * GW - 2 * GAP) / 2 + GW / 2 + j * (GW + GAP));
  const holes = wins.flatMap((v) => ROWS.map(([a, b]) => rect(s(v) - GW / 2, a, s(v) + GW / 2, b)));
  k.mat('baksteen').slab(rect(L, 4.6, R, 15.62), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 1.0, WALL + 0.06, C.plint);
  // schuine glaswand: boven 0,05 vóór de muur, onder 0,45 terug (hellend vlak)
  k.mat('glas').add([[L, 1.0, WALL - 0.45], [R, 1.0, WALL - 0.45], [R, 4.6, WALL - 0.02], [L, 4.6, WALL - 0.02]], [[0, 1, 2, 3]], C.glass);
  k.mat('schrijnwerk');
  for (let v = 0; v <= W + 0.01; v += 1.6) k.block(Math.min(s(v), R) - 0.03, 1.0, WALL - 0.46, Math.min(s(v), R) + 0.03, 4.6, WALL - 0.02, C.frame);
  k.block(L, 4.5, WALL - 0.05, R, 4.75, WALL + 0.08, C.sill);
  // vensters: glasvlak + lekdorpel per rij
  k.mat('glas');
  for (const v of wins) for (const [a, b] of ROWS) k.add([[s(v) - GW / 2, a, WALL - 0.12], [s(v) + GW / 2, a, WALL - 0.12], [s(v) + GW / 2, b, WALL - 0.12], [s(v) - GW / 2, b, WALL - 0.12]], [[0, 1, 2, 3]], C.glass);
  k.mat('natuursteen');
  for (const [a] of ROWS) k.block(L, a - 0.12, WALL - 0.02, R, a - 0.02, WALL + 0.07, C.sill);
  k.mat('schrijnwerk').block(L - 0.03, 15.45, 0, R + 0.03, 15.7, WALL + 0.22, '4a4a4e');
  roofBack(L, R, 15.5, 16.2, 6, '4a4a4e');
}
const gN = gevel('0014100010910951', [-314.8, -283.7], [-351.1, -335]);
guyotGevel(gN, 'guy-nb');
const gG = gevel('0014100010910951', [-335.3, -270.7], [-314.8, -283.7]);
guyotGevel(gG, 'guy-plein');

// ── Nieuwe Boteringestraat 11 (BAG 0014100010960295, 11,8 m): witte begane grond met rode kozijnen, rode baksteen erboven. ──
const g11 = gevel('0014100010960295', [-330.5, -355.1], [-340.5, -348.4]);
{
  k.node('nb11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const AX = Array.from({ length: 4 }, (_, i) => 1.5 + i * ((W - 3) / 3)), WW = 1.2;
  const ROWS = [[4.4, 6.3], [7.9, 9.8]];
  k.mat('baksteen').slab(rect(L, 3.4, R, 11.0), 0, WALL, BRICK, { holes: [...AX.flatMap((v) => ROWS.map(([a, b]) => rect(s(v) - WW / 2, a, s(v) + WW / 2, b))), ...AX.map((v) => rect(s(v) - 0.4, 10.0, s(v) + 0.4, 10.8))] });
  k.mat('pleister').slab(rect(L, 0, R, 3.5), 0, WALL + 0.03, 'e8e6e0', { holes: AX.map((v) => rect(s(v) - 0.7, 0.9, s(v) + 0.7, 2.9)) });
  for (const v of AX) {
    for (const [a, b] of ROWS) k.pane(s(v), a, b, WW, { z: WALL - 0.08, lean: true, frame: 0.06, colour: 'f0eee6', glass: '2b3338', cols: 2, rows: 2 });
    k.pane(s(v), 0.9, 2.9, 1.4, { z: WALL - 0.08, lean: true, frame: 0.07, colour: '8a2a22', glass: '2b3338', cols: 2, rows: 2 });
    k.pane(s(v), 10.0, 10.8, 0.8, { z: WALL - 0.08, lean: true, frame: 0.05, colour: 'f0eee6', glass: '2b3338', cols: 2 });
  }
  k.mat('natuursteen').block(L - 0.02, 3.4, 0, R + 0.02, 3.55, WALL + 0.08, 'cfc9bb');
  k.mat('pleister').ledge(L - 0.04, R + 0.04, 10.85, prof([[0.08, 0.1], [0.18, 0.2]]), 'e8e6e0', { ends: true });
  roofBack(L, R, 11.2, 12.2, 5, '4a4a4e', 0.15);
}

save('nieuwe-boteringestraat-1', k, [
  { knoop: 'guy-nb', bag: '0014100010910951', gevel: gN },
  { knoop: 'guy-plein', bag: '0014100010910951', gevel: gG },
  { knoop: 'nb11-voor', bag: '0014100010960295', gevel: g11 },
], { bron: 'docs/panden/nieuwe-boteringestraat-1.md', append: true });
for (const [n, g] of Object.entries({ gN, gG, g11 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
