// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 4 (voetgangersdeel tussen de Kleine Pelsterstraat en de HEMA).
// Westwand van noord naar zuid: 65 (licht grijsbeige baksteen, witte stenen pui met donkerblauwe luifelkast), 67
// (gemeentelijk monument: taupe gepleisterde lijstgevel met crème kroonlijst en oren, drie assen) en de strook in het
// BAG-gat 67|69 (lage glazen winkeluitbouw met leien bovenwand, hoort bij de winkel van 67). Verder zuidelijk 77
// (1968: donkerblauwe puiband, witte paneelbanden met raamstroken).
// Oostwand van noord naar zuid: 70 (donkerrode baksteen, twee assen met witte omlijstingen, witte benedengevel, mansarde)
// en 72 (één BAG-pand van 15 m met drie gevels: blauwwit neorenaissance, smal geel art-nouveau met erker en
// opengewerkte top, wit met segmentbogen en mansarde; donkere winkelpui over de hele breedte).
// Niet gebakken: Herestraat 75 (0014100010906583): geen bruikbare foto (alleen achter de camera van de Mapillary-reeks).
// BAG-indeling gecontroleerd (docs/panden/herestraat-4.md): Commons-foto van 67 met 65 en de strook ernaast, OSM-winkels,
// huisnummer "70" op de Commons-foto van 2023, en de overlay van de Mapillary-beelden op de BAG-blokken.
// Projectregel: geen echte merknamen of logo's (geen opschriften; merkkleur alleen als vlak).
// Bakken: node scripts/bake/herestraat-4.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek).
// Hoogtes uit de 3D BAG (gevelrand): 65 10,4; 67 12,7–14,2 (kap); 70 13,9; 72 16,0; 77 14,6.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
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
const bak = (x0, x1, y0, y1, uit, col, frame, glass, { cols = 3, mat = 'pleister', w0 = 0.6, w1 = 0.35 } = {}) => {
  const ze = WALL + uit;
  k.mat(mat).slab(rect(x0, y0, x1, y1), ze - 0.14, ze, col, { holes: [rect(x0 + 0.15, y0 + w0, x1 - 0.15, y1 - w1)] });
  k.block(x0, y0, WALL - 0.02, x0 + 0.14, y1, ze - 0.14, col);
  k.block(x1 - 0.14, y0, WALL - 0.02, x1, y1, ze - 0.14, col);
  k.block(x0, y0 - 0.12, WALL - 0.02, x1, y0, ze + 0.04, col);
  k.block(x0 - 0.05, y1, WALL - 0.02, x1 + 0.05, y1 + 0.15, ze + 0.08, col);
  k.pane((x0 + x1) / 2, y0 + w0, y1 - w1, x1 - x0 - 0.3, { z: ze - 0.1, colour: frame, glass, cols, frame: 0.07 });
};
/** Glazen winkelpui tussen x0 en x1 (kozijn in `col`), deur op `door` (x-midden) of zonder. */
const shopGlass = (x0, x1, y1, col, { cols = 3, door = null, z = WALL - 0.04 } = {}) =>
  k.pane((x0 + x1) / 2, 0.02, y1, x1 - x0, { z, colour: col, glass: '22282b', cols, frame: 0.06, ...(door != null ? { transom: y1 - 0.6, top: { cols } } : {}) });

// ════════════════════════════ westwand ════════════════════════════

