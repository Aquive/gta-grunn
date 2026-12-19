// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Peperstraat, plak 1: oostwand (van noord naar zuid) Poelestraat 25/27 (hoek, De Brouwerij), Peperstraat 2, Peperstraat 4
// (Shooters); westwand (van zuid naar noord) Peperstraat 11, 9 (Chupitos) en 7 (Het Feest).
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
// Bronnen: Mapillary 2018-09-04 (alleen schuin; SfM-pose ~8 m verschoven, zie docs/panden/peperstraat-1.md). Maten: BAG-breedte,
// verticale maten uit schuine foto's geschat. Bakken: node scripts/bake/peperstraat-1.mjs.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, merkVerticaal, letters, schijfUithang } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const archHole = (x0, y0, x1, y1, rise) => {
  const n = 8, pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1;
    pts.push([x, y1 + rise * (1 - u * u)]);
  }
  return pts;
};

// ── Peperstraat 7 (BAG 0014100010923266; Het Feest): rode baksteen, links de rode dubbele deur met witte panelen in een
//    gemetselde boog, twee hoge boogramen met witte roeden, smalle deur met lantaarns en rode bank, boven een witte houten
//    erker; opschrift HET FEEST rood verticaal. Gezien: Mapillary 1951299588379701 / 298411785102145 (2018, schuin). ──
const g7 = gevel('0014100010923266', [274.4, 150], [271.2, 141.8]);
{
  k.node('pe7-voor');
  const W = g7.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7d3a2f', white: 'f1eee6', red: '8e1f24', glass: '26292c', stone: 'cfc9bc', slate: '46494e', green: '2f4a3a' };
  const CORN = 9.3, F1 = [5.0, 8.0];
  const DOOR = [0.35, 2.35], WIN = [[2.9, 4.1], [4.4, 5.6]], DOOR2 = [6.2, 7.0], ERK = [6.6, 8.5];
  const holes = [archHole(s(DOOR[0]), 0.1, s(DOOR[1]), 3.0, 0.7), ...WIN.map(([a, b]) => archHole(s(a), 1.0, s(b), 3.9, 0.45)),
    rect(s(DOOR2[0]), 0.1, s(DOOR2[1]), 2.7), rect(s(0.7), F1[0], s(1.9), F1[1]), rect(s(3.0), F1[0], s(4.2), F1[1]), rect(s(4.7), F1[0], s(5.9), F1[1])];
  k.mat('baksteen').slab(rect(L, 0, R, CORN), 0, WALL, C.brick, { holes });
  k.mat('schrijnwerk');
  k.pane(s((DOOR[0] + DOOR[1]) / 2), 0.1, 3.0, DOOR[1] - DOOR[0], { z: WALL - 0.06, colour: C.white, glass: C.red, panel: 2.6, panelColour: C.red, transom: 2.9, top: { cols: 3 }, frame: 0.1, arched: 0.7 });
  for (const v of [0.75, 1.35, 1.95]) k.block(s(v) - 0.04, 0.5, WALL - 0.03, s(v) + 0.04, 2.5, WALL + 0.01, C.white); // witte paneellijsten
  for (const [a, b] of WIN) k.pane(s((a + b) / 2), 1.0, 3.9, b - a, { z: WALL - 0.04, colour: C.white, glass: C.glass, cols: 2, transom: 2.7, top: { cols: 2 }, frame: 0.07, arched: 0.45 });
  k.pane(s((DOOR2[0] + DOOR2[1]) / 2), 0.1, 2.7, DOOR2[1] - DOOR2[0], { z: WALL - 0.05, colour: C.white, glass: '1b1d1f', panel: 1.6, panelColour: '4a2a22', frame: 0.06 });
  for (const [a, b] of [[0.7, 1.9], [3.0, 4.2], [4.7, 5.9]]) {
    k.pane(s((a + b) / 2), F1[0], F1[1], b - a, { colour: C.white, glass: C.glass, cols: 2, transom: 6.8, top: { cols: 2 }, frame: 0.07 });
    k.mat('natuursteen').block(s(a) - 0.08, F1[0] - 0.1, 0, s(b) + 0.08, F1[0], WALL + 0.06, C.stone);
  }
  // erker: wit houten, rond de eerste verdieping rechts, op een console
  k.mat('pleister');
  k.block(s(ERK[0]), 4.4, WALL, s(ERK[1]), 8.6, WALL + 0.55, C.white);
  k.mat('schrijnwerk');
  k.pane(s((ERK[0] + ERK[1]) / 2), 5.1, 8.2, ERK[1] - ERK[0] - 0.2, { z: WALL + 0.54, colour: C.white, glass: C.glass, cols: 2, transom: 7.0, top: { cols: 2 }, frame: 0.06 });
  k.mat('natuursteen').ledge(L, R, CORN, prof([[0.05, 0.1], [0.16, 0.16], [0.3, 0.12]]), C.stone, { ends: true });
  k.mat('baksteen').ledge(L, R, 4.45, prof([[0.04, 0.06]]), C.stone, { ends: true });
  // bank en trapje (rood) en lantaarns
  k.mat('schrijnwerk').block(s(5.7), 0, WALL, s(6.3), 0.5, WALL + 0.9, '6b1e1c');
  k.mat('ijzer');
  for (const v of [6.0, 7.2]) k.block(s(v) - 0.12, 2.8, WALL, s(v) + 0.12, 3.3, WALL + 0.28, C.green);
  roofBack(L, R, CORN + 0.3, 12.0, 6.0, C.slate, { uit: 0.35 });
  // HET FEEST: rode neonletters verticaal op de pijler tussen deur en raam
  merkVerticaal(k, 'Het Feest', { x: s(2.62), y: 4.3, z: WALL, w: 0.35, h: 3.9, tekst: 'HETFEEST', fg: 'e0245e', bg: C.brick, font: 'archivoBlack', d: 0.03, frac: 0.8 });
}

