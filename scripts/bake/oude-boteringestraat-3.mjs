// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Boteringestraat, plak 3 (de bocht ten noordwesten van de Poststraat).
// Oostwand (odd, kijkt naar WZW) van noord naar zuid: 29 (bruine baksteen), 27 (gele stuc, rijksmonument 18616).
// Westwand (even, kijkt naar ONO) van zuid naar noord: 30 (witte stuc, tandarts), 32 (grijsgroene stuc, monument),
// 34 (baksteen met pilasters en fronton), 38 (voormalig Gerechtsgebouw, Renaissance-gevel met streepwerk, Theologie RUG).
// Bakken: node scripts/bake/oude-boteringestraat-3.mjs. Zie docs/panden/oude-boteringestraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: 32, 27 uit (bijna) frontale foto's op de BAG-breedte geschaald (px → m via maatFoto), 29 en 38 schuin gezien,
// 30 en 34 grotendeels geschat. Kleuren = de kleur overdag op de foto (geen compensatie).
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { WALL, rect, archHole, fixBlocks, maatFoto, roofBack, hipRoof, treden, hek, markies, raamGat, raamDelen } from './gevelFoto.mjs';

const k = fixBlocks(createKit());
const prof = (layers) => steppedProfile(layers, WALL);
/** Maat in meters (voor schuin gezien gevels): X/Y zijn de identiteit, x0..x1 en yBot..yTop in m. */
const meters = (g) => ({ W: g.breedte, L: -g.breedte / 2, R: g.breedte / 2, X: (v) => v, Y: (v) => v });
/** Muurplaat met de gaten van een lijst vensters. */
const muur = (mat, col, L, R, top, holes) => k.mat(mat).slab(rect(L, 0, R, top), 0, WALL, col, { holes });
/** Horizontale band/lijst (cream) over de volle breedte: vlak voor de muur. */
const band = (mat, x0, x1, y0, y1, col, uit = 0.04) => k.mat(mat).block(x0, y0, WALL, x1, y1, WALL + uit, col, { skip: ['back'] });