// ── Herestraat 67 (BAG 0014100010903931, gemeentelijk monument; ook Pelsterstraat 42): taupe gepleisterde lijstgevel,
//    drie assen, hoge vensters op de eerste verdieping en lage zoldervensters, crème kroonlijst met oren op de hoeken,
//    pannendak met dakkapel. Glazen winkelpui met brons kozijn over de hele breedte. Commons 2016 (Hardscarf),
//    schuin van links en van onderen: op de BAG-breedte gerectificeerd (gezien: assen, vensterhoogtes, kroonlijst;
//    verticale schaal op de kroonlijst = 12,0 m geschat). ──
const g67 = gevel('0014100010903931', [102.4, 374.4], [99.1, 366.3]);
{
  k.node('h67-voor');
  const W = g67.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: '7a6d5e', cream: 'e3dcc6', creamD: 'cfc6ad', frame: 'f0ebdc', glass: '2a3034', bronze: '5b4a30', roof: '3d3532' };
  const PUI = 4.6, F1 = [6.1, 9.3], F2 = [10.0, 11.2], CB = 11.5, CT = 12.6;
  const AX = [1.85, 4.5, 7.15].map(s), WW = 1.65;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rail: 7.9, transom: 8.75, top: { cols: 2 }, frame: 0.09 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.09 });
    k.mat('pleister').block(x - WW / 2 - 0.06, F1[0] - 0.12, 0, x + WW / 2 + 0.06, F1[0], WALL + 0.06, C.creamD);
    k.block(x - WW / 2 - 0.06, F2[0] - 0.1, 0, x + WW / 2 + 0.06, F2[0], WALL + 0.05, C.creamD);
  }
  // kroonlijst met oren (crème hoekblokken die boven de lijst uitsteken)
  k.mat('pleister');
  k.block(L, CB - 0.15, 0, R, CB, WALL + 0.05, C.cream);
  k.ledge(L, R, CB, prof([[0.08, 0.12], [0.2, 0.18], [0.45, 0.3]]), C.cream, { ends: false });
  k.block(L, CB + 0.6, -0.3, R, CT, WALL - 0.02, C.wall); // fries boven de lijst tot de goot
  for (const [a, b] of [[L, L + 0.55], [R - 0.55, R]]) {
    k.block(a, 10.6, 0, b, CT + 0.25, WALL + 0.12, C.cream);
    k.block(a - 0.04, CT + 0.25, -0.05, b + 0.04, CT + 0.4, WALL + 0.2, C.cream);
  }
  roofBack(L + 0.55, R - 0.55, CT, 14.2, 3.0, C.roof, { uit: 0.1 });
  // dakkapel (op de foto achter de kroonlijst, iets rechts van het midden)
  k.mat('dak').block(s(4.6), CT, -1.4, s(6.0), 13.7, -0.8, '4a3f3a');
  // winkelpui: glas met brons kozijn, smalle bronzen band erboven
  k.mat('schrijnwerk').block(L, PUI - 0.25, 0, R, PUI, WALL + 0.12, C.bronze);
  shopGlass(L + 0.05, R - 0.05, PUI - 0.25, C.bronze, { cols: 4, z: WALL + 0.06 });
}

// ── Strook in het BAG-gat 67|69 (~1,8 m, geen BAG-pand): lage uitbouw van dezelfde winkel. Glazen pui, witte band,
//    daarboven donkere leien tot ~9 m met een lessenaarsdak. Commons 2016 en 2018 (links van 67): gezien, maten geschat. ──
const gS = gapGevel([103.3, 376.0], [102.4, 374.4], g67);
{
  k.node('h67-strook');
  const W = gS.breedte, L = -W / 2, R = W / 2;
  k.mat('dak').block(L, 4.9, 0, R, 9.0, WALL, '30333a');
  k.mat('dak').add([[L, 9.0, WALL + 0.1], [R, 9.0, WALL + 0.1], [R, 9.6, -1.5], [L, 9.6, -1.5]], [[0, 1, 2, 3]], '2b2e33');
  k.mat('pleister').block(L, 4.3, 0, R, 4.9, WALL + 0.08, 'eeeeea');
  k.mat('schrijnwerk').block(L, 0, 0, L + 0.08, 4.3, WALL + 0.06, '5b4a30');
  shopGlass(L + 0.08, R, 4.3, 'd8d8d4', { cols: 1 });
}

