// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 1 (zuidwand; twee groepen): bij de Herestraat/Ruiterstraat 68 en 66, en aan de westzijde 98
// (Gemeente Groningen, drie gevels: twee delen donkere baksteenbasis met bovenbouw en het gele bakstenen deel met zwart
// tongdak), 100 (gemeentelijk monument), 102 en 104.
// Opschriften: echte namen (Prominent People, The Led Shop, Gemeente Groningen, Kunst en Antiek) in huisstijl via merk.mjs.
// Bakken: node scripts/bake/gedempte-zuiderdiep-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (zuidwand: oostkant).
// Maten: 100 uit de frontale Commons-foto 56831986 (2017; breedte = BAG 5,93 m, 171,5 px/m); de rest uit Mapillary
// (schuin, 2018-2025) en de BAG-breedtes: grotendeels geschat. Zie docs/panden/gedempte-zuiderdiep-1.md.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, letters } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null, frame = 0.06, glass = '22282b', top = null } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass, cols, frame, ...(transom != null ? { transom, top: top ?? { cols } } : {}) });
/** Gat met een segmentboog bovenin (links → rechts onder, boog terug). */
const archHole = (x0, y0, x1, y1, rise) => {
  const n = 8, pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1;
    pts.push([x, y1 + rise * (1 - u * u)]);
  }
  return pts;
};
/** Rijen witte stootvoegen op een bakstenen vlak zijn niet nodig: de shader tekent het metselwerk. */

