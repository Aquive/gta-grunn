// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 2 (tussen plak 1 en de Gedempte Zuiderdiep).
// Westwand van zuid naar noord: 99 (baksteen, 1930, zwarte stenen pui, bakstenen erker), de strook met de opgang 99-1
// (BAG-gat van 0,8 m), 97 (donkerbruine baksteen, drie assen met witte kruiskozijnen en grijze omlijstingen) en 95
// (1932, lichte natuursteen, vier assen diepliggende vensters, zwarte pui met gele kozijnen).
// Oostwand van noord naar zuid: 90 (baksteen, 1888, ronde erker met witte rand, donkerblauwe pui), 92 (vliesgevel met
// donkergrijs raster) en 94 (wit pleister, uitkragende witte bak boven de pui, terugliggende pui met witte kolom).
// BAG-indeling gecontroleerd op de beelden (zie docs/panden/herestraat-2.md): huisnummer "99¹" op de deur in het gat
// tussen 99 en 97 (Commons 2018), schoenwinkel van 95 en uitzendbureau van 90 (OSM) op de dashcambeelden van 2020.
// Opschriften: echte namen in huisstijl (megaSun, 2theMax, Actief Werkt! en Touches Beauty zoals op de foto's van
// 2018–2020 en in OSM), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-2.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek).
// Hoogtes uit de 3D BAG (gevelrand): 99 13,1; 97 15,0; 95 15,3–18,0; 90 10,7–12,4; 92 8,4–10,6; 94 9,0 m.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, letters } from './merk.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Gevel van een BAG-gat tussen twee buren (a = linkerhoek, b = rechterhoek gezien vanaf de straat). */
const gapGevel = (a, b, ref) => {
  let pl = edgePlacement(a, b, null);
  if (pl.normaal[0] * ref.normaal[0] + pl.normaal[1] * ref.normaal[1] < 0) pl = edgePlacement(b, a, null);
  const off = 0.12;
  return { ...pl, links: a, rechtsHoek: b, anker: [+(pl.anker[0] + pl.normaal[0] * off).toFixed(3), +(pl.anker[1] + pl.normaal[1] * off).toFixed(3)], uit: off };
};
/** Rechte erker (bak) met vensterband: voorvlak op z = WALL + uit, rechte wangen. */
const bak = (x0, x1, y0, y1, uit, col, frame, glass, { cols = 3, mat = 'baksteen', w0 = 0.6, w1 = 0.35, transom = null } = {}) => {
  const ze = WALL + uit;
  k.mat(mat).slab(rect(x0, y0, x1, y1), ze - 0.14, ze, col, { holes: [rect(x0 + 0.15, y0 + w0, x1 - 0.15, y1 - w1)] });
  k.block(x0, y0, WALL - 0.02, x0 + 0.14, y1, ze - 0.14, col);
  k.block(x1 - 0.14, y0, WALL - 0.02, x1, y1, ze - 0.14, col);
  k.block(x0, y0 - 0.12, WALL - 0.02, x1, y0, ze + 0.04, col);
  k.block(x0 - 0.03, y1, WALL - 0.02, x1 + 0.03, y1 + 0.12, ze + 0.06, col);
  k.pane((x0 + x1) / 2, y0 + w0, y1 - w1, x1 - x0 - 0.3, { z: ze - 0.1, colour: frame, glass, cols, transom, top: transom ? { cols } : undefined, frame: 0.07 });
};

// ════════════════════════════ westwand, van zuid naar noord ════════════════════════════