// ── Herestraat 65 (BAG 0014100010941747): licht grijsbeige baksteen, twee assen met donkere kozijnen, drie lagen,
//    donkere afdeklijst. Pui: witte natuurstenen omlijsting met een donkerblauwe luifelkast boven een grote glazen
//    pui. Bovengevel alleen aan de rand van de Commons-foto van 67 (2016); pui Commons 2018 (Donald Trung). Assen en
//    hoogtes geschat; 3D BAG 10,4 m. ──
const g65 = gevel('0014100010941747', [99.1, 366.3], [97.1, 361.6]);
{
  k.node('h65-voor');
  const W = g65.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'b9b2a4', frame: '33363b', glass: '2a3034', cap: '3a3d44', stone: 'e4e2dc', blue: '2b3d5a' };
  const PUI = 4.6, FL = [[5.3, 7.4], [8.3, 10.2]], AX = [1.35, 3.75].map(s), WW = 1.25; // op de foto van 67 hoger dan de 3D BAG (10,4)
  const holes = AX.flatMap((x) => FL.map(([y0, y1]) => rect(x - WW / 2, y0, x + WW / 2, y1)));
  k.mat('baksteen').slab(rect(L, PUI, R, 10.9), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [y0, y1] of FL) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 1, transom: y1 - 0.45, frame: 0.07 });
    k.mat('natuursteen').block(x - WW / 2 - 0.04, y0 - 0.08, 0, x + WW / 2 + 0.04, y0, WALL + 0.05, '9c968b');
  }
  k.mat('natuursteen').block(L, 10.9, -0.1, R, 11.3, WALL + 0.06, C.cap);
  // pui: witte stenen omlijsting, blauwe luifelkast, glas
  k.mat('natuursteen');
  k.block(L, 0, 0, s(0.45), PUI, WALL + 0.1, C.stone);
  k.block(R - 0.3, 0, 0, R, PUI, WALL + 0.1, C.stone);
  k.block(L, 3.85, 0, R, PUI, WALL + 0.1, C.stone);
  k.mat('schrijnwerk').block(s(0.6), 3.95, WALL + 0.1, R - 0.2, 4.55, WALL + 0.75, C.blue);
  shopGlass(s(0.45), R - 0.3, 3.85, 'a9aaa8', { cols: 3, door: s(2.0) });
}

// ── Herestraat 77, 77a–i (BAG 0014100010937336, 1968): donkerblauwe puiband boven een glazen winkelpui met witte
//    penanten; bovengevel van witte paneelbanden met drie doorlopende raamstroken. Mapillary 2018 (pui gezien, de
//    bovenbouw grotendeels achter de bomen) en Commons 2023 (rand van de foto van 79/81): grotendeels geschat. ──
const g77 = gevel('0014100010937336', [114.8, 416.3], [111.8, 409.7]);
{
  k.node('h77-voor');
  const W = g77.breedte, L = -W / 2, R = W / 2;
  const C = { panel: 'e6e6e1', panelD: 'cfcfca', frame: '3a3d42', glass: '263038', navy: '1f2a44', post: 'ecebe6' };
  const BANDS = [[4.8, 6.4], [7.7, 9.3], [10.6, 12.2]], TOP = 14.4;
  k.mat('steenplaat').slab(rect(L, 4.2, R, TOP - 0.3), 0, WALL, C.panel, { holes: BANDS.map(([y0, y1]) => rect(L + 0.25, y0, R - 0.25, y1)) });
  for (const [y0, y1] of BANDS) {
    k.pane(0, y0, y1, W - 0.5, { colour: C.frame, glass: C.glass, cols: 6, frame: 0.06 });
    k.mat('steenplaat').block(L, y0 - 0.1, 0, R, y0, WALL + 0.06, C.panelD);
  }
  k.mat('ijzer').block(L, TOP - 0.3, -0.1, R, TOP, WALL + 0.04, '9a9c9e');
  // pui: blauwe band, witte penanten, glas
  k.mat('schrijnwerk').block(L, 3.2, 0, R, 4.2, WALL + 0.25, C.navy);
  k.mat('natuursteen');
  for (const [a, b] of [[L, L + 0.35], [R - 0.35, R]]) k.block(a, 0, 0, b, 3.2, WALL + 0.12, C.post);
  shopGlass(L + 0.35, R - 0.35, 3.2, '2c2f34', { cols: 3, door: -0.8 });
}

// ════════════════════════════ oostwand ════════════════════════════

