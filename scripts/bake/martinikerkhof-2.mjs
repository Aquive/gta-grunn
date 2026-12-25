// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Martinikerkhof, plak 2: noordwand naast het Prinsenhof (22 witte schilddakwoning, 24 eenvoudig baksteenpand, 25 het hoekpand
// met de Vlaamse top van 1660) en westwand (28 rood geschilderd, 29 crème met zeven traveeën, 30 blauwgrijs gestuct met balkon,
// 31 baksteen). Bronnen en gezien-vs-geschat: docs/panden/martinikerkhof-2.md. Bakken: node scripts/bake/martinikerkhof-2.mjs.
// Assen per knoop: x rechts gezien vanaf het plein (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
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

// ── Martinikerkhof 25 (BAG 0014100010920503, 1660): FRONTAAL gezien (Commons 10176044, 2010-04-27, publiek domein; 83 px/m
//    op de BAG-breedte 13,3 m) en schuin (Commons 28192924, CC BY-SA 3.0): rode baksteen, crème-gele kozijnen met
//    ontlastingsbogen, groene deur tussen grijsblauwe pilasters, rechts een Vlaamse top met vier klauwstukken (oker) en
//    jaartal 1660, links een lager dak met dakkapel. Hoogte van de top en dakvormen geschat. ──
const g25 = gevel('0014100010920503', [141.6, -130.2], [153.3, -136.6]);
{
  k.node('mk25-voor');
  const W = g25.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '9a5a45', trim: 'd9c27a', pilaster: '6a7380', door: '1f4a3a', ochre: 'b8914a', roof: '3b3d46', plint: '6b7078', glass: '4b5258' };
  const G = 5.2;
  const WIN = [1.45, 3.69, 8.75, 11.65]; // grote vensters begane grond (breedte 1,15)
  const gW = 1.15, gY = [0.55, 4.15];
  const holes = WIN.map((c) => rect(s(c - gW / 2), gY[0], s(c + gW / 2), gY[1]));
  holes.push(rect(s(5.6), 0.15, s(6.6), 3.7)); // deur
  const gable = [[L, 0.35], [R, 0.35], [R, G], [s(9.0), G], [s(9.0), 6.0], [s(8.45), 6.0], [s(8.45), 7.0], [s(8.0), 7.0], [s(8.0), 8.2], [s(7.5), 9.2], [s(6.9), 9.7], [s(6.3), 9.2], [s(5.8), 8.2], [s(5.8), 7.0], [s(5.3), 7.0], [s(5.3), 6.0], [s(4.7), 6.0], [s(4.7), G], [L, G]];
  holes.push(rect(s(5.55), 5.6, s(6.45), 7.6), rect(s(7.2), 5.6, s(8.1), 7.6));
  k.mat('baksteen').slab(gable, 0, WALL, C.brick, { holes });
  for (const c of WIN) {
    win(s(c), gY[0], gY[1], gW, { frame: 'e6dfc8', glass: C.glass, cols: 2, rows: 4, f: 0.07 });
    surround(s(c), gY[0], gY[1], gW, C.trim, { b: 0.1, mat: 'pleister' });
  }
  for (const [c, w] of [[6.0, 0.9], [7.65, 0.9]]) { win(s(c), 5.6, 7.6, w, { frame: 'e6dfc8', glass: C.glass, cols: 2, rows: 3, f: 0.06 }); surround(s(c), 5.6, 7.6, w, C.trim, { b: 0.1, mat: 'pleister' }); }
  k.pane(s(6.1), 0.15, 3.7, 1.0, { z: WALL - 0.04, colour: C.door, glass: '1c2a26', frame: 0.07, panel: 1.5, panelColour: C.door, cols: 1, rows: 1, transom: 2.9 });
  k.mat('natuursteen');
  k.block(s(5.45), 0, 0, s(5.6), 3.9, WALL + 0.08, C.pilaster); k.block(s(6.6), 0, 0, s(6.75), 3.9, WALL + 0.08, C.pilaster);
  k.block(s(5.35), 3.9, 0, s(6.85), 4.15, WALL + 0.12, C.trim);
  k.block(L, 0, 0, R, 0.35, WALL + 0.05, C.plint);
  // ornamenten van de top (oker klauwstukken)
  k.mat('pleister');
  for (const sx of [-1, 1]) { const x = s(6.9) + sx * 1.35; k.block(x - 0.3, 6.2, 0, x + 0.3, 8.2, WALL + 0.12, C.ochre); }
  k.ledge(s(4.6), s(9.1), G, prof([[0.04, 0.08], [0.12, 0.12]]), C.trim, { ends: true });
  k.block(s(6.4), 9.3, 0, s(7.4), 9.9, WALL + 0.1, C.ochre);
  // lager dak links met dakkapel, dak rechts achter de top
  const rf = [G + 0.3, 8.0, 4.0];
  roofBack(L - 0.03, s(4.7), rf[0], rf[1], rf[2], C.roof, { uit: 0.2 });
  roofBack(s(9.0), R + 0.03, rf[0], rf[1] + 1.2, rf[2], C.roof, { uit: 0.2 });
  dormer(s(1.9), 1.2, -0.5, rf, { h: 1.5, col: 'e6dfc8', trim: 'e6dfc8', roof: C.roof, glass: C.glass });
  dormer(s(12.1), 1.2, -0.5, [rf[0], rf[1] + 1.2, rf[2]], { h: 1.5, col: 'e6dfc8', trim: 'e6dfc8', roof: C.roof, glass: C.glass });
}

