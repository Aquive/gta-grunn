// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Boteringestraat, plak 1 (zuidelijk deel, tussen de Stalstraat/Poststraat en de Zwanestraat/Grote Markt).
// Oostwand van noord naar zuid: 9 (art nouveau 1903, rode baksteen met natuursteen, houten erker en boogvenster),
// 3 (donkerrode baksteen met natuursteenbanden, houten pui) en 1-1 (wit pleister met gouden omlijstingen, houten pui).
// Westwand van noord naar zuid: 12 (rode baksteen met gele kozijnen, bordes), de oostgevel van BAG 906509 (twee bakstenen
// huizen, Poststraat/Oude Boteringestraat 6) en 4 (Het Opstapje: crème-bruine neorenaissancegevel op granieten pui).
// Opschriften in huisstijl via scripts/bake/merk.mjs (zie docs/panden/oude-boteringestraat-1.md).
// Bakken: node scripts/bake/oude-boteringestraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat.
// Maten: frontale Commons-foto's (4: 56998634, 9: 28215652, 1-1/3: 28208196) op de BAG-breedte geschaald; 12 en de rest uit
// Mapillary (schuin): grotendeels geschat. Zie de doc.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, letters } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Gat met een segmentboog bovenin (links → rechts onder, boog terug). */
const archHole = (x0, y0, x1, y1, rise) => {
  const n = 8, pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1;
    pts.push([x, y1 + rise * (1 - u * u)]);
  }
  return pts;
};
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null, frame = 0.06, glass = '22282b', top = null } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass, cols, frame, ...(transom != null ? { transom, top: top ?? { cols } } : {}) });