// ── Peperstraat 9 (BAG 0014100010916215; Chupitos): zwart geschilderde onderpui met grote zwarte ramen en zwarte stijlen,
//    zwarte baksteenpijler links, bovenverdiepingen crème pleister met witte hoge schuiframen; Heineken-bord links, lantaarn
//    rechts. Gezien: Mapillary 906937093489795 (2018). Chupitos staat in OSM. ──
const g9 = gevel('0014100010916215', [277.5, 157.3], [274.8, 151.1]);
{
  k.node('pe9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { black: '1f1f22', blackD: '15151a', cream: 'e5dcb4', white: 'f2efe6', glass: '1d2326', slate: '46494e' };
  const PUI = 4.2, CORN = 9.2;
  const holes = [rect(s(1.3), 0.5, s(3.5), 3.6), rect(s(3.8), 0.5, s(5.0), 3.6), rect(s(5.3), 0.1, s(6.3), 3.0)];
  k.mat('baksteen').slab(rect(L, 0, R, PUI), 0, WALL, C.black, { holes });
  k.mat('schrijnwerk');
  k.pane(s(2.4), 0.5, 3.6, 2.2, { z: WALL - 0.05, colour: C.blackD, glass: C.glass, cols: 3, transom: 2.6, top: { cols: 3 }, frame: 0.09 });
  k.pane(s(4.4), 0.5, 3.6, 1.2, { z: WALL - 0.05, colour: C.blackD, glass: C.glass, cols: 2, transom: 2.6, top: { cols: 2 }, frame: 0.09 });
  k.pane(s(5.8), 0.1, 3.0, 1.0, { z: WALL - 0.06, colour: C.blackD, glass: '101214', panel: 1.5, panelColour: C.blackD, transom: 2.4, frame: 0.08 });
  k.block(L, PUI - 0.55, 0, R, PUI, WALL + 0.12, C.blackD); // fries met opschrift
  k.mat('pleister').slab(rect(L, PUI, R, CORN), 0, WALL, C.cream, { holes: [rect(s(1.3), 5.0, s(2.6), 8.0), rect(s(4.1), 5.0, s(5.4), 8.0)] });
  for (const a of [1.3, 4.1]) {
    k.pane(s(a + 0.65), 5.0, 8.0, 1.3, { colour: C.white, glass: C.glass, cols: 2, transom: 6.8, top: { cols: 2 }, frame: 0.07 });
    k.mat('natuursteen').block(s(a) - 0.1, 4.9, 0, s(a + 1.3) + 0.1, 5.0, WALL + 0.06, C.white);
  }
  k.mat('natuursteen').ledge(L, R, CORN, prof([[0.05, 0.1], [0.16, 0.14], [0.28, 0.1]]), C.white, { ends: true });
  k.ledge(L, R, PUI, prof([[0.04, 0.08], [0.1, 0.08]]), C.blackD, { ends: true });
  roofBack(L, R, CORN + 0.3, 11.6, 6.0, C.slate, { uit: 0.3 });
  k.mat('neon');
  letters(k, 'CHUPITOS', s(3.4), PUI - 0.28, WALL + 0.125, 3.0, 0.32, { font: 'archivoBlack', colour: 'f4f2ea', depth: 0.02 });
  schijfUithang(k, { x: s(0.3), y: 4.2, z: WALL + 0.12, r: 0.5, uit: 0.2 });
}

// ── Peperstraat 11 (BAG 0014100010906612; RCE 18657): witte gesauste gevel met gele omlijstingen, donkerblauwe plint,
//    twee hoge zesruitsvensters per laag en rechts een smalle omlijste ingang met rondboog; consolekroonlijst. Gezien:
//    Mapillary 1364990990550719 (2018; toen Muziekcafé de Spiegel met Grolsch-bord). ──
const g11 = gevel('0014100010906612', [280.5, 165], [277.5, 157.3]);
{
  k.node('pe11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'ebe6da', yel: 'e8d98c', navy: '2a2e3d', glass: '2a2f33', slate: '46494e', door: '3a2a20' };
  const PL = 1.0, CORN = 9.0;
  const AX = [[0.6, 2.4], [3.0, 4.8]];
  const G = [1.3, 4.3], F1 = [5.0, 7.8];
  const holes = [...AX.flatMap(([a, b]) => [rect(s(a), G[0], s(b), G[1]), rect(s(a), F1[0], s(b), F1[1])]), archHole(s(6.0), PL, s(7.0), 3.2, 0.5), rect(s(6.1), F1[0], s(6.9), F1[1])];
  k.mat('pleister').slab(rect(L, PL, R, CORN), 0, WALL, C.white, { holes });
  k.block(L, 0, 0, R, PL, WALL + 0.06, C.navy);
  for (const [a, b] of AX) {
    const x = s((a + b) / 2);
    for (const F of [G, F1]) {
      k.mat('schrijnwerk').pane(x, F[0], F[1], b - a, { colour: 'f2eee2', glass: C.glass, cols: 2, transom: (F[0] + F[1]) / 2 + 0.3, top: { cols: 2 }, frame: 0.06 });
      k.mat('pleister');
      k.block(s(a) - 0.2, F[0] - 0.1, 0, s(a), F[1] + 0.15, WALL + 0.06, C.yel);
      k.block(s(b), F[0] - 0.1, 0, s(b) + 0.2, F[1] + 0.15, WALL + 0.06, C.yel);
      k.block(s(a) - 0.14, F[1], 0, s(b) + 0.14, F[1] + 0.16, WALL + 0.07, C.yel);
      k.block(s(a) - 0.14, F[0] - 0.14, 0, s(b) + 0.14, F[0], WALL + 0.08, C.yel);
    }
  }
  k.mat('schrijnwerk');
  k.pane(s(6.5), PL, 3.2, 1.0, { z: WALL - 0.05, colour: C.yel, glass: '1a1c1e', panel: 1.5, panelColour: C.door, transom: 2.4, top: { cols: 1 }, frame: 0.1, arched: 0.5 });
  k.pane(s(6.5), F1[0], F1[1], 0.8, { colour: 'f2eee2', glass: C.glass, cols: 1, transom: 6.5, top: { cols: 1 }, frame: 0.06 });
  k.mat('pleister');
  k.block(L, 8.4, 0, R, 8.75, WALL + 0.08, C.yel); // fries
  for (let v = 0.4; v < W; v += 0.9) k.block(s(v), 8.55, WALL, s(v) + 0.25, 9.0, WALL + 0.24, C.yel); // consoles
  k.ledge(L - 0.05, R + 0.05, CORN, prof([[0.06, 0.1], [0.16, 0.2], [0.3, 0.18]]), C.yel, { ends: true });
  roofBack(L, R, CORN + 0.35, 11.5, 6.0, C.slate, { uit: 0.35 });
  merkUithang(k, 'Grolsch', { x: s(5.3), y: 3.9, z: WALL, w: 0.65, h: 0.55, d: 0.05, uit: 0.1, tekst: 'Grolsch', fg: 'f4f1e4', bg: '1f6b3a', font: 'alfaslab', frac: 0.55 });
}

// ── Peperstraat 2 (BAG 0014100010941771): wit gepleisterde, bijna blinde gevel aan de monding van de steeg met een lijst
//    bovenaan en een deur met twee kleine ramen; geschat uit schuine foto's (Mapillary 298411785102145, 2018). ──
const g2 = gevel('0014100010941771', [277, 140.3], [280.1, 147.3]);
{
  k.node('pe2-voor');
  const W = g2.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'e9e5da', frame: 'f4f1e8', door: '5a4a3c', glass: '2a2f33', slate: '46494e' };
  const CORN = 8.2;
  k.mat('pleister').slab(rect(L, 0, R, CORN), 0, WALL, C.white, { holes: [rect(s(0.7), 0.1, s(1.7), 2.5), rect(s(3.0), 4.8, s(4.0), 6.4), rect(s(5.2), 4.8, s(6.2), 6.4)] });
  k.mat('schrijnwerk');
  k.pane(s(1.2), 0.1, 2.5, 1.0, { z: WALL - 0.05, colour: C.frame, glass: '1b1d1f', panel: 1.4, panelColour: C.door, frame: 0.07 });
  for (const a of [3.0, 5.2]) k.pane(s(a + 0.5), 4.8, 6.4, 1.0, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.6, top: { cols: 2 }, frame: 0.06 });
  k.mat('pleister').ledge(L, R, CORN, prof([[0.06, 0.1], [0.16, 0.18], [0.3, 0.12]]), C.frame, { ends: true });
  roofBack(L, R, CORN + 0.3, 10.5, 6.0, C.slate, { uit: 0.3 });
}

