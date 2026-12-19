// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Martinikerkhof, plak 1: oostwand tegenover het Martinikerkhof-grasveld, van noord naar zuid:
// 21 (wit gepleisterd, twee grote vensters, dakkapel), 19 (wit gepleisterd met stucversieringen boven de vensters),
// 18 (witte begane grond, bakstenen verdieping met groene zonneschermen, glazen zolderopbouw), 17 (bruine baksteen met
// crèmekleurig houtwerk en groene zonneschermen, dakkapel) en 15/15a/15b (rode baksteen met drie assen en twee witte
// dakkapellen, daarnaast een hoger deel met natuurstenen omlijstingen). Martinikerkhof 10 ('t Feithhuis) en
// Sint Jansstraat 1 zijn niet gebakken: geen bruikbare frontale foto. Zie docs/panden/martinikerkhof-1.md.
// Bakken: node scripts/bake/martinikerkhof-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (oostwand: noordhoek).
// Maten: BAG-breedte, hoogtes geschat uit de verhouding venster/gevel op Mapillary 2018-09-04 (zie de doc).
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Hoogte van het dakvlak op diepte z (zelfde vlak als roofBack). */
const roofY = (z, y0, y1, diep, uit = 0.3) => y0 + ((y1 - y0) * (WALL + uit - z)) / (WALL + uit + diep);

/** Omlijsting (vier blokken) rond een raamopening; mat = materiaal, b = breedte, z = uitsteek. */
const surround = (x, y0, y1, w, col, { b = 0.12, z = 0.04, sill = 0.1, mat = 'pleister', top = b } = {}) => {
  k.mat(mat);
  k.block(x - w / 2 - b, y0 - sill, 0, x - w / 2, y1 + top, WALL + z, col);
  k.block(x + w / 2, y0 - sill, 0, x + w / 2 + b, y1 + top, WALL + z, col);
  k.block(x - w / 2, y1, 0, x + w / 2, y1 + top, WALL + z, col);
  k.block(x - w / 2 - b - 0.03, y0 - sill, 0, x + w / 2 + b + 0.03, y0, WALL + z + 0.05, col);
};
/** Schuifraam met kozijn in het gat (x, y0..y1, w). */
const win = (x, y0, y1, w, { frame = 'f3f2ee', glass = '8c8e8d', cols = 2, rows = 3, f = 0.07, rail = null, z = WALL - 0.05 } = {}) =>
  k.pane(x, y0, y1, w, { z, colour: frame, glass, cols, rows, frame: f, ...(rail != null ? { rail } : {}) });
/** Dakkapel met plat voorvlak en klein dak: midden x, breedte w, voorvlak op diepte zF, hoogte h boven het dakvlak. */
const dormer = (x, w, zF, rf, { h = 1.5, col = 'f1f1ee', glass = '4b5258', roof = '3d3a3a', cols = 2, rows = 2, trim = 'f3f3ef' } = {}) => {
  const [y0, y1, diep] = rf;
  const base = roofY(zF, y0, y1, diep) - 0.15, top = base + h;
  k.mat('pleister');
  k.block(x - w / 2, base, zF - 0.1, x + w / 2, top, zF + 0.05, col);
  for (const sx of [-1, 1]) k.block(sx > 0 ? x + w / 2 - 0.07 : x - w / 2, base, zF - 1.5, sx > 0 ? x + w / 2 : x - w / 2 + 0.07, top, zF + 0.05, col);
  k.pane(x, base + 0.3, top - 0.28, w - 0.4, { z: zF + 0.02, colour: trim, glass, cols, rows, frame: 0.06 });
  k.mat('schrijnwerk').block(x - w / 2 - 0.08, top, zF - 1.5, x + w / 2 + 0.08, top + 0.1, zF + 0.2, trim);
  k.mat('dak').add([[x - w / 2 - 0.08, top + 0.1, zF + 0.2], [x + w / 2 + 0.08, top + 0.1, zF + 0.2], [x + w / 2 + 0.08, top + 0.45, zF - 1.5], [x - w / 2 - 0.08, top + 0.45, zF - 1.5]], [[0, 1, 2, 3]], roof);
};
/** Zonnescherm met volant (groen) boven een raam: breedte w, bovenkant y. */
const awning = (x, y, w, col, side = 'e6d9b0') => {
  k.mat('schrijnwerk');
  k.block(x - w / 2 - 0.05, y - 0.3, WALL, x + w / 2 + 0.05, y, WALL + 0.34, col);
  k.block(x - w / 2 - 0.12, y - 1.1, WALL + 0.02, x - w / 2 - 0.05, y - 0.3, WALL + 0.12, side);
  k.block(x + w / 2 + 0.05, y - 1.1, WALL + 0.02, x + w / 2 + 0.12, y - 0.3, WALL + 0.12, side);
};
/** Plint (natuursteen) over de volle breedte. */
const plint = (L, R, h, col) => k.mat('natuursteen').block(L, 0, 0, R, h, WALL + 0.04, col);

