// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Kattenhage, plak 1 (docs/panden/kattenhage-1.md):
//  · Kattenhage 2 (BAG 0014100010911008): hoekhuis, oostgevel in okergele baksteen met blauwgrijze plint, rode kozijnen,
//    gouden kroonlijst, luiken en rood pannendak met twee dakkapellen (Mapillary 1353192851731964, 646140056240457, 291004709341734);
//  · Kattenhage 4, 8, 10, 12 (BAG 0014100010918001, 953152, 960306, 941639): lage witte hofjeswoningen (Aafje Wilsoorhofje, RCE 18535)
//    onder zwart pannendak met bakstenen schoorstenen; nr. 4 met bakstenen topgevel boven de ingang.
// Niet gebakken: Kattenhage 1/1a (geen foto) en 0014100010968039 (geen foto, achter de muur).
// Bakken: node scripts/bake/kattenhage-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

/** Omlijsting (4 stroken) om een gat, de opening blijft vrij. */
function rim(x0, y0, x1, y1, band, z1, col) {
  k.block(x0 - band, y0 - band, 0, x0, y1 + band, z1, col);
  k.block(x1, y0 - band, 0, x1 + band, y1 + band, z1, col);
  k.block(x0, y1, 0, x1, y1 + band, z1, col);
  k.block(x0 - band * 0.5, y0 - band, 0, x1 + band * 0.5, y0, z1 + 0.04, col);
}