// ── Herestraat 99, 99a–c (BAG 0014100010937310, 1930): roodbruine baksteen; zwarte stenen pui met dikke penanten en
//    een overstekende zwarte luifelrand, glazen winkelpui met witte kozijnen en matglas in de bovenlichten; op de eerste
//    verdieping een bakstenen erker over bijna de hele breedte met een witte vensterband, daarboven twee
//    vensterrijen met witte kozijnen, platte dakrand. Pui gezien (Commons "MegaSun, Groningen (2018).jpg", schuin);
//    bovenbouw alleen schuin van onderen (Mapillary 2018) en ver weg (dashcam 2020): grotendeels geschat. ──
const g99 = gevel('0014100010937310', [154.2, 534.1], [152.9, 526.4]);
{
  k.node('h99-voor');
  const W = g99.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '76402f', black: '1c1d1f', frame: 'eeece6', glass: '2a3034', mat: '8d9196', roof: '3a3d42' };
  const PUI = 4.15, F2 = [7.55, 9.75], F3 = [10.4, 12.3], TOP = 13.1;
  const W2 = [[0.7, 3.55], [4.25, 7.1]];
  const holes = [rect(s(0.55), 4.55, s(3.75), 7.0), rect(s(4.4), 4.85, s(W - 1.0), 6.95), ...W2.flatMap(([a, b]) => [rect(s(a), F2[0], s(b), F2[1]), rect(s(a), F3[0], s(b), F3[1])])];
  k.mat('baksteen').slab(rect(L, PUI, R, TOP), 0, WALL, C.brick, { holes });
  k.block(s(0.55), 4.55, 0, s(3.75), 7.0, WALL - 0.03, C.brick);
  bak(s(0.55), s(3.75), 4.45, 7.15, 0.5, C.brick, C.frame, C.glass, { cols: 3, transom: 6.45 });
  k.pane(s((4.4 + W - 1.0) / 2), 4.85, 6.95, W - 5.4, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.4, top: { cols: 2 }, frame: 0.07 });
  k.mat('natuursteen').block(s(4.35), 4.75, 0, s(W - 0.95), 4.85, WALL + 0.05, 'b7b1a6');
  for (const [a, b] of W2) for (const [y0, y1] of [F2, F3]) {
    k.pane(s((a + b) / 2), y0, y1, b - a, { colour: C.frame, glass: C.glass, cols: 3, transom: y1 - 0.55, top: { cols: 3 }, frame: 0.07 });
    k.mat('natuursteen').block(s(a) - 0.05, y0 - 0.1, 0, s(b) + 0.05, y0, WALL + 0.05, 'b7b1a6');
  }
  // platte dakrand met lichte afdekking
  k.mat('natuursteen').block(L, TOP - 0.15, 0, R, TOP, WALL + 0.06, 'b7b1a6');
  // zwarte stenen pui: penanten, luifelrand, winkelpui
  k.mat('natuursteen');
  k.block(L, 0, 0, s(0.75), PUI, WALL + 0.25, C.black);
  k.block(s(W - 1.2), 0, 0, R, PUI, WALL + 0.25, C.black);
  k.block(L, 3.55, 0, R, PUI, WALL + 0.45, C.black);
  k.mat('schrijnwerk');
  k.block(s(0.75), 2.55, WALL - 0.05, s(W - 1.2), 3.55, WALL - 0.02, C.frame);
  for (let i = 0; i < 6; i++) { const a = 0.85 + i * ((W - 2.1) / 6); k.block(s(a), 2.62, WALL - 0.02, s(a + (W - 2.1) / 6 - 0.08), 3.48, WALL, C.mat); }
  k.pane(s((0.75 + W - 1.2) / 2), 0.02, 2.55, W - 1.95, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 3, frame: 0.06 });
  // zwart uithangbord megaSun (witte letters, gele S) boven de pui (Commons 2018)
  merkUithang(k, 'megaSun', { x: s(2.2), y: 4.55, z: WALL, w: 1.2, h: 0.55, d: 0.1, uit: 0.1, bg: '161616', fg: 'f4f4f2', font: 'archivoBlack', frac: 0.42 });
}