// ── Peperstraat 4 (BAG 0014100010927725; Shooters): wit geschilderd; noordhelft twee paar witte deuren met luiken (was MAX),
//    zuidhelft een donkere pui met gouden opschrift Shooters onder een zwarte luifel en een witte deur; boven drie witte
//    luikramen en een dakkapel; Heineken/Shooters-schijf haaks. Gezien: Mapillary 906937093489795 / 1364990990550719 (2018). ──
const g4 = gevel('0014100010927725', [280.1, 147.3], [285.8, 159.5]);
{
  k.node('pe4-voor');
  const W = g4.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'ece8de', door: 'f1eee4', dark: '2a2118', gold: 'd9b15a', glass: '2a2f33', slate: '3d4044' };
  const PUI = 3.6, CORN = 8.4;
  const holes = [rect(s(0.6), 0.1, s(2.3), 3.0), rect(s(2.7), 0.1, s(4.4), 3.0), rect(s(4.9), 0.5, s(6.1), 2.8), rect(s(8.0), 0.9, s(11.0), 2.9), rect(s(11.4), 0.1, s(12.5), 2.9),
    ...[1.2, 4.0, 7.6].map((a) => rect(s(a), 4.7, s(a + 1.3), 7.3))];
  k.mat('pleister').slab(rect(L, 0, R, CORN), 0, WALL, C.white, { holes });
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.6, 2.3], [2.7, 4.4]]) k.pane(s((a + b) / 2), 0.1, 3.0, b - a, { z: WALL - 0.05, colour: C.door, glass: C.glass, panel: 1.0, panelColour: C.door, cols: 2, transom: 2.3, top: { cols: 2 }, frame: 0.07 });
  k.pane(s(5.5), 0.5, 2.8, 1.2, { z: WALL - 0.05, colour: C.door, glass: C.glass, cols: 2, frame: 0.06 });
  k.pane(s(9.5), 0.9, 2.9, 3.0, { z: WALL - 0.05, colour: C.dark, glass: '15110e', cols: 3, frame: 0.07 });
  k.pane(s(11.95), 0.1, 2.9, 1.1, { z: WALL - 0.05, colour: C.door, glass: C.glass, panel: 1.0, panelColour: C.door, frame: 0.07 });
  for (const a of [1.2, 4.0, 7.6]) k.pane(s(a + 0.65), 4.7, 7.3, 1.3, { colour: C.door, glass: C.glass, cols: 2, frame: 0.06 }); // luikramen
  // donkere fries met gouden opschrift en zwarte luifel
  k.block(s(7.6), 2.9, 0, s(12.7), 3.6, WALL + 0.1, C.dark);
  k.mat('ijzer').block(s(7.6), 3.0, WALL + 0.1, s(12.7), 3.08, WALL + 0.9, '1c1c1e');
  k.mat('pleister').ledge(L, R, CORN, prof([[0.05, 0.1], [0.14, 0.14], [0.26, 0.1]]), C.door, { ends: true });
  roofBack(L, R, CORN + 0.3, 11.0, 6.0, C.slate, { uit: 0.3 });
  k.mat('neon');
  letters(k, 'Shooters', s(10.15), 3.25, WALL + 0.115, 3.6, 0.5, { font: 'pacifico', colour: C.gold, depth: 0.02 });
  schijfUithang(k, { x: s(7.1), y: 5.2, z: WALL, r: 0.55, uit: 0.2, tekst: 'Shooters', bg: '1f7a3c' });
}