/** Saddeldak: voorvlak van de dakrand (y0, voorkant) naar de nok (y1) op diepte `ridge`, achtervlak terug tot `diep`. */
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.4 } = {}) {
  const f = WALL + uit;
  k.mat('dak').add(
    [[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
const roofY = (y0, y1, ridge, z) => y0 + ((WALL + 0.4 - z) / (WALL + 0.4 + ridge)) * (y1 - y0);

// ── Kattenhage 2 ──
const C2 = { brick: '82672f', plint: '3c4650', red: '4a0f14', gold: '8a6c2a', roof: '5c2a20', black: '1c1c1c', glass: '1f262b', white: 'e8e4d6', chim: '7a3b2c' };
const g2 = gevel('0014100010911008', [99.1, -213.7], [101.6, -225.8]); // links = zuid (hoek met de Sint Walburgstraat)
{
  k.node('k2-oost');
  const W = g2.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const PL = 1.1, EAVE = 6.5, RIDGE = 10.0;
  const winG = [[6.3, 8.0], [8.7, 10.4]], dor = s(5.0);
  const holes = [
    ...winG.map(([a, b]) => rect(s(a), 0.75, s(b), 2.9)),
    rect(s(3.95), 0.2, s(5.15), 2.75), // voordeur nr. 2
    ...[7.0, 10.2].map((c) => rect(s(c) - 0.55, 4.0, s(c) + 0.55, 5.9)),
  ];
  k.mat('baksteen').slab(rect(L, 0.4, R, EAVE), 0, WALL, C2.brick, { holes });
  k.mat('pleister').block(L - 0.02, 0, 0, R + 0.02, PL, WALL + 0.03, C2.plint);
  // ground floor: rode kozijnen met roeden, rode deur met bovenlicht
  for (const [a, b] of winG) {
    k.mat('schrijnwerk'); rim(s(a), 0.75, s(b), 2.9, 0.12, WALL + 0.05, C2.red);
    // twee smalle ruiten per venster: breder dan 1,25 m en hoger dan 1,3 m zou de shader als etalage (winkelinterieur) tekenen
    for (const q of [0.25, 0.75]) k.pane(s(a + (b - a) * q), 0.75, 2.9, (b - a) / 2, { z: WALL - 0.1, colour: C2.red, glass: C2.glass, cols: 2, rows: 4, frame: 0.06 });
  }
  k.mat('schrijnwerk'); rim(s(3.95), 0.2, s(5.15), 2.75, 0.12, WALL + 0.05, C2.red);
  k.pane(s(4.55), 0.2, 2.75, 1.2, { z: WALL - 0.1, colour: C2.red, glass: '120f0e', cols: 1, rows: 1, frame: 0.1, panel: 1.6, panelColour: '2a1210' });
  // first floor: twee vensters met zwarte luiken (zoals op de foto)
  for (const c of [7.0, 10.2]) {
    k.pane(s(c), 4.0, 5.9, 1.1, { z: WALL - 0.1, colour: C2.gold, glass: C2.glass, cols: 2, rows: 3, frame: 0.07 });
    k.mat('schrijnwerk');
    k.block(s(c) - 1.0, 3.95, WALL, s(c) - 0.58, 5.95, WALL + 0.07, C2.black);
    k.block(s(c) + 0.58, 3.95, WALL, s(c) + 1.0, 5.95, WALL + 0.07, C2.black);
  }
  // dakrand: gouden kroonlijst met klossen
  k.mat('pleister').ledge(L - 0.18, R + 0.18, EAVE - 0.05, prof([[0.08, 0.06], [0.2, 0.14], [0.32, 0.22], [0.4, 0.3]]), C2.gold, { ends: true });
  for (let x = L + 0.4; x < R; x += 1.1) k.block(x, EAVE - 0.35, WALL + 0.02, x + 0.1, EAVE - 0.05, WALL + 0.34, C2.gold);
  // dak: rode pannen, nok op 10 m, twee dakkapellen
  saddle(L - 0.18, R + 0.18, EAVE + 0.25, RIDGE, 2.9, 6, C2.roof, { uit: 0.5 });
  for (const [x, w] of [[s(2.9), 1.0], [dor + 0.6, 1.9]]) {
    const z0 = -1.0, yb = roofY(EAVE + 0.25, RIDGE, 2.9, z0) - 0.1;
    k.mat('baksteen').block(x - w / 2 - 0.1, yb, z0 - 0.2, x + w / 2 + 0.1, yb + 1.55, z0, C2.brick);
    k.pane(x, yb + 0.15, yb + 1.45, w, { z: z0 - 0.02, colour: C2.gold, glass: C2.glass, cols: w > 1.5 ? 4 : 2, rows: 2, frame: 0.06 });
    k.mat('dak').block(x - w / 2 - 0.2, yb + 1.55, z0 - 1.4, x + w / 2 + 0.2, yb + 1.7, z0 + 0.15, C2.roof);
  }
  k.mat('baksteen').block(L + 0.3, RIDGE - 1.2, -2.7, L + 1.0, RIDGE + 1.5, -2.0, C2.chim); // schoorsteen (foto: boven het linkerdeel van de nok)
  k.block(R - 0.9, RIDGE - 1.2, -2.7, R - 0.2, RIDGE + 1.6, -2.0, C2.chim); // hoge schoorsteen rechts
}

// ── Hofjeswoningen ──
const CW = { wall: 'e2dfd2', plint: '5a5e60', frame: 'f1eee2', glass: '161c20', roof: '2f333b', brick: '7a3a2c', chim: '6e3426', door: '2a2d33' };
function cottage(naam, bag, a, b, { eave = 2.9, ridge = 5.3, win = [], door = null, gable = null, chim = [] } = {}) {
  const g = gevel(bag, a, b);
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const holes = [...win.map((c) => rect(s(c) - 0.55, 0.75, s(c) + 0.55, 2.45)), ...(door == null ? [] : [rect(s(door) - 0.5, 0.15, s(door) + 0.5, 2.45)])];
  k.mat('pleister').slab(rect(L, 0.4, R, eave), 0, WALL, CW.wall, { holes });
  k.block(L - 0.02, 0, 0, R + 0.02, 0.45, WALL + 0.03, CW.plint);
  for (const c of win) {
    k.mat('pleister'); rim(s(c) - 0.55, 0.75, s(c) + 0.55, 2.45, 0.1, WALL + 0.03, CW.frame);
    k.pane(s(c), 0.75, 2.45, 1.1, { z: WALL - 0.12, colour: CW.frame, glass: CW.glass, cols: 2, rows: 3, frame: 0.06 });
  }
  if (door != null) k.pane(s(door), 0.15, 2.45, 1.0, { z: WALL - 0.12, colour: CW.door, glass: '0e1114', cols: 1, rows: 1, frame: 0.1, panel: 1.5, panelColour: CW.door });
  k.mat('pleister').ledge(L - 0.1, R + 0.1, eave - 0.02, prof([[0.06, 0.05], [0.14, 0.1], [0.22, 0.16]]), CW.frame, { ends: true });
  saddle(L - 0.1, R + 0.1, eave + 0.14, ridge, 2.6, 5.2, CW.roof, { uit: 0.2 });
  if (gable) { // bakstenen topgevel boven de ingang (RCE nr. 4) met witte windborden
    const x = s(gable.x), hw = gable.w / 2, top = ridge + 0.1;
    k.mat('baksteen').slab([[x - hw, eave + 0.1], [x + hw, eave + 0.1], [x, top]], WALL, WALL + 0.16, CW.brick);
    k.mat('pleister').rod([x - hw, eave + 0.1, WALL + 0.19], [x, top + 0.02, WALL + 0.19], 0.04, CW.frame);
    k.rod([x + hw, eave + 0.1, WALL + 0.19], [x, top + 0.02, WALL + 0.19], 0.04, CW.frame);
    k.pane(x, eave + 0.45, eave + 0.95, 0.9, { z: WALL + 0.08, colour: CW.frame, glass: CW.glass, cols: 2, rows: 1, frame: 0.04 });
  }
  for (const c of chim) k.mat('baksteen').block(s(c) - 0.3, ridge - 0.9, -2.9, s(c) + 0.3, ridge + 0.9, -2.3, CW.chim);
  return { knoop: naam, bag, gevel: g };
}
const delen = [
  { knoop: 'k2-oost', bag: '0014100010911008', gevel: g2 },
  cottage('k4-oost', '0014100010918001', [101.6, -225.8], [103.6, -234.3], { win: [1.5, 7.2], door: 4.35, gable: { x: 4.35, w: 3.0 }, chim: [1.2, 7.4] }),
  cottage('k8-oost', '0014100010953152', [103.6, -234.3], [104.9, -239.9], { win: [1.1, 2.9, 4.6], door: null, chim: [2.9] }),
  cottage('k10-oost', '0014100010960306', [104.9, -239.9], [106.5, -247.4], { win: [1.4, 6.3], door: 3.85, chim: [3.0] }),
  cottage('k12-oost', '0014100010941639', [106.5, -247.4], [107.7, -252.9], { win: [1.4, 4.2], door: null, chim: [2.8] }),
];
save('kattenhage-1', k, delen, { bron: 'docs/panden/kattenhage-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