// ── Martinikerkhof 21 (BAG 0014100010923208, 1664): wit gepleisterd, twee verdiepingen met twee grote schuiframen
//    (donkerblauwe/zwarte kozijnen, witte omlijsting, vitrage), witte kroonlijst, donkere leien met één dakkapel,
//    witte regenpijp aan de zuidkant. Gezien: Mapillary 3566959400072825/277689334056829/295251525656712 (2018-09-04). ──
const g21 = gevel('0014100010923208', [194.4, -137.8], [197.4, -133.6]);
{
  k.node('mk21-voor');
  const W = g21.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'f1f1ee', trim: 'f7f7f4', frame: '2b3047', plint: 'a9a9a4', roof: '3b3736', glass: '9c9a92' };
  const AX = [1.35, 3.8].map(s), WW = 1.15, F0 = [0.85, 2.75], F1 = [3.8, 5.5], G = 6.45;
  k.mat('pleister').slab(rect(L, 0.4, R, G), 0, WALL, C.wall, { holes: AX.flatMap((x) => [rect(x - WW / 2, F0[0], x + WW / 2, F0[1]), rect(x - WW / 2, F1[0], x + WW / 2, F1[1])]) });
  for (const x of AX) for (const [y0, y1] of [F0, F1]) {
    win(x, y0, y1, WW, { frame: C.frame, glass: C.glass, cols: 2, rows: 3, f: 0.06 });
    surround(x, y0, y1, WW, C.trim, { b: 0.14, z: 0.04 });
  }
  plint(L, R, 0.4, C.plint);
  k.mat('pleister');
  k.block(L, G - 0.32, 0, R, G, WALL + 0.06, C.trim);
  k.ledge(L - 0.04, R, G, prof([[0.1, 0.1], [0.2, 0.2], [0.34, 0.36]]), C.trim);
  const rf = [G + 0.36, 9.4, 4.8];
  roofBack(L - 0.04, R, rf[0], rf[1], rf[2], C.roof, { uit: 0.34 });
  dormer(s(2.3), 1.25, -0.1, rf, { h: 1.55, glass: '5a6068' });
  k.mat('schrijnwerk').block(R - 0.17, 0.4, WALL, R - 0.05, G, WALL + 0.12, 'f4f4f1'); // regenpijp
}

