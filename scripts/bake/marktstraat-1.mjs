// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Marktstraat, plak 1: noordwand (oneven) Marktstraat 1a-1d, 3, 5 en Nieuwe Ebbingestraat 22, plus het hoekpand
// Nieuwe Ebbingestraat 20 / Marktstraat 2-hoek met Fig & Olive. Zie docs/panden/marktstraat-1.md.
// Bakken: node scripts/bake/marktstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Zijwangen van een lessenaarsdak (driehoekig, in de lengte van het dak). */
/** Gat met rondboog (segmentboog) bovenin, voor boogramen. */
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1, w, { rise }).reverse()];
/** Boograam: kozijn met boogvormig glas plus bakstenen boogband. */
const archWin = (x, y0, y1, w, rise, o) => {
  k.pane(x, y0, y1, w, { ...o, arched: rise });
  k.arch(x, y1, w + 0.12, rise, 0.17, WALL, WALL + 0.03, o.archColour);
};

// ═══════════════ Nieuwe Ebbingestraat 20 / 20a (BAG 0014100010937697, 13,95 m, 1928): hoekpand van donkerbruine baksteen met
//   witte pleisterbenedenverdieping, kapitaal hoekerker; Fig & Olive (delicatessen + patisserie) in de winkelpui aan de westzijde.
//   Gezien: Mapillary 491560672179310, 751253505561582, 112987837527033 (2020-03-19). Raamverdeling per verdieping uit de foto,
//   verdiepingshoogtes geschat (bovenkant niet in beeld). ═══
const gW = gevel('0014100010937697', [-151.6, -371], [-145.6, -374.7]);
const gN = gevel('0014100010937697', [-145.6, -374.7], [-143.2, -374.1]);
const gNE = gevel('0014100010937697', [-143.2, -374.1], [-140.8, -370.3]);
const gO = gevel('0014100010937697', [-140.8, -370.3], [-148.1, -365.2]);
const C20 = { brick: '51281f', band: '6a463d', cream: 'e9e2d2', frame: 'f2eee4', plint: '1b1c1e', glass: '2b3436', glassTop: '8fb3a5', sill: '8f8d88', roof: '56423a', teal: '1d97ab', white: 'f6f4ee' };
const EAVE20 = 13.4, FL20 = [[4.85, 7.2], [8.1, 10.4], [11.3, 13.0]];
/** Gevelwand met bakstenen bovenbouw boven pleisterbenedenverdieping; `ground` tekent de pui. */
const upper20 = (W, axes, holesGround) => {
  const L = -W / 2, s = (v) => L + v, holes = [...holesGround];
  for (const x of axes) for (const [a, b] of FL20) holes.push(rect(s(x - 0.55), a, s(x + 0.55), b));
  k.mat('baksteen').slab(rect(L, 4.2, L + W, EAVE20), 0, WALL, C20.brick, { holes: holes.filter((h) => h[0][1] >= 4.2) });
  k.mat('pleister').slab(rect(L, 0.5, L + W, 4.2), 0, WALL, C20.cream, { holes: holes.filter((h) => h[0][1] < 4.2) });
  for (const x of axes) for (const [a, b] of FL20) {
    k.pane(s(x), a, b, 1.1, { colour: C20.frame, glass: C20.glass, cols: 2, rows: 2, transom: b - 0.6, top: { cols: 2, rows: 1 }, frame: 0.07, bar: 0.03 });
    k.mat('natuursteen').block(s(x) - 0.62, a - 0.06, 0, s(x) + 0.62, a + 0.02, WALL + 0.07, C20.sill);
    k.mat('baksteen').block(s(x) - 0.6, b, 0, s(x) + 0.6, b + 0.14, WALL + 0.03, C20.band);
  }
  k.mat('natuursteen').block(L - 0.02, 0, 0, L + W + 0.02, 0.5, WALL + 0.05, C20.plint);
  k.mat('pleister').ledge(L - 0.04, L + W + 0.04, 4.2, prof([[0.04, 0.12], [0.2, 0.16], [0.32, 0.2], [0.34, 0.26]]), C20.cream, { ends: true });
  k.mat('pleister').ledge(L - 0.03, L + W + 0.03, EAVE20, prof([[0.05, 0.1], [0.14, 0.14], [0.22, 0.18]]), C20.band, { ends: true });
  roofBack(L, L + W, EAVE20 + 0.35, 14.6, 5.0, C20.roof);
  return { L, s };
};
{
  // westgevel (7 m): winkelpui Fig & Olive
  k.node('ne20-w');
  const W = gW.breedte;
  const { s, L } = upper20(W, [0.9, 3.45, 6.0], [rect(-W / 2 + 0.3, 0.5, -W / 2 + 1.75, 3.5), rect(-W / 2 + 2.35, 0.5, -W / 2 + 4.35, 3.55), rect(-W / 2 + 4.95, 0.9, -W / 2 + 6.9, 3.5)]);
  k.pane(s(1.02), 0.5, 3.5, 1.45, { z: WALL - 0.08, colour: C20.frame, glass: C20.glass, cols: 1, rows: 1, transom: 3.0, frame: 0.07 });
  k.pane(s(3.35), 0.5, 3.55, 2.0, { z: WALL - 0.08, colour: C20.frame, glass: '4b5a58', cols: 2, rows: 1, transom: 3.0, frame: 0.07, bar: 0.04 }); // dubbele deur
  k.pane(s(5.92), 0.9, 3.5, 1.95, { z: WALL - 0.08, colour: C20.frame, glass: '3e4b4a', cols: 1, rows: 1, frame: 0.07 }); // etalage rechts
  k.mat('pleister').block(s(0.1), 3.55, 0, s(6.95), 4.2, WALL + 0.06, C20.white); // fascia
  merkBord(k, 'Fig & Olive', { x: s(3.4), y: 3.62, z: WALL + 0.06, w: 3.0, h: 0.55, tekst: 'FIG & OLIVE', fg: C20.teal, bg: C20.white, font: 'varela', bord: false, frac: 0.7 });
  // uithangbord (vierkant, wit met boomlogo)
  k.mat('schrijnwerk').block(s(0.2) - 0.02, 2.55, WALL + 0.05, s(0.2) + 0.02, 3.55, WALL + 0.9, C20.white);
}
{
  // noordkant (2,4 m): smalle gevel met één raamas per verdieping, begane grond met nis en etalageraam
  k.node('ne20-n');
  const W = gN.breedte;
  const { s } = upper20(W, [W / 2 + 0.0], [rect(-W / 2 + 0.2, 0.5, -W / 2 + 1.0, 3.2), rect(-W / 2 + 1.2, 0.9, -W / 2 + 2.2, 3.4)]);
  k.pane(s(1.7), 0.9, 3.4, 1.0, { z: WALL - 0.08, colour: C20.frame, glass: '3e4b4a', frame: 0.06 });
}

