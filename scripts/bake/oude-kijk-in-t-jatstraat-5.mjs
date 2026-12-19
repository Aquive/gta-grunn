// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Kijk in 't Jatstraat, plak 5 (laatste plak, zuidelijk deel van de straat). Westwand van noord naar zuid:
// 10 (rijksmonument 486114: roodbruine baksteen met gestucte hoekblokken, frontonvensters, houten neorenaissancepui
// van 1895 met ossenkop), 8 (rijksmonument 18649: negen traveeën, rode baksteen, rustica-pui, smeedijzeren ankers,
// consoles), 6 (Hinckaertshuis, rijksmonument 18648: twee witte gepleisterde topgevels met stoep) en 4
// (Mepschengasthuis, rijksmonument 18647: zeven traveeën, gepleisterd, acht voluutconsoles, stichtingssteen 1786).
// Oostwand van noord naar zuid: 5 (rijksmonument 18644: baksteen met dubbelgezwenkte top en rococovullingen) en 3
// (gemeentelijk monument, 1905: lichte verblendsteen met houten erker en zwarte winkelpui).
// BAG-indeling gecontroleerd: huisnummer 12 op de pui rechts van 10 (Commons CWKramer 2010), "4" naast de deur van
// het gasthuis (RCE 20365381), "1" op het hoekpand ten zuiden van 3 (Mapillary 1624806497730075). Zie
// docs/panden/oude-kijk-in-t-jatstraat-5.md.
// Opschriften: geen (op de foto's staan hier geen zaaknamen op de gevels).
// Bakken: node scripts/bake/oude-kijk-in-t-jatstraat-5.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek).
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Segmentboog-gat (dagmaat x ± w/2, y0..y1, boog met pijl `rise`). */
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1 - rise], ...k.roundTop(x, y1 - rise, w, { rise, n: 8 }).slice(1, -1).reverse(), [x - w / 2, y1 - rise]];
/** Smeedijzeren muuranker (staander met krul). */
const anker = (x, y, h = 0.5, col = '1d1c1b') => {
  k.mat('ijzer');
  k.block(x - 0.025, y - h / 2, WALL, x + 0.025, y + h / 2, WALL + 0.04, col);
  k.block(x - 0.08, y + h / 2 - 0.12, WALL, x + 0.08, y + h / 2 - 0.07, WALL + 0.035, col);
  k.block(x - 0.08, y - h / 2 + 0.07, WALL, x + 0.08, y - h / 2 + 0.12, WALL + 0.035, col);
};
/** Schoorsteen op het dak (z = midden, diepte d). */
const schoorsteen = (x, y0, y1, z, col, w = 0.6, d = 0.5) => {
  k.mat('pleister').block(x - w / 2, y0, z - d / 2, x + w / 2, y1, z + d / 2, col);
  k.block(x - w / 2 - 0.05, y1, z - d / 2 - 0.05, x + w / 2 + 0.05, y1 + 0.1, z + d / 2 + 0.05, col);
};

// ════════════════════════════ westwand, van noord naar zuid ════════════════════════════