// ── Gedempte Zuiderdiep 100 (BAG 0014100010944534, gemeentelijk monument, 1890): rode baksteen met crèmekleurige
//    banden, kuiven en lijsten; drie assen met hoge schuifvensters (bovenlicht), onder links deur, grote etalage en
//    rechts een tweede deur; kroonlijst met brede overstek en een dakkapel met driehoeksfronton en voluten.
//    Commons 56831986 (2017, frontaal): gezien, maten uit de foto (171,5 px/m, ± 0,1 m). ──
const g100 = gevel('0014100010944534', [-124.2, 558.1], [-118, 558.5]);
{
  k.node('zd100-voor');
  const W = g100.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a3a2b', cream: 'dccf9c', white: 'e6e2d2', frame: '1d2030', glass: '2a3036', dark: '25252b', sill: '6f7276', door: '16181f' };
  // uit de foto: maaiveld py 1690; plint 0,3; deuren tot 3,1; etalage 0,5-3,05; vensters 4,17-6,4 (transom 5,8); lijst 7,0-7,95
  const PLINT = 0.3, F0 = 4.17, F1 = 6.4, TR = 5.78, COR0 = 7.0, COR1 = 7.95;
  const AX = [1.19, 2.93, 4.66], WW = 1.14;
  const holes = [
    rect(s(0.31), PLINT, s(1.17), 3.12), rect(s(1.64), 0.5, s(4.21), 3.05), rect(s(4.73), PLINT, s(5.55), 3.06),
    ...AX.map((x) => rect(s(x) - WW / 2, F0, s(x) + WW / 2, F1)),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, COR0), 0, WALL, C.brick, { holes });
  // plint
  k.mat('natuursteen').block(L, 0, 0, R, PLINT, WALL + 0.03, C.dark);
  // crème banden: stootvoeg onder de vensters (dorpel), band boven de begane grond, keerstukken
  k.mat('pleister');
  k.block(L, F0 - 0.1, 0, R, F0 - 0.04, WALL + 0.04, C.white);
  k.block(L, 3.18, 0, R, 3.27, WALL + 0.03, C.white);
  for (const x of AX) {
    // lateien met kuif en schuine lijsten (keperstenen) boven de vensters
    k.block(s(x) - WW / 2 - 0.1, F1 + 0.02, 0, s(x) + WW / 2 + 0.1, F1 + 0.1, WALL + 0.04, C.white);
    k.block(s(x) - 0.14, F1 + 0.1, 0, s(x) + 0.14, F1 + 0.5, WALL + 0.07, C.cream);
    for (const sg of [-1, 1]) k.ledgeAlong(s(x) + sg * 0.22, F1 + 0.1, s(x) + sg * 0.62, F1 + 0.48, prof([[0.03, 0.06]]), C.cream);
    // dorpel en kozijnbies
    k.block(s(x) - WW / 2 - 0.04, F0 - 0.1, 0, s(x) + WW / 2 + 0.04, F0, WALL + 0.07, C.sill);
    for (const sg of [-1, 1]) k.block(s(x) + sg * (WW / 2 + 0.04) - 0.04, F0, 0, s(x) + sg * (WW / 2 + 0.04) + 0.04, F1, WALL + 0.03, C.cream);
    k.pane(s(x), F0, F1, WW, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, transom: TR, top: { cols: 1 } });
  }
  // begane grond: deuren, etalage en kopstukken
  k.pane(s(0.74), PLINT, 3.12, 0.86, { z: WALL - 0.06, colour: C.door, glass: C.glass, cols: 1, frame: 0.07, panel: 2.45, panelColour: C.door, transom: 2.56, top: { cols: 1 } });
  k.pane(s(5.14), PLINT, 3.06, 0.82, { z: WALL - 0.06, colour: C.door, glass: C.glass, cols: 1, frame: 0.07, panel: 1.0, panelColour: C.door, transom: 2.42, top: { cols: 1 } });
  shopGlass(s(1.64), s(4.21), 0.5, 3.05, C.frame, { cols: 3, transom: 2.8, top: { cols: 6 }, glass: '2f3a40' });
  k.mat('natuursteen').block(s(1.5), 0.4, 0, s(4.35), 0.52, WALL + 0.08, C.sill);
  k.mat('pleister');
  k.block(s(1.45), 3.27, 0, s(4.4), 3.55, WALL + 0.05, C.cream);
  for (const [a, b] of [[0.2, 1.3], [4.55, 5.7]]) {
    // brede kuif en schuine lijsten boven de deuren
    k.block((s(a) + s(b)) / 2 - 0.13, 3.3, 0, (s(a) + s(b)) / 2 + 0.13, 3.8, WALL + 0.06, C.cream);
    for (const sg of [-1, 1]) k.ledgeAlong((s(a) + s(b)) / 2 + sg * 0.2, 3.3, (s(a) + s(b)) / 2 + sg * 0.55, 3.72, prof([[0.03, 0.06]]), C.cream);
  }
  // kroonlijst: lijst op consoles, brede overstek (lijst 7,0-7,95), fries daaronder
  k.ledge(L - 0.22, R + 0.22, COR0 - 0.06, prof([[0.1, 0.1], [0.22, 0.18], [0.4, 0.26], [0.62, 0.16], [0.66, 0.1], [0.86, 0.05]]), C.cream, { ends: true });
  k.block(L, COR0 - 0.02, 0, R, COR0 + 0.34, WALL + 0.06, C.cream);
  // dakkapel met fronton: wangen van baksteen en voluten van crème
  const dx = 2.93;
  k.mat('baksteen').block(s(dx) - 0.58, COR1, -0.1, s(dx) + 0.58, 8.95, WALL + 0.1, C.brick);
  k.mat('pleister');
  k.block(s(dx) - 0.7, 8.9, -0.1, s(dx) + 0.7, 9.0, WALL + 0.18, C.cream);
  k.slab([[s(dx) - 0.8, 9.0], [s(dx) + 0.8, 9.0], [s(dx), 9.78]], -0.1, WALL + 0.16, C.cream);
  for (const sg of [-1, 1]) {
    k.turned(s(dx) + sg * 0.74, COR1 + 0.1, WALL + 0.15, [[0, 0.1], [0.3, 0.15], [0.6, 0.1], [0.85, 0.05]], C.cream, { n: 6 });
    k.block(s(dx) + sg * 0.6 - 0.07, COR1, WALL + 0.02, s(dx) + sg * 0.6 + 0.07, 8.85, WALL + 0.2, C.cream);
  }
  k.pane(s(dx), COR1 + 0.05, 8.85, 0.78, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 2, frame: 0.05 });
  roofBack(L, R, COR1 - 0.15, 9.3, 4.5, '3a3d41', { uit: 0.12 });
  k.mat('dak').add([[s(dx) - 0.62, 8.95, WALL + 0.05], [s(dx) + 0.62, 8.95, WALL + 0.05], [s(dx), 9.5, -0.4], [s(dx) - 0.62, 9.3, -0.8], [s(dx) + 0.62, 9.3, -0.8]], [[0, 1, 2]], '3a3d41');
}