// ── Martinikerkhof 19 (BAG 0014100010941676, 1550): wit gepleisterd, drie assen, begane grond twee schuiframen met
//    gouden vitrage en een grijze deur rechts, verdieping drie ramen met lamellen (grijs-wit); boven elk raam een
//    stucversiering (cartouche), witte kroonlijst, leien dak. Gezien: Mapillary 816952622556347 (2018-09-04, frontaal
//    genoeg), 472812357136967; hoogtes geschat. ──
const g19 = gevel('0014100010941676', [201.3, -128.1], [204.5, -123]);
{
  k.node('mk19-voor');
  const W = g19.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'eeeeea', trim: 'f6f6f3', frame: 'f2f2ee', plint: 'b4b4af', roof: '3e3a3b', door: '656a70' };
  const AX = [1.05, 3.0, 4.95].map(s), WW = 1.05, F0 = [0.8, 2.65], F1 = [3.75, 5.45], G = 6.35;
  const holes = AX.flatMap((x, i) => [i < 2 ? rect(x - WW / 2, F0[0], x + WW / 2, F0[1]) : rect(x - 0.5, 0.05, x + 0.5, 2.55), rect(x - WW / 2, F1[0], x + WW / 2, F1[1])]);
  k.mat('pleister').slab(rect(L, 0.3, R, G), 0, WALL, C.wall, { holes });
  AX.forEach((x, i) => {
    if (i < 2) { win(x, F0[0], F0[1], WW, { frame: C.frame, glass: 'a98f55', cols: 2, rows: 3 }); surround(x, F0[0], F0[1], WW, C.trim, { b: 0.13 }); }
    win(x, F1[0], F1[1], WW, { frame: C.frame, glass: 'c3c8cc', cols: 2, rows: 2 });
    surround(x, F1[0], F1[1], WW, C.trim, { b: 0.13 });
    k.mat('pleister').block(x - 0.2, F1[1] + 0.2, 0, x + 0.2, F1[1] + 0.42, WALL + 0.07, C.trim); // cartouche
    k.block(x - 0.07, F1[1] + 0.42, 0, x + 0.07, F1[1] + 0.55, WALL + 0.07, C.trim);
  });
  { const x = AX[2]; surround(x, 0.05, 2.55, 1.0, C.trim, { b: 0.14, sill: 0 });
    k.pane(x, 0.05, 2.55, 1.0, { z: WALL - 0.04, colour: C.door, glass: '23272b', frame: 0.07, panel: 1.6, panelColour: C.door, cols: 1, rows: 2 });
    k.mat('pleister').block(x - 0.2, 2.75, 0, x + 0.2, 2.95, WALL + 0.07, C.trim); }
  plint(L, R, 0.3, C.plint);
  k.mat('pleister');
  k.block(L, G - 0.3, 0, R, G, WALL + 0.06, C.trim);
  k.ledge(L - 0.04, R + 0.04, G, prof([[0.1, 0.1], [0.2, 0.2], [0.34, 0.36]]), C.trim);
  roofBack(L - 0.04, R + 0.04, G + 0.36, 9.2, 4.6, C.roof, { uit: 0.34 });
}