{
  // oostkant: kortere hoekzijde (4,5 m) en de lange zuidoostgevel (8,9 m): witte winkelverdieping, bakstenen bovenbouw
  for (const [naam, g, axes, shops] of [['ne20-ne', gNE, [1.1, 3.4], [[0.4, 2.2], [2.7, 4.2]]], ['ne20-o', gO, [1.2, 3.7, 6.2, 8.0], [[0.4, 3.0], [3.6, 6.3], [6.9, 8.5]]]]) {
    k.node(naam);
    const W = g.breedte, L = -W / 2;
    upper20(W, axes, shops.map(([a, b]) => rect(L + a, 0.7, L + b, 3.4)));
    for (const [a, b] of shops) k.pane(L + (a + b) / 2, 0.7, 3.4, b - a - 0.1, { z: WALL - 0.08, colour: C20.frame, glass: '3e4b4a', cols: Math.max(1, Math.round((b - a) / 1.3)), rows: 1, transom: 2.9, frame: 0.07 });
  }
}

// ═══════════════ Nieuwe Ebbingestraat 22 / Mandi Huis (BAG 0014100010952017, 9,9 m, 1650): wit geschilderd pand van twee
//   lagen met zolder onder een overstekende goot en oranje pannendak; donkergroene kozijnen met kleine ruitjes in de bovenlichten.
//   Gezien: Mapillary 112987837527033 (2020). Indeling begane grond geschat. ═══
const g22 = gevel('0014100010952017', [-150.6, -385.7], [-158.2, -381.3]);
{
  k.node('ne22-voor');
  const W = g22.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ede9de', green: '2c4a3d', glass: '26302f', roof: '8c3d26', gutter: 'e6e2d6', sill: 'cfcabd' };
  const EAVE = 7.0, AX = [1.15, 3.45, 5.75, 8.0];
  const holes = [rect(s(0.5), 0.55, s(2.5), 3.0), rect(s(3.2), 0.55, s(4.6), 3.0), rect(s(5.3), 0.1, s(6.5), 3.2), rect(s(6.9), 0.55, s(8.4), 3.0), ...AX.map((x) => rect(s(x - 0.55), 4.1, s(x + 0.55), 6.2))];
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C.wall, { holes });
  k.pane(s(1.5), 0.55, 3.0, 2.0, { colour: C.green, glass: C.glass, cols: 2, rows: 2, transom: 2.2, top: { cols: 4, rows: 2 }, frame: 0.07, bar: 0.03 });
  k.pane(s(3.9), 0.55, 3.0, 1.4, { colour: C.green, glass: C.glass, cols: 2, rows: 2, transom: 2.2, top: { cols: 4, rows: 2 }, frame: 0.07, bar: 0.03 });
  k.pane(s(5.9), 0.1, 3.2, 1.2, { z: WALL - 0.08, colour: C.green, glass: '2f3d38', panel: 1.5, panelColour: C.green, transom: 2.5, frame: 0.08 });
  k.pane(s(7.65), 0.55, 3.0, 1.5, { colour: C.green, glass: C.glass, cols: 2, rows: 2, transom: 2.2, top: { cols: 4, rows: 2 }, frame: 0.07, bar: 0.03 });
  for (const x of AX) {
    k.pane(s(x), 4.1, 6.2, 1.1, { colour: C.green, glass: C.glass, cols: 2, rows: 2, transom: 5.4, top: { cols: 4, rows: 2 }, frame: 0.07, bar: 0.03 });
    k.mat('pleister').block(s(x) - 0.62, 4.04, 0, s(x) + 0.62, 4.12, WALL + 0.06, C.sill);
  }
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.05, 0.12], [0.3, 0.16], [0.6, 0.2], [0.62, 0.3]]), C.gutter, { ends: true });
  roofBack(L, R, EAVE + 0.3, 9.6, 6.5, C.roof, { uit: 0.6 });
}