// ── Strook tussen 99 en 97 (BAG-gat van ~0,8 m): de opgang van 99-1. Grijsroze natuurstenen penant en een groen
//    stalen deurpaneel (huisnummer 99¹), daarboven baksteen (Commons 2018, rechts; Mapillary 2018). ──
const g97 = gevel('0014100010923260', [152.8, 525.6], [151.5, 518.1]);
const gS = gapGevel([152.9, 526.4], [152.8, 525.6], g99);
{
  k.node('h99-strook');
  const W = gS.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L, 4.15, 0, R, 13.1, WALL, '6e3c2c');
  k.mat('natuursteen').block(L, 0, 0, R, 4.15, WALL + 0.1, '9a8f88');
  k.mat('schrijnwerk').block(L + 0.08, 0.02, WALL + 0.06, R - 0.08, 2.6, WALL + 0.12, '263a2f');
}

// ── Herestraat 97, 97a (BAG 0014100010923260): donkerbruine baksteen, drie assen met witte kruiskozijnen in grijze
//    stenen omlijstingen (lekdorpel, latei met oren), drie vensterrijen, kroonlijst en een wit houten dakkapelletje
//    aan de noordkant. Zwarte stalen winkelpui met horizontale roeden en een grijze penant aan de zuidkant
//    (2018 leeg, 2020 te huur). Dashcam 2020 (schuin) en Mapillary 2018 (van onderen): verhoudingen geschat;
//    3D BAG 15,0 m. ──
{
  k.node('h97-voor');
  const W = g97.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '3f2119', stone: 'a39d93', frame: 'f0eee8', glass: '2a3034', black: '17181a', grey: '6c6a67', roof: '33363a', wood: 'ecebe5' };
  const PUI = 4.4, AX = [1.4, 3.8, 6.2], WW = 1.3, FL = [[4.95, 7.35], [8.0, 10.3], [10.95, 12.85]], CB = 13.45;
  const wins = AX.flatMap((a) => FL.map(([y0, y1]) => [s(a) - WW / 2, s(a) + WW / 2, y0, y1]));
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: wins.map(([a, b, y0, y1]) => rect(a, y0, b, y1)) });
  for (const [a, b, y0, y1] of wins) {
    k.pane((a + b) / 2, y0, y1, b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.65, top: { cols: 2 }, frame: 0.08 });
    k.mat('natuursteen');
    k.block(a - 0.1, y0 - 0.12, 0, b + 0.1, y0, WALL + 0.07, C.stone);
    k.block(a - 0.18, y1, WALL - 0.01, b + 0.18, y1 + 0.28, WALL + 0.05, C.stone);
  }
  // kroonlijst en borstwering
  k.mat('natuursteen').block(L, CB, 0, R, CB + 0.2, WALL + 0.1, C.stone);
  k.ledge(L - 0.05, R + 0.05, CB + 0.2, prof([[0.12, 0.1], [0.3, 0.12]]), C.stone);
  k.mat('baksteen').block(L, CB + 0.42, -0.1, R, 14.6, WALL, C.brick);
  k.mat('natuursteen').block(L - 0.03, 14.6, -0.15, R + 0.03, 14.75, WALL + 0.05, C.stone);
  // wit houten dakkapelletje (noordkant)
  k.mat('schrijnwerk');
  const dx0 = s(W - 2.3), dx1 = s(W - 0.5);
  k.block(dx0, 14.75, -0.6, dx1, 15.55, -0.45, C.wood);
  k.block(dx0 - 0.08, 15.55, -0.8, dx1 + 0.08, 15.7, -0.3, C.wood);
  for (let x = dx0 + 0.25; x < dx1 - 0.1; x += 0.42) k.block(x - 0.07, 14.75, -0.45, x + 0.07, 15.55, -0.35, C.wood);
  roofBack(L, R, 14.75, 16.0, 3.0, C.roof, { uit: -0.1 });
  // zwarte stalen pui met horizontale roeden; grijze penant aan de zuidkant
  k.mat('natuursteen').block(L, 0, 0, s(0.45), PUI, WALL + 0.12, C.grey);
  k.block(L, PUI - 0.2, 0, R, PUI, WALL + 0.1, C.grey);
  k.mat('schrijnwerk');
  k.block(s(0.45), 3.6, 0, R, PUI - 0.2, WALL + 0.08, C.black);
  k.pane(s((0.45 + W) / 2), 0.02, 3.6, W - 0.55, { z: WALL - 0.03, colour: C.black, glass: '1f2326', cols: 4, transom: 2.7, top: { cols: 4 }, frame: 0.07 });
  for (const y of [0.9, 1.8]) k.block(s(0.5), y, WALL - 0.02, R - 0.05, y + 0.06, WALL + 0.02, C.black);
}