// ── Oude Kijk in 't Jatstraat 10, 10a, 10b (BAG 0014100010910758, rijksmonument 486114; 3D BAG kroonlijst 11,6 m):
//    drie traveeën roodbruine baksteen tussen gestucte rustica-hoekblokken; vensters met gestucte omlijsting en
//    fronton; houten neorenaissancepui van 1895: pilasters, twee deuren met frontonnetje, etalage met glas-in-lood-
//    bovenlicht, architraaf met ossenkop. Maten: Commons "Groningen Oude Kijk in 't Jatstraat 10.JPG" (CWKramer 2010),
//    gerectificeerd op de BAG-breedte (6,22 m) en een kroonlijst op 11,0 m (zie doc). ──
const g10 = gevel('0014100010910758', [-264.2, 91.8], [-267.1, 86.3]);
{
  k.node('ok10-voor');
  const W = g10.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5c382c', stuc: 'e8e2d2', stucD: 'd6cfbd', pui: '3a2a21', puiL: '4b3829', glass: '2a3033', plint: '9a978f', frame: '2b2b2a', roof: '33383c' };
  const PUI = 4.95, AX = [1.35, 3.0, 4.75].map(s), WW = 1.0, F1 = [5.25, 7.2], F2 = [8.6, 10.35], CB = 11.05, TOP = 11.55;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]) });
  for (const x of AX) {
    for (const [y0, y1, ped] of [[F1[0], F1[1], 0.5], [F2[0], F2[1], 0.4]]) {
      k.pane(x, y0, y1, WW, { colour: 'f1efe8', glass: C.glass, cols: 2, transom: y1 - 0.55, top: { cols: 2 }, frame: 0.07 });
      k.mat('pleister');
      // omlijsting en fronton
      k.block(x - WW / 2 - 0.2, y0 - 0.05, WALL - 0.02, x - WW / 2, y1 + 0.18, WALL + 0.07, C.stuc);
      k.block(x + WW / 2, y0 - 0.05, WALL - 0.02, x + WW / 2 + 0.2, y1 + 0.18, WALL + 0.07, C.stuc);
      k.block(x - WW / 2 - 0.2, y1, WALL - 0.02, x + WW / 2 + 0.2, y1 + 0.3, WALL + 0.07, C.stuc);
      k.block(x - WW / 2 - 0.28, y0 - 0.15, 0, x + WW / 2 + 0.28, y0 - 0.03, WALL + 0.1, C.stucD);
      k.ledge(x - WW / 2 - 0.3, x + WW / 2 + 0.3, y1 + 0.3, prof([[0.1, 0.05], [0.16, 0.06]]), C.stuc);
      k.slab([[x - WW / 2 - 0.25, y1 + 0.41], [x + WW / 2 + 0.25, y1 + 0.41], [x, y1 + 0.41 + ped]], WALL + 0.02, WALL + 0.12, C.stuc);
      k.ledgeAlong(x - WW / 2 - 0.3, y1 + 0.39, x, y1 + 0.43 + ped, prof([[0.14, 0.07]]), C.stuc);
      k.ledgeAlong(x, y1 + 0.43 + ped, x + WW / 2 + 0.3, y1 + 0.39, prof([[0.14, 0.07]]), C.stuc);
    }
  }
  // rustica-hoekblokken (afwisselend lang/kort)
  k.mat('pleister');
  for (const [a, sgn] of [[L, 1], [R, -1]]) {
    for (let i = 0, y = PUI + 0.12; y < CB - 0.05; i++, y += 0.42) {
      const w = i % 2 ? 0.38 : 0.55, y1 = Math.min(y + 0.36, CB - 0.05);
      k.block(sgn > 0 ? a : a - w, y, WALL - 0.01, sgn > 0 ? a + w : a, y1, WALL + 0.07, C.stuc);
    }
  }
  // kroonlijst met bakgoot
  k.block(L, CB - 0.25, 0, R, CB, WALL + 0.04, C.stuc);
  k.ledge(L - 0.08, R + 0.08, CB, prof([[0.1, 0.06], [0.28, 0.12], [0.45, 0.32]]), 'f0ede5');
  roofBack(L, R, TOP, 13.6, 4.2, C.roof, { inset: 1.4, uit: 0.4 });
  // houten pui
  k.mat('schrijnwerk');
  k.block(L, 3.95, 0, R, PUI - 0.15, WALL + 0.16, C.pui); // architraaf
  k.ledge(L - 0.08, R + 0.08, PUI - 0.15, prof([[0.22, 0.06], [0.32, 0.1]]), C.pui);
  k.block(-0.18, 4.05, WALL + 0.16, 0.18, 4.6, WALL + 0.34, '55402f'); // ossenkop (vereenvoudigd)
  for (const [a, b] of [[0, 0.45], [1.22, 1.62], [4.3, 4.7], [5.78, W]]) {
    k.block(s(a), 0.4, 0, s(b), 3.95, WALL + 0.12, C.puiL);
    k.block(s(a) + 0.07, 0.9, WALL + 0.12, s(b) - 0.07, 3.6, WALL + 0.17, C.pui);
  }
  k.block(s(1.62), 2.95, 0, s(4.3), 3.1, WALL + 0.08, C.pui);
  k.block(s(4.7), 2.65, 0, s(5.78), 3.1, WALL + 0.08, C.pui);
  k.block(s(0.45), 2.65, 0, s(1.22), 3.1, WALL + 0.08, C.pui);
  k.pane(s(0.835), 0.42, 2.62, 0.75, { z: WALL - 0.04, colour: C.pui, glass: '2c2a28', frame: 0.07, panel: 1.1, panelColour: C.puiL });
  k.pane(s(5.24), 0.42, 2.62, 1.0, { z: WALL - 0.04, colour: C.pui, glass: '2c2a28', frame: 0.07, panel: 1.1, panelColour: C.puiL });
  for (const x of [s(0.835), s(5.24)]) k.slab([[x - 0.4, 2.62], [x + 0.4, 2.62], [x, 2.9]], WALL + 0.06, WALL + 0.14, C.puiL);
  k.pane(s(2.96), 0.55, 2.95, 2.68, { z: WALL - 0.03, colour: C.pui, glass: C.glass, frame: 0.06 });
  k.pane(s(3.7), 3.1, 3.95, 4.15, { z: WALL - 0.02, colour: C.pui, glass: '4a4c42', frame: 0.05, cols: 8, rows: 2, bar: 0.02 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.42, WALL + 0.14, C.plint);
}