// ── Martinikerkhof 18 (BAG 0014100010913469, 1870): witte begane grond (links een raam met groen zonnescherm, rechts
//    twee zwarte deuren naast elkaar), bakstenen verdieping met drie ramen in witte omlijsting en groene zonneschermen met
//    crèmekleurige flappen, witte kroonlijst met consoles, glazen zolderopbouw. Gezien: 270460654820988, 224210419066248,
//    472812357136967 (2018-09-04). Hoogtes geschat. ──
const g18 = gevel('0014100010913469', [204.5, -123], [207.4, -118.4]);
{
  k.node('mk18-voor');
  const W = g18.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '824b3c', wall: 'efefeb', trim: 'f4f4f0', frame: '2a3037', green: '1f6e63', cream: 'e4d8b0', door: '1f2224', plint: '8e8e89' };
  const AX = [0.95, 2.7, 4.45].map(s), WW = 1.12, F1 = [3.95, 5.7], G = 6.7;
  // begane grond (wit): raam rechts (2,9–5,1), twee deuren links (0,3–2,55)
  const GW = [s(3.0), s(5.05)], GWY = [0.8, 2.75];
  k.mat('pleister').slab(rect(L, 0.3, R, 3.45), 0, WALL, C.wall, { holes: [rect(GW[0], GWY[0], GW[1], GWY[1]), rect(s(0.3), 0.05, s(1.45), 2.55), rect(s(1.55), 0.05, s(2.7), 2.55)] });
  win((GW[0] + GW[1]) / 2, GWY[0], GWY[1], GW[1] - GW[0], { frame: C.trim, glass: 'a69a74', cols: 3, rows: 2 });
  surround((GW[0] + GW[1]) / 2, GWY[0], GWY[1], GW[1] - GW[0], C.trim, { b: 0.1 });
  for (const [a, b] of [[0.3, 1.45], [1.55, 2.7]]) k.pane(s((a + b) / 2), 0.05, 2.55, b - a, { z: WALL - 0.04, colour: C.door, glass: '2a2d30', frame: 0.07, panel: 1.5, panelColour: C.door });
  plint(L, R, 0.3, C.plint);
  k.mat('pleister').block(L, 3.45, 0, R, 3.7, WALL + 0.07, C.trim); // waterlijst
  // verdieping: baksteen met drie ramen
  k.mat('baksteen').slab(rect(L, 3.7, R, G), 0, WALL, C.brick, { holes: AX.map((x) => rect(x - WW / 2, F1[0], x + WW / 2, F1[1])) });
  for (const x of AX) {
    win(x, F1[0], F1[1], WW, { frame: C.trim, glass: C.frame, cols: 2, rows: 3, f: 0.07 });
    surround(x, F1[0], F1[1], WW, C.trim, { b: 0.1 });
    awning(x, F1[1] + 0.12, WW, C.green, C.cream);
  }
  awning((GW[0] + GW[1]) / 2, GWY[1] + 0.2, GW[1] - GW[0] - 0.1, C.green, C.cream);
  // kroonlijst met consoles
  k.mat('pleister');
  k.block(L, G - 0.3, 0, R, G, WALL + 0.07, C.trim);
  for (const x of AX) k.block(x - 0.1, G - 0.55, 0, x + 0.1, G - 0.3, WALL + 0.12, C.trim);
  k.ledge(L - 0.05, R + 0.05, G, prof([[0.12, 0.1], [0.24, 0.2], [0.4, 0.4]]), C.trim);
  // glazen zolderopbouw (wit kader, grote ruiten) en leien dak erachter
  const rf = [G + 0.4, 10.6, 5.0];
  roofBack(L - 0.05, R + 0.05, rf[0], rf[1], rf[2], '3e3a3b', { uit: 0.4 });
  k.mat('pleister').block(L + 0.25, G + 0.4, 0, R - 0.25, G + 0.62, WALL + 0.1, C.trim);
  k.pane((L + R) / 2, G + 0.62, G + 2.0, W - 0.7, { z: WALL + 0.02, colour: C.trim, glass: '626a72', cols: 4, rows: 2, frame: 0.09 });
  k.mat('pleister').block(L + 0.25, G + 2.0, -0.1, R - 0.25, G + 2.25, WALL + 0.12, C.trim);
  k.mat('pleister').block(L + 0.25, G + 0.4, -1.2, L + 0.35, G + 2.0, WALL + 0.1, C.trim);
  k.block(R - 0.35, G + 0.4, -1.2, R - 0.25, G + 2.0, WALL + 0.1, C.trim);
}