// ── Herestraat 95, 95a, 95b (BAG 0014100010944487, 1932): lichte grijsbeige natuursteen, vier assen diepliggende
//    vensters met donkere kozijnen en een kalf, vier vensterrijen (de bovenste lager), dunne kroonlijst en een
//    teruggezette grijze dakopbouw (3D BAG 18 m in het midden). Zwarte winkelpui met gele kozijnen en een zwart
//    reclamebord met gele letters (2theMax). Dashcam 2020 (schuin): verhoudingen geschat. ──
const g95 = gevel('0014100010944487', [151.5, 518.1], [150.0, 510.0]);
{
  k.node('h95-voor');
  const W = g95.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { stone: 'cbc5b8', stoneD: 'b5ae9f', frame: '3c3f40', glass: '2a3034', black: '161718', yellow: 'e2b521', top: 'a9adb0', roof: '3a3d42' };
  const PUI = 4.5, AX = [1.25, 3.2, 5.1, 7.0], WW = 1.15, FL = [[5.0, 7.3], [7.95, 10.25], [10.9, 13.2], [13.85, 15.3]], CB = 15.9;
  const wins = AX.flatMap((a) => FL.map(([y0, y1]) => [s(a) - WW / 2, s(a) + WW / 2, y0, y1]));
  k.mat('natuursteen').slab(rect(L, PUI, R, CB), 0, WALL, C.stone, { holes: wins.map(([a, b, y0, y1]) => rect(a, y0, b, y1)) });
  for (const [a, b, y0, y1] of wins) {
    k.block(a, y0, -0.12, b, y1, -0.1, C.stoneD); // diepe neggen
    k.pane((a + b) / 2, y0, y1, b - a, { z: -0.1, colour: C.frame, glass: C.glass, cols: 1, transom: y1 - 0.6, frame: 0.06 });
    k.mat('natuursteen').block(a - 0.04, y0 - 0.08, -0.1, b + 0.04, y0, WALL + 0.04, C.stoneD);
    for (const [xa, xb] of [[a, a + 0.01], [b - 0.01, b]]) k.block(xa, y0, -0.12, xb, y1, WALL, C.stoneD);
    k.block(a, y1 - 0.01, -0.12, b, y1, WALL, C.stoneD);
  }
  k.mat('natuursteen').block(L - 0.02, CB, -0.05, R + 0.02, CB + 0.15, WALL + 0.12, C.stoneD);
  // teruggezette dakopbouw
  k.mat('pleister').block(s(0.6), CB + 0.15, -2.0, s(W - 0.6), 18.0, -1.4, C.top);
  k.mat('dak').block(s(0.5), 18.0, -2.1, s(W - 0.5), 18.12, -1.3, C.roof);
  k.mat('dak').block(L, CB + 0.15, -1.4, R, CB + 0.2, WALL, C.roof);
  // zwarte pui met gele kozijnen
  k.mat('schrijnwerk');
  k.block(L, 3.35, 0, R, PUI, WALL + 0.16, C.black);
  for (const [a, b] of [[0, 0.3], [W - 0.35, W]]) k.block(s(a), 0, 0, s(b), 3.35, WALL + 0.12, C.black);
  k.pane(s(W / 2), 0.02, 3.35, W - 0.65, { z: WALL - 0.02, colour: C.yellow, glass: '262a2c', cols: 4, transom: 2.55, top: { cols: 4 }, frame: 0.07 });
  merkBord(k, '2theMax', { x: s(W / 2), y: 3.48, z: WALL + 0.16, w: 2.6, h: 0.55, bord: false, fg: C.yellow, font: 'archivoBlack', depth: 0.03 });
}