// ── Oude Kijk in 't Jatstraat 8, 8a (BAG 0014100010935122, rijksmonument 18649: "negen traveeën breed; boven de
//    19e-eeuwse pui negen smalle Groninger vensters onder ontlastingsbogen met gebeeldhouwde aanzet- en sluitstukken;
//    tien muurankers en aan de gootlijst zes gebeeldhouwde consoles"). Crème rustica-pui met etalage, poort, deur
//    en twee vensters; dak met twee dakkapellen. Maten: Commons "Groningen Oude Kijk in 't Jatstraat 8.jpg"
//    (CWKramer 2010), gerectificeerd op de BAG-breedte 11,81 m en een gootlijst op 8,8 m (3D BAG). ──
const g8 = gevel('0014100010935122', [-258.6, 102.2], [-264.2, 91.8]);
{
  k.node('ok8-voor');
  const W = g8.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8a3e2d', brickD: '7a3426', cream: 'e4dac4', creamD: 'd3c8af', white: 'f2f0ea', glass: '283034', iron: '1c1b1a', roof: '343a42', dorm: 'efede6' };
  const PUI = 4.75, AX = Array.from({ length: 9 }, (_, i) => s(0.95 + i * 1.2)), WW = 0.82, F = [5.25, 7.85], CB = 8.4, TOP = 9.05;
  k.mat('baksteen').slab(rect(L, PUI + 0.25, R, CB), 0, WALL, C.brick, { holes: AX.map((x) => rect(x - WW / 2, F[0], x + WW / 2, F[1])) });
  for (const x of AX) {
    k.pane(x, F[0], F[1], WW, { colour: C.white, glass: C.glass, cols: 1, rail: 6.6, transom: 7.35, frame: 0.08 });
    k.mat('natuursteen').block(x - WW / 2 - 0.05, F[0] - 0.08, 0, x + WW / 2 + 0.05, F[0], WALL + 0.06, C.creamD);
    k.mat('baksteen').arch(x, F[1] + 0.05, WW + 0.2, 0.18, 0.2, WALL, WALL + 0.02, C.brickD, { n: 6 });
    k.mat('pleister');
    k.block(x - 0.08, F[1] + 0.12, WALL, x + 0.08, F[1] + 0.45, WALL + 0.06, C.cream); // sluitstuk
    for (const sx of [-1, 1]) k.block(x + sx * (WW / 2 + 0.1) - 0.08, F[1] - 0.02, WALL, x + sx * (WW / 2 + 0.1) + 0.08, F[1] + 0.14, WALL + 0.05, C.cream);
  }
  // tien siermuurankers tussen en naast de vensters
  for (let i = 0; i <= 9; i++) {
    const x = s(0.35 + i * 1.2);
    k.mat('ijzer');
    k.block(x - 0.03, 7.55, WALL, x + 0.03, 8.35, WALL + 0.05, C.iron);
    k.block(x - 0.11, 7.75, WALL, x + 0.11, 8.15, WALL + 0.03, C.iron);
    k.block(x - 0.05, 7.88, WALL + 0.03, x + 0.05, 8.0, WALL + 0.06, 'b08a3a');
  }
  // gootlijst met zes consoles
  k.mat('pleister');
  k.block(L, CB, 0, R, TOP - 0.2, WALL + 0.06, C.white);
  k.ledge(L - 0.1, R + 0.1, TOP - 0.2, prof([[0.12, 0.06], [0.3, 0.08], [0.48, 0.06]]), C.white);
  for (const a of [0.6, 2.9, 5.3, 6.5, 8.6, 11.2]) {
    k.block(s(a) - 0.12, CB - 0.35, WALL, s(a) + 0.12, TOP - 0.2, WALL + 0.32, C.white);
    k.block(s(a) - 0.09, CB - 0.55, WALL, s(a) + 0.09, CB - 0.35, WALL + 0.16, C.white);
  }
  roofBack(L, R, TOP, 14.6, 5.5, C.roof, { inset: 0.4, uit: 0.45 });
  for (const [a, rond] of [[2.9, true], [7.6, false]]) {
    const x = s(a), dz = -0.9;
    k.mat('schrijnwerk').block(x - 0.7, 9.4, dz - 1.4, x + 0.7, 10.9, dz, C.dorm);
    k.block(x - 0.8, 10.9, dz - 1.5, x + 0.8, 11.0, dz + 0.1, C.dorm);
    if (rond) k.mat('glas').slab(k.roundTop(x, 10.1, 0.55, { rise: 0.38, n: 8 }).concat(k.roundTop(x, 10.1, 0.55, { rise: -0.38, n: 8 }).slice(1, -1).reverse()), dz, dz + 0.01, C.glass, { sides: false });
    else k.pane(x, 9.65, 10.7, 0.75, { z: dz + 0.02, colour: C.dorm, glass: C.glass, cols: 2, frame: 0.06 });
  }
  // crème rustica-pui
  k.mat('pleister');
  k.block(L, 4.0, 0, R, PUI, WALL + 0.14, C.cream); // fries
  k.ledge(L - 0.08, R + 0.08, PUI, prof([[0.28, 0.1], [0.36, 0.15]]), C.white);
  for (let i = 0; i < 24; i++) { const x = s(0.25 + i * ((W - 0.5) / 23)); k.block(x - 0.12, 4.15, WALL + 0.14, x + 0.12, 4.45, WALL + 0.18, C.creamD); }
  const piers = [[0, 0.45], [4.45, 4.55], [5.95, 6.95], [7.65, 8.4], [9.4, 9.95], [10.95, W]];
  for (const [a, b] of piers) {
    k.block(s(a), 0, 0, s(b), 4.0, WALL + 0.1, C.cream);
    if (b - a > 0.3) for (let y = 0.35; y < 3.9; y += 0.42) k.block(s(a) + 0.04, y, WALL + 0.1, s(b) - 0.04, y + 0.34, WALL + 0.15, C.cream);
  }
  k.block(s(8.4), 0, 0, s(9.4), 0.9, WALL + 0.1, C.cream);
  k.block(s(9.95), 0, 0, s(10.95), 0.9, WALL + 0.1, C.cream);
  k.block(s(6.95), 2.75, 0, s(7.65), 2.9, WALL + 0.1, C.cream);
  for (const [a, b] of [[8.4, 9.4], [9.95, 10.95], [6.95, 7.65]]) k.block(s(a), 3.85, 0, s(b), 4.0, WALL + 0.1, C.cream);
  k.pane(s(2.45), 0.25, 4.0, 4.0, { z: WALL - 0.03, colour: '1d1f20', glass: C.glass, cols: 2, transom: 3.2, frame: 0.07 });
  k.block(s(0.45), 0, 0, s(4.45), 0.25, WALL + 0.06, C.creamD);
  // poort: diepe donkere doorgang met ijzeren hek
  k.mat('schrijnwerk').block(s(4.55), 0, -1.5, s(5.95), 4.0, -1.45, '2a2826');
  k.mat('ijzer');
  for (let i = 0; i <= 8; i++) { const x = s(4.6 + (i * 1.3) / 8); k.block(x - 0.015, 0, WALL - 0.08, x + 0.015, 2.9, WALL - 0.05, C.iron); }
  k.block(s(4.55), 2.85, WALL - 0.09, s(5.95), 2.95, WALL - 0.04, C.iron);
  k.block(s(4.55), 0.15, WALL - 0.09, s(5.95), 0.22, WALL - 0.04, C.iron);
  k.pane(s(7.3), 0.05, 2.75, 0.7, { z: WALL - 0.04, colour: '1f2624', glass: '2a2c2b', frame: 0.07, panel: 2.0, panelColour: '1f2624' });
  k.pane(s(7.3), 2.9, 3.85, 0.7, { z: WALL - 0.03, colour: C.white, glass: C.glass, frame: 0.06 });
  for (const a of [8.9, 10.45]) k.pane(s(a), 0.9, 3.85, 1.0, { z: WALL - 0.03, colour: C.white, glass: C.glass, frame: 0.07, transom: 3.1 });
  // smeedijzeren hekje voor de pui
  k.mat('ijzer');
  for (const [a, b] of [[0.3, 4.4], [6.95, 9.4]]) {
    k.block(s(a), 0.95, WALL + 0.55, s(b), 1.0, WALL + 0.6, C.iron);
    for (let x = s(a); x <= s(b) + 1e-6; x += 0.25) k.block(x - 0.012, 0, WALL + 0.56, x + 0.012, 0.98, WALL + 0.59, C.iron);
  }
}

