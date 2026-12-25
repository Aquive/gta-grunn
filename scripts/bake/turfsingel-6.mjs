// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turfsingel, plak 6 (docs/panden/turfsingel-6.md):
//  · Turfsingel 39 (BAG 0014100010913437, gele stucgevel) en Turfsingel 41/28-5 (0014100010923213, bakstenen rij van 15 m);
//  · Turfsingel 47 (0014100010909158, rijk gestuct bedrijfspand 1880, RCE 486441) en 49 (0014100010948880, lichte gepleisterde gevel);
//  · Turfsingel 66, 68, 70 (0014100010907264, 928373, 914254): drie tuitgevels van het woningbouwcomplex van S.J. Bouma (1937, RCE 486455).
// Bakken: node scripts/bake/turfsingel-6.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
/** Zuinig raam (alleen zichtbare vlakken): kozijn + roeden + glas; grote ruiten (etalage), bogen en deuren gaan naar k.pane. */
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => {
  if (o.arched || o.panel != null || w > 1.6 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
  const { z = 0.03, frame = 0.07, depth = 0.07, bar = 0.035, cols = 1, rows = 1, colour = 'f2eee2', glass = '2b3438' } = o;
  const prev = k.material;
  k.mat('schrijnwerk');
  const xm = x - w / 2, xp = x + w / 2;
  k.block(xm, y0, z, xm + frame, y1, z + depth, colour); k.block(xp - frame, y0, z, xp, y1, z + depth, colour);
  k.block(xm + frame, y0, z, xp - frame, y0 + frame, z + depth, colour); k.block(xm + frame, y1 - frame, z, xp - frame, y1, z + depth, colour);
  for (let i = 1; i < cols; i++) { const xx = xm + (w * i) / cols; k.block(xx - bar / 2, y0 + frame, z, xx + bar / 2, y1 - frame, z + depth * 0.8, colour); }
  for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; k.block(xm + frame, yy - bar / 2, z, xp - frame, yy + bar / 2, z + depth * 0.8, colour); }
  k.mat('glas').add([[xm + frame, y0 + frame, z + 0.01], [xp - frame, y0 + frame, z + 0.01], [xp - frame, y1 - frame, z + 0.01], [xm + frame, y1 - frame, z + 0.01]], [[0, 1, 2, 3]], glass);
  k.mat(prev);
  return k;
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1, w, { rise }).reverse()];