// ════════════════════════════ oostwand, van noord naar zuid ════════════════════════════

// ── Herestraat 90, 90a (BAG 0014100010941723, 1888): roodbruine baksteen met witte vensteromlijstingen; op de eerste
//    verdieping een ronde erker met witte rand aan de zuidkant en twee vensters, op de tweede drie vensters, witte
//    kroonlijst. Donkerblauwe winkelpui met grijze penanten en een bord met witte letters (Actief Werkt!, OSM).
//    Dashcam 2020 (schuin): geschat; 3D BAG 10,7–12,4 m. ──
const g90 = gevel('0014100010941723', [165.4, 511.1], [166.5, 518.7]);
{
  k.node('h90-voor');
  const W = g90.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6c3326', white: 'ecebe4', glass: '2a3034', blue: '252b3a', grey: '5d6066', roof: '34373b' };
  const PUI = 4.3, F1 = [4.5, 6.7], F2 = [7.8, 9.9], CB = 10.9;
  const W1 = [[0.6, 1.7], [2.3, 3.4]], W2 = [[0.6, 1.7], [2.9, 4.0], [5.4, 6.6]];
  const holes = [...W1.map(([a, b]) => rect(s(a), F1[0], s(b), F1[1])), ...W2.map(([a, b]) => rect(s(a), F2[0], s(b), F2[1])), rect(s(4.3), 4.45, s(7.2), 6.8)];
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes });
  for (const [[a, b], [y0, y1]] of [...W1.map((w) => [w, F1]), ...W2.map((w) => [w, F2])]) {
    k.pane(s((a + b) / 2), y0, y1, b - a, { colour: C.white, glass: C.glass, cols: 1, transom: y1 - 0.5, frame: 0.08 });
    k.mat('pleister');
    for (const [xa, xb] of [[a - 0.12, a], [b, b + 0.12]]) k.block(s(xa), y0, WALL - 0.01, s(xb), y1 + 0.15, WALL + 0.04, C.white);
    k.block(s(a) - 0.16, y1, WALL - 0.01, s(b) + 0.16, y1 + 0.22, WALL + 0.05, C.white);
    k.block(s(a) - 0.1, y0 - 0.1, 0, s(b) + 0.1, y0, WALL + 0.06, C.white);
  }
  // ronde erker (segmenten), baksteen met witte onder- en bovenrand
  {
    const x0 = s(4.3), x1 = s(7.2), xc = (x0 + x1) / 2, r = (x1 - x0) / 2, uit = 0.55, n = 8;
    k.mat('baksteen').block(x0, 4.45, 0, x1, 6.8, WALL - 0.03, C.brick);
    const pt = (t, y, d = 0) => [xc - r * Math.cos(t) * (1 + d), y, WALL + uit * Math.sin(t) * (1 + d)];
    for (let i = 0; i < n; i++) {
      const t0 = (Math.PI * i) / n, t1 = (Math.PI * (i + 1)) / n;
      k.mat('glas').add([pt(t0, 5.05), pt(t1, 5.05), pt(t1, 6.45), pt(t0, 6.45)], [[0, 1, 2, 3]], C.glass);
      k.mat('baksteen').add([pt(t0, 4.35), pt(t1, 4.35), pt(t1, 5.05), pt(t0, 5.05)], [[0, 1, 2, 3]], C.brick);
      k.mat('pleister').add([pt(t0, 6.45), pt(t1, 6.45), pt(t1, 6.85), pt(t0, 6.85)], [[0, 1, 2, 3]], C.white);
      k.add([pt(t0, 6.85, 0.12), pt(t1, 6.85, 0.12), [xc, 6.85, WALL]], [[0, 2, 1]], C.white);
      k.add([pt(t0, 4.35, 0.08), pt(t1, 4.35, 0.08), [xc, 4.35, WALL]], [[0, 1, 2]], C.white);
      k.add([pt(t0, 4.2, 0.08), pt(t1, 4.2, 0.08), pt(t1, 4.35, 0.08), pt(t0, 4.35, 0.08)], [[0, 1, 2, 3]], C.white);
      if (i % 2 === 0) k.mat('schrijnwerk').add([pt(t0, 5.05, 0.02), pt(t0 + 0.04, 5.05, 0.02), pt(t0 + 0.04, 6.45, 0.02), pt(t0, 6.45, 0.02)], [[0, 1, 2, 3]], C.white);
    }
  }
  // witte kroonlijst en dak
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.35, WALL + 0.08, C.white);
  k.ledge(L - 0.05, R + 0.05, CB + 0.35, prof([[0.15, 0.08], [0.4, 0.12]]), C.white);
  roofBack(L, R, CB + 0.55, 12.4, 2.0, C.roof, { uit: 0.35 });
  // donkerblauwe pui met grijze penanten
  k.mat('schrijnwerk');
  k.block(L, 3.4, 0, R, PUI, WALL + 0.14, C.blue);
  for (const [a, b] of [[0, 0.35], [W - 0.5, W]]) k.mat('natuursteen').block(s(a), 0, 0, s(b), PUI, WALL + 0.16, C.grey);
  k.mat('schrijnwerk');
  k.pane(s(W / 2 - 0.07), 0.02, 3.4, W - 0.95, { z: WALL - 0.03, colour: '3a3f47', glass: C.glass, cols: 4, frame: 0.06, panel: 0.15 });
  // Mapillary 765497077494446 (dashcam 2020-06-09, naam gezien): donkerblauwe fries met witte letters, 'ACTIEF' vet en
  // 'WERKT!' dun, in kapitalen
  k.mat('neon');
  letters(k, 'ACTIEF', s(W / 2) - 0.62, 3.72, WALL + 0.14, 1.15, 0.36, { font: 'archivoBlack', colour: 'f4f4f2', depth: 0.03 });
  letters(k, 'WERKT!', s(W / 2) + 0.62, 3.72, WALL + 0.14, 1.15, 0.36, { font: 'archivo', colour: 'f4f4f2', depth: 0.03 });
}