// ═══════════════ Marktstraat 1a-1d (BAG 0014100022186255, gemeentelijk monument, 1915): rode baksteen met witte lijsten, op de
//   eerste verdieping een erker-balkon met witte balustrade, hoge boogramen, boven een getrapte topgevel met pannendak.
//   Gezien: Mapillary 537164057278186, 112987837527033 (2020). Hoogte van de foto (BAG 7,9 m is lager); topgevel geschat. ═══
const g1 = gevel('0014100022186255', [-158.2, -381.3], [-165.7, -376.7]);
{
  k.node('m1-voor');
  const W = g1.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7a3a2c', white: 'f1ede3', dark: '2c2b2a', glass: '26302f', roof: '4a4a52', rail: 'f4f1e8' };
  const EAVE = 10.0, AX = [1.4, 4.4, 7.4];
  const holes = [];
  for (const x of AX) holes.push(archHole(s(x), 0.6, 2.8, 1.2, 0.25), rect(s(x - 0.6), 4.1, s(x + 0.6), 6.8), rect(s(x - 0.55), 7.6, s(x + 0.55), 9.5));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    archWin(s(x), 0.6, 2.8, 1.2, 0.25, { colour: C.dark, glass: C.glass, cols: 2, rows: 3, transom: 2.2, frame: 0.07, bar: 0.03, archColour: C.white });
    k.pane(s(x), 4.1, 6.8, 1.2, { colour: C.dark, glass: C.glass, cols: 2, rows: 3, transom: 6.1, frame: 0.07, bar: 0.03 });
    k.pane(s(x), 7.6, 9.5, 1.1, { colour: C.dark, glass: C.glass, cols: 2, rows: 2, frame: 0.06, bar: 0.03 });
    k.mat('pleister').block(s(x) - 0.75, 3.0, 0, s(x) + 0.75, 3.12, WALL + 0.06, C.white);
    k.block(s(x) - 0.7, 6.8, 0, s(x) + 0.7, 6.92, WALL + 0.05, C.white);
  }
  k.mat('pleister').ledge(L, R, 3.55, prof([[0.04, 0.1], [0.1, 0.16]]), C.white, { ends: false });
  k.mat('pleister').ledge(L, R, 7.2, prof([[0.04, 0.1], [0.12, 0.16]]), C.white, { ends: false });
  // balkon op de eerste verdieping (westelijke twee assen)
  k.mat('pleister').slab(rect(s(0.2), 3.85, s(5.6), 4.0), WALL, WALL + 1.0, C.white);
  k.mat('ijzer');
  for (let x = s(0.25); x < s(5.55); x += 0.22) k.block(x, 4.0, WALL + 0.9, x + 0.06, 4.95, WALL + 0.96, C.rail);
  k.block(s(0.2), 4.95, WALL + 0.88, s(5.6), 5.05, WALL + 0.98, C.rail);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, EAVE, prof([[0.06, 0.12], [0.2, 0.16], [0.36, 0.2]]), C.white, { ends: true });
  k.mat('baksteen').slab(gableOutline('trap', { x0: L, x1: R, y0: EAVE, top: 12.8, neck: 1.4, steps: 3 }), 0, WALL, C.brick);
  roofBack(L, R, EAVE + 0.4, 12.0, 6.0, C.roof, { uit: 0.35 });
}