// ── Gedempte Zuiderdiep 102, 102a (BAG 0014100010955956, 1890, OSM: Kunst en Antiek): donkerrode baksteen met crème
//    banden; begane grond met hoge etalagevensters en deur, eerste verdieping met drie hoge boogvensters met ruitjes
//    (loodglas, ster), tweede verdieping/kroonlijst. Mapillary 2018-2025 (schuin, 11-16 m): geschat (± 0,3 m). ──
const g102 = gevel('0014100010955956', [-130.6, 557.7], [-123.9, 558.1]);
{
  k.node('zd102-voor');
  const W = g102.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5f3328', cream: 'd9cc9a', white: 'e6e2d2', frame: '1d2030', glass: '2a3036', dark: '25252b', sill: '6f7276' };
  const PLINT = 0.3, G1 = 3.3, F0 = 4.0, F1 = 6.7, F2 = [7.2, 8.4], COR = 8.7;
  const AX = [1.25, 3.35, 5.45], WW = 1.3;
  const holes = [
    ...AX.map((x) => archHole(s(x) - WW / 2, F0, s(x) + WW / 2, F1 - 0.4, 0.4)),
    rect(s(0.35), PLINT, s(1.55), G1 - 0.15), rect(s(2.1), 0.5, s(5.0), G1 - 0.2), rect(s(5.45), PLINT, s(6.35), G1 - 0.1),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, COR), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, PLINT, WALL + 0.03, C.dark);
  k.mat('pleister');
  k.block(L, G1, 0, R, G1 + 0.12, WALL + 0.04, C.cream);
  k.block(L, F0 - 0.12, 0, R, F0 - 0.04, WALL + 0.04, C.white);
  k.block(L, F1 + 0.55, 0, R, F1 + 0.66, WALL + 0.04, C.cream);
  for (const x of AX) {
    k.arch(s(x), F1 - 0.4, WW + 0.12, 0.4, 0.1, 0, WALL + 0.05, C.cream);
    k.pane(s(x), F0, F1, WW, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, transom: 5.5, top: { cols: 2 }, arched: 0.4 });
    k.mat('natuursteen').block(s(x) - WW / 2 - 0.04, F0 - 0.1, 0, s(x) + WW / 2 + 0.04, F0, WALL + 0.07, C.sill);
    k.mat('pleister');
  }
  // tweede verdieping: kleine vierkante vensters in een crème fries
  k.block(L, F2[0] - 0.1, 0, R, F2[1] + 0.1, WALL, C.brick);
  for (const x of AX) k.pane(s(x), F2[0], F2[1], 0.9, { z: WALL - 0.06, colour: C.white, glass: C.glass, cols: 2, frame: 0.05 });
  // begane grond
  k.pane(s(0.95), PLINT, G1 - 0.15, 1.2, { z: WALL - 0.06, colour: C.frame, glass: C.glass, cols: 1, frame: 0.07, panel: 2.3, panelColour: C.frame, transom: 2.4, top: { cols: 1 } });
  shopGlass(s(2.1), s(5.0), 0.5, G1 - 0.2, C.frame, { cols: 3, transom: 2.6, top: { cols: 3 }, glass: '2f3a40' });
  k.pane(s(5.9), PLINT, G1 - 0.1, 0.9, { z: WALL - 0.06, colour: C.frame, glass: C.glass, cols: 1, frame: 0.06, panel: 2.3, panelColour: C.frame });
  // kroonlijst en dak
  k.mat('pleister').ledge(L - 0.12, R + 0.1, COR - 0.1, prof([[0.1, 0.1], [0.3, 0.18], [0.5, 0.25]]), C.cream, { ends: true });
  roofBack(L, R, COR + 0.12, 10.2, 4.5, '3a3d41', { uit: 0.12 });
  merkBord(k, 'Kunst en Antiek', { x: s(3.55), y: 3.3, z: WALL + 0.02, w: 2.6, h: 0.3, tekst: 'Kunst en Antiek', bord: false, fg: 'e8dfc4', font: 'playfair', frac: 0.8, depth: 0.02 });
}