// ── Herestraat 70 (BAG 0014100010906610): donkerrode baksteen, twee assen met witte kozijnen in witte
//    omlijstingen met boogkappen, witte kroonlijst, rood pannendak met een dakkapel van drie vensters; wit
//    gepleisterde benedengevel (2018 rolluik, 2023 met groot bord en huisnummer "70"). Mapillary 2018 (schuin over
//    de straat) en Commons 2023 (pui frontaal): indeling gezien, maten geschat; 3D BAG 13,9 m. ──
const g70 = gevel('0014100010906610', [132.2, 396.9], [134.3, 401.7]);
{
  k.node('h70-voor');
  const W = g70.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '553532', white: 'eeedea', whiteD: 'dcdad3', frame: 'f2f1ec', glass: '2a3034', roof: 'a5533a', shut: 'c9cacb' };
  const PUI = 4.4, FL = [[5.0, 7.6], [8.4, 10.5]], CB = 11.1, AX = [1.45, 3.8].map(s), WW = 1.25;
  const holes = AX.flatMap((x) => FL.map(([y0, y1]) => rect(x - WW / 2, y0, x + WW / 2, y1)));
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [y0, y1] of FL) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.55, top: { cols: 2 }, frame: 0.08 });
    k.mat('pleister');
    for (const [a, b] of [[x - WW / 2 - 0.18, x - WW / 2], [x + WW / 2, x + WW / 2 + 0.18]]) k.block(a, y0 - 0.05, WALL - 0.01, b, y1 + 0.1, WALL + 0.06, C.white);
    k.arch(x, y1 + 0.1, WW + 0.36, 0.22, 0.2, WALL - 0.01, WALL + 0.08, C.white);
    k.block(x - WW / 2 - 0.22, y0 - 0.16, 0, x + WW / 2 + 0.22, y0 - 0.02, WALL + 0.1, C.white);
  }
  // kroonlijst
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.35, WALL + 0.06, C.white);
  k.ledge(L, R, CB + 0.35, prof([[0.1, 0.1], [0.3, 0.15]]), C.white, { ends: false });
  roofBack(L, R, CB + 0.6, 13.9, 3.2, C.roof, { uit: 0.25 });
  // dakkapel met drie vensters
  {
    const z0 = -0.9;
    k.mat('pleister').slab(rect(s(1.2), CB + 0.6, s(W - 1.2), 13.2), z0, z0 + 0.12, C.white, { holes: [0, 1, 2].map((i) => rect(s(1.4) + i * 0.85, 12.1, s(1.4) + i * 0.85 + 0.65, 13.0)) });
    for (let i = 0; i < 3; i++) k.pane(s(1.4) + i * 0.85 + 0.325, 12.1, 13.0, 0.65, { z: z0 + 0.03, colour: C.frame, glass: C.glass, frame: 0.06 });
    k.mat('dak').block(s(1.1), 13.2, z0 - 1.4, s(W - 1.1), 13.35, z0 + 0.2, '3b3a3a');
  }
  // witte benedengevel met rolluik
  k.mat('pleister');
  k.block(L, 0, 0, R, PUI, WALL, C.white);
  k.block(L, 3.2, WALL, R, PUI, WALL + 0.08, C.whiteD);
  k.mat('ijzer').block(s(0.7), 0.02, WALL + 0.01, s(W - 0.55), 3.0, WALL + 0.04, C.shut);
  for (let y = 0.25; y < 3.0; y += 0.25) k.block(s(0.7), y, WALL + 0.04, s(W - 0.55), y + 0.03, WALL + 0.05, 'b4b5b6');
}