// ═══════════════ Marktstraat 3 / 3a (BAG 0014100010909588, 1915, 10,9 m): donkerbruine baksteen met witte bovenlijst en tandlijst,
//   drie assen hoge boogramen op de verdiepingen, beneden boogramen met bogen van gele lagen, zwarte goot. Gezien: Mapillary
//   537164057278186, 3028268237404324 (2020). ═══
const g3 = gevel('0014100010909588', [-165.7, -376.8], [-172.6, -372.5]);
{
  k.node('m3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5b2a1b', white: 'f1ede3', glass: '262e30', roof: '4f4540', gutter: '1d1e20', arch: '6c3827' };
  const EAVE = 9.6, AX = [1.3, 4.05, 6.8];
  const holes = [];
  for (const x of AX) holes.push(archHole(s(x), 0.55, 2.8, 1.2, 0.25), archHole(s(x), 4.2, 6.5, 1.1, 0.22), rect(s(x - 0.55), 7.4, s(x + 0.55), 9.0));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    archWin(s(x), 0.55, 2.8, 1.2, 0.25, { colour: C.white, glass: C.glass, cols: 2, rows: 3, transom: 2.2, frame: 0.07, bar: 0.03, archColour: C.arch });
    archWin(s(x), 4.2, 6.5, 1.1, 0.22, { colour: C.white, glass: C.glass, cols: 2, rows: 3, transom: 5.7, frame: 0.07, bar: 0.03, archColour: C.arch });
    k.pane(s(x), 7.4, 9.0, 1.1, { colour: C.white, glass: C.glass, cols: 2, rows: 2, frame: 0.06, bar: 0.03 });
    k.mat('pleister').block(s(x) - 0.7, 4.14, 0, s(x) + 0.7, 4.22, WALL + 0.06, C.white);
  }
  k.mat('pleister').ledge(L, R, 3.6, prof([[0.04, 0.1], [0.1, 0.16]]), C.white, { ends: false });
  k.mat('pleister').ledge(L, R, 3.82, prof([[0.03, 0.06], [0.06, 0.1]]), C.white, { ends: false });
  k.mat('pleister').ledge(L, R, 7.0, prof([[0.04, 0.1], [0.12, 0.16]]), C.white, { ends: false });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, EAVE, prof([[0.06, 0.12], [0.2, 0.16], [0.36, 0.2]]), C.white, { ends: true });
  k.mat('ijzer').block(L, EAVE + 0.2, WALL + 0.35, R, EAVE + 0.34, WALL + 0.48, C.gutter);
  roofBack(L, R, EAVE + 0.4, 11.4, 6.0, C.roof, { uit: 0.35 });
}