// ── Herestraat 92, 92a–e (BAG 0014100010937311): vliesgevel met een donkergrijs raster van stijlen en regels over
//    drie bouwlagen boven de pui, dunne dakrand; terugliggende glazen pui met een donker zonnescherm.
//    Dashcam 2020 en Mapillary 2018 (schuin): geschat; 3D BAG 8,4–10,6 m. ──
const g92 = gevel('0014100010937311', [166.6, 518.6], [167.5, 524.3]);
{
  k.node('h92-voor');
  const W = g92.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { frame: '414a48', panel: '58605d', glass: '2c3537', black: '1d1f21', awn: '2b2d2f', grey: '6b6e70' };
  const PUI = 4.0, TOP = 10.5;
  // raster: vier vakken breed, per bouwlaag een borstweringspaneel en een hoge ruit
  const FLS = [[PUI, 6.15], [6.15, 8.3], [8.3, 10.3]];
  for (const [y0, y1] of FLS) {
    k.mat('schrijnwerk').block(L, y0, WALL - 0.04, R, y0 + 0.55, WALL, C.panel);
    k.pane(0, y0 + 0.55, y1, W - 0.1, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 6, transom: y1 - 0.75, top: { cols: 6 }, frame: 0.08 });
  }
  k.mat('schrijnwerk').block(L, 4.0, -0.4, R, TOP, WALL - 0.05, C.panel);
  k.block(L - 0.03, 10.3, -0.1, R + 0.03, TOP, WALL + 0.06, C.frame);
  for (const x of [L, R - 0.12]) k.block(x, PUI, 0, x + 0.12, TOP, WALL + 0.06, C.frame);
  // pui
  k.block(L, PUI - 0.35, 0, R, PUI, WALL + 0.05, C.black);
  k.add([[L, 2.85, WALL + 1.1], [R, 2.85, WALL + 1.1], [R, 3.55, WALL + 0.05], [L, 3.55, WALL + 0.05]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.awn);
  k.mat('natuursteen').block(L, 0, 0, s(0.3), PUI, WALL + 0.06, C.grey);
  k.mat('schrijnwerk').pane(s((0.3 + W) / 2), 0.02, PUI - 0.35, W - 0.35, { z: WALL - 0.08, colour: C.black, glass: C.glass, cols: 3, transom: 2.6, frame: 0.06 });
}