// ── Oude Boteringestraat 4 (BAG 0014100010906508; Het Opstapje, croissanterie en boulangerie): crème pleisterwerk met
//    bakstenen velden (rood-bruin) en gele-crème gebogen/gekorneerde omlijstingen, twee verdiepingen met vier venster-
//    assen (onder rechthoekig met afgeschuinde hoeken, boven rondboog), pilasters met kapitelen, kroonlijst met consoles;
//    granieten pui met twee etalages en twee deuren, donkere band met ruitvormige inzetten. Gezien: Commons 56998634
//    (2017, frontaal; breedte 7,8 m = BAG, ± 0,1 m); hoogtes van de foto (verticale schaal = BAG-hoogte 13,0). ──
const g4 = gevel('0014100010906508', [-92.9, 79.1], [-97.9, 73.1]);
{
  k.node('ob4-voor');
  const W = g4.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { cream: 'e6e0b5', creamD: 'cfc99c', brick: '6a3226', granite: '8c8a84', dark: '4a4a4d', glass: '2a3034', frame: 'e9e3b8', door: '3d1f1c', gold: 'e0b64a' };
  const PUI = 4.5, F1 = [5.18, 7.59], F2 = [9.03, 10.65], CORN = 12.75;
  const AX1 = [[0.98, 2.12], [2.58, 3.72], [4.13, 5.27], [5.68, 6.8]];
  const AX2 = [[1.18, 2.2], [2.66, 3.68], [4.13, 5.15], [5.6, 6.62]];
  // pui van natuursteen (granietruw)
  const W1 = [0.78, 2.29], D1 = [2.74, 3.64], W2 = [4.13, 5.68], D2 = [6.17, 7.0];
  k.mat('natuursteen').slab(rect(L, 0, R, PUI), 0, WALL, C.granite, {
    holes: [rect(s(W1[0]), 0.86, s(W1[1]), 3.68), rect(s(D1[0]), 0.3, s(D1[1]), 3.68), rect(s(W2[0]), 0.86, s(W2[1]), 3.68), rect(s(D2[0]), 0.3, s(D2[1]), 3.68)] });
  for (const [a, b] of [W1, W2]) {
    shopGlass(s(a), s(b), 0.86, 3.68, C.frame, { cols: 2, transom: 2.9, frame: 0.07, top: { cols: 4 } });
    k.mat('natuursteen').block(s(a) - 0.06, 0.78, 0, s(b) + 0.06, 0.86, WALL + 0.08, C.dark);
  }
  k.pane(s((D1[0] + D1[1]) / 2), 0.35, 3.68, D1[1] - D1[0], { z: WALL - 0.08, colour: C.frame, glass: '17191a', panel: 0.6, panelColour: C.dark, transom: 2.9, top: { cols: 3 }, frame: 0.07 });
  k.pane(s((D2[0] + D2[1]) / 2), 0.3, 3.68, D2[1] - D2[0], { z: WALL - 0.08, colour: C.door, glass: C.glass, panel: 2.3, panelColour: C.door, transom: 2.55, top: { cols: 2 }, frame: 0.06 });
  // donkere band met ruiten, bordes
  k.mat('natuursteen').block(s(0.78) - 0.1, 3.68, 0, s(7.0) + 0.2, 3.78, WALL + 0.06, C.dark);
  for (const v of [1.47, 3.19, 4.9, 6.58]) k.block(s(v) - 0.1, 3.9, 0, s(v) + 0.1, 4.4, WALL + 0.06, C.dark);
  k.block(L - 0.05, 0, WALL, R + 0.05, 0.14, WALL + 0.5, '77777a');
  k.ledge(L - 0.06, R + 0.06, PUI, prof([[0.05, 0.1], [0.14, 0.12], [0.2, 0.1]]), C.dark, { ends: true });
  // gevel: rode baksteen met crème omlijstingen
  const holes = [...AX1.map(([a, b]) => archHole(s(a), F1[0], s(b), F1[1] - 0.15, 0.15)), ...AX2.map(([a, b]) => archHole(s(a), F2[0], s(b), F2[1], 0.5))];
  k.mat('baksteen').slab(rect(L, PUI, R, CORN), 0, WALL, C.brick, { holes });
  k.mat('pleister');
  // crème velden: pilasters en banden
  for (const [a, b, y0, y1] of [[0.2, 0.86, PUI + 0.1, 8.2], [6.99, 7.6, PUI + 0.1, 8.2], [0.2, 0.86, 8.7, 11.9], [6.99, 7.6, 8.7, 11.9]]) {
    k.block(s(a), y0, 0, s(b), y1, WALL + 0.1, C.cream);
    k.block(s(a) - 0.04, y1 - 0.3, 0, s(b) + 0.04, y1, WALL + 0.14, C.creamD);
  }
  k.ledge(L, R, 8.2, prof([[0.04, 0.1], [0.14, 0.14], [0.22, 0.1]]), C.cream, { ends: true });
  k.block(L, 8.2, 0, R, 8.75, WALL + 0.04, C.cream);
  for (const [a, b] of AX1) {
    const x = s((a + b) / 2);
    k.pane(x, F1[0], F1[1] - 0.15, b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.55, top: { cols: 2 }, frame: 0.07, arched: 0.15 });
    k.block(s(a) - 0.12, F1[0] - 0.12, 0, s(b) + 0.12, F1[0], WALL + 0.07, C.cream);
    k.block(s(a) - 0.12, F1[1] + 0.05, 0, s(b) + 0.12, F1[1] + 0.3, WALL + 0.06, C.cream);
    k.block(s(a) - 0.12, F1[0], 0, s(a), F1[1] + 0.05, WALL + 0.06, C.cream);
    k.block(s(b), F1[0], 0, s(b) + 0.12, F1[1] + 0.05, WALL + 0.06, C.cream);
  }
  for (const [a, b] of AX2) {
    const x = s((a + b) / 2);
    k.pane(x, F2[0], F2[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 9.9, top: { cols: 2 }, frame: 0.07, arched: 0.5 });
    k.block(s(a) - 0.12, F2[0] - 0.12, 0, s(b) + 0.12, F2[0], WALL + 0.07, C.cream);
    k.block(s(a) - 0.12, F2[0], 0, s(a), F2[1], WALL + 0.06, C.cream);
    k.block(s(b), F2[0], 0, s(b) + 0.12, F2[1], WALL + 0.06, C.cream);
    k.block(x - 0.18, F2[1] + 0.55, 0, x + 0.18, F2[1] + 0.85, WALL + 0.1, C.creamD); // sluitsteen/hoofd
  }
  // fries en kroonlijst
  k.block(L, 11.9, 0, R, CORN - 0.05, WALL + 0.05, C.cream);
  for (const v of [0.95, 3.0, 4.8, 6.85]) k.block(s(v) - 0.17, 11.95, WALL, s(v) + 0.17, CORN, WALL + 0.26, C.creamD);
  k.ledge(L - 0.12, R + 0.12, CORN, prof([[0.06, 0.1], [0.16, 0.2], [0.34, 0.26]]), C.cream, { ends: true });
  roofBack(L, R, CORN + 0.3, 14.4, 5.0, '4d5156', { uit: 0.4 });
  // opschriften (Commons 2017: gouden schrijfletters "croissanterie" en "Boulangerie", witte krijtletters in de etalages)
  k.mat('neon');
  letters(k, 'croissanterie', s(1.53), 3.3, WALL - 0.01, 1.3, 0.28, { font: 'lobster', colour: C.gold, depth: 0.015 });
  letters(k, 'Boulangerie', s(4.9), 3.3, WALL - 0.01, 1.3, 0.28, { font: 'lobster', colour: C.gold, depth: 0.015 });
  letters(k, 'Het Opstapje', s(4.9), 1.9, WALL - 0.01, 1.2, 0.34, { font: 'playfair', colour: 'f2efe6', depth: 0.015 });
  letters(k, 'Het Opstapje', s(1.53), 1.9, WALL - 0.01, 1.2, 0.34, { font: 'playfair', colour: 'f2efe6', depth: 0.015 });
}