// ═══════════════ Marktstraat 5 (BAG 0014100010952018, 1870, 8,9 m): smalle donkerbruine gevel, boogramen met witte
//   omlijsting, rechts een zwarte voordeur met witte lijst, zwarte goot. Gezien: Mapillary 3028268237404324, 4082290391854915. ═══
const g5 = gevel('0014100010952018', [-172.6, -372.5], [-177.3, -369.5]);
{
  k.node('m5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5b2a1b', white: 'f1ede3', glass: '262e30', black: '1c1d1f', roof: '4f4540', arch: '6c3827' };
  const EAVE = 8.0, AX = [1.1, 3.1];
  const holes = [archHole(s(1.15), 0.55, 2.75, 1.3, 0.25), rect(s(3.75), 0.1, s(4.95), 3.1)];
  for (const x of AX) holes.push(archHole(s(x), 4.0, 6.3, 1.1, 0.22));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  archWin(s(1.15), 0.55, 2.75, 1.3, 0.25, { colour: C.white, glass: C.glass, cols: 2, rows: 3, transom: 2.1, frame: 0.07, bar: 0.03, archColour: C.arch });
  k.pane(s(4.35), 0.1, 3.1, 1.2, { z: WALL - 0.08, colour: C.white, glass: '262c2c', panel: 2.1, panelColour: C.black, transom: 2.5, frame: 0.1 });
  for (const x of AX) archWin(s(x), 4.0, 6.3, 1.1, 0.22, { colour: C.white, glass: C.glass, cols: 2, rows: 3, transom: 5.5, frame: 0.07, bar: 0.03, archColour: C.arch });
  k.mat('pleister').ledge(L, R, 3.6, prof([[0.04, 0.1], [0.1, 0.16]]), C.white, { ends: false });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, EAVE, prof([[0.06, 0.12], [0.18, 0.14], [0.3, 0.18]]), C.white, { ends: true });
  roofBack(L, R, EAVE + 0.35, 9.8, 5.5, C.roof, { uit: 0.3 });
}

save('marktstraat-1', k, [
  { knoop: 'ne20-w', bag: '0014100010937697', gevel: gW },
  { knoop: 'ne20-n', bag: '0014100010937697', gevel: gN },
  { knoop: 'ne20-ne', bag: '0014100010937697', gevel: gNE },
  { knoop: 'ne20-o', bag: '0014100010937697', gevel: gO },
  { knoop: 'ne22-voor', bag: '0014100010952017', gevel: g22 },
  { knoop: 'm1-voor', bag: '0014100022186255', gevel: g1 },
  { knoop: 'm3-voor', bag: '0014100010909588', gevel: g3 },
  { knoop: 'm5-voor', bag: '0014100010952018', gevel: g5 },
], { bron: 'docs/panden/marktstraat-1.md', append: true });
for (const [n, g] of Object.entries({ gW, gN, gNE, gO, g22, g1, g3, g5 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