// ── Oude Kijk in 't Jatstraat 6, 6a, Hinckaertshuis (BAG 0014100010930446, rijksmonument 18648: "middeleeuws
//    onderkelderd pand onder twee zadeldaken tegen gepleisterde topgevels aan de straatzijde; in de toppen smalle
//    tweelichtskozijnen; omlijste ingang bereikbaar langs stoep"). Wit gepleisterd met blokverdeling; twee rechte
//    topgevels met muizentanden en pinakels; drie traveeën per top; stoep met bordes voor de noordelijke top.
//    Maten: Commons "Hinckaertshuis.jpg" (ZanderZ 2010) en RCE 20365381 (1998). De 3D BAG legt de kilgoot op 8 m
//    vanaf de noordhoek; op de foto's zijn de toppen ongeveer even breed: kilgoot op 7,0 m vanaf de zuidhoek. ──
const g6 = gevel('0014100010930446', [-251.7, 114.9], [-258.6, 102.2]);
{
  k.node('ok6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e6e2d8', white: 'f4f2ec', plint: '6c6c69', frame: '2c3230', glass: '262c2d', sill: '8a8b88', stone: 'a49c8c', tile: 'a0553c' };
  const SV = 7.0, SH = 10.3, PK = [15.9, 16.8];
  const tops = [[0, SV, PK[0]], [SV, W, PK[1]]];
  const out = [[L, 0], [R, 0], [R, SH]];
  for (const [a, b, pk] of [...tops].reverse()) out.push([s((a + b) / 2) + 0.35, pk], [s((a + b) / 2) - 0.35, pk], [s(a), SH]);
  out.pop(); out.push([L, SH]);
  // vensters: [s, y0, y1, w]
  const win = [];
  for (const a of [1.45, 3.5, 5.55]) win.push([a, 2.55, 5.95, 1.15], [a, 6.65, 9.2, 1.1]);
  for (const a of [10.35, 12.45]) win.push([a, 2.55, 5.95, 1.1], [a, 6.65, 9.2, 1.05]);
  win.push([8.3, 6.65, 9.2, 1.05]);
  for (const [a, b] of tops) { const m = (a + b) / 2; win.push([m - 0.85, 10.75, 12.0, 0.6], [m + 0.85, 10.75, 12.0, 0.6], [m, 12.8, 13.9, 0.55]); }
  win.push([1.25, 0.55, 1.75, 1.0]); // kelder
  const door = [8.3, 2.25, 5.95, 0.95];
  k.mat('pleister').slab(out, 0, WALL, C.wall, { holes: [...win, door].map(([a, y0, y1, w]) => rect(s(a) - w / 2, y0, s(a) + w / 2, y1)).concat([archHole(s(3.0), 0.45, 2.05, 0.8, 0.3), archHole(s(13.6), 0.45, 2.05, 0.75, 0.37)]) });
  // blokverdeling (voegen) als ondiepe naden: horizontaal om de 0,55 m
  for (let y = 0.55; y < SH; y += 0.55) k.block(L, y, WALL - 0.01, R, y + 0.025, WALL + 0.004, 'cfcac0');
  for (const [a, y0, y1, w] of win) {
    const x = s(a);
    k.pane(x, y0, y1, w, { colour: C.frame, glass: C.glass, cols: 2, rows: y1 - y0 > 2 ? 4 : 2, rail: y1 - y0 > 2 ? (y0 + y1) / 2 : null, frame: 0.07, z: 0.02 });
    k.mat('pleister');
    for (const sx of [-1, 1]) k.block(x + sx * (w / 2 + 0.06) - 0.06, y0, WALL - 0.02, x + sx * (w / 2 + 0.06) + 0.06, y1 + 0.06, WALL + 0.03, C.white);
    k.block(x - w / 2 - 0.12, y1, WALL - 0.02, x + w / 2 + 0.12, y1 + 0.1, WALL + 0.03, C.white);
    k.mat('natuursteen').block(x - w / 2 - 0.14, y0 - 0.1, 0, x + w / 2 + 0.14, y0, WALL + 0.09, C.sill);
  }
  // kelderdeurtjes onder rondbogen
  for (const [a, w] of [[3.0, 0.8], [13.6, 0.75]]) k.pane(s(a), 0.45, 1.85, w, { z: 0.02, colour: C.frame, glass: '2a2c2b', frame: 0.06, panel: 1.6, panelColour: C.frame });
  // ingang met omlijsting en kroonlijstje
  k.pane(s(8.3), 2.25, 5.95, 0.95, { z: 0.02, colour: C.frame, glass: C.glass, frame: 0.07, transom: 4.75, panel: 4.4, panelColour: '1e2423' });
  k.mat('pleister');
  for (const sx of [-1, 1]) k.block(s(8.3) + sx * 0.6 - 0.12, 2.2, WALL - 0.02, s(8.3) + sx * 0.6 + 0.12, 6.0, WALL + 0.08, C.white);
  k.ledge(s(8.3) - 0.8, s(8.3) + 0.8, 6.0, prof([[0.12, 0.12], [0.22, 0.14]]), C.white);
  // plint
  k.mat('pleister').block(L, 0, 0, R, 0.45, WALL + 0.05, C.plint);
  // topgevels: daklijsten met muizentanden, schouderstukken en pinakels
  for (const [a, b, pk] of tops) {
    const m = s((a + b) / 2);
    k.mat('pleister');
    k.ledgeAlong(s(a) - 0.05, SH - 0.05, m - 0.35, pk, prof([[0.16, 0.14]]), C.white);
    k.ledgeAlong(m + 0.35, pk, s(b) + 0.05, SH - 0.05, prof([[0.16, 0.14]]), C.white);
    k.block(m - 0.36, pk - 0.05, -0.1, m + 0.36, pk + 0.12, WALL + 0.16, C.white);
    k.block(m - 0.25, pk + 0.12, -0.1, m + 0.25, pk + 0.55, WALL + 0.06, C.white);
    k.block(m - 0.32, pk + 0.55, -0.15, m + 0.32, pk + 0.65, WALL + 0.11, C.white);
    // muizentanden: korte uitkragende blokjes langs beide schuine kanten
    const n = 7;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      for (const [xa, xb] of [[s(a), m - 0.35], [s(b), m + 0.35]]) {
        const x = xa + (xb - xa) * t, y = SH + (pk - SH) * t;
        k.block(x - 0.1, y - 0.42, WALL, x + 0.1, y - 0.12, WALL + 0.08, C.white);
      }
    }
    for (const x of [s(a) + 0.2, s(b) - 0.2]) if (x > L + 0.1 && x < R - 0.1) k.block(x - 0.2, SH - 0.15, -0.2, x + 0.2, SH + 0.35, WALL + 0.12, C.white);
    // dak achter de top
    k.mat('dak').add([[s(a), SH, 0], [m, pk - 0.1, 0], [m, pk - 0.1, -9], [s(a), SH, -9]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.tile);
    k.add([[m, pk - 0.1, 0], [s(b), SH, 0], [s(b), SH, -9], [m, pk - 0.1, -9]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.tile);
  }
  for (const x of [L + 0.2, R - 0.2]) k.mat('pleister').block(x - 0.2, SH - 0.15, -0.2, x + 0.2, SH + 0.35, WALL + 0.12, C.white);
  schoorsteen(s(2.2), 12.5, 15.4, -1.5, '5a3a30', 0.7, 0.6);
  // stoep: stenen bordes voor de deur, trap langs de gevel naar het zuiden, ijzeren leuning
  const b0 = s(7.55), b1 = s(9.35), BD = WALL + 1.25, BH = 2.2;
  k.mat('natuursteen').block(b0, 0, WALL, b1, BH, BD, C.stone);
  k.block(b0 - 0.05, BH, WALL, b1 + 0.05, BH + 0.08, BD + 0.05, '8f8a80');
  const nT = 10, tr0 = s(5.6);
  for (let i = 0; i < nT; i++) {
    const x0 = tr0 + ((b0 - tr0) * i) / nT, y = (BH * (i + 1)) / (nT + 1);
    k.block(x0, 0, WALL + 0.1, b0, y, BD - 0.05, 'b3ac9f');
  }
  k.mat('ijzer');
  k.block(b1 - 0.03, BH, BD - 0.03, b1 + 0.01, BH + 0.95, BD + 0.01, '1d1d1c');
  k.block(b0 - 0.02, BH + 0.9, BD - 0.03, b1 + 0.01, BH + 0.95, BD + 0.01, '1d1d1c');
  k.rod([tr0, 0.95, BD - 0.05], [b0, BH + 0.95, BD - 0.05], 0.02, '1d1d1c', { n: 4 });
  k.rod([tr0, 0, BD - 0.05], [tr0, 0.95, BD - 0.05], 0.02, '1d1d1c', { n: 4 });
}

// ── Oude Kijk in 't Jatstraat 4, 4a–c, Mepschengasthuis (BAG 0014100010947908, rijksmonument 18647: "gesticht 1479,
//    herbouwd in 1786; zeven traveeën breed pand met verdieping onder hoog zadeldak evenwijdig aan de straat; onder de
//    gootlijst acht voluutconsoles; laat-18e-eeuwse omlijste ingang, waarboven stichtingssteen"). Beige gepleisterd
//    met blokverdeling, muurankers. Maten: Commons "Mepschengasthuis.jpg" (ZanderZ 2010), gerectificeerd op de
//    BAG-breedte (18,47 m) en een goot op 8,0 m. ──
const g4 = gevel('0014100010947908', [-243.4, 131.4], [-251.7, 114.9]);
{
  k.node('ok4-voor');
  const W = g4.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'c4b996', wallD: 'b3a888', frame: '3e3127', surr: 'd8cfb4', glass: '272d2f', sill: '7d7d79', white: 'efe9da', roof: '2d3033', plaque: 'c9a14e', door: '1f2322' };
  const AX = [1.6, 3.75, 5.9, 8.5, 11.05, 13.7, 16.4], WW = 1.0, G = [0.55, 3.5], F = [4.85, 7.0], CB = 7.55, TOP = 8.05, DX = s(5.9);
  const holes = [];
  for (const a of AX) { holes.push(rect(s(a) - WW / 2, F[0], s(a) + WW / 2, F[1])); if (a !== 5.9) holes.push(rect(s(a) - WW / 2, G[0], s(a) + WW / 2, G[1])); }
  holes.push(rect(DX - 0.45, 0.3, DX + 0.45, 2.05));
  k.mat('pleister').slab(rect(L, 0, R, CB), 0, WALL, C.wall, { holes });
  for (let y = 0.6; y < CB - 0.2; y += 0.6) k.block(L, y, WALL - 0.01, R, y + 0.025, WALL + 0.004, 'a99f80');
  for (const a of AX) {
    const x = s(a);
    for (const [y0, y1] of a === 5.9 ? [F] : [G, F]) {
      k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 4, rail: (y0 + y1) / 2, frame: 0.08, z: 0.02 });
      k.mat('pleister');
      for (const sx of [-1, 1]) k.block(x + sx * (WW / 2 + 0.06) - 0.06, y0, WALL - 0.02, x + sx * (WW / 2 + 0.06) + 0.06, y1 + 0.06, WALL + 0.03, C.surr);
      k.block(x - WW / 2 - 0.12, y1, WALL - 0.02, x + WW / 2 + 0.12, y1 + 0.1, WALL + 0.03, C.surr);
      k.mat('natuursteen').block(x - WW / 2 - 0.14, y0 - 0.1, 0, x + WW / 2 + 0.14, y0, WALL + 0.09, C.sill);
    }
  }
  // omlijste ingang met stichtingssteen
  k.pane(DX, 0.3, 2.05, 0.9, { z: 0.02, colour: C.door, glass: '262828', frame: 0.07, panel: 2.0, panelColour: C.door });
  k.mat('pleister');
  for (const sx of [-1, 1]) k.block(DX + sx * 0.72 - 0.17, 0, WALL - 0.02, DX + sx * 0.72 + 0.17, 3.95, WALL + 0.1, C.white);
  k.block(DX - 0.55, 2.05, WALL - 0.02, DX + 0.55, 2.2, WALL + 0.08, C.white);
  k.block(DX - 0.55, 3.55, WALL - 0.02, DX + 0.55, 3.95, WALL + 0.08, C.white);
  k.mat('natuursteen').block(DX - 0.55, 2.2, WALL, DX + 0.55, 3.55, WALL + 0.04, C.plaque);
  k.mat('pleister');
  k.slab([[DX - 0.95, 3.95], [DX + 0.95, 3.95], [DX + 1.1, 4.3], [DX - 1.1, 4.3]], WALL, WALL + 0.2, C.white);
  k.block(DX - 1.15, 4.3, WALL - 0.02, DX + 1.15, 4.4, WALL + 0.24, C.white);
  // gootlijst met acht voluutconsoles
  k.block(L, CB - 0.1, 0, R, TOP - 0.25, WALL + 0.06, C.white);
  k.ledge(L - 0.1, R + 0.1, TOP - 0.25, prof([[0.15, 0.06], [0.35, 0.08], [0.5, 0.11]]), C.white);
  for (const a of [0.6, 2.8, 5.0, 7.3, 10.0, 12.6, 15.2, 17.8]) {
    k.block(s(a) - 0.1, CB - 0.55, WALL, s(a) + 0.1, TOP - 0.25, WALL + 0.22, C.surr);
    k.block(s(a) - 0.08, CB - 0.75, WALL, s(a) + 0.08, CB - 0.55, WALL + 0.12, C.surr);
  }
  for (const a of [0.55, 2.65, 4.75, 7.2, 9.8, 12.4, 15.0, 17.9]) anker(s(a), 4.05, 0.6);
  k.mat('pleister').block(L, 0, 0, R, 0.3, WALL + 0.04, '8e8a7e');
  roofBack(L, R, TOP, 14.0, 6.0, C.roof, { uit: 0.45 });
  for (const [a, z] of [[6.6, -3.3], [12.9, -2.6], [16.6, -1.8]]) schoorsteen(s(a), 10.0, a === 6.6 ? 14.6 : 13.6, z, 'b8b4aa', 0.7, 0.6);
}