// ── Oostgevel van BAG 0014100010906509 (Poststraat 2/4, aan de Oude Boteringestraat): twee bakstenen huizen naast elkaar.
//    Links (zuid, naast Het Opstapje): groot huis met twee assen hoge zesruitsvensters, rechte kroonlijst; rechts (noord):
//    smaller huis met een omlijste ingang en bordes met balie, drie hoge vensters, grijsblauwe omlijsting. Gezien: alleen
//    schuin (Mapillary 2020-05-03, dashcam) en bij Commons 137835522 (2021). Indeling en hoogtes grotendeels geschat. ──
const g6 = gevel('0014100010906509', [-98.2, 72.9], [-104.1, 64.8]);
{
  k.node('ob6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '70382b', brickD: '7d3b2e', frame: 'e8e4d6', glass: '2a3034', stone: 'b3ada0', slate: '3f4348', door: '1f3b34', blue: '7b8590' };
  const BASE = 1.1, F0 = [1.45, 4.2], F1 = [5.2, 8.0], CORN = 10.0;
  const AXL = [[0.8, 2.3], [3.2, 4.7]], AXR = [[6.4, 7.5], [8.4, 9.4]];
  const holes = [...AXL, ...AXR].flatMap(([a, b]) => [rect(s(a), F0[0], s(b), F0[1]), rect(s(a), F1[0], s(b), F1[1])]);
  k.mat('baksteen').slab(rect(L, BASE, R, CORN), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, BASE, WALL + 0.05, '6b6a66');
  for (const [a, b] of [...AXL, ...AXR]) {
    const x = s((a + b) / 2);
    for (const F of [F0, F1]) {
      if (F === F0 && a === 6.4) continue;
      k.pane(x, F[0], F[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: (F[0] + F[1]) / 2 + 0.55, top: { cols: 2 }, frame: 0.07 });
      k.mat('natuursteen').block(s(a) - 0.08, F[0] - 0.1, 0, s(b) + 0.08, F[0], WALL + 0.06, C.stone);
      k.block(s(a) - 0.06, F[1], 0, s(b) + 0.06, F[1] + 0.14, WALL + 0.05, C.stone);
    }
  }
  // ingang rechts: omlijste deur met bordes
  k.mat('natuursteen').block(s(6.4) - 0.15, F0[0] - 0.35, 0, s(7.5) + 0.15, F0[1] + 0.2, WALL + 0.04, C.blue);
  k.pane(s(6.95), F0[0] - 0.25, F0[1], 1.0, { z: WALL - 0.06, colour: C.door, glass: '17211e', panel: 1.5, panelColour: C.door, transom: 3.3, frame: 0.07 });
  k.block(s(5.9), 0, WALL, s(8.0), 0.55, WALL + 0.9, '77777a');
  k.mat('ijzer').block(s(5.9), 0.55, WALL + 0.85, s(8.0), 1.2, WALL + 0.88, '1f2a26');
  k.mat('baksteen').ledge(L, R, CORN, prof([[0.05, 0.1], [0.16, 0.16], [0.3, 0.12]]), C.stone, { ends: true });
  roofBack(L, R, CORN + 0.3, 12.4, 5.0, C.slate, { uit: 0.35 });
}

// ── Oude Boteringestraat 12 (BAG 0014100010927606; Skins Cosmetics): rode baksteen, hoge vensters met gele (okergele)
//    kozijnen, links twee assen en rechts de voordeur met gele omlijsting en bordes met groen hekwerk; drie lagen, kroon-
//    lijst. Gezien: Mapillary 2020-04/05 (schuin), Commons 51190604 (2016). Hoogtes en indeling grotendeels geschat. ──
const g12 = gevel('0014100010927606', [-114.0, 50.3], [-117.2, 45.1]);
{
  k.node('ob12-voor');
  const W = g12.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a3a30', yel: 'd9a420', glass: '24292c', door: '2b2f2c', stone: 'a29d92', slate: '45494e', green: '1f3a2c' };
  const F0 = [1.3, 4.0], F1 = [4.6, 7.2], F2 = [7.8, 9.6], CORN = 10.3;
  const AX = [[0.45, 1.5], [2.15, 3.2], [3.85, 4.9]];
  const holes = AX.flatMap(([a, b], i) => [...(i < 2 ? [rect(s(a), F0[0], s(b), F0[1])] : []), rect(s(a), F1[0], s(b), F1[1]), rect(s(a) + 0.05, F2[0], s(b) - 0.05, F2[1])]);
  k.mat('baksteen').slab(rect(L, 0.7, R, CORN), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.7, WALL + 0.05, '55544f');
  AX.forEach(([a, b], i) => {
    const x = s((a + b) / 2);
    if (i < 2) k.pane(x, F0[0], F0[1], b - a, { colour: C.yel, glass: C.glass, cols: 2, transom: 3.3, top: { cols: 2 }, frame: 0.08 });
    k.pane(x, F1[0], F1[1], b - a, { colour: C.yel, glass: C.glass, cols: 2, transom: 6.4, top: { cols: 2 }, frame: 0.08 });
    k.pane(x, F2[0], F2[1], b - a - 0.1, { colour: C.yel, glass: C.glass, cols: 2, frame: 0.07 });
    k.mat('natuursteen');
    for (const F of [F1, F2]) k.block(s(a) - 0.06, F[0] - 0.1, 0, s(b) + 0.06, F[0], WALL + 0.06, C.stone);
  });
  // voordeur rechts met gele omlijsting
  const [da, db] = [5.35, 6.0];
  k.mat('schrijnwerk').block(s(da) - 0.12, 0.7, 0, s(db) + 0.12, 3.5, WALL + 0.06, C.yel);
  k.pane(s((da + db) / 2), 0.7, 3.4, db - da, { z: WALL - 0.04, colour: C.door, glass: '17191a', panel: 2.0, panelColour: C.door, transom: 2.8, top: { cols: 1 }, frame: 0.06 });
  // bordes en trapleuning (groen hekwerk)
  k.mat('natuursteen').block(s(4.9), 0, WALL, R + 0.1, 0.7, WALL + 1.1, '5c5b58');
  k.mat('ijzer').block(s(4.9), 0.7, WALL + 1.05, R + 0.1, 1.5, WALL + 1.08, C.green);
  k.mat('baksteen').ledge(L, R, CORN, prof([[0.05, 0.1], [0.15, 0.18], [0.3, 0.14]]), C.stone, { ends: true });
  roofBack(L, R, CORN + 0.3, 12.2, 5.0, C.slate, { uit: 0.35 });
  // opschrift en uithangbord (Skins Cosmetics: grijs vierkant bord met witte "S" in een ring, letters wit/grijs op de baksteen)
  k.mat('neon');
  letters(k, 'SKINS COSMETICS', s(2.3), 4.35, WALL + 0.02, 3.2, 0.2, { font: 'archivo', colour: 'e8e6e0', depth: 0.02 });
  merkUithang(k, 'Skins Cosmetics', { x: R - 0.05, y: 4.9, z: WALL, w: 0.75, h: 0.75, d: 0.06, uit: 0.1, tekst: 'S\nSKINS', fg: 'f2f0ea', bg: '7a7c7f', font: 'archivo', frac: 0.7 });
}

// ── Oude Boteringestraat 9 (BAG 0014100010934605; ontwerp A.Th. van Elmpt 1902-1903, art nouveau): rode baksteen met
//    natuursteen, links de boogingang met houten deur en bordes, rechts een groot boogvenster met glas-in-lood en houten
//    kozijnen, erboven een driezijdige houten erker met koperen kap; links een hoog venster, trapgevel met natuurstenen
//    afdekking en een dakkapel met opgetrokken top. Gezien: Commons 28215652 (2013, frontaal; breedte 7,6 m = BAG). ──
const g9 = gevel('0014100010934605', [-108.3, 34.3], [-104.5, 40.9]);
{
  k.node('ob9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5f3027', stone: '9a958a', stoneD: '7e7a72', wood: 'b5742e', woodD: '8d5522', glass: '22292c', copper: '6e8f78', slate: '4a4a4e', white: 'f2efe6', pipe: '2f3236' };
  const BASE = 1.45, FLR = 4.6;
  // plint (natuursteen) met kelderramen, onderpui natuursteen rondom de ingang en het boogvenster
  k.mat('natuursteen').block(L, 0, 0, R, BASE, WALL + 0.08, C.stone);
  for (const [a, b] of [[2.9, 3.8], [4.05, 5.35], [5.7, 6.45]]) k.block(s(a), 0.2, WALL + 0.08, s(b), 0.75, WALL + 0.1, '2a2c2e');
  // ingang links: boog (hoogte 4,4), houten deur
  const DA = [0.72, 2.14], WA = [3.27, 6.34];
  const holes = [archHole(s(DA[0]), BASE, s(DA[1]), 3.7, 0.7), archHole(s(WA[0]), BASE + 0.1, s(WA[1]), 3.55, 1.0)];
  k.mat('natuursteen').slab(rect(L, BASE, R, FLR), 0, WALL, C.stone, { holes });
  // bakstenen veld tussen en boven (boven de onderpui)
  k.mat('baksteen').slab(rect(L, FLR, R, 8.9), 0, WALL, C.brick, { holes: [rect(s(1.13), 5.9, s(2.3), 8.1)] });
  k.mat('schrijnwerk');
  k.pane(s(1.43), BASE, 3.7, DA[1] - DA[0], { z: WALL - 0.04, colour: C.wood, glass: '1a1b1c', panel: 1.9, panelColour: C.woodD, transom: 3.0, top: { cols: 4 }, frame: 0.07, arched: 0.7 });
  k.pane(s((WA[0] + WA[1]) / 2), BASE + 0.1, 3.55, WA[1] - WA[0], { z: WALL - 0.05, colour: C.wood, glass: C.glass, cols: 3, transom: 2.8, top: { cols: 3 }, frame: 0.08, arched: 1.0 });
  k.pane(s(1.71), 5.9, 8.1, 1.17, { colour: C.wood, glass: C.glass, cols: 1, transom: 7.1, top: { cols: 1 }, frame: 0.08 });
  k.mat('natuursteen');
  k.block(s(1.13) - 0.1, 5.8, 0, s(2.3) + 0.1, 5.9, WALL + 0.1, C.stone);
  k.block(s(1.13) - 0.1, 8.1, 0, s(2.3) + 0.1, 8.25, WALL + 0.1, C.stone);
  // trap en bordes bij de ingang
  for (let i = 0; i < 4; i++) k.block(s(0.2), i * 0.18, WALL + 0.1 + (3 - i) * 0.3 - 0.0, s(2.4), (i + 1) * 0.18, WALL + 0.45 + (3 - i) * 0.3 + 0.0, '6d6d6f');
  // erker: driezijdig, houten kozijnen, koperen kap, gedragen door een console
  k.mat('schrijnwerk');
  k.block(s(3.5), 5.46, WALL, s(6.2), 5.95, WALL + 0.7, C.wood); // borstwering
  k.pane(s(4.85), 5.95, 8.2, 2.0, { z: WALL + 0.68, colour: C.wood, glass: C.glass, cols: 2, transom: 7.2, top: { cols: 2 }, frame: 0.08 });
  for (const [sx, dir] of [[3.5, -1], [6.2, 1]]) {
    k.block(s(sx) - 0.05, 5.95, WALL, s(sx) + 0.05, 8.2, WALL + 0.7, C.woodD);
    k.add([[s(sx), 5.95, WALL + 0.7], [s(sx) + dir * 0.35, 5.95, WALL + 0.4], [s(sx) + dir * 0.35, 8.2, WALL + 0.4], [s(sx), 8.2, WALL + 0.7]], [[0, 1, 2, 3], [0, 3, 2, 1]], C.glass);
  }
  k.mat('dak').add([[s(3.4), 8.2, WALL], [s(6.3), 8.2, WALL], [s(6.3), 8.2, WALL + 0.8], [s(3.4), 8.2, WALL + 0.8], [s(4.85), 8.9, WALL]], [[0, 1, 2, 3], [0, 4, 1], [0, 3, 4], [1, 4, 2], [3, 2, 4]], C.copper);
  k.mat('natuursteen').block(s(3.4), 4.65, WALL, s(6.3), 4.95, WALL + 0.45, C.stoneD); // console onder de erker
  // regenpijp (zwart ijzer) over de hele hoogte
  k.mat('ijzer').rod([s(2.6), 0.0, WALL + 0.1], [s(2.6), 8.9, WALL + 0.1], 0.06, C.pipe, { n: 6 });
  // topgevel: gemetselde bovenbouw (trapgevel met natuurstenen afdekking) en dakkapel in het midden
  k.mat('baksteen').slab([[L, 8.9], [R, 8.9], [R, 9.2], [s(5.9), 9.5], [s(5.7), 9.9], [s(5.6), 9.9], [s(4.85), 11.7], [s(4.1), 9.9], [s(3.5), 9.7], [s(2.3), 9.8], [s(1.4), 9.5], [L, 9.2]], 0, WALL, C.brick);
  k.mat('natuursteen');
  k.ledge(L - 0.04, R + 0.04, 8.9, prof([[0.05, 0.08], [0.14, 0.12], [0.22, 0.1]]), C.stone, { ends: true });
  k.slab([[s(4.1), 9.9], [s(4.85), 11.7], [s(5.6), 9.9], [s(5.45), 9.9], [s(4.85), 11.5], [s(4.25), 9.9]], 0, WALL + 0.05, C.stone);
  k.pane(s(4.85), 9.4, 10.6, 0.7, { z: WALL - 0.02, colour: 'a83a2a', glass: C.glass, cols: 1, frame: 0.06 });
  roofBack(L, R, 9.4, 11.8, 4.5, C.slate, { uit: 0.1 });
  // opschrift op het boogvenster (Commons 2013: LAND VAN KOKANJE in wit op het glas; in OSM nu Kijff, geschat in dezelfde plaats)
  k.mat('neon');
  letters(k, 'KIJFF', s(4.8), 2.35, WALL - 0.03, 1.7, 0.5, { font: 'archivoBlack', colour: 'f2efe6', depth: 0.015 });
}

// ── Oude Boteringestraat 3 (BAG 0014100010913455; OSM Marquant, kleding): donkerrode baksteen met natuurstenen banden
//    en rondboogvensters met witte kozijnen, smalle trapgevel met een toren-topje links, houten (oranjebruine) winkelpui
//    met bovenlichten, glazen etalage en een deur rechts. Gezien: Commons 28208196 (2013, de rechterhelft; frontaal) en
//    Mapillary 2018-09-04. De linkerhelft van de gevel en de hoogtes boven 9 m zijn geschat. ──
const g3 = gevel('0014100010913455', [-97.4, 54.3], [-94.2, 60.1]);
{
  k.node('ob3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '55291f', band: 'a39d90', wood: 'a9632b', woodD: '7d4519', frame: 'f1eee6', glass: '262b2e', slate: '44484d', black: '1e1e20' };
  const PUI = 4.1, F1 = [5.0, 7.4], F2 = [8.4, 11.0], CORN = 12.1;
  const AX1 = [[0.5, 1.4], [2.45, 3.65], [4.7, 5.6]], AX2 = [[0.5, 1.4], [2.45, 3.65], [4.7, 5.6]];
  const holes = [...AX1.map(([a, b]) => archHole(s(a), F1[0], s(b), F1[1] - 0.2, 0.3)), ...AX2.map(([a, b]) => archHole(s(a), F2[0], s(b), F2[1] - 0.35, 0.4))];
  k.mat('baksteen').slab(rect(L, PUI, R, CORN), 0, WALL, C.brick, { holes });
  k.mat('natuursteen');
  for (const y of [PUI + 0.15, 7.9, 11.4]) k.block(L, y, 0, R, y + 0.14, WALL + 0.04, C.band);
  for (const [a, b] of AX1) {
    k.pane(s((a + b) / 2), F1[0], F1[1] - 0.2, b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.4, top: { cols: 2 }, frame: 0.07, arched: 0.3 });
    k.block(s(a) - 0.1, F1[0] - 0.1, 0, s(b) + 0.1, F1[0], WALL + 0.06, C.band);
  }
  for (const [a, b] of AX2) {
    k.pane(s((a + b) / 2), F2[0], F2[1] - 0.35, b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 9.9, top: { cols: 2 }, frame: 0.07, arched: 0.4 });
    k.block(s(a) - 0.1, F2[0] - 0.1, 0, s(b) + 0.1, F2[0], WALL + 0.06, C.band);
  }
  // trapgevel/topje: gemetselde aflopende rand met natuurstenen afdekking
  k.mat('baksteen').slab([[L, CORN], [R, CORN], [R, CORN + 0.4], [s(3.2), CORN + 0.9], [s(1.5), CORN + 1.6], [s(0.7), CORN + 2.4], [s(0.4), CORN + 1.6], [L, CORN + 1.2]], 0, WALL, C.brick);
  k.mat('natuursteen').ledge(L - 0.04, R + 0.04, CORN, prof([[0.05, 0.08], [0.14, 0.12], [0.2, 0.1]]), C.band, { ends: true });
  roofBack(L, R, CORN + 0.3, 14.2, 5.0, C.slate, { uit: 0.1 });
  // houten winkelpui: pilasters, boven- en etalagelichten, deur rechts
  k.mat('schrijnwerk');
  k.block(L, 0, 0, R, 0.55, WALL + 0.1, C.black);
  k.block(L, 3.45, 0, R, PUI - 0.12, WALL + 0.12, C.wood);
  k.ledge(L - 0.04, R + 0.04, PUI - 0.12, prof([[0.06, 0.08], [0.15, 0.08]]), C.woodD, { ends: true });
  k.block(L, 0.55, 0, s(0.3), 3.45, WALL + 0.1, C.wood);
  k.block(s(W - 0.3), 0.55, 0, R, 3.45, WALL + 0.1, C.wood);
  shopGlass(s(0.3), s(4.7), 0.55, 3.45, C.wood, { cols: 3, transom: 2.5, frame: 0.08 });
  k.pane(s(5.35), 0.55, 3.45, 1.0, { z: WALL - 0.06, colour: C.wood, glass: C.glass, panel: 1.0, panelColour: C.woodD, transom: 2.6, frame: 0.07 });
  // uithangbord: houten driehoek/tent met MARQUANT (Mapillary 2018: bruin-crème bord boven de etalage)
  merkUithang(k, 'Marquant', { x: s(0.45), y: 3.0, z: WALL + 0.1, w: 0.5, h: 0.6, d: 0.06, uit: 0.1, tekst: 'MARQUANT', fg: 'efe3c8', bg: '7a5a38', font: 'alfaslab', frac: 0.42 });
}