// ── Martinikerkhof 24 (BAG 0014100010948874, RCE 18563): SCHUIN gezien (Commons 28192924 rechterrand, Mapillary 618842745665667):
//    eenvoudig pand, later verhoogd, rode baksteen, hoge ramen met groen-wit gestreepte zonneschermen, witte kroonlijst. Assen
//    en bovenlaag geschat. ──
const g24 = gevel('0014100010948874', [153.3, -136.6], [160.1, -140.2]);
{
  k.node('mk24-voor');
  const W = g24.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '9a5a45', trim: 'ebe7dc', roof: '3b3d46', glass: '2d3338', green: '4b8a6a' };
  const G = 9.4, AX = [1.3, 3.85, 6.4], WW = 1.2;
  const F = [[0.7, 3.4], [4.2, 6.8], [7.5, 8.9]];
  const holes = AX.flatMap((c) => F.map(([a, b]) => rect(s(c - WW / 2), a, s(c + WW / 2), b)));
  k.mat('baksteen').slab(rect(L, 0.3, R, G), 0, WALL, C.brick, { holes });
  for (const c of AX) F.forEach(([a, b], i) => {
    win(s(c), a, b, WW, { frame: C.trim, glass: C.glass, cols: 2, rows: i === 2 ? 2 : 4, f: 0.07 });
    surround(s(c), a, b, WW, C.trim, { b: 0.1, mat: 'pleister' });
    if (i < 2) awning(s(c), b + 0.1, WW, C.green, 'ece8d8');
  });
  plint(L, R, 0.3, '6b7078');
  k.mat('pleister');
  k.ledge(L - 0.04, R + 0.04, G, prof([[0.1, 0.1], [0.2, 0.2], [0.34, 0.3]]), C.trim);
  roofBack(L - 0.04, R + 0.04, G + 0.3, 12.2, 5.0, C.roof, { uit: 0.34 });
}