// ── Herestraat 94, 94a, 94b (BAG 0014100010958760): wit pleister; boven de pui een uitkragende witte bak over de hele
//    breedte (reclameband), daarboven een brede witte erker met grote ruiten in donkere kozijnen en een dunne dakrand.
//    Terugliggende donkere pui met een witte kolom aan de noordhoek (bij 92). Dashcam 2020 (schuin, dichtbij):
//    verhoudingen geschat; 3D BAG 9,0 m. ──
const g94 = gevel('0014100010958760', [167.5, 524.3], [168.4, 530.0]);
{
  k.node('h94-voor');
  const W = g94.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'efeeea', whiteD: 'dedcd5', frame: '3a3d40', glass: '2a3236', dark: '26282a', roof: '3a3d42' };
  const TOP = 9.0;
  k.mat('pleister').slab(rect(L, 3.4, R, TOP), 0, WALL, C.white, { holes: [rect(s(0.5), 5.0, s(W - 0.5), 7.9)] });
  k.block(L, 3.4, -0.3, R, 3.45, WALL, C.whiteD);
  // uitkragende witte bak (reclameband) over de hele breedte
  k.block(L, 3.4, WALL, R, 4.6, WALL + 1.05, C.white);
  // Touches Beauty: donkere schrijfletters op de witte bak (dashcam 2020)
  merkBord(k, 'Touches Beauty', { x: s(W / 2), y: 3.7, z: WALL + 1.05, w: 3.0, h: 0.6, bord: false, fg: '3a3346', font: 'lobster', depth: 0.02 });
  // brede erker erboven
  k.mat('pleister');
  bak(s(0.4), s(W - 0.4), 4.6, 8.1, 0.55, C.white, C.frame, C.glass, { cols: 3, mat: 'pleister', w0: 0.45, w1: 0.25 });
  k.block(L, TOP - 0.25, 0, R, TOP, WALL + 0.12, C.whiteD);
  roofBack(L, R, TOP, 10.0, 2.0, C.roof, { uit: 0.0 });
  // terugliggende donkere pui met witte kolom
  k.block(s(0.05), 0, WALL + 0.3, s(0.45), 3.4, WALL + 0.7, C.white);
  k.mat('schrijnwerk').block(L, 2.95, -0.6, R, 3.4, WALL, C.dark);
  k.pane(s(W / 2), 0.02, 2.95, W - 0.2, { z: -0.08, colour: C.dark, glass: C.glass, cols: 3, frame: 0.06, panel: 0.25 });
}

save('herestraat-2', k, [
  { knoop: 'h99-voor', bag: '0014100010937310', gevel: g99 },
  { knoop: 'h99-strook', bag: '0014100010937310', gevel: gS },
  { knoop: 'h97-voor', bag: '0014100010923260', gevel: g97 },
  { knoop: 'h95-voor', bag: '0014100010944487', gevel: g95 },
  { knoop: 'h90-voor', bag: '0014100010941723', gevel: g90 },
  { knoop: 'h92-voor', bag: '0014100010937311', gevel: g92 },
  { knoop: 'h94-voor', bag: '0014100010958760', gevel: g94 },
], { bron: 'docs/panden/herestraat-2.md', append: true });
for (const [n, g] of Object.entries({ g99, gS, g97, g95, g90, g92, g94 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