// ════════════════════════════ oostwand, van noord naar zuid ════════════════════════════

// ── Oude Kijk in 't Jatstraat 5 (BAG 0014100010920491, rijksmonument 18644: "pand met verdieping onder zadeldak
//    tegen dubbelgezwenkte top; rococovullingen in de boogtrommels boven de vensters"). Rode baksteen; vijf hoge
//    vensters beneden (rechts de deur) onder ontlastingsbogen met visgraatmetselwerk; vijf vensters op de verdieping
//    met crème rococotrommels; klokgevel met drie vensters; veel smeedijzeren ankers. Maten: Commons "Groningen Oude
//    Kijk in 't Jatstraat 5.JPG" (CWKramer 2010, frontaal, schuin omhoog), geschaald op de BAG-breedte 7,21 m. ──
const g5 = gevel('0014100010920491', [-241.1, 115.6], [-237.6, 121.9]);
{
  k.node('ok5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '74402f', brickD: '653526', herring: '7d4534', white: 'efe8d6', cream: 'dccfa8', glass: '263034', frame: '2a332f', door: '2b3a33', iron: '1c1b1a' };
  const AX = [0.62, 1.85, 3.15, 4.55, 6.1].map(s), WG = [0.92, 1.0, 1.05, 1.1, 1.25], G = [0.85, 3.8], F = [5.15, 7.95], SH = 9.45, TOP = 13.3;
  const outline = [[L, 0], [R, 0], [R, SH], ...gableOutline('klok', { x0: L, x1: R, y0: SH, top: TOP, neck: 2.7, waist: 1.3 }).filter((p) => p[1] > SH + 1e-6 || Math.abs(p[0]) < W / 2 - 1e-3), [L, SH]];
  const holes = [];
  AX.forEach((x, i) => { holes.push(rect(x - WG[i] / 2, i === 4 ? 0.02 : G[0], x + WG[i] / 2, G[1])); holes.push(rect(x - WG[i] / 2 + 0.05, F[0], x + WG[i] / 2 - 0.05, F[1])); });
  const GW = [[s(2.7), 9.75, 11.05, 0.5], [s(3.6), 9.6, 11.2, 0.95], [s(4.5), 9.75, 11.05, 0.5]];
  for (const [x, y0, y1, w] of GW) holes.push(rect(x - w / 2, y0, x + w / 2, y1));
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  AX.forEach((x, i) => {
    const w = WG[i];
    if (i === 4) {
      k.pane(x, 0.02, 2.15, w - 0.1, { z: 0.02, colour: C.door, glass: '2a2c2b', frame: 0.08, panel: 2.1, panelColour: C.door });
      k.pane(x, 2.15, G[1], w, { z: 0.02, colour: C.cream, glass: C.glass, cols: 3, rows: 3, frame: 0.07 });
    } else k.pane(x, G[0], G[1], w, { z: 0.02, colour: C.white, glass: C.glass, cols: 3, rows: 5, frame: 0.07 });
    // ontlastingsboog met visgraatveld
    k.mat('baksteen').slab(archHole(x, G[1], G[1] + 1.15, w + 0.2, 0.55), WALL, WALL + 0.015, C.herring);
    k.arch(x, G[1] + 0.55, w + 0.3, 0.6, 0.12, WALL, WALL + 0.03, C.brickD, { n: 8 });
    k.pane(x, F[0], F[1], w - 0.1, { z: 0.02, colour: C.white, glass: C.glass, cols: 3, rows: 4, transom: 6.9, top: { cols: 3, rows: 2 }, frame: 0.07 });
    k.mat('natuursteen').block(x - w / 2, F[0] - 0.1, 0, x + w / 2, F[0], WALL + 0.06, '9d9a92');
    // rococotrommel boven het venster
    k.mat('pleister').slab(archHole(x, F[1] + 0.02, F[1] + 0.9, w + 0.1, 0.45), WALL, WALL + 0.06, C.cream);
    k.mat('baksteen').arch(x, F[1] + 0.45, w + 0.2, 0.47, 0.13, WALL, WALL + 0.04, C.brickD, { n: 8 });
  });
  for (const [x, y0, y1, w] of GW) {
    k.pane(x, y0, y1, w, { z: 0.02, colour: C.white, glass: C.glass, cols: w > 0.7 ? 3 : 2, rows: 4, frame: 0.06 });
    k.mat('natuursteen').block(x - w / 2 - 0.05, y0 - 0.08, 0, x + w / 2 + 0.05, y0, WALL + 0.05, '9d9a92');
  }
  // band op de aanzet van de top, voluten op de schouders, kap
  k.mat('natuursteen');
  k.ledge(L, R, SH - 0.12, prof([[0.06, 0.12]]), C.cream);
  for (const x of [L + 0.2, R - 0.2]) k.turned(x, SH, WALL - 0.05, [[0, 0.16], [0.25, 0.18], [0.4, 0.1], [0.45, 0]], C.cream, { n: 6 });
  k.block(-1.45, TOP - 0.05, -0.1, 1.45, TOP + 0.12, WALL + 0.14, '4a4a48');
  k.ledge(-1.5, 1.5, TOP + 0.12, prof([[0.18, 0.06]]), '4a4a48');
  k.mat('pleister').slab(k.roundTop(0, 12.0, 0.45, { rise: 0.225, n: 8 }).concat(k.roundTop(0, 12.0, 0.45, { rise: -0.225, n: 8 }).slice(1, -1).reverse()), WALL, WALL + 0.04, C.cream);
  // smeedijzeren ankers
  for (const a of [0.05, 1.25, 2.5, 3.85, 5.3, 6.95]) { anker(s(a) + (a < 0.1 ? 0.15 : a > 6.9 ? -0.15 : 0), 4.5, 0.6); anker(s(a) + (a < 0.1 ? 0.2 : a > 6.9 ? -0.2 : 0), 8.6, 0.55); }
  for (const a of [2.15, 5.05]) anker(s(a), 10.6, 0.55);
  for (const a of [3.1, 4.1]) anker(s(a), 12.3, 0.5);
  k.mat('dak').add([[L + 0.3, SH + 0.2, WALL - 0.05], [R - 0.3, SH + 0.2, WALL - 0.05], [R - 0.3, TOP - 0.3, -5], [L + 0.3, TOP - 0.3, -5]], [[0, 1, 2, 3]], '4b4f52');
}

// ── Oude Kijk in 't Jatstraat 3, 3a (BAG 0014100010930255, gemeentelijk monument, 1905, art nouveau): lichte
//    verblendsteen met rode banden, een witte houten erker over twee verdiepingen aan de noordkant, een grote
//    hoefijzerboog met rood-witte boogstenen in de bovenste verdieping, zwarte winkelpui met schuine kap.
//    Alleen schuin gezien (Mapillary 256166496255168 en 1624806497730075, rand van de Commons-foto van 5): maten en
//    indeling grotendeels geschat. ──
const g3 = gevel('0014100010930255', [-237.6, 121.9], [-234.8, 127.1]);
{
  k.node('ok3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'd3ccba', red: 'a24b37', white: 'f2f1ec', black: '27292b', glass: '283033', frame: 'eeeae0', plint: '7a3c30' };
  const PUI = 3.9, TOP = 11.3;
  const E = [0.55, 3.45], EY = [4.35, 8.55], EZ = WALL + 0.6;
  const R1 = [4.0, 5.35];
  const holes = [rect(s(E[0] + 0.2), EY[0] + 0.1, s(E[1] - 0.2), EY[1] - 0.1), rect(s(R1[0]), 4.6, s(R1[1]), 6.6), rect(s(R1[0]), 7.2, s(R1[1]), 8.9), archHole(s(2.0), 9.3, 10.9, 2.2, 0.9)];
  k.mat('baksteen').slab(rect(L, PUI, R, TOP), 0, WALL, C.brick, { holes });
  for (const y of [9.05, 10.95]) k.block(L, y, WALL, R, y + 0.18, WALL + 0.02, C.red);
  k.block(L, TOP - 0.05, 0, R, TOP + 0.2, WALL + 0.1, C.red);
  k.mat('natuursteen').block(L - 0.03, TOP + 0.2, -0.05, R + 0.03, TOP + 0.3, WALL + 0.14, 'cfc8b8');
  // hoefijzerboog met rood-witte boogstenen
  for (let i = 0; i < 9; i++) {
    const a0 = Math.PI - (Math.PI * i) / 9, a1 = Math.PI - (Math.PI * (i + 1)) / 9, cx = s(2.0), cy = 10.0, r0 = 1.1, r1 = 1.45, ry = 0.9 / 1.1;
    const p = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * ry];
    k.mat('baksteen').slab([p(a0, r0), p(a1, r0), p(a1, r1), p(a0, r1)], WALL, WALL + 0.04, i % 2 ? C.white : C.red);
  }
  k.pane(s(2.0), 9.3, 10.0, 2.2, { colour: C.frame, glass: C.glass, cols: 3, frame: 0.07, arched: 0.9 });
  for (const [y0, y1] of [[4.6, 6.6], [7.2, 8.9]]) {
    k.pane(s((R1[0] + R1[1]) / 2), y0, y1, R1[1] - R1[0], { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.5, frame: 0.07 });
    k.mat('natuursteen').block(s(R1[0]) - 0.05, y0 - 0.08, 0, s(R1[1]) + 0.05, y0, WALL + 0.06, 'cfc8b8');
    k.mat('baksteen').block(s(R1[0]) - 0.08, y1, WALL, s(R1[1]) + 0.08, y1 + 0.2, WALL + 0.03, C.red);
  }
  // witte houten erker (vijfzijdig benaderd met schuine wangen)
  const ex0 = s(E[0]), ex1 = s(E[1]), ein = 0.45;
  k.mat('schrijnwerk');
  k.add([[ex0, EY[0], WALL], [ex1, EY[0], WALL], [ex1 - ein, EY[0], EZ], [ex0 + ein, EY[0], EZ]], [[0, 3, 2, 1]], C.white);
  k.add([[ex0, EY[1], WALL], [ex1, EY[1], WALL], [ex1 - ein, EY[1], EZ], [ex0 + ein, EY[1], EZ]], [[0, 1, 2, 3]], C.white);
  k.block(ex0 + ein, EY[0] - 0.35, EZ - 0.5, ex1 - ein, EY[0], EZ, C.white);
  k.block(ex0 + ein - 0.05, EY[1], WALL, ex1 - ein + 0.05, EY[1] + 0.15, EZ + 0.08, C.white);
  k.pane((ex0 + ex1) / 2, EY[0] + 0.05, EY[1] - 0.05, ex1 - ex0 - 2 * ein, { z: EZ - 0.05, colour: C.white, glass: C.glass, cols: 2, transom: 6.4, rail: null, frame: 0.08 });
  k.block((ex0 + ex1) / 2 - (ex1 - ex0 - 2 * ein) / 2, 6.35, EZ - 0.06, (ex0 + ex1) / 2 + (ex1 - ex0 - 2 * ein) / 2, 6.7, EZ + 0.02, C.white);
  for (const [xa, xb] of [[ex0, ex0 + ein], [ex1, ex1 - ein]]) {
    k.add([[xa, EY[0], WALL], [xb, EY[0], EZ], [xb, EY[1], EZ], [xa, EY[1], WALL]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.white);
    k.mat('glas').add([[xa + (xb - xa) * 0.15, EY[0] + 0.3, WALL + 0.09 + 0.6 * 0.15], [xa + (xb - xa) * 0.85, EY[0] + 0.3, WALL + 0.6 * 0.85 + 0.01], [xa + (xb - xa) * 0.85, 6.3, WALL + 0.6 * 0.85 + 0.01], [xa + (xb - xa) * 0.15, 6.3, WALL + 0.09 + 0.6 * 0.15]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.glass);
    k.mat('schrijnwerk');
  }
  // zwarte winkelpui met schuine kap
  k.mat('schrijnwerk');
  k.add([[L, 3.35, WALL + 0.05], [R, 3.35, WALL + 0.05], [R, 3.75, WALL + 0.55], [L, 3.75, WALL + 0.55]], [[0, 1, 2, 3]], C.black);
  k.add([[L, 3.75, WALL + 0.55], [R, 3.75, WALL + 0.55], [R, PUI + 0.2, WALL - 0.02], [L, PUI + 0.2, WALL - 0.02]], [[0, 1, 2, 3]], C.black);
  k.block(L, 3.1, 0, R, 3.4, WALL + 0.06, C.black);
  for (const [a, b] of [[0, 0.2], [3.55, 3.7], [W - 0.2, W]]) k.block(s(a), 0.5, 0, s(b), 3.1, WALL + 0.06, C.black);
  k.pane(s(1.88), 0.5, 3.1, 3.35, { z: WALL - 0.04, colour: C.black, glass: C.glass, cols: 2, frame: 0.06 });
  k.pane(s(4.75), 0.05, 3.1, 1.95, { z: WALL - 0.06, colour: C.black, glass: C.glass, frame: 0.06, cols: 2, panel: 0.5, panelColour: C.black });
  k.mat('baksteen').block(L, 0, 0, s(3.7), 0.5, WALL + 0.06, C.plint);
}

save('oude-kijk-in-t-jatstraat-5', k, [
  { knoop: 'ok10-voor', bag: '0014100010910758', gevel: g10 },
  { knoop: 'ok8-voor', bag: '0014100010935122', gevel: g8 },
  { knoop: 'ok6-voor', bag: '0014100010930446', gevel: g6 },
  { knoop: 'ok4-voor', bag: '0014100010947908', gevel: g4 },
  { knoop: 'ok5-voor', bag: '0014100010920491', gevel: g5 },
  { knoop: 'ok3-voor', bag: '0014100010930255', gevel: g3 },
], { bron: 'docs/panden/oude-kijk-in-t-jatstraat-5.md', append: true });
for (const [n, g] of Object.entries({ g10, g8, g6, g4, g5, g3 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