// ── Martinikerkhof 22 (BAG 0014100010948877, RCE 18561): FRONTAAL-schuin gezien (Commons 63559168, 2016-09-07, CC BY-SA 2.0): wit
//    gepleisterd, twee lagen, zwarte kozijnen met witte omlijsting, witte kroonlijst en hoog zwart schilddak met twee dakkapellen
//    en twee schoorstenen. De foto toont twee panden onder één dak; hier alleen het BAG-deel (7,1 m, rechterhelft). ──
const g22 = gevel('0014100010948877', [190.3, -143.6], [194.4, -137.8]);
{
  k.node('mk22-voor');
  const W = g22.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'cdcdc8', trim: 'e8e8e4', frame: '25282c', roof: '2b2a2c', glass: '3b4247', plint: '7a7a76' };
  const G = 6.1, F0 = [0.8, 3.0], F1 = [3.9, 5.5];
  const AXU = [1.3, 4.0, 6.0], AXG = [3.0, 5.6];
  const holes = [...AXU.map((c) => rect(s(c - 0.55), F1[0], s(c + 0.55), F1[1])), ...AXG.map((c) => rect(s(c - 0.6), F0[0], s(c + 0.6), F0[1])), rect(s(0.7), 0.1, s(1.7), 2.8)];
  k.mat('pleister').slab(rect(L, 0.3, R, G), 0, WALL, C.wall, { holes });
  for (const c of AXU) { win(s(c), F1[0], F1[1], 1.1, { frame: C.frame, glass: C.glass, cols: 2, rows: 3, f: 0.06 }); surround(s(c), F1[0], F1[1], 1.1, C.trim, { b: 0.1 }); }
  for (const c of AXG) { win(s(c), F0[0], F0[1], 1.2, { frame: C.frame, glass: C.glass, cols: 2, rows: 3, f: 0.06 }); surround(s(c), F0[0], F0[1], 1.2, C.trim, { b: 0.1 }); }
  k.pane(s(1.2), 0.1, 2.8, 1.0, { z: WALL - 0.04, colour: C.frame, glass: '1c2428', frame: 0.07, panel: 1.5, panelColour: C.frame });
  surround(s(1.2), 0.1, 2.8, 1.0, C.trim, { b: 0.1, sill: 0 });
  plint(L, R, 0.3, C.plint);
  k.mat('pleister').block(L, G - 0.3, 0, R, G, WALL + 0.06, C.trim);
  k.ledge(L - 0.04, R + 0.04, G, prof([[0.08, 0.1], [0.18, 0.18], [0.3, 0.3]]), C.trim);
  const rf = [G + 0.3, 10.2, 5.0];
  roofBack(L - 0.04, R + 0.04, rf[0], rf[1], rf[2], C.roof, { uit: 0.3 });
  dormer(s(2.3), 1.1, -0.4, rf, { h: 1.5, col: C.trim, trim: C.trim, roof: C.roof, glass: C.glass });
  dormer(s(5.0), 1.1, -0.4, rf, { h: 1.5, col: C.trim, trim: C.trim, roof: C.roof, glass: C.glass });
}

// ── Martinikerkhof 28 (BAG 0014100010916155, 27/28/28a): schuin gezien (Mapillary 206985121263486, 2020, scherp genoeg voor de
//    indeling): rood geschilderde baksteen, zwarte plint, begane grond twee smalle deuren en twee ramen, drie ramen boven, kleine
//    dakkapel met fronton, pannendak; rechts een crème lage aanbouw (niet gebakken). Assen/hoogtes geschat. ──
const g28 = gevel('0014100010916155', [130.4, -117.0], [129.4, -110.2]);
{
  k.node('mk28-voor');
  const W = g28.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'a8372c', trim: 'ece8dc', frame: '2a3037', roof: '7a4a3a', plint: '1c2230', glass: '3a4248' };
  const G = 6.3, F0 = [0.8, 3.0], F1 = [3.9, 5.6];
  const AXU = [1.2, 3.45, 5.7];
  const holes = [...AXU.map((c) => rect(s(c - 0.5), F1[0], s(c + 0.5), F1[1])), rect(s(0.5), 0.1, s(1.2), 2.7), rect(s(1.6), 0.1, s(2.4), 2.7), rect(s(3.0), F0[0], s(4.1), F0[1]), rect(s(4.6), F0[0], s(5.9), F0[1])];
  k.mat('baksteen').slab(rect(L, 0.5, R, G), 0, WALL, C.wall, { holes });
  for (const c of AXU) { win(s(c), F1[0], F1[1], 1.0, { frame: C.trim, glass: C.glass, cols: 2, rows: 3, f: 0.06 }); surround(s(c), F1[0], F1[1], 1.0, C.trim, { b: 0.1 }); }
  for (const [a, b] of [[3.0, 4.1], [4.6, 5.9]]) { win(s((a + b) / 2), F0[0], F0[1], b - a, { frame: C.trim, glass: C.glass, cols: 2, rows: 3, f: 0.06 }); surround(s((a + b) / 2), F0[0], F0[1], b - a, C.trim, { b: 0.1 }); }
  for (const [a, b] of [[0.5, 1.2], [1.6, 2.4]]) { k.pane(s((a + b) / 2), 0.1, 2.7, b - a, { z: WALL - 0.04, colour: C.frame, glass: '1c2428', frame: 0.06, panel: 1.4, panelColour: C.frame }); surround(s((a + b) / 2), 0.1, 2.7, b - a, C.trim, { b: 0.08, sill: 0 }); }
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.04, C.plint);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, G, prof([[0.08, 0.1], [0.18, 0.16], [0.3, 0.16]]), C.trim);
  const rf = [G + 0.3, 9.4, 5.0];
  roofBack(L - 0.04, R + 0.04, rf[0], rf[1], rf[2], C.roof, { uit: 0.3 });
  dormer(s(3.45), 1.3, -0.3, rf, { h: 1.7, col: C.trim, trim: C.trim, roof: C.roof, glass: C.glass });
}