// ── Herestraat 72 (BAG 0014100010934680): één BAG-pand met drie gevels achter één donkere winkelpui (huisnummer 72;
//    OSM-winkel). Van noord naar zuid: A blauwwit neorenaissance (drie smalle vensters per laag, opgetrokken top met
//    gebogen kap), B smal geel art nouveau met erker op de tweede verdieping en een opengewerkte top, C wit met drie
//    assen segmentboogvensters, kroonlijst en mansarde met dakkapellen. Mapillary 2018 (schuin over de straat, de
//    eerste verdieping achter de bomen) en Commons 2023 (donkere pui aan de rand): indeling gezien, maten en de eerste
//    verdieping geschat; 3D BAG 16,0 m. ──
const g72 = gevel('0014100010934680', [134.3, 401.7], [140.6, 415.4]);
{
  k.node('h72-voor');
  const W = g72.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const PUI = 4.5, F1 = [5.2, 7.7], F2 = [8.4, 10.9], F3 = [12.0, 13.8];
  const A = [0, 5.0], B = [5.0, 8.3], Cc = [8.3, W];
  const frame = 'f4f4f1', glass = '2a3034';
  // donkere winkelpui over de hele breedte
  k.mat('schrijnwerk').block(L, PUI - 0.6, 0, R, PUI, WALL + 0.15, '262a31');
  for (const v of [0.15, 5.0, 8.3, W - 0.15]) k.block(s(v) - 0.18, 0, 0, s(v) + 0.18, PUI, WALL + 0.12, '2b2f36');
  shopGlass(s(0.33), s(4.82), PUI - 0.6, '23262c', { cols: 3 });
  shopGlass(s(5.18), s(8.12), PUI - 0.6, '23262c', { cols: 2, door: s(6.6) });
  shopGlass(s(8.48), s(W - 0.33), PUI - 0.6, '23262c', { cols: 4 });

  // A: blauwwit, drie smalle vensters per laag tussen pilasters, opgetrokken top met gebogen kap links
  {
    const col = 'dfe5ea', trim = 'f1f3f4', x0 = s(A[0]), x1 = s(A[1]);
    const AX = [1.3, 2.5, 3.7].map(s), WW = 0.85;
    const rows = [F1, F2, F3];
    k.mat('pleister').slab(rect(x0, PUI, x1, 14.6), 0, WALL, col, { holes: AX.flatMap((x) => rows.map(([y0, y1]) => rect(x - WW / 2, y0, x + WW / 2, y1))) });
    for (const x of AX) for (const [y0, y1] of rows) {
      k.pane(x, y0, y1, WW, { colour: frame, glass, cols: 1, transom: y1 - 0.5, frame: 0.07 });
      k.mat('pleister').block(x - WW / 2 - 0.06, y0 - 0.12, 0, x + WW / 2 + 0.06, y0, WALL + 0.06, trim);
    }
    for (const v of [0.2, 1.9, 3.1, 4.8]) k.mat('pleister').block(s(v) - 0.12, PUI, 0, s(v) + 0.12, 14.6, WALL + 0.07, trim);
    for (const y of [F1[1] + 0.3, F2[1] + 0.3]) k.block(x0, y, 0, x1, y + 0.2, WALL + 0.08, trim);
    k.ledge(x0, x1, 14.6, prof([[0.1, 0.12], [0.3, 0.18]]), trim, { ends: false });
    // opgetrokken top (dakhuis met gebogen kap) boven de linker twee assen
    const gx0 = s(0.35), gx1 = s(3.1);
    k.mat('pleister').slab([[gx0, 14.9], [gx1, 14.9], [gx1, 15.9], ...k.roundTop((gx0 + gx1) / 2, 15.9, gx1 - gx0, { rise: 0.8 }).reverse().slice(1, -1), [gx0, 15.9]], -0.2, WALL - 0.05, col);
    k.mat('pleister').block(gx0 - 0.1, 15.8, -0.25, gx1 + 0.1, 15.95, WALL + 0.02, trim);
    k.pane((gx0 + gx1) / 2, 15.0, 15.8, 1.1, { z: WALL - 0.03, colour: frame, glass, cols: 2, frame: 0.06 });
    roofBack(x0, x1, 14.9, 16.2, 3.5, '45474b', { uit: 0.2 });
  }
  // B: smal geel, erker op de tweede verdieping, smal boogvenster erboven, opengewerkte top met pinakels
  {
    const col = 'e6dc8e', trim = 'f0ebc0', x0 = s(B[0]), x1 = s(B[1]), xm = (x0 + x1) / 2, WW = 1.4;
    const F3 = [12.1, 13.9]; // boogvenster boven de hogere erker
    k.mat('pleister').slab(rect(x0, PUI, x1, 14.8), 0, WALL, col, { holes: [rect(xm - WW / 2, F1[0], xm + WW / 2, F1[1]), [[xm - 0.55, F3[0]], [xm + 0.55, F3[0]], ...k.roundTop(xm, F3[1] - 0.3, 1.1, { rise: 0.3 }).reverse().slice(1, -1)]] });
    k.pane(xm, F1[0], F1[1], WW, { colour: frame, glass, cols: 2, transom: F1[1] - 0.5, frame: 0.07 });
    k.pane(xm, F3[0], F3[1] - 0.3, 1.1, { colour: frame, glass, cols: 2, arched: 0.3, frame: 0.07 });
    bak(xm - 1.1, xm + 1.1, F2[0] - 0.2, F2[1] + 0.5, 0.55, col, frame, glass, { cols: 3, w0: 0.5, w1: 0.3 });
    k.mat('dak').add([[xm - 1.15, F2[1] + 0.65, WALL + 0.68], [xm + 1.15, F2[1] + 0.65, WALL + 0.68], [xm + 1.0, F2[1] + 1.0, WALL], [xm - 1.0, F2[1] + 1.0, WALL]], [[0, 1, 2, 3]], '5b5e62');
    for (const v of [x0 + 0.22, x1 - 0.22]) k.mat('pleister').block(v - 0.2, PUI, 0, v + 0.2, 15.6, WALL + 0.12, trim);
    // top: getrapt met verticale sleuven en een pinakel
    k.mat('pleister').slab([[x0 + 0.4, 14.8], [x1 - 0.4, 14.8], [x1 - 0.4, 15.4], [xm + 0.6, 15.4], [xm + 0.6, 16.3], [xm + 0.25, 16.8], [xm - 0.25, 16.8], [xm - 0.6, 16.3], [xm - 0.6, 15.4], [x0 + 0.4, 15.4]], 0, WALL, col,
      { holes: [-0.3, -0.1, 0.1, 0.3].map((d) => rect(xm + d - 0.05, 15.45, xm + d + 0.05, 16.2)) });
    k.block(xm - 0.08, 16.8, 0.02, xm + 0.08, 17.2, WALL - 0.02, trim);
    k.block(x0, 14.6, 0, x1, 14.8, WALL + 0.1, trim);
  }
  // C: wit, drie assen, segmentbogen op de eerste en tweede verdieping, rechte vensters op de derde, kroonlijst en mansarde
  {
    const col = 'e3e7ea', trim = 'f4f5f6', x0 = s(Cc[0]), x1 = s(Cc[1]);
    const AX = [1.3, 3.4, 5.5].map((v) => x0 + v * ((x1 - x0) / 6.78)), WW = 1.15, RISE = 0.22;
    const seg = (x, y0, y1) => [[x - WW / 2, y0], [x + WW / 2, y0], ...k.roundTop(x, y1 - RISE, WW, { rise: RISE }).reverse().slice(1, -1)];
    const holes = AX.flatMap((x) => [seg(x, F1[0], F1[1]), seg(x, F2[0], F2[1]), rect(x - WW / 2, F3[0], x + WW / 2, F3[1])]);
    k.mat('pleister').slab(rect(x0, PUI, x1, 14.4), 0, WALL, col, { holes });
    for (const x of AX) {
      for (const [y0, y1] of [F1, F2]) {
        k.pane(x, y0, y1 - RISE, WW, { colour: frame, glass, cols: 2, transom: y1 - RISE - 0.5, frame: 0.07, arched: RISE });
        k.mat('pleister').arch(x, y1 - RISE, WW + 0.04, RISE + 0.02, 0.16, WALL - 0.01, WALL + 0.06, trim);
        k.block(x - WW / 2 - 0.08, y0 - 0.12, 0, x + WW / 2 + 0.08, y0, WALL + 0.08, trim);
      }
      k.pane(x, F3[0], F3[1], WW, { colour: frame, glass, cols: 2, frame: 0.07 });
    }
    k.mat('pleister');
    for (const y of [F1[1] + 0.25, F2[1] + 0.25]) k.block(x0, y, 0, x1, y + 0.18, WALL + 0.07, trim);
    k.block(x0, 14.0, 0, x1, 14.4, WALL + 0.05, trim);
    k.ledge(x0, x1, 14.4, prof([[0.1, 0.1], [0.25, 0.15], [0.42, 0.2]]), trim, { ends: false });
    // mansarde met drie dakkapellen
    k.mat('dak').add([[x0, 14.85, WALL + 0.3], [x1, 14.85, WALL + 0.3], [x1, 16.2, -1.0], [x0, 16.2, -1.0]], [[0, 1, 2, 3]], '4a4d52');
    for (const x of AX) {
      const z0 = -0.75;
      k.mat('pleister').slab(rect(x - 0.5, 14.9, x + 0.5, 15.9), z0, z0 + 0.12, trim, { holes: [rect(x - 0.32, 15.05, x + 0.32, 15.7)] });
      k.pane(x, 15.05, 15.7, 0.64, { z: z0 + 0.03, colour: frame, glass, cols: 2, frame: 0.05 });
      k.mat('dak').block(x - 0.55, 15.9, z0 - 1.0, x + 0.55, 16.02, z0 + 0.18, '3e4146');
    }
    roofBack(x0, x1, 16.2, 16.4, 4.0, '45474b', { uit: -1.1 });
  }
}

save('herestraat-4', k, [
  { knoop: 'h65-voor', bag: '0014100010941747', gevel: g65 },
  { knoop: 'h67-voor', bag: '0014100010903931', gevel: g67 },
  { knoop: 'h67-strook', bag: '0014100010903931', gevel: gS },
  { knoop: 'h77-voor', bag: '0014100010937336', gevel: g77 },
  { knoop: 'h70-voor', bag: '0014100010906610', gevel: g70 },
  { knoop: 'h72-voor', bag: '0014100010934680', gevel: g72 },
], { bron: 'docs/panden/herestraat-4.md', append: true });
for (const [n, g] of Object.entries({ g65, g67, gS, g77, g70, g72 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