/** Omlijsting (vier stroken) om een gat; opening blijft vrij. */
function rim(x0, y0, x1, y1, band, z1, col, sill = band) {
  k.block(x0 - band, y0 - sill, 0, x0, y1 + band, z1, col);
  k.block(x1, y0 - sill, 0, x1 + band, y1 + band, z1, col);
  k.block(x0, y1, 0, x1, y1 + band, z1, col);
  k.block(x0 - band * 0.5, y0 - sill, 0, x1 + band * 0.5, y0, z1 + 0.05, col);
}
/** Zadeldak met nok evenwijdig aan de gevel: voorvlak van de goot (y0) naar de nok (y1) op diepte `ridge`, achtervlak terug tot `diep`. */
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.35 } = {}) {
  const f = WALL + uit;
  k.mat('dak').add([[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
/** Kroonlijst over de hele breedte: stapeling van `layers` [uitsteek, hoogte]. */
const cornice = (mat, x0, x1, y, layers, col) => k.mat(mat).ledge(x0, x1, y, prof(layers), col, { ends: true });

// ── Kleuren (herkleur 2026-12-24: baksteen ×1,4 lineair lichter dan de oude, tegen de ~1,6×-shader gekozen waarden; hex = muurkleur overdag) ──
const C = {
  roof: '2c3038', glass: '1f2a30', frameDark: '22332d', white: 'dedacb', wht2: 'e6e2d4', black: '1d1f22',
  // 39: gele stuc
  yellow: 'c3b07f', yellowD: '8f7a55', plint: '6f7578', leaded: '3a4440',
  // 41: baksteen met witte lijsten
  brick41: '673e2f', brick41D: '492c27', pil: 'd8d4c6',
  // 47: gestuct, begane grond donker gebosseerd
  st47: 'c9c4b2', st47D: '565451', orn47: 'ded9c8', door47: '1f2a25',
  // 49
  st49: 'cfcbbf', tile: '1a1b1c', red: '7a1f1c',
  // gevels Bouma-complex (1937)
  brick: '5a261d', brickGF: '321f17', cream: 'cfc49a', green: '2a3a33', roofT: '1c1d20',
};

// ═══ Turfsingel 39: gele stucgevel, twee assen ═══ (links = oost)
const g39 = gevel('0014100010913437', [92.8, -282.1], [98.7, -280.1]);
{
  k.node('t39-voor');
  const W = g39.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 9.1, F1 = 3.55, F2 = 6.75;           // foto: grote begane-grondramen (± 3 m), twee verdiepingen erboven
  const bx = [1.6, 4.6];
  const holes = [...bx.map((c) => rect(s(c) - 0.95, 0.95, s(c) + 0.95, 3.45)), ...bx.map((c) => rect(s(c) - 0.7, F1 + 0.55, s(c) + 0.7, F1 + 2.95)),
    ...bx.map((c) => rect(s(c) - 0.7, F2 + 0.45, s(c) + 0.7, F2 + 2.2))];
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C.yellow, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.75, WALL + 0.05, C.plint);                    // grijze plint
  for (const c of bx) {
    k.mat('natuursteen').block(s(c) - 1.05, 0.85, 0, s(c) + 1.05, 0.95, WALL + 0.1, C.plint); // dorpel
    k.pane(s(c), 0.95, 3.45, 1.9, { z: WALL - 0.1, colour: C.frameDark, glass: C.glass, transom: 2.75, cols: 1, rows: 2, top: { cols: 4, rows: 2 }, frame: 0.07 });
    for (const [f, h] of [[F1 + 0.55, F1 + 2.95], [F2 + 0.45, F2 + 2.2]]) {
      k.mat('pleister'); rim(s(c) - 0.7, f, s(c) + 0.7, h, 0.1, WALL + 0.05, C.wht2, 0.12);
      k.pane(s(c), f, h, 1.4, { z: WALL - 0.1, colour: C.wht2, glass: C.glass, cols: 2, rows: Math.round((h - f) / 0.85), frame: 0.06 });
    }
  }
  k.mat('pleister').block(L, F1 - 0.1, 0, R, F1 + 0.1, WALL + 0.06, C.wht2);
  k.block(L, F2 - 0.08, 0, R, F2 + 0.08, WALL + 0.05, C.wht2);
  // regenpijp op de scheidslijn met 41 (foto: grijs, rechts)
  k.mat('ijzer').block(R - 0.15, 0.3, WALL, R - 0.07, EAVE, WALL + 0.08, '7a7d7e');
  cornice('pleister', L - 0.1, R + 0.1, EAVE, [[0.06, 0.4], [0.16, 0.14], [0.28, 0.1]], C.wht2);
  saddle(L - 0.05, R + 0.05, EAVE + 0.5, 10.6, 2.6, 7, C.roof, { uit: 0.25 });
}

// ═══ Turfsingel 41 / 28-5: bakstenen rij van drie huizen (15 m), witte pilasters en lijsten ═══ (links = oost)
const g41 = gevel('0014100010923213', [98.7, -280.1], [113, -275.6]);
{
  k.node('t41-voor');
  const W = g41.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 9.9, F1 = 3.7, F2 = 7.0;
  const houses = [0, 5, 10];                                  // huisbreedte 5 m, pilasters op 0, 5, 10, 15
  const wGF = [], wF1 = [], wF2 = [];
  for (const h of houses) {
    wGF.push([h + 1.2, 0.8, 3.35, 1.5]);                      // etalage-achtig groot raam (foto: hoog, witte omlijsting)
    wGF.push([h + 3.9, 0.1, 2.75, 1.0]);                      // deur
    wF1.push([h + 1.2, F1 + 0.55, F1 + 2.95, 1.2], [h + 3.6, F1 + 0.55, F1 + 2.95, 1.2]);
    wF2.push([h + 1.2, F2 + 0.45, F2 + 2.2, 1.1], [h + 3.6, F2 + 0.45, F2 + 2.2, 1.1]);
  }
  const holes = [...wGF, ...wF1, ...wF2].map(([c, y0, y1, w]) => rect(s(c) - w / 2, y0, s(c) + w / 2, y1));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick41, { holes });
  k.mat('baksteen').block(L, 0, 0, R, 0.6, WALL + 0.05, C.brick41D);                    // donkere plint
  // witte pilasters, cordonlijsten en omlijsting
  k.mat('pleister');
  for (let p = 0; p <= 15; p += 5) k.block(s(Math.min(Math.max(p, 0.2), 14.8)) - 0.22, 0, 0, s(Math.min(Math.max(p, 0.2), 14.8)) + 0.22, EAVE, WALL + 0.07, C.pil);
  k.block(L, F1 - 0.12, 0, R, F1 + 0.12, WALL + 0.07, C.pil); k.block(L, F2 - 0.1, 0, R, F2 + 0.1, WALL + 0.06, C.pil);
  for (const [c, y0, y1, w] of [...wGF, ...wF1, ...wF2]) rim(s(c) - w / 2, y0, s(c) + w / 2, y1, 0.09, WALL + 0.05, C.pil, 0.1);
  for (const [c, y0, y1, w] of wGF) {
    if (y0 > 0.5) k.pane(s(c), y0, y1, w, { z: WALL - 0.1, colour: C.pil, glass: C.glass, transom: y1 - 0.65, cols: 1, rows: 2, top: { cols: 2, rows: 1 }, frame: 0.07 });
    else k.pane(s(c), y0, y1, w, { z: WALL - 0.1, colour: C.frameDark, glass: C.glass, panel: 1.5, panelColour: C.frameDark, transom: y1 - 0.5, frame: 0.07, top: { cols: 1, rows: 1 } });
  }
  for (const [c, y0, y1, w] of [...wF1, ...wF2]) k.pane(s(c), y0, y1, w, { z: WALL - 0.1, colour: C.pil, glass: C.glass, cols: 1, rows: Math.round((y1 - y0) / 0.85), frame: 0.06 });
  cornice('pleister', L - 0.08, R + 0.08, EAVE, [[0.06, 0.45], [0.18, 0.15], [0.32, 0.12]], C.pil);
  saddle(L - 0.05, R + 0.05, EAVE + 0.55, 12.0, 3.4, 7, C.roof, { uit: 0.27 });
}

// ═══ Turfsingel 47: rijk gestuct bedrijfspand 1880 (RCE 486441): drie traveeën, kajuit met fronton ═══ (links = zuidoost)
const g47 = gevel('0014100010909158', [243.5, -203.9], [237.6, -210.1]);
{
  k.node('t47-voor');
  const W = g47.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const GF = 3.95, EAVE = 8.2;
  // links 49-kant, rechts 45-kant (foto Commons: ingang met rooster aan de 45-kant (rechts), grote deuren in de iets terugliggende midden-travee)
  const upper = [[0.7, 2.3], [3.25, 4.2], [4.45, 5.4], [6.3, 7.9]];
  const gfHoles = [rect(s(0.55), 0.1, s(1.95), 3.0), rect(s(3.2), 0.1, s(5.45), 3.1), rect(s(6.55), 0.9, s(7.65), 3.1)];
  k.mat('pleister').slab(rect(L, 0, R, GF), 0, WALL, C.st47D, { holes: gfHoles });              // begane grond: donker gebosseerd
  k.mat('pleister').slab(rect(L, GF, R, EAVE), 0, WALL, C.st47, { holes: upper.map(([a, b]) => rect(s(a), GF + 0.55, s(b), GF + 3.35)) });
  for (let y = 0.55; y < GF - 0.2; y += 0.6) k.block(L, y, WALL - 0.005, R, y + 0.05, WALL + 0.02, '2c2b2a'); // diepe schijnvoegen
  k.block(L, GF, 0, R, GF + 0.3, WALL + 0.09, C.orn47);                                    // cordonlijst met meander
  for (let u = 0.2; u < W - 0.2; u += 0.35) k.block(s(u), GF + 0.1, WALL + 0.09, s(u) + 0.17, GF + 0.2, WALL + 0.12, C.st47D);
  // deuren / vensters begane grond
  k.mat('schrijnwerk');
  k.pane(s(1.25), 0.1, 3.0, 1.4, { z: WALL - 0.12, colour: C.orn47, glass: '17110f', panel: 2.3, panelColour: C.door47, transom: 2.6, frame: 0.07, top: { cols: 1, rows: 1 } });
  k.pane(s(4.325), 0.1, 3.1, 2.25, { z: WALL - 0.12, colour: C.orn47, glass: '17110f', panel: 2.55, panelColour: C.door47, transom: 2.7, frame: 0.07, cols: 2, top: { cols: 4, rows: 1 } });
  k.pane(s(7.1), 0.9, 3.1, 1.1, { z: WALL - 0.12, colour: C.orn47, glass: C.glass, cols: 1, rows: 3, frame: 0.07 });
  k.mat('pleister');
  for (const [a, b] of [[0.55, 1.95], [3.2, 5.45], [6.55, 7.65]]) rim(s(a), 0.1, s(b), 3.0, 0.1, WALL + 0.08, C.orn47, 0);
  // verdieping: hoge getoogde vensters met fijne lijstwerk-omlijsting; borstwering met loofwerk onder de twee middenvensters
  for (const [a, b] of upper) {
    k.mat('pleister'); rim(s(a), GF + 0.55, s(b), GF + 3.35, 0.14, WALL + 0.07, C.orn47, 0.14);
    k.block(s(a) - 0.1, GF + 3.4, 0, s(b) + 0.1, GF + 3.7, WALL + 0.12, C.orn47);        // kroonlijstje met loofwerk
    k.pane((s(a) + s(b)) / 2, GF + 0.55, GF + 3.35, b - a, { z: WALL - 0.1, colour: C.orn47, glass: C.glass, cols: 1, rows: 3, frame: 0.06 });
  }
  k.block(s(3.05), GF + 0.3, 0, s(5.55), GF + 0.55, WALL + 0.14, C.orn47);
  // gootlijst met eierlijst en consoles
  cornice('pleister', L - 0.12, R + 0.12, EAVE, [[0.06, 0.45], [0.2, 0.16], [0.36, 0.14], [0.45, 0.1]], C.orn47);
  for (let u = 0.3; u < W; u += 0.6) k.block(s(u) - 0.07, EAVE - 0.4, WALL + 0.06, s(u) + 0.07, EAVE - 0.05, WALL + 0.3, C.orn47);
  // dwarsgeplaatst zadeldak met kajuit (uitgebouwd, met fronton) in het voordakschild
  saddle(L - 0.1, R + 0.1, EAVE + 0.5, 10.3, 3.9, 7.5, C.roof, { uit: 0.3 });
  const kx0 = s(3.3), kx1 = s(5.35), KY = 10.7;
  k.mat('pleister').slab(rect(kx0, EAVE + 0.45, kx1, KY), WALL + 0.2, WALL + 0.9, C.st47, { holes: [archHole((kx0 + kx1) / 2, EAVE + 1.0, KY - 1.2, 0.9, 0.3)] });
  k.pane((kx0 + kx1) / 2, EAVE + 1.0, KY - 0.9, 0.9, { z: WALL + 0.12, colour: C.orn47, glass: C.glass, cols: 1, rows: 3, frame: 0.05 });
  // fronton
  k.mat('pleister').slab([[kx0 - 0.1, KY], [kx1 + 0.1, KY], [(kx0 + kx1) / 2, KY + 0.75]], WALL + 0.2, WALL + 0.95, C.orn47);
  k.mat('dak').add([[kx0, KY, WALL + 0.9], [kx1, KY, WALL + 0.9], [kx1, KY, -1.0], [kx0, KY, -1.0]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.roof);
}

// ═══ Turfsingel 49 (49a-d): lichte gepleisterde gevel, drie verdiepingen ═══ (links = zuidoost)
const g49 = gevel('0014100010948880', [243.5, -203.9], [246.9, -198.2]);
{
  k.node('t49-voor');
  const W = g49.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 8.8, F1 = 3.1, F2 = 6.0;
  const holes = [rect(s(0.6), 1.05, s(2.7), 2.9), rect(s(5.2), 0.1, s(6.1), 2.35),
    ...[F1, F2].flatMap((f) => [rect(s(0.6), f + 0.6, s(2.7), f + 2.5), rect(s(4.1), f + 0.6, s(6.1), f + 2.5)])];
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C.st49, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.8, WALL + 0.04, C.tile);                           // zwarte tegelplint (foto: zwarte tegels)
  k.mat('pleister');
  for (const f of [F1, F2]) k.block(L, f - 0.08, 0, R, f + 0.08, WALL + 0.04, 'bdb9ac');
  // ingang rood (foto: rode deur met ovaal raampje, witte omlijsting), groot raam links
  k.mat('schrijnwerk');
  k.pane(s(5.65), 0.1, 2.35, 0.9, { z: WALL - 0.1, colour: 'e6e2d4', glass: '2a1210', panel: 1.9, panelColour: C.red, frame: 0.08 });
  k.pane(s(1.65), 1.05, 2.9, 2.1, { z: WALL - 0.1, colour: 'e6e2d4', glass: C.glass, cols: 2, rows: 2, frame: 0.07 });
  for (const f of [F1, F2]) {
    k.pane(s(1.65), f + 0.6, f + 2.5, 2.1, { z: WALL - 0.1, colour: 'e6e2d4', glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
    k.pane(s(5.1), f + 0.6, f + 2.5, 2.0, { z: WALL - 0.1, colour: 'e6e2d4', glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
  }
  cornice('pleister', L - 0.05, R + 0.05, EAVE, [[0.06, 0.3], [0.14, 0.12]], 'bdb9ac');
  saddle(L - 0.04, R + 0.04, EAVE + 0.42, 9.9, 3.3, 7, C.roof, { uit: 0.2 });
}

// ═══ Turfsingel 66, 68, 70: tuitgevels van het woningbouwcomplex Bouma (1937): rode baksteen, begane grond zwartbruin, krijtroeden ═══
const g66 = gevel('0014100010907264', [289.6, -230.2], [286, -235]);
const g68 = gevel('0014100010928373', [292.9, -225.4], [289.6, -230.2]);
const g70 = gevel('0014100010914254', [296.5, -219.3], [292.9, -225.4]);
/** Eén tuitgevel: grote kruisroedevensters (drie lichten) per verdieping, rondboogje in de top, optioneel gestreept zonnescherm. */
function tuit(naam, g, { top, awning = false, steps = 3, neck = 0.9 }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const GFH = 3.3, F1 = GFH + 0.2, F2 = F1 + 3.0, EAVE = F2 + 3.0 - 0.3;
  const wC = 0, ww = Math.min(2.2, W - 2.0);
  const holes = [rect(wC - ww / 2, 1.0, wC + ww / 2, 3.0)];
  // begane grond: zwartbruine steen met beton-/ cream omlijsting van de poort-/deurpartij
  k.mat('baksteen').slab(rect(L, 0, R, GFH), 0, WALL, C.brickGF, { holes });
  k.mat('baksteen').slab(rect(L, GFH, R, EAVE), 0, WALL, C.brick, { holes: [rect(wC - ww / 2, F1 + 0.5, wC + ww / 2, F1 + 2.5), rect(wC - ww / 2, F2 + 0.45, wC + ww / 2, F2 + 2.4)] });
  const tg = gableOutline('trap', { x0: L, x1: R, y0: EAVE, top, neck, steps });
  k.mat('baksteen').slab(tg, 0, WALL, C.brick, { holes: [archHole(wC, EAVE + 1.5, EAVE + 1.9, 0.5, 0.2)] });
  k.mat('pleister').block(L, GFH - 0.1, 0, R, GFH + 0.1, WALL + 0.05, C.cream);              // cordon boven de begane grond
  k.mat('natuursteen');
  for (const [y0, y1] of [[F1 + 0.5, F1 + 2.5], [F2 + 0.45, F2 + 2.4]]) {
    k.mat('pleister'); rim(wC - ww / 2, y0, wC + ww / 2, y1, 0.1, WALL + 0.05, C.cream, 0.1);
    k.pane(wC, y0, y1, ww, { z: WALL - 0.1, colour: 'e2ddc8', glass: C.glass, cols: 3, rows: 3, frame: 0.07, bar: 0.04 });
  }
  k.pane(wC, 1.0, 3.0, ww, { z: WALL - 0.1, colour: C.green, glass: C.glass, cols: 3, rows: 3, frame: 0.07, bar: 0.04 });
  k.mat('pleister').block(wC - ww / 2 - 0.1, 0.9, 0, wC + ww / 2 + 0.1, 1.0, WALL + 0.1, C.cream);
  if (awning) { // gestreept zonnescherm boven het tweede-verdiepingsvenster (groen/wit)
    const y1 = F2 + 2.4 + 0.1, y0 = y1 - 0.55;
    k.mat('schrijnwerk').add([[wC - ww / 2 - 0.05, y1, WALL], [wC + ww / 2 + 0.05, y1, WALL], [wC + ww / 2 + 0.05, y0, WALL + 0.5], [wC - ww / 2 - 0.05, y0, WALL + 0.5]], [[0, 1, 2, 3], [3, 2, 1, 0]], '4a5a4d');
  }
  // tuit: kleine natuurstenen afdekrand en schoorsteen
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.08, 0.12]]), C.cream, { ends: true });
  k.mat('baksteen').block(-0.35, top, -0.2, 0.35, top + 1.0, 0.5, C.brick);
  // dak (zwarte pan) achter de gevel
  k.mat('dak').add([[L - 0.03, EAVE, WALL], [R + 0.03, EAVE, WALL], [R + 0.03, top, -6], [L - 0.03, top, -6]], [[0, 1, 2, 3]], C.roofT);
}
tuit('t66-voor', g66, { top: 13.1, steps: 3 });
tuit('t68-voor', g68, { top: 13.5, awning: true, steps: 3 });
tuit('t70-voor', g70, { top: 12.7, awning: true, steps: 3, neck: 1.2 });

save('turfsingel-6', k, [
  { knoop: 't39-voor', bag: '0014100010913437', gevel: g39 },
  { knoop: 't41-voor', bag: '0014100010923213', gevel: g41 },
  { knoop: 't47-voor', bag: '0014100010909158', gevel: g47 },
  { knoop: 't49-voor', bag: '0014100010948880', gevel: g49 },
  { knoop: 't66-voor', bag: '0014100010907264', gevel: g66 },
  { knoop: 't68-voor', bag: '0014100010928373', gevel: g68 },
  { knoop: 't70-voor', bag: '0014100010914254', gevel: g70 },
], { append: true, bron: 'Mapillary (CC BY-SA 4.0) en Wikimedia Commons (CC BY-SA 3.0): zie docs/panden/turfsingel-6.md' });