// ── Martinikerkhof 17 (BAG 0014100010955922, 1870): bruine baksteen met crèmekleurig houtwerk (omlijstingen, kroonlijst met
//    consoles), drie assen; begane grond: dubbele zwarte deur links, twee ramen; verdieping drie ramen; groene zonneschermen;
//    brede dakkapel met groene afdekking. Gezien: 224210419066248, 4069542809832098, 312326966938159 (2018-09-04). ──
const g17 = gevel('0014100010955922', [207.4, -118.4], [210.5, -113.7]);
{
  k.node('mk17-voor');
  const W = g17.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7b4a3a', cream: 'dccb90', frame: '2a3037', green: '2a7a6c', door: '1f2224', flap: 'e7dbb4' };
  const AX = [1.0, 2.85, 4.7].map(s), WW = 1.05, F0 = [0.85, 2.75], F1 = [3.95, 5.8], G = 6.8;
  const doorX = [s(0.35), s(1.62)];
  k.mat('baksteen').slab(rect(L, 0.3, R, G), 0, WALL, C.brick, { holes: [
    rect(doorX[0], 0.05, doorX[1], 2.55), ...[AX[1], AX[2]].map((x) => rect(x - WW / 2, F0[0], x + WW / 2, F0[1])), ...AX.map((x) => rect(x - WW / 2, F1[0], x + WW / 2, F1[1])),
  ] });
  for (const [y0, y1, list] of [[F0[0], F0[1], [AX[1], AX[2]]], [F1[0], F1[1], AX]]) for (const x of list) {
    win(x, y0, y1, WW, { frame: C.cream, glass: '4a4e52', cols: 2, rows: 3, f: 0.07 });
    surround(x, y0, y1, WW, C.cream, { b: 0.09, mat: 'schrijnwerk', z: 0.05 });
  }
  k.pane((doorX[0] + doorX[1]) / 2, 0.05, 2.55, doorX[1] - doorX[0], { z: WALL - 0.04, colour: C.door, glass: '2a2d30', frame: 0.07, panel: 1.5, panelColour: C.door, cols: 2 });
  surround((doorX[0] + doorX[1]) / 2, 0.05, 2.55, doorX[1] - doorX[0], C.cream, { b: 0.09, mat: 'schrijnwerk', sill: 0 });
  plint(L, R, 0.3, '7d7c77');
  for (const x of AX) awning(x, F1[1] + 0.2, WW, C.green, C.flap);
  for (const x of [AX[1], AX[2]]) awning(x, F0[1] + 0.2, WW, C.green, C.flap);
  k.mat('schrijnwerk');
  k.block(L, G - 0.4, 0, R, G, WALL + 0.08, C.cream);
  for (const x of AX) k.block(x - 0.1, G - 0.7, 0, x + 0.1, G - 0.4, WALL + 0.12, C.cream);
  k.ledge(L - 0.05, R + 0.05, G, prof([[0.1, 0.1], [0.22, 0.2], [0.4, 0.4]]), C.cream);
  const rf = [G + 0.4, 10.4, 5.0];
  roofBack(L - 0.05, R + 0.05, rf[0], rf[1], rf[2], '3e3a3b', { uit: 0.4 });
  dormer((L + R) / 2, W - 1.3, 0.0, rf, { h: 1.5, col: C.cream, glass: '4a4e52', cols: 3, rows: 2, trim: C.cream });
  k.mat('schrijnwerk').block(L + 0.65 - 0.08, G + 1.9, 0.0, R - 0.65 + 0.08, G + 2.1, 0.2, C.green);
}