// ── Oude Boteringestraat 1-1 (BAG 0014100010934606; OSM Artsy Avenue, café): wit geschilderd pleister met blokvoegen,
//    twee assen met gouden (verguld) omlijstingen met krullen, klokgevel boven, houten winkelpui met stenen pilasters,
//    bovenlichten, grote etalage en deur rechts. Gezien: Commons 28208196 (2013, toen DEPARTMENT; breedte 5,2 m = BAG,
//    verticaal ~1,45× uitgerekt: hoogtes teruggebracht op BAG-hoogte 10,98). Artsy Avenue geschat (OSM 2023). ──
const g1 = gevel('0014100010934606', [-94.1, 60.3], [-91.3, 64.7]);
{
  k.node('ob1-voor');
  const W = g1.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'ece9df', groove: 'd6d2c5', gold: 'c79a2e', wood: 'a9672b', woodD: '7e4a1c', glass: '2a3034', frame: 'f1eee6', black: '1c1c1e', stone: '8f8b82' };
  const PUI = 3.5, F1 = [3.7, 5.2], F1b = [3.85, 5.5], F2 = [5.5, 7.05], F2b = [6.1, 7.8], CORN = 9.0;
  const AXa = [0.85, 1.95], AXb = [2.7, 4.0];
  const holes = [rect(s(AXa[0]), F1[0], s(AXa[1]), F1[1]), rect(s(AXb[0]), F1b[0], s(AXb[1]), F1b[1]), rect(s(AXa[0]), F2[0], s(AXa[1]), F2[1]), rect(s(AXb[0]), F2b[0], s(AXb[1]), F2b[1])];
  // gevelvlak met klokgevel
  const top = [[R, CORN + 1.0], [s(4.4), CORN + 1.1], [s(3.2), CORN + 1.6], [s(2.2), CORN + 1.55], [s(1.0), CORN + 1.0], [L, CORN + 0.5]];
  k.mat('pleister').slab([[L, PUI], [R, PUI], ...top], 0, WALL, C.white, { holes });
  for (const [a, b, F] of [[AXa[0], AXa[1], F1], [AXb[0], AXb[1], F1b], [AXa[0], AXa[1], F2], [AXb[0], AXb[1], F2b]]) {
    const x = s((a + b) / 2);
    k.pane(x, F[0], F[1], b - a, { colour: '2b2b2e', glass: C.glass, cols: 2, transom: (F[0] + F[1]) / 2 + 0.4, top: { cols: 2 }, frame: 0.06 });
    k.mat('schrijnwerk');
    k.block(s(a) - 0.14, F[1], 0, s(b) + 0.14, F[1] + 0.1, WALL + 0.06, C.gold);
    k.block(s(a) - 0.14, F[0] - 0.05, 0, s(a) - 0.04, F[1] + 0.1, WALL + 0.06, C.gold);
    k.block(s(b) + 0.04, F[0] - 0.05, 0, s(b) + 0.14, F[1] + 0.1, WALL + 0.06, C.gold);
    k.block(x - 0.2, F[1] + 0.08, WALL, x + 0.2, F[1] + 0.3, WALL + 0.1, C.gold);
    k.mat('pleister').block(s(a) - 0.1, F[0] - 0.12, 0, s(b) + 0.1, F[0] - 0.04, WALL + 0.07, C.white);
  }
  k.mat('pleister').ledge(L, R, PUI, prof([[0.05, 0.1], [0.14, 0.14]]), C.white, { ends: true });
  // houten pui met stenen pilasters en zwarte plint
  k.mat('natuursteen');
  k.block(L, 0, 0, s(0.22), PUI, WALL + 0.12, C.stone);
  k.block(s(W - 0.3), 0, 0, R, PUI, WALL + 0.12, C.stone);
  k.mat('schrijnwerk');
  k.block(s(0.22), 0, 0, s(W - 0.3), 0.55, WALL + 0.06, C.black);
  k.block(s(0.22), 2.6, 0, s(W - 0.3), 3.0, WALL + 0.12, C.wood);
  k.block(s(0.22), 3.0, 0, s(W - 0.3), PUI, WALL + 0.14, C.woodD);
  shopGlass(s(0.22), s(3.55), 0.55, 2.6, C.wood, { cols: 1, frame: 0.08 });
  shopGlass(s(0.22), s(3.55), 2.6, 3.0, C.wood, { cols: 3, frame: 0.05 });
  k.pane(s(4.15), 0.0, 2.6, 0.95, { z: WALL - 0.06, colour: C.wood, glass: C.glass, panel: 1.0, panelColour: C.woodD, transom: 2.1, frame: 0.07 });
  merkBord(k, 'Artsy Avenue', { x: s(2.2), y: 3.08, z: WALL + 0.14, w: 2.9, h: 0.38, bord: false, fg: 'f1e4c6', font: 'lobster', depth: 0.02 });
  roofBack(L, R, CORN + 0.4, 12.0, 4.0, '44484d', { uit: 0.1 });
}

save('oude-boteringestraat-1', k, [
  { knoop: 'ob4-voor', bag: '0014100010906508', gevel: g4 },
  { knoop: 'ob6-voor', bag: '0014100010906509', gevel: g6 },
  { knoop: 'ob12-voor', bag: '0014100010927606', gevel: g12 },
  { knoop: 'ob9-voor', bag: '0014100010934605', gevel: g9 },
  { knoop: 'ob3-voor', bag: '0014100010913455', gevel: g3 },
  { knoop: 'ob1-voor', bag: '0014100010934606', gevel: g1 },
], { bron: 'docs/panden/oude-boteringestraat-1.md', append: true });
for (const [n, g] of Object.entries({ g4, g6, g12, g9, g3, g1 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