// ── Gedempte Zuiderdiep 104, 104a (BAG 0014100010906566, 1915, 7,5 m): wit geschilderde begane grond met etalage en
//    twee deuren, bruine baksteen met crème banden erboven. Mapillary 2020-06-26 (11 m) en 2025: de rand van de foto; geschat. ──
const g104 = gevel('0014100010906566', [-137.8, 557], [-130.6, 557.7]);
{
  k.node('zd104-voor');
  const W = g104.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5f3328', cream: 'd9cc9a', white: 'ddd9cc', frame: '1d2030', glass: '2a3036', dark: '25252b' };
  const G1 = 3.6, F0 = 4.2, F1 = 6.4, COR = 7.2;
  const AX = [1.3, 3.6, 5.9], WW = 1.2;
  const holes = [
    ...AX.map((x) => rect(s(x) - WW / 2, F0, s(x) + WW / 2, F1)),
  ];
  k.mat('baksteen').slab(rect(L, G1, R, COR), 0, WALL, C.brick, { holes });
  k.mat('pleister').slab(rect(L, 0, R, G1), 0, WALL + 0.02, C.white, { holes: [rect(s(0.4), 0.15, s(2.3), G1 - 0.35), rect(s(2.6), 0.5, s(4.6), G1 - 0.35), rect(s(5.1), 0.15, s(6.5), G1 - 0.3)] });
  k.block(L, G1, 0, R, G1 + 0.12, WALL + 0.04, C.cream);
  for (const x of AX) {
    k.pane(s(x), F0, F1, WW, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, transom: 5.5, top: { cols: 2 } });
    k.mat('pleister').block(s(x) - WW / 2 - 0.1, F1, 0, s(x) + WW / 2 + 0.1, F1 + 0.16, WALL + 0.05, C.cream);
    k.block(s(x) - WW / 2 - 0.05, F0 - 0.1, 0, s(x) + WW / 2 + 0.05, F0, WALL + 0.06, C.cream);
  }
  k.pane(s(1.35), 0.15, G1 - 0.35, 1.9, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 2, frame: 0.07, panel: 0.9, panelColour: C.frame });
  shopGlass(s(2.6), s(4.6), 0.5, G1 - 0.35, C.frame, { cols: 2, glass: '2f3a40' });
  k.pane(s(5.8), 0.15, G1 - 0.3, 1.4, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 1, frame: 0.07, panel: 2.2, panelColour: C.frame });
  k.mat('pleister').ledge(L - 0.08, R + 0.08, COR - 0.1, prof([[0.08, 0.1], [0.2, 0.18]]), C.cream, { ends: true });
  roofBack(L, R, COR + 0.1, 9.0, 4.5, '3a3d41', { uit: 0.1 });
}