// ── Martinikerkhof 29 (BAG 0014100010927621, RCE 18566): schuin gezien (Mapillary 206985121263486; RCE-foto 1966 via Commons): crème pleister,
//    zeven traveeën, smalle hoge Groninger vensters met stucbogen boven de verdieping, omlijste ingang, zwart mansardedak met dakkapel.
//    Aantal traveeën uit de RCE; hoogtes geschat. ──
const g29 = gevel('0014100010927621', [129.4, -110.2], [127.8, -99.9]);
{
  k.node('mk29-voor');
  const W = g29.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'd6ceac', trim: 'f2eedc', frame: '2f3a40', roof: '3a3c44', glass: '3b4247', plint: '5b5d62', arch: 'c8b370' };
  const G = 7.3, F0 = [0.7, 3.0], F1 = [4.0, 6.3], N = 7, step = W / N;
  const AX = Array.from({ length: N }, (_, i) => step * (i + 0.5)), WW = 0.95;
  const holes = AX.flatMap((c, i) => [i === 3 ? rect(s(c - 0.55), 0.1, s(c + 0.55), 2.8) : rect(s(c - WW / 2), F0[0], s(c + WW / 2), F0[1]), rect(s(c - WW / 2), F1[0], s(c + WW / 2), F1[1])]);
  k.mat('pleister').slab(rect(L, 0.4, R, G), 0, WALL, C.wall, { holes });
  AX.forEach((c, i) => {
    if (i === 3) { k.pane(s(c), 0.1, 2.8, 1.1, { z: WALL - 0.04, colour: C.frame, glass: '1c2428', frame: 0.07, panel: 1.5, panelColour: C.frame }); surround(s(c), 0.1, 2.8, 1.1, C.trim, { b: 0.16, sill: 0, top: 0.4 }); }
    else { win(s(c), F0[0], F0[1], WW, { frame: C.trim, glass: C.glass, cols: 2, rows: 4, f: 0.06 }); surround(s(c), F0[0], F0[1], WW, C.trim, { b: 0.08 }); }
    win(s(c), F1[0], F1[1], WW, { frame: C.trim, glass: C.glass, cols: 2, rows: 4, f: 0.06 });
    surround(s(c), F1[0], F1[1], WW, C.trim, { b: 0.08 });
    k.mat('pleister').block(s(c) - 0.4, F1[1] + 0.25, 0, s(c) + 0.4, F1[1] + 0.5, WALL + 0.05, C.arch); // stucboog
  });
  plint(L, R, 0.4, C.plint);
  k.mat('pleister').block(L, G - 0.3, 0, R, G, WALL + 0.06, C.trim);
  k.ledge(L - 0.04, R + 0.04, G, prof([[0.1, 0.1], [0.2, 0.18], [0.34, 0.3]]), C.trim);
  const rf = [G + 0.3, 10.8, 5.0];
  roofBack(L - 0.04, R + 0.04, rf[0], rf[1], rf[2], C.roof, { uit: 0.34 });
  dormer(s(W / 2), 1.4, -0.4, rf, { h: 1.6, col: C.trim, trim: C.trim, roof: C.roof, glass: C.glass });
}