// ── Martinikerkhof 15, 15a, 15b (BAG 0014100010920508, 1915; breedte 14,47 m): twee delen. Noordelijk deel A (s 0–5,7):
//    rode baksteen met licht verband, drie assen met witte schuiframen (blauwe binnenkozijnen), twee verdiepingen,
//    witte kroonlijst, twee witte dakkapellen. Zuidelijk deel B (s 5,7–14,47): hoger, drie verdiepingen, rode baksteen
//    met brede crèmekleurige natuurstenen omlijstingen en grote ramen; zwarte regenpijp op de scheiding.
//    Gezien: 4069542809832098, 503498317445369, 224210419066248 (2018-09-04). B is boven en rechts alleen schuin gezien. ──
const g15 = gevel('0014100010920508', [210.5, -113.7], [217.8, -101.2]);
{
  k.node('mk15-voor');
  const W = g15.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8a4c3d', cream: 'cdbf9f', trim: 'f4f4f0', frame: '2a3555', roof: '3d3a3a', pipe: '1e2022' };
  const SPLIT = 5.7;
  // deel A: drie assen, ramen 1,2 × 2,0 (begane grond) en 1,2 × 1,8
  const AXA = [1.0, 2.85, 4.7].map(s), WA = 1.2, A0 = [0.85, 2.85], A1 = [3.95, 5.8], GA = 7.4;
  k.mat('baksteen').slab(rect(L, 0.3, s(SPLIT), GA), 0, WALL, C.brick, { holes: AXA.flatMap((x) => [rect(x - WA / 2, A0[0], x + WA / 2, A0[1]), rect(x - WA / 2, A1[0], x + WA / 2, A1[1])]) });
  for (const x of AXA) for (const [y0, y1] of [A0, A1]) {
    win(x, y0, y1, WA, { frame: C.trim, glass: '5c6168', cols: 2, rows: 3, f: 0.07 });
    k.mat('baksteen').arch(x, y1, WA + 0.04, 0, 0.14, 0, WALL + 0.03, '8d4f3e');
    surround(x, y0, y1, WA, C.trim, { b: 0.0, sill: 0.1, top: 0.0, z: 0.0 });
  }
  k.mat('natuursteen').block(L, 0, 0, s(SPLIT), 0.3, WALL + 0.04, '7d7c77');
  k.mat('pleister');
  k.block(L, GA - 0.4, 0, s(SPLIT), GA, WALL + 0.07, C.trim);
  k.ledge(L - 0.05, s(SPLIT), GA, prof([[0.12, 0.1], [0.25, 0.2], [0.42, 0.42]]), C.trim);
  const rfA = [GA + 0.42, 10.4, 5.0];
  roofBack(L - 0.05, s(SPLIT), rfA[0], rfA[1], rfA[2], C.roof, { uit: 0.42 });
  for (const v of [1.35, 4.2]) dormer(s(v), 1.3, -0.2, rfA, { h: 1.55, glass: '4f565e' });
  // deel B: drie assen, grote ramen met natuurstenen omlijsting, drie verdiepingen
  const AXB = [1.5, 4.45, 7.4].map((v) => s(SPLIT + v)), WB = 1.6, B0 = [0.7, 3.0], B1 = [4.1, 6.4], B2 = [7.5, 9.7], GB = 10.5;
  k.mat('baksteen').slab(rect(s(SPLIT), 0.3, R, GB), 0, WALL, C.brick, { holes: AXB.flatMap((x) => [B0, B1, B2].map(([a, b]) => rect(x - WB / 2, a, x + WB / 2, b))) });
  for (const x of AXB) for (const [y0, y1] of [B0, B1, B2]) {
    win(x, y0, y1, WB, { frame: C.trim, glass: '5f646c', cols: 2, rows: 4, f: 0.07 });
    surround(x, y0, y1, WB, C.cream, { b: 0.22, mat: 'natuursteen', z: 0.05, sill: 0.16, top: 0.22 });
  }
  k.mat('natuursteen').block(s(SPLIT), 0, 0, R, 0.3, WALL + 0.04, '7d7c77');
  k.block(s(SPLIT), GB - 0.3, 0, R, GB, WALL + 0.07, C.cream);
  k.ledge(s(SPLIT), R + 0.04, GB, prof([[0.1, 0.1], [0.22, 0.2], [0.36, 0.36]]), C.cream);
  roofBack(s(SPLIT), R + 0.04, GB + 0.36, 13.2, 5.0, C.roof, { uit: 0.36 });
  k.mat('ijzer').block(s(SPLIT) - 0.05, 0.3, WALL, s(SPLIT) + 0.07, GA, WALL + 0.12, C.pipe);
}

// BAG-hoogten zijn nok- of gemiddelde hoogten; de schil wordt door fitShells onder het modeldak gedrukt.
save('martinikerkhof-1', k, [
  { knoop: 'mk21-voor', bag: '0014100010923208', gevel: g21 },
  { knoop: 'mk19-voor', bag: '0014100010941676', gevel: g19 },
  { knoop: 'mk18-voor', bag: '0014100010913469', gevel: g18 },
  { knoop: 'mk17-voor', bag: '0014100010955922', gevel: g17 },
  { knoop: 'mk15-voor', bag: '0014100010920508', gevel: g15 },
], { bron: 'docs/panden/martinikerkhof-1.md', append: true });