// ── Gedempte Zuiderdiep 98 (BAG 0014100010906570, Gemeente Groningen, 1928; Coehoornsingel 59): drie gevels aan de
//    straat. Deel A (8,3 m): donkergrijze, bijna zwarte baksteenwand met een rond venster (patrijspoort); deel B (12,7 m):
//    links een glazen pui onder een luifel, rechts dezelfde donkere wand met het logo 'Gemeente Groningen'; erboven de
//    terugliggende crème bovenbouw (drie bouwlagen kleine vierkante vensters met gele kozijnen) met stalen hekwerk; deel C
//    (19,1 m): geel bakstenen gevel (Amsterdamse School) met een stalen vensterband en een zwart tongdak. Mapillary
//    2020-06-26, 2025-12-29 (schuin, 8-22 m), Commons 10358770 (2010, detail vensterband) en 56831986 (2017, rand): gezien, maten geschat (± 0,5 m). ──
const g98a = gevel('0014100010906570', [-118, 558.6], [-109.7, 559.1]);
const g98b = gevel('0014100010906570', [-109.4, 559.5], [-96.7, 560.5]);
const g98c = gevel('0014100010906570', [-96.7, 560.2], [-77.7, 561.9]);
const DARK = '33343a', DARKD = '2a2b30', CREAM98 = 'cfc6a8', RAIL = '7e8286', WOOD = 'c99a3c';
/** Terugliggende crème bovenbouw met vensterrijen en dakrand: x0..x1, vanaf y0 tot y1, op z = -zb. */
function bovenbouw(x0, x1, y0, y1, zb, { cols = 4, gold = false } = {}) {
  k.mat('pleister').block(x0, y0, -zb - 3.0, x1, y1, -zb, gold ? 'c9a64e' : CREAM98);
  const rows = [[y0 + 0.9, y0 + 2.0], [y0 + 3.0, y0 + 4.1], [y0 + 5.1, y0 + 6.2]].filter(([a, b]) => b < y1 - 0.3);
  const w = (x1 - x0) / cols;
  for (const [a, b] of rows) for (let i = 0; i < cols; i++) k.pane(x0 + w * (i + 0.5), a, b, Math.min(1.1, w * 0.6), { z: -zb + 0.02, colour: WOOD, glass: '2c3338', frame: 0.06, cols: 1 });
  k.mat('ijzer').block(x0, y1, -zb - 3.0, x1, y1 + 0.08, -zb, '595c60');
}
/** Hekwerk op het terras van de basis. */
function hekwerk(x0, x1, y, z) {
  k.mat('ijzer');
  for (const dy of [0.35, 0.7, 1.05]) k.block(x0, y + dy - 0.015, z - 0.015, x1, y + dy + 0.015, z + 0.015, RAIL);
  for (let x = x0; x <= x1 + 0.01; x += 1.2) k.block(x - 0.025, y, z - 0.025, x + 0.025, y + 1.08, z + 0.025, RAIL);
}
const BASE = 4.85, TERR = 2.2;
{
  k.node('zd98a-voor');
  const W = g98a.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  // donkere wand met rond venster: patrijspoort (middelpunt s 3,6; y 2,4; r 0,7)
  const pr = 0.7, pc = [s(3.6), 2.4];
  const ring = Array.from({ length: 24 }, (_, i) => [pc[0] + Math.cos((i / 24) * 2 * Math.PI) * pr, pc[1] + Math.sin((i / 24) * 2 * Math.PI) * pr]);
  k.mat('baksteen').slab(rect(L, 0, R, BASE), 0, WALL, DARK, { holes: [ring] });
  k.mat('natuursteen');
  for (let i = 0; i < 24; i++) {
    const a = ring[i], b = ring[(i + 1) % 24];
    k.rod([a[0], a[1], WALL + 0.02], [b[0], b[1], WALL + 0.02], 0.045, 'd9d6c8', { n: 4, caps: false });
  }
  k.mat('glas').add(ring.map((p) => [p[0], p[1], WALL - 0.02]), [ring.map((_, i) => i)], '5a6a70');
  // dak van de basis (terras) en bovenbouw
  k.mat('dak').block(L, BASE - 0.05, -TERR, R, BASE, WALL + 0.04, '4a4b50');
  hekwerk(L, R, BASE, WALL + 0.02);
  bovenbouw(L, R, BASE, 14.2, TERR, { cols: 4 });
}
{
  k.node('zd98b-voor');
  const W = g98b.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const GL = 6.6; // glazen pui s 0-GL; rechts de donkere wand
  k.mat('baksteen').slab(rect(s(GL), 0, R, BASE), 0, WALL, DARK, {});
  k.mat('baksteen').slab(rect(L, 3.55, s(GL), BASE), 0, WALL, DARK, {});
  // glazen pui met zwarte luifel
  k.mat('dak').block(L - 0.02, 3.45, 0.0, s(GL) + 0.1, 3.6, 1.1, '34353a');
  shopGlass(L, s(GL), 0.08, 3.45, '3a3c40', { cols: 5, transom: 2.7, top: { cols: 5 }, glass: '40505a', z: WALL - 0.08 });
  // logo op de donkere wand: Gemeente Groningen (wit, schreefloos, rode 'G')
  k.mat('neon');
  letters(k, 'Gemeente', s(GL + 2.35), 2.55, WALL, 3.6, 0.5, { font: 'archivo', colour: 'f2f2ee', depth: 0.025 });
  letters(k, 'Groningen', s(GL + 2.55), 2.0, WALL, 3.8, 0.55, { font: 'archivo', colour: 'f2f2ee', depth: 0.025 });
  k.mat('neon').rod([s(GL + 0.7), 1.85, WALL + 0.01], [s(GL + 1.0), 2.35, WALL + 0.01], 0.07, 'c0262d', { n: 4, caps: false });
  k.mat('dak').block(L, BASE - 0.05, -TERR, R, BASE, WALL + 0.04, '4a4b50');
  hekwerk(L, R, BASE, WALL + 0.02);
  bovenbouw(L, R, BASE, 14.6, TERR, { cols: 6 });
}
{
  k.node('zd98c-voor');
  const W = g98c.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const Y = { brick: '9a8456', brickD: '8c7440', frame: '4a2e24', stone: '55565a', roof: '202225' };
  const BH = 7.2; // gele baksteen tot 7,2 m, daarboven het zwarte tongdak
  const wins = [rect(s(1.3), 1.3, s(3.0), 3.0), rect(s(4.0), 1.3, s(5.7), 3.0), rect(s(9.3), 1.3, s(11.0), 3.0), rect(s(12.0), 1.3, s(13.7), 3.0)];
  const band = [rect(s(0.9), 4.4, s(9.0), 6.5), rect(s(10.1), 4.4, s(18.2), 6.5)];
  k.mat('baksteen').slab(rect(L, 0, R, BH), 0, WALL, Y.brick, { holes: [...wins, ...band, rect(s(6.2), 0.0, s(8.2), 2.9), rect(s(15.3), 0.0, s(17.2), 3.0)] });
  for (const h of wins) {
    const x0 = h[0][0], x1 = h[1][0];
    k.pane((x0 + x1) / 2, h[0][1], h[2][1], x1 - x0, { z: WALL - 0.08, colour: Y.frame, glass: '2a3036', cols: 2, rows: 2, frame: 0.06 });
    k.mat('natuursteen').block(x0 - 0.06, h[0][1] - 0.1, 0, x1 + 0.06, h[0][1], WALL + 0.05, Y.stone);
  }
  // stalen vensterband (twee groepen van 5 × 3 ruiten) met een granieten pijler ertussen
  for (const h of band) {
    const x0 = h[0][0], x1 = h[1][0];
    k.pane((x0 + x1) / 2, 4.4, 6.5, x1 - x0, { z: WALL - 0.12, colour: Y.frame, glass: '34404a', cols: 5, rows: 3, frame: 0.06, bar: 0.04, transom: 5.8, top: { cols: 5 } });
  }
  k.mat('natuursteen').block(s(9.0), 3.4, 0, s(10.1), 7.1, WALL + 0.12, Y.stone);
  k.turned(s(9.55), 7.05, WALL + 0.06, [[0, 0.3], [0.2, 0.22], [0.4, 0.28], [0.5, 0.0]], Y.stone, { n: 8 });
  // deuren
  k.pane(s(7.2), 0.0, 2.9, 2.0, { z: WALL - 0.05, colour: Y.frame, glass: '2a3036', cols: 2, frame: 0.07, panel: 1.0, panelColour: Y.frame });
  k.pane(s(16.25), 0.0, 3.0, 1.9, { z: WALL - 0.05, colour: Y.frame, glass: '2a3036', cols: 2, frame: 0.07, panel: 1.0, panelColour: Y.frame });
  k.mat('natuursteen').block(L, BH - 0.05, 0, R, BH + 0.2, WALL + 0.35, 'b99a54');
  // zwart tongdak: dwarsprofiel (z, y) langs de hele gevel
  const prof2 = [[WALL + 0.3, BH + 0.2], [WALL + 0.22, BH + 1.6], [-0.4, BH + 3.0], [-1.6, BH + 4.0], [-3.4, BH + 4.6], [-5.5, BH + 4.7], [-5.5, BH + 0.2]];
  k.mat('dak').ledge(L, R, 0, prof2, Y.roof, { ends: true });
  k.mat('baksteen').block(L, BH, -5.5, R, BH + 0.2, WALL + 0.3, Y.brick);
}