// ── Oude Boteringestraat 27 (BAG 0014100010955902; rijksmonument 18616, gele stuc, kantoor Psychologen Kollektief):
//    drie traveeën, drie lagen + hoge kroonlijst; 1e verdieping met kruiskozijnen en groenwit gestreepte markiezen,
//    begane grond met twee ramen (rolluiken, markiezen) en rechts een zwarte deur met bovenlicht.
//    Gezien: Commons 28215774 (2013, bijna frontaal, 86 px/m op de BAG-breedte 6,3 m; kroonlijst 10,1 m tegen BAG 10,5). ──
const g27 = gevel('0014100010955902', [-148.7, -32.4], [-145.5, -27.0]);
{
  k.node('ob27-voor');
  const M = maatFoto(g27, { l: 108, r: 650, gy: 915 });
  const C = { wall: 'd3c590', white: 'f0ede4', sill: 'bdb8a8', glass: '2c3338', door: '1d2a24', g1: '2f5a46', g2: 'efece0', cream: 'e9e3d3' };
  const top = M.Y(135);
  const W = [];
  for (const [a, b] of [[165, 275], [322, 430], [475, 585]]) W.push({ x0: a, x1: b, yTop: 140, yBot: 205, cols: 2, rows: 2, kozijn: C.white, glas: '3a4a50', omlijst: { col: C.white, b: 0.09 }, sill: C.sill });
  for (const [a, b] of [[155, 285], [325, 450], [485, 610]]) W.push({ x0: a, x1: b, yTop: 255, yBot: 470, cols: 2, rows: 2, transom: 385, tcols: 2, trows: 3, kozijn: C.white, glas: '4a5a60', omlijst: { col: C.white, b: 0.1 }, sill: C.sill, markies: [C.g1, C.g2] });
  for (const [a, b] of [[160, 275], [335, 460]]) W.push({ x0: a, x1: b, yTop: 570, yBot: 855, cols: 1, rows: 3, kozijn: C.white, glas: '8e949a', omlijst: { col: C.white, b: 0.1 }, sill: C.sill, markies: [C.g1, C.g2] });
  W.push({ x0: 522, x1: 640, yTop: 555, yBot: 902, cols: 1, rows: 1, transom: 650, tcols: 3, trows: 2, panel: 790, panelKleur: C.door, kozijn: C.door, glas: '1a2420', frame: 0.07, omlijst: { col: C.white, b: 0.12 } });
  muur('pleister', C.wall, M.L, M.R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  // plint (grijs) en kroonlijst (crème): fries met lijst
  band('natuursteen', M.L, M.R, 0, M.Y(895), '8a8578', 0.05);
  band('pleister', M.L, M.R, top, M.Y(85), C.cream, 0.03);
  k.mat('pleister').ledge(M.L - 0.1, M.R + 0.1, M.Y(85), prof([[0.12, 0.08], [0.26, 0.14], [0.42, 0.2]]), C.cream, { ends: true });
  hipRoof(k, M.L + 0.2, M.R - 0.2, M.Y(45), M.Y(45) + 0.9, -1.0, 1.0, 1.2, 5, '77574a', { uit: 0.5 });
}

// ── Oude Boteringestraat 29 (BAG 0014100010934593; rijksmonument 18617, kantoor): zusterpand van 27 in bruine baksteen:
//    drie lage vensters bovenin, drie hoge schuifvensters met oranje-groen gestreepte markiezen, beneden twee ramen en
//    rechts een zwarte deur met bovenlicht, crème kroonlijst met tandlijst. Gezien: Commons 28215778 (2013, schuin van
//    rechts, daarom de indeling uit de traveeën van 27; hoogtes op de linkerrand afgelezen). ──
const g29 = gevel('0014100010934593', [-152.3, -38.3], [-149.0, -32.7]);
{
  k.node('ob29-voor');
  const M = meters(g29), W0 = M.W, L = M.L, R = M.R, cx = (i) => L + ((i + 0.5) * W0) / 3;
  const C = { wall: '9d7f72', lint: 'a98a7a', white: 'efece4', sill: 'bdb8a8', cream: 'cbc0b6', door: '15181a', o1: 'c8662c', o2: '3c5a44' };
  const W = [];
  for (let i = 0; i < 3; i++) {
    W.push({ x0: cx(i) - 0.62, x1: cx(i) + 0.62, yBot: 7.15, yTop: 8.35, cols: 2, rows: 1, kozijn: C.white, glas: '3a464c', omlijst: { col: C.white, b: 0.09 }, sill: C.sill });
    W.push({ x0: cx(i) - 0.68, x1: cx(i) + 0.68, yBot: 4.2, yTop: 6.8, cols: 2, rows: 2, transom: 5.9, tcols: 2, trows: 1, kozijn: C.white, glas: '566066', omlijst: { col: C.white, b: 0.1 }, sill: C.sill, markies: [C.o1, C.o2] });
  }
  for (const i of [0, 1]) W.push({ x0: cx(i) - 0.7, x1: cx(i) + 0.7, yBot: 0.8, yTop: 3.5, cols: 1, rows: 3, kozijn: C.white, glas: '6a7076', omlijst: { col: C.white, b: 0.1 }, sill: C.sill });
  W.push({ x0: cx(2) - 0.46, x1: cx(2) + 0.46, yBot: 0.14, yTop: 3.5, cols: 1, rows: 1, transom: 2.7, tcols: 1, trows: 2, panel: 2.7, panelKleur: C.door, kozijn: C.door, glas: '1a2020', frame: 0.07, omlijst: { col: C.white, b: 0.12 } });
  const top = 9.0;
  muur('baksteen', C.wall, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.7, '837a72', 0.05);
  // strek (lichte baksteen) boven de hoge vensters
  k.mat('baksteen');
  for (let i = 0; i < 3; i++) k.block(cx(i) - 0.8, 6.85, WALL, cx(i) + 0.8, 7.05, WALL + 0.025, C.lint, { skip: ['back'] });
  band('pleister', L, R, top, 9.45, C.cream, 0.03);
  k.mat('pleister').ledge(L - 0.08, R + 0.08, 9.45, prof([[0.12, 0.08], [0.26, 0.14], [0.4, 0.18]]), C.cream, { ends: true });
  for (let x = L + 0.1; x < R - 0.1; x += 0.34) k.mat('pleister').block(x, 9.0, WALL, x + 0.16, 9.2, WALL + 0.1, C.cream, { skip: ['back'] });
  roofBack(k, L + 0.1, R - 0.1, 9.7, 12.0, 5, '5e4a42', { uit: 0.4 });
}

// ── Oude Boteringestraat 30 (BAG 0014100010955899; 1599, tandarts Hartje Groningen): smal wit pand (4,8 m), twee lagen
//    met zwarte deur en bovenlicht links, witte kroonlijst en een zwart pannendak met dakkapel. Gezien alleen aan de
//    linkerrand van Commons 56998967 (2017: witte stuc, deur, venster, dakkapel); de rest geschat. ──
const g30 = gevel('0014100010955899', [-154.1, -15.6], [-151.5, -11.6]);
{
  k.node('ob30-voor');
  const M = meters(g30), L = M.L, R = M.R, W0 = M.W;
  const C = { wall: 'f1eee8', white: 'ffffff', sill: 'cfcac0', door: '15171a', cream: 'e6e1d6', roof: '3b3a3c' };
  const W = [
    { x0: L + 0.3, x1: L + 1.25, yBot: 0.12, yTop: 3.15, cols: 1, rows: 1, transom: 2.55, tcols: 1, trows: 1, panel: 2.55, panelKleur: C.door, kozijn: C.door, glas: '1a2022', frame: 0.07, omlijst: { col: C.white, b: 0.14 } },
    { x0: L + 2.1, x1: R - 0.5, yBot: 0.95, yTop: 3.1, cols: 1, rows: 2, kozijn: C.white, glas: '5c666c', omlijst: { col: C.white, b: 0.09 }, sill: C.sill },
    { x0: L + 0.35, x1: L + 1.4, yBot: 4.1, yTop: 6.2, cols: 2, rows: 2, kozijn: C.white, glas: '3a464c', omlijst: { col: C.white, b: 0.09 }, sill: C.sill },
    { x0: L + 2.2, x1: R - 0.55, yBot: 4.1, yTop: 6.2, cols: 2, rows: 2, kozijn: C.white, glas: '3a464c', omlijst: { col: C.white, b: 0.09 }, sill: C.sill },
  ];
  muur('pleister', C.wall, L, R, 7.0, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('pleister', L, R, 0, 0.2, 'd9d4ca', 0.04);
  band('pleister', L, R, 7.0, 7.3, C.cream, 0.03);
  k.mat('pleister').ledge(L - 0.06, R + 0.06, 7.3, prof([[0.1, 0.07], [0.22, 0.12], [0.34, 0.15]]), C.cream, { ends: true });
  // pannendak naar de straat toe, met één dakkapel
  k.mat('dak').add([[L, 7.45, WALL + 0.34], [R, 7.45, WALL + 0.34], [R, 10.2, -2.0], [L, 10.2, -2.0], [L, 7.45, -2.0], [R, 7.45, -2.0]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C.roof);
  const dx = L + 0.9;
  k.mat('pleister').block(dx - 0.65, 7.6, 0.3, dx + 0.65, 9.1, 1.0, C.white, { skip: ['bottom'] });
  k.mat('schrijnwerk').pane(dx, 7.9, 8.9, 0.8, { z: 1.0, colour: C.white, glass: '3a464c', cols: 2, rows: 1, frame: 0.05, depth: 0.03, lean: true });
  k.mat('dak').add([[dx - 0.75, 9.1, 1.1], [dx + 0.75, 9.1, 1.1], [dx + 0.75, 9.1, 0.3], [dx - 0.75, 9.1, 0.3]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.roof);
  void W0;
}

// ── Oude Boteringestraat 32 (BAG 0014100040038462; gemeentelijk monument, woonhuis): drie traveeën grijsgroene stuc
//    met crèmekleurige omlijstingen en een brede crème kroonlijst met fries; boven twee rijen vensters, beneden twee hoge
//    ramen met bovenlicht en rechts de mahoniehouten dubbele deur met trap; hardstenen plint met kelderramen en
//    een smeedijzeren hek. Gezien: Commons 56998967 (2017-02-12, frontaal en gecorrigeerd, 68,6 px/m op 8,56 m). ──
const g32 = gevel('0014100040038462', [-158.4, -23.0], [-154.1, -15.6]);
{
  k.node('ob32-voor');
  const M = maatFoto(g32, { l: 110, r: 700, gy: 985 });
  const C = { wall: '8c8f8d', cream: 'dcd8c0', frieze: 'cdcbc0', plint: 'a09d96', frame: '2c3646', glass: '4c5668', door: '3a1a12', sill: 'a09d96' };
  const W = [];
  for (const [a, b] of [[178, 282], [350, 454], [522, 626]]) {
    W.push({ x0: a, x1: b, yTop: 452, yBot: 600, cols: 2, rows: 2, kozijn: C.frame, glas: C.glass, omlijst: { col: C.cream, b: 0.1 }, sill: C.sill });
    W.push({ x0: a, x1: b, yTop: 340, yBot: 398, cols: 2, rows: 1, kozijn: C.frame, glas: C.glass, omlijst: { col: C.cream, b: 0.1 }, sill: C.sill });
  }
  for (const [a, b] of [[178, 284], [350, 456]]) W.push({ x0: a, x1: b, yTop: 668, yBot: 895, cols: 2, rows: 2, transom: 752, tcols: 4, trows: 2, kozijn: C.frame, glas: '6a6e78', omlijst: { col: C.cream, b: 0.11 }, sill: C.sill });
  W.push({ x0: 556, x1: 648, yTop: 668, yBot: 948, cols: 1, rows: 1, panel: 775, panelKleur: C.door, kozijn: C.door, glas: '4c5668', frame: 0.07, omlijst: { col: C.cream, b: 0.11 } });
  const top = M.Y(300);
  muur('pleister', C.wall, M.L, M.R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', M.L, M.R, 0, M.Y(895), C.plint, 0.06);
  for (const [a, b] of [[175, 288], [345, 458]]) k.mat('schrijnwerk').pane((M.X(a) + M.X(b)) / 2, 0.15, 0.7, M.w(a, b), { z: WALL + 0.07, colour: C.cream, glass: '1a1c20', cols: 3, rows: 1, frame: 0.05, depth: 0.03, lean: true });
  band('pleister', M.L, M.R, top, M.Y(250), C.frieze, 0.04);
  k.mat('pleister').ledge(M.L - 0.25, M.R + 0.25, M.Y(250), prof([[0.12, 0.1], [0.3, 0.16], [0.5, 0.22]]), C.frieze, { ends: true });
  hipRoof(k, M.L + 0.3, M.R - 0.3, M.Y(218), M.Y(165), -1.4, 1.4, 1.3, 6, '8d5a4a', { uit: 0.5 });
  treden(k, M.X(545), M.X(715), M.Y(948) + 0.02, { depth: 0.8, steps: 3, tread: 0.3, col: '8a8884' });
  hek(k, M.L + 0.15, M.X(540), 0, 1.0, WALL + 0.95, '1d2124');
}

// ── Oude Boteringestraat 34 (BAG 0014100010941650; gemeentelijk monument, 'um 1800'-stijl, 14,5 m): breed baksteenpand
//    met crème pilasters (drie traveeën), balkons op de eerste verdieping en een driehoekig fronton met tandlijst en
//    boogvenster in het timpaan. Gezien schuin en vanaf de verte (Commons 28215784, Mapillary 2020 met stelling): het
//    meeste is geschat. ──
const g34 = gevel('0014100010941650', [-164.5, -33.4], [-158.4, -22.9]);
{
  k.node('ob34-voor');
  const M = meters(g34), L = M.L, R = M.R, W0 = M.W, cx = (i) => L + ((i + 0.5) * W0) / 3;
  const C = { wall: 'a0675a', pil: 'd2bf9c', white: 'f0ece2', sill: 'c4b08e', glass: '3a444a', iron: '1d2124', roof: 'a8553d', cream: 'd2bf9c' };
  const W = [];
  for (let i = 0; i < 3; i++) {
    for (const dx of [-0.95, 0.95]) {
      W.push({ x0: cx(i) + dx - 0.55, x1: cx(i) + dx + 0.55, yBot: 0.95, yTop: 3.5, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, omlijst: { col: C.pil, b: 0.1 }, sill: C.sill });
      W.push({ x0: cx(i) + dx - 0.55, x1: cx(i) + dx + 0.55, yBot: 4.6, yTop: 7.5, cols: 2, rows: 4, kozijn: C.white, glas: C.glass, omlijst: { col: C.pil, b: 0.1 }, sill: C.sill });
      W.push({ x0: cx(i) + dx - 0.5, x1: cx(i) + dx + 0.5, yBot: 8.2, yTop: 10.4, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, omlijst: { col: C.pil, b: 0.1 }, sill: C.sill });
    }
  }
  const top = 11.2;
  muur('baksteen', C.wall, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.7, '8a8278', 0.05);
  // pilasters en bandlijsten
  k.mat('natuursteen');
  for (const x of [L + 0.25, L + W0 / 3, L + (2 * W0) / 3, R - 0.25]) k.block(x - 0.28, 0, WALL, x + 0.28, top, WALL + 0.12, C.pil, { skip: ['back'] });
  band('natuursteen', L, R, 3.95, 4.15, C.pil, 0.06);
  band('natuursteen', L, R, 7.85, 8.0, C.pil, 0.06);
  // balkons met ijzeren hek voor de middelste traveeën op de eerste verdieping
  for (const i of [0, 1]) {
    const x0 = cx(i) - 1.7, x1 = cx(i) + 1.7;
    k.mat('natuursteen').block(x0, 4.45, WALL, x1, 4.6, WALL + 0.55, C.sill, { skip: ['back'] });
    hek(k, x0, x1, 4.6, 5.55, WALL + 0.52, C.iron, { gap: 0.16 });
  }
  // fronton: kroonlijst, driehoek met tandlijst en boogvenster
  band('pleister', L, R, top, top + 0.35, C.cream, 0.05);
  k.mat('natuursteen').ledge(L - 0.12, R + 0.12, top + 0.35, prof([[0.16, 0.1], [0.34, 0.15], [0.5, 0.2]]), C.cream, { ends: true });
  const yb = top + 0.8;
  k.mat('baksteen').slab([[L + 0.1, yb], [R - 0.1, yb], [0, 14.5]], 0, WALL, C.wall);
  k.mat('natuursteen').ledgeAlong(L + 0.1, yb, 0, 14.5, prof([[0.14, 0.14], [0.3, 0.12]]), C.cream);
  k.mat('natuursteen').ledgeAlong(0, 14.5, R - 0.1, yb, prof([[0.14, 0.14], [0.3, 0.12]]), C.cream);
  k.mat('schrijnwerk').pane(0, 12.1, 13.5, 1.5, { z: 0.03, colour: C.white, glass: C.glass, cols: 3, rows: 1, frame: 0.07, arched: 0.5, lean: true });
  roofBack(k, L + 0.2, R - 0.2, yb, 14.0, 6, C.roof, { uit: 0.3 });
}

// ── Oude Boteringestraat 38 (BAG 0014100010920487; rijksmonument 18633, Faculteit Religie, Cultuur en Maatschappij):
//    voormalig Gerechtsgebouw, Renaissance-gevel van rode baksteen met crème banden (streepwerk), smalle kruiskozijnen
//    met bruine luiken en gekroonde muurankers. Links (zuid): lage vleugel met een rondboogpoort met wapenreliëf; rechts
//    (noord): hoger voorhuis met trapgevel en rococo-portaal met bordes. Gezien: Commons 9533057 (2010, publiek domein,
//    schuin), 28215784/85 (2013); de maten langs de gevel zijn uit de perspectief geschat, de gevel is ~25,4 m. ──
const g38 = gevel('0014100010920487', [-164.8, -33.7], [-177.3, -55.8]);
{
  k.node('ob38-voor');
  const M = meters(g38), L = M.L, R = M.R, W0 = M.W, u = (v) => L + v;
  const C = { brick: '8f5646', band: 'c4b69e', stone: 'cfc2a8', glass: '3d4a58', frame: '5a4a3c', luik: 'a46a3d', door: '4a3020', slate: '8a5a47' };
  const SPLIT = 13.9, E1 = 9.0, E2 = 11.2, TOP = 14.4;
  const W = [];
  const cols1 = [0.9, 2.45, 4.0, 5.5, 7.0, 8.5, 10.0, 11.5, 13.0];
  // vleugel (zuid): drie lagen, smalle kruiskozijnen
  for (const c of cols1) {
    for (const [y0, y1] of [[4.0, 6.3], [6.75, 8.5]]) W.push({ x0: u(c) - 0.4, x1: u(c) + 0.4, yBot: y0, yTop: y1, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: '9a8e78', luik: c < 11 ? { col: C.luik } : null });
  }
  for (const c of [0.9, 2.45, 7.9, 9.4, 10.95, 12.5]) W.push({ x0: u(c) - 0.4, x1: u(c) + 0.4, yBot: 1.45, yTop: 3.2, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.05, sill: '9a8e78', luik: { col: C.luik } });
  // rondboogpoort (zuid) en deur
  W.push({ x0: u(5.25) - 0.75, x1: u(5.25) + 0.75, yBot: 0.1, yTop: 3.2, boog: 0.75, cols: 1, rows: 1, panel: 2.3, panelKleur: C.door, kozijn: C.door, glas: '1a1c20', frame: 0.07 });
  // voorhuis (noord): drie lagen met dubbele vensters, rococo-portaal
  const cols2 = [14.9, 16.6, 18.3, 22.9, 24.4];
  for (const c of cols2) W.push({ x0: u(c) - 0.65, x1: u(c) + 0.65, yBot: 1.3, yTop: 3.4, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.06, sill: '9a8e78' });
  for (const c of [14.9, 16.6, 18.3, 20.0, 21.7, 23.4, 24.9]) {
    for (const [y0, y1] of [[4.4, 6.9], [7.5, 9.2], [9.7, 11.0]]) if (!(c === 20.0 && y0 < 4.5)) W.push({ x0: u(c) - 0.55, x1: u(c) + 0.55, yBot: y0, yTop: y1, cols: 2, rows: 3, kozijn: C.frame, glas: C.glass, frame: 0.06, sill: '9a8e78', luik: y0 === 7.5 && c !== 20.0 ? { col: C.luik } : null });
  }
  W.push({ x0: u(20.1) - 0.65, x1: u(20.1) + 0.65, yBot: 1.0, yTop: 3.7, cols: 1, rows: 1, panel: 3.7, panelKleur: C.door, kozijn: C.door, glas: C.door, frame: 0.07 });
  // muurplaat in twee stukken met verschillende hoogte
  const hole = (w) => raamGat(M, w);
  const left = W.filter((w) => w.x1 <= u(SPLIT)), right = W.filter((w) => w.x0 >= u(SPLIT));
  k.mat('baksteen').slab([[L, 0], [u(SPLIT), 0], [u(SPLIT), E1], [L, E1]], 0, WALL, C.brick, { holes: left.map(hole) });
  k.mat('baksteen').slab(gableOutline('trap', { x0: u(SPLIT), x1: R, y0: E2, top: TOP, neck: 1.6, steps: 5 }).concat([]), 0, WALL, C.brick, { sides: true });
  k.mat('baksteen').slab([[u(SPLIT), 0], [R, 0], [R, E2], [u(SPLIT), E2]], 0, WALL, C.brick, { holes: right.map(hole) });
  for (const w of W) raamDelen(k, M, w);
  // crème banden over de hele gevel (vlakke stroken, tussen de vensters door)
  const holes = W.map((w) => [M.X(w.x0), M.X(w.x1), M.Y(w.yBot), M.Y(w.yTop) + (w.boog ?? 0)]);
  const rij = (x0, x1, y0, y1) => {
    for (let y = y0; y < y1 - 0.1; y += 0.34) {
      let segs = [[x0, x1]];
      for (const [a, b, ya, yb] of holes) if (y + 0.12 > ya - 0.02 && y < yb + 0.02) segs = segs.flatMap(([p, q]) => [[p, Math.min(q, a - 0.05)], [Math.max(p, b + 0.05), q]]);
      for (const [p, q] of segs) if (q - p > 0.1) k.mat('natuursteen').add([[p, y, WALL + 0.025], [q, y, WALL + 0.025], [q, y + 0.12, WALL + 0.025], [p, y + 0.12, WALL + 0.025]], [[0, 1, 2, 3]], C.band);
    }
  };
  rij(L, u(SPLIT), 1.5, E1 - 0.2);
  rij(u(SPLIT), R, 1.5, E2 - 0.2);
  // gevelbanden (waterlijsten) tussen de verdiepingen en kroonlijst
  k.mat('natuursteen');
  for (const y of [3.75, 6.5, 9.0 - 0.15]) k.block(L, y, 0, u(SPLIT), y + 0.14, WALL + 0.06, '9a8e78', { skip: ['back'] });
  for (const y of [4.0, 7.0, 9.95, E2 - 0.15]) k.block(u(SPLIT), y, 0, R, y + 0.14, WALL + 0.06, '9a8e78', { skip: ['back'] });
  k.ledge(L, u(SPLIT), E1, prof([[0.14, 0.1], [0.3, 0.14], [0.42, 0.14]]), '9a8e78', { ends: true });
  // rondboogpoort met wapenreliëf (zuid) en rococo-portaal met bordes (noord)
  {
    const x = u(5.25);
    k.block(x - 1.15, 0, WALL, x - 0.75, 3.3, WALL + 0.14, C.stone, { skip: ['back'] });
    k.block(x + 0.75, 0, WALL, x + 1.15, 3.3, WALL + 0.14, C.stone, { skip: ['back'] });
    k.arch(x, 2.45, 2.3, 0.85, 0.4, WALL, WALL + 0.14, C.stone);
    k.block(x - 1.3, 3.75, WALL, x + 1.3, 5.2, WALL + 0.06, C.stone, { skip: ['back'] });
    k.block(x - 1.0, 3.95, WALL + 0.06, x + 1.0, 5.0, WALL + 0.09, '8a8070', { skip: ['back'] });
  }
  {
    const x = u(20.1);
    k.block(x - 1.05, 0, WALL, x - 0.65, 4.3, WALL + 0.18, 'd8d0bd', { skip: ['back'] });
    k.block(x + 0.65, 0, WALL, x + 1.05, 4.3, WALL + 0.18, '8d8776', { skip: ['back'] });
    k.block(x - 1.05, 3.7, WALL, x + 1.05, 3.95, WALL + 0.22, 'd8d0bd', { skip: ['back'] });
    k.arch(x, 3.95, 1.5, 0.45, 0.25, WALL, WALL + 0.2, 'd8d0bd');
    k.block(x - 0.85, 4.4, WALL, x + 0.85, 5.7, WALL + 0.12, 'd8d0bd', { skip: ['back'] }); // cartouche
    treden(k, x - 1.1, x + 1.1, 1.0, { depth: 0.9, steps: 4, tread: 0.3, col: '8f8c86' });
  }
  // dak vleugel en voorhuis
  roofBack(k, L + 0.1, u(SPLIT), E1 + 0.15, 11.4, 4, C.slate, { uit: 0.4 });
  roofBack(k, u(SPLIT) + 1.0, R - 1.0, E2 + 0.1, TOP - 0.4, 8, '6e5445', { uit: -0.05 });
}

save('oude-boteringestraat-3', k, [
  { knoop: 'ob27-voor', bag: '0014100010955902', gevel: g27 },
  { knoop: 'ob29-voor', bag: '0014100010934593', gevel: g29 },
  { knoop: 'ob30-voor', bag: '0014100010955899', gevel: g30 },
  { knoop: 'ob32-voor', bag: '0014100040038462', gevel: g32 },
  { knoop: 'ob34-voor', bag: '0014100010941650', gevel: g34 },
  { knoop: 'ob38-voor', bag: '0014100010920487', gevel: g38 },
], { bron: 'docs/panden/oude-boteringestraat-3.md', append: true });
for (const [n, g] of Object.entries({ g27, g29, g30, g32, g34, g38 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