// ── Martinikerkhof 30 (BAG 0014100010937255, RCE 18567): FRONTAAL gezien (Commons 10176083, 2010-04-27, publiek domein; 124 px/m):
//    blauwgrijs gestucte gevel met rustica-voegen, vier assen, zwarte deur met pilasters links, drie grote ramen begane grond,
//    eerste verdieping vier hoge ramen met ijzeren balkon voor de middelste twee, tweede verdieping lage ramen, witte kroonlijst. ──
const g30 = gevel('0014100010937255', [127.8, -99.9], [127.1, -93.1]);
{
  k.node('mk30-voor');
  const W = g30.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'a8abb2', trim: 'f0f0ee', frame: '26343a', roof: '3d3f46', glass: '3a4248', plint: '2a2b2e', iron: '1d2226', door: '1d1d1f', band: '9a9da5' };
  const G = 9.1, UX = [1.0, 2.65, 4.25, 5.85], GX = [2.66, 4.29, 5.89];
  const holes = [...GX.map((c) => rect(s(c - 0.55), 0.65, s(c + 0.55), 2.55)), rect(s(0.5), 0.1, s(1.5), 2.6),
    ...UX.map((c) => rect(s(c - 0.5), 3.8, s(c + 0.5), 5.9)), ...UX.map((c) => rect(s(c - 0.45), 6.8, s(c + 0.45), 7.9))];
  k.mat('pleister').slab(rect(L, 0.6, R, G), 0, WALL, C.wall, { holes });
  for (const c of GX) { win(s(c), 0.65, 2.55, 1.1, { frame: C.trim, glass: C.glass, cols: 1, rows: 2, f: 0.07 }); surround(s(c), 0.65, 2.55, 1.1, C.trim, { b: 0.08, mat: 'pleister' }); }
  k.pane(s(1.0), 0.1, 2.6, 1.0, { z: WALL - 0.04, colour: C.door, glass: '1c2428', frame: 0.07, panel: 1.5, panelColour: C.door });
  surround(s(1.0), 0.1, 2.6, 1.0, C.trim, { b: 0.12, sill: 0 });
  for (const c of UX) { win(s(c), 3.8, 5.9, 1.0, { frame: C.trim, glass: C.glass, cols: 2, rows: 4, f: 0.06 }); surround(s(c), 3.8, 5.9, 1.0, C.trim, { b: 0.08 }); win(s(c), 6.8, 7.9, 0.9, { frame: C.trim, glass: C.glass, cols: 2, rows: 3, f: 0.06 }); }
  // rustica-voegen: lichte banden
  k.mat('pleister');
  for (const y of [1.5, 3.2, 6.2, 8.1]) k.block(L, y, 0, R, y + 0.05, WALL + 0.02, C.band);
  // balkon voor de middelste twee ramen
  k.mat('natuursteen').block(s(1.5), 3.3, 0, s(5.4), 3.55, WALL + 0.65, C.trim);
  k.mat('ijzer');
  for (let x = 1.55; x <= 5.4; x += 0.2) k.block(s(x), 3.55, WALL + 0.6, s(x) + 0.04, 4.45, WALL + 0.64, C.iron);
  k.block(s(1.5), 4.4, WALL + 0.6, s(5.4), 4.47, WALL + 0.65, C.iron);
  k.mat('natuursteen').block(L, 0, 0, R, 0.6, WALL + 0.04, C.plint);
  k.mat('pleister').block(L, G - 0.3, 0, R, G, WALL + 0.06, C.trim);
  k.ledge(L - 0.04, R + 0.04, G, prof([[0.1, 0.1], [0.2, 0.18], [0.34, 0.3]]), C.trim);
  roofBack(L - 0.04, R + 0.04, G + 0.3, 10.9, 5.0, C.roof, { uit: 0.34 });
}