// ── Gedempte Zuiderdiep 68 (BAG 0014100010931342, 1915, OSM: The Led Shop) en 66, 66a (BAG 0014100010959768, 1980/neo:
//    Prominent People en Gudrun Jan Woning): rode-bruine baksteen met witte lijsten, blokjes en dorpels; begane grond
//    wit met winkelpuien; twee bouwlagen met hoge schuifvensters (boven de eerste verdieping een band met oranje ruiten),
//    kroonlijst en dak met dakkapel. Mapillary 2018/2020-05-05 (837710250428944, 179519220718921, 125857200377095, 1139393653238955):
//    schuin gezien, maten geschat (± 0,4 m). ──
const g68 = gevel('0014100010931342', [9.6, 552.2], [13, 550.5]);
const g66 = gevel('0014100010959768', [14, 550], [21.4, 546.8]);
function stad(g, naam, { axes, ww, G1, F, cornice, ridge, brick, dormers = [], pui }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick, white: 'cfcabb', frame: 'e9e6dc', glass: '2a3036', dark: '1f2024', orange: 'a8582c' };
  const [F1a, F1b] = F[0], [F2a, F2b] = F[1];
  const holes = axes.flatMap((x) => [archHole(s(x) - ww / 2, F1a, s(x) + ww / 2, F1b - 0.35, 0.35), rect(s(x) - ww / 2, F2a, s(x) + ww / 2, F2b)]);
  k.mat('baksteen').slab(rect(L, G1, R, cornice), 0, WALL, C.brick, { holes });
  k.mat('pleister').slab(rect(L, 0, R, G1), 0, WALL + 0.02, C.white, { holes: pui.holes(s) });
  k.mat('pleister');
  k.block(L, G1, 0, R, G1 + 0.14, WALL + 0.07, C.white);
  k.block(L, F1a - 0.14, 0, R, F1a - 0.04, WALL + 0.06, C.white);
  k.block(L, F2a - 0.12, 0, R, F2a - 0.04, WALL + 0.05, C.white);
  // band met oranje ruiten tussen begane grond en eerste verdieping
  k.mat('natuursteen');
  for (let x = L + 0.3; x < R - 0.25; x += 0.5) k.box(x, G1 + 0.55, WALL + 0.01, 0.2, 0.2, 0.03, C.orange, { roll: Math.PI / 4 });
  for (const x of axes) {
    k.mat('pleister');
    k.arch(s(x), F1b - 0.35, ww + 0.2, 0.35, 0.12, 0, WALL + 0.07, C.white);
    k.block(s(x) - ww / 2 - 0.1, F2b, 0, s(x) + ww / 2 + 0.1, F2b + 0.14, WALL + 0.07, C.white);
    for (const [a, b] of [[F1a, F1b - 0.4], [F2a, F2b]]) for (let y = a + 0.15; y < b; y += 0.6) for (const sg of [-1, 1]) k.block(s(x) + sg * (ww / 2 + 0.12) - 0.07, y, 0, s(x) + sg * (ww / 2 + 0.12) + 0.07, y + 0.3, WALL + 0.05, C.white);
    k.block(s(x) - ww / 2 - 0.05, F1a - 0.1, 0, s(x) + ww / 2 + 0.05, F1a, WALL + 0.09, C.white);
    k.pane(s(x), F1a, F1b, ww, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, transom: F1b - 0.55, top: { cols: 2 }, arched: 0.35 });
    k.pane(s(x), F2a, F2b, ww, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, transom: F2b - 0.5, top: { cols: 2 } });
  }
  k.mat('pleister').ledge(L - 0.12, R + 0.12, cornice - 0.1, prof([[0.1, 0.1], [0.22, 0.2], [0.42, 0.3]]), C.white, { ends: true });
  roofBack(L, R, cornice + 0.2, ridge, 4.5, '3b3e42', { uit: 0.12 });
  for (const x of dormers) {
    k.mat('baksteen').block(s(x) - 0.7, cornice + 0.2, -0.2, s(x) + 0.7, cornice + 1.9, WALL + 0.1, C.brick);
    k.pane(s(x), cornice + 0.45, cornice + 1.7, 0.8, { z: WALL - 0.02, colour: C.frame, glass: C.glass, cols: 2, frame: 0.05 });
    k.mat('pleister').block(s(x) - 0.8, cornice + 1.9, -0.2, s(x) + 0.8, cornice + 2.05, WALL + 0.2, C.white);
    k.mat('dak').add([[s(x) - 0.75, cornice + 2.05, WALL + 0.2], [s(x) + 0.75, cornice + 2.05, WALL + 0.2], [s(x), cornice + 2.7, -0.8], [s(x) - 0.75, cornice + 2.05, -1.5], [s(x) + 0.75, cornice + 2.05, -1.5]], [[0, 1, 2], [0, 2, 3], [1, 4, 2]], '3b3e42');
  }
  pui.add(s, L, R);
}
stad(g68, 'zd68-voor', {
  axes: [0.95, 2.85], ww: 1.25, G1: 3.35, F: [[3.95, 6.0], [6.7, 8.5]], cornice: 8.9, ridge: 10.4, brick: '5c3328', dormers: [1.9],
  pui: {
    holes: (s) => [rect(s(0.25), 0.15, s(2.25), 3.0), rect(s(2.5), 0.15, s(3.6), 3.05)],
    add(s, L, R) {
      shopGlass(s(0.25), s(2.25), 0.15, 3.0, '2b2d30', { cols: 3, glass: '40505a', transom: 2.7, top: { cols: 3 } });
      k.pane(s(3.05), 0.15, 3.05, 1.1, { z: WALL - 0.04, colour: '2b2d30', glass: '2a3036', cols: 1, frame: 0.07, panel: 2.1, panelColour: '2b2d30' });
      merkBord(k, 'The Led Shop', { x: s(1.9), y: 3.0, z: WALL + 0.02, w: 3.2, h: 0.32, tekst: 'THE LED SHOP', bord: true, bg: '1d1d1f', fg: 'f2f2ee', font: 'archivo', frac: 0.7, depth: 0.02, bordDiepte: 0.05 });
    },
  },
});
stad(g66, 'zd66-voor', {
  axes: [1.35, 4.05, 6.75], ww: 1.3, G1: 3.35, F: [[3.95, 6.0], [6.7, 8.5]], cornice: 8.9, ridge: 10.3, brick: '5f3429', dormers: [2.7, 5.4],
  pui: {
    holes: (s) => [rect(s(0.3), 0.15, s(3.3), 3.0), rect(s(3.6), 0.15, s(4.8), 3.1), rect(s(5.2), 0.15, s(7.7), 3.0)],
    add(s, L, R) {
      shopGlass(s(0.3), s(3.3), 0.15, 3.0, '2b2d30', { cols: 3, glass: '40505a', transom: 2.7, top: { cols: 3 } });
      k.pane(s(4.2), 0.15, 3.1, 1.2, { z: WALL - 0.04, colour: '2b2d30', glass: '2a3036', cols: 1, frame: 0.07, panel: 2.0, panelColour: '2b2d30', transom: 2.5, top: { cols: 1 } });
      shopGlass(s(5.2), s(7.7), 0.15, 3.0, '2b2d30', { cols: 3, glass: '40505a', transom: 2.7, top: { cols: 3 } });
      merkBord(k, 'Prominent People', { x: s(6.45), y: 2.65, z: WALL - 0.02, w: 2.0, h: 0.34, tekst: 'PROMINENT', bord: false, fg: '2c5ec9', font: 'archivo', frac: 0.85, depth: 0.02 });
      merkUithang(k, 'Prominent People', { x: s(3.4), y: 3.0, z: WALL + 0.05, w: 0.6, h: 0.6, d: 0.06, uit: 0.08, tekst: 'PROMINENT', bg: 'f1f1ee', fg: '1c3f8f', font: 'archivo', frac: 0.2 });
    },
  },
});

save('gedempte-zuiderdiep-1', k, [
  { knoop: 'zd100-voor', bag: '0014100010944534', gevel: g100 },
  { knoop: 'zd102-voor', bag: '0014100010955956', gevel: g102 },
  { knoop: 'zd104-voor', bag: '0014100010906566', gevel: g104 },
  { knoop: 'zd98a-voor', bag: '0014100010906570', gevel: g98a },
  { knoop: 'zd98b-voor', bag: '0014100010906570', gevel: g98b },
  { knoop: 'zd98c-voor', bag: '0014100010906570', gevel: g98c },
  { knoop: 'zd68-voor', bag: '0014100010931342', gevel: g68 },
  { knoop: 'zd66-voor', bag: '0014100010959768', gevel: g66 },
], { bron: 'docs/panden/gedempte-zuiderdiep-1.md', append: true });
for (const [n, g] of Object.entries({ g100, g102, g104, g98a, g98b, g98c, g68, g66 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