// ── Poelestraat 25/27 (BAG 0014100010956004; De Brouwerij), westgevel aan de monding van de Peperstraat: crème gepleisterde
//    hoek met grote etalageramen op een zwarte plint, gele omlijstingen, drie lagen. Gezien: Mapillary 244340110814115
//    (2018, toen winkel); opschrift De Brouwerij volgens OSM (2026): geschat. ──
const g25 = gevel('0014100010956004', [273, 130], [277, 140.3]);
{
  k.node('pe25-voor');
  const W = g25.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { cream: 'e9e2c4', yel: 'e0d391', black: '1e1e21', glass: '262b2e', slate: '46494e' };
  const PL = 1.0, CORN = 9.4, G = [1.3, 4.4], F1 = [5.2, 7.4], F2 = [7.9, 9.0];
  const GL = [[0.9, 4.4], [5.2, 9.8]];
  const holes = [...GL.map(([a, b]) => rect(s(a), G[0], s(b), G[1])), ...[1.4, 3.8, 6.2, 8.6].map((a) => rect(s(a), F1[0], s(a + 1.1), F1[1])), ...[1.4, 3.8, 6.2, 8.6].map((a) => rect(s(a), F2[0], s(a + 1.1), F2[1]))];
  k.mat('pleister').slab(rect(L, PL, R, CORN), 0, WALL, C.cream, { holes });
  k.block(L, 0, 0, R, PL, WALL + 0.06, C.black);
  k.mat('schrijnwerk');
  for (const [a, b] of GL) k.pane((s(a) + s(b)) / 2, G[0], G[1], b - a, { z: WALL - 0.05, colour: C.yel, glass: C.glass, cols: 3, transom: 3.5, top: { cols: 3 }, frame: 0.1 });
  for (const a of [1.4, 3.8, 6.2, 8.6]) {
    k.pane(s(a + 0.55), F1[0], F1[1], 1.1, { colour: 'f2eee2', glass: C.glass, cols: 2, transom: 6.4, top: { cols: 2 }, frame: 0.06 });
    k.pane(s(a + 0.55), F2[0], F2[1], 1.1, { colour: 'f2eee2', glass: C.glass, cols: 2, frame: 0.06 });
    k.mat('pleister').block(s(a) - 0.12, F1[0] - 0.1, 0, s(a + 1.1) + 0.12, F1[0], WALL + 0.07, C.yel);
  }
  k.mat('pleister');
  k.block(L, 4.6, 0, R, 4.9, WALL + 0.1, C.yel);
  k.ledge(L, R, CORN, prof([[0.06, 0.1], [0.16, 0.2], [0.3, 0.16]]), C.yel, { ends: true });
  roofBack(L, R, CORN + 0.35, 12.0, 6.0, C.slate, { uit: 0.3 });
  merkBord(k, 'De Brouwerij', { x: s(5.5), y: 4.45, z: WALL + 0.1, w: 4.6, h: 0.5, bord: false, fg: '2a2118', font: 'abril', depth: 0.02 });
}

const delen = [
  { knoop: 'pe25-voor', bag: '0014100010956004', gevel: g25 }, { knoop: 'pe2-voor', bag: '0014100010941771', gevel: g2 },
  { knoop: 'pe4-voor', bag: '0014100010927725', gevel: g4 }, { knoop: 'pe7-voor', bag: '0014100010923266', gevel: g7 },
  { knoop: 'pe9-voor', bag: '0014100010916215', gevel: g9 }, { knoop: 'pe11-voor', bag: '0014100010906612', gevel: g11 },
];
save('peperstraat-1', k, delen, { bron: 'docs/panden/peperstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2), 'normaal', d.gevel.normaal.map((v) => v.toFixed(3)).join(','));