// ── Martinikerkhof 31 (BAG 0014100010920505, RCE 18568): FRONTAAL aan de linkerrand van Commons 10176083 (2010) en RCE-foto 1966: breed
//    pand met verdieping en mansardedak; nu rode baksteen met zwarte deur en smalle Groninger vensters. Assen en hoogtes geschat. ──
const g31 = gevel('0014100010920505', [127.1, -93.1], [126.2, -86.3]);
{
  k.node('mk31-voor');
  const W = g31.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8f5a48', trim: 'e6e2d4', frame: '2a3037', roof: '3d3f46', glass: '3a4248', plint: '3a3b3e', door: '1d1d1f' };
  const G = 7.2, UX = [0.95, 2.5, 4.05, 5.6], F0 = [0.8, 3.0], F1 = [3.9, 6.2];
  const holes = [...UX.map((c) => rect(s(c - 0.5), F1[0], s(c + 0.5), F1[1])), rect(s(0.5), 0.1, s(1.4), 2.7), rect(s(1.7), 0.1, s(2.6), 2.7), rect(s(3.2), F0[0], s(4.4), F0[1]), rect(s(4.9), F0[0], s(6.1), F0[1])];
  k.mat('baksteen').slab(rect(L, 0.4, R, G), 0, WALL, C.brick, { holes });
  for (const c of UX) { win(s(c), F1[0], F1[1], 1.0, { frame: C.trim, glass: C.glass, cols: 2, rows: 4, f: 0.06 }); surround(s(c), F1[0], F1[1], 1.0, C.trim, { b: 0.08, mat: 'pleister' }); }
  for (const [a, b] of [[3.2, 4.4], [4.9, 6.1]]) { win(s((a + b) / 2), F0[0], F0[1], b - a, { frame: C.trim, glass: C.glass, cols: 2, rows: 3, f: 0.06 }); surround(s((a + b) / 2), F0[0], F0[1], b - a, C.trim, { b: 0.08, mat: 'pleister' }); }
  for (const [a, b] of [[0.5, 1.4], [1.7, 2.6]]) { k.pane(s((a + b) / 2), 0.1, 2.7, b - a, { z: WALL - 0.04, colour: C.door, glass: '1c2428', frame: 0.06, panel: 1.5, panelColour: C.door }); surround(s((a + b) / 2), 0.1, 2.7, b - a, C.trim, { b: 0.07, sill: 0, mat: 'pleister' }); }
  k.mat('natuursteen').block(L, 0, 0, R, 0.4, WALL + 0.04, C.plint);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, G, prof([[0.08, 0.1], [0.18, 0.16], [0.3, 0.16]]), C.trim);
  const rf = [G + 0.3, 10.8, 5.0];
  roofBack(L - 0.04, R + 0.04, rf[0], rf[1], rf[2], C.roof, { uit: 0.3 });
  dormer(s(W / 2), 1.3, -0.4, rf, { h: 1.6, col: C.trim, trim: C.trim, roof: C.roof, glass: C.glass });
}

save('martinikerkhof-2', k, [
  { knoop: 'mk22-voor', bag: '0014100010948877', gevel: g22 },
  { knoop: 'mk24-voor', bag: '0014100010948874', gevel: g24 },
  { knoop: 'mk25-voor', bag: '0014100010920503', gevel: g25 },
  { knoop: 'mk28-voor', bag: '0014100010916155', gevel: g28 },
  { knoop: 'mk29-voor', bag: '0014100010927621', gevel: g29 },
  { knoop: 'mk30-voor', bag: '0014100010937255', gevel: g30 },
  { knoop: 'mk31-voor', bag: '0014100010920505', gevel: g31 },
], { bron: 'docs/panden/martinikerkhof-2.md', append: true });
