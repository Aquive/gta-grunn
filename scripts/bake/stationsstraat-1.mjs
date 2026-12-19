// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Stationsstraat, plak 1: oostwand Coehoornsingel 117 (hoekpand), Stationsstraat 14 en de Zuiderkerk (12a-d);
// westwand Stationsstraat 11 (hoek Ganzevoortsingel) en 9.
// Bakken: node scripts/bake/stationsstraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: Zuiderkerk uit de frontale Commons-foto 26996127 (2011, perspectiefgecorrigeerd; 850 px = BAG-breedte);
// de rest uit Mapillary 2018-09-04 en 2025-12-29 (schuin) en Commons 2010 (schuin): grotendeels geschat.
// Zie docs/panden/stationsstraat-1.md.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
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
/** Rondboog-gat (halve cirkel bovenop). */
const roundHole = (x0, y0, x1, y1) => {
  const w = x1 - x0, pts = [[x0, y0], [x1, y0], [x1, y1 - w / 2]];
  for (let i = 1; i < 10; i++) { const a = (Math.PI * i) / 10; pts.push([(x0 + x1) / 2 + (w / 2) * Math.cos(a), y1 - w / 2 + (w / 2) * Math.sin(a)]); }
  pts.push([x0, y1 - w / 2]);
  return pts;
};
/** Gestreept zonnescherm/'kussen' boven een venster: n banen in twee kleuren, van yTop omlaag. */
function scherm(x, yTop, w, h, cA, cB, { n = 4, z = WALL, uit = 0.28 } = {}) {
  k.mat('schrijnwerk');
  const bw = w / n;
  for (let i = 0; i < n; i++) k.add([[x - w / 2 + i * bw, yTop, z], [x - w / 2 + (i + 1) * bw, yTop, z], [x - w / 2 + (i + 1) * bw, yTop - h, z + uit], [x - w / 2 + i * bw, yTop - h, z + uit]], [[0, 3, 2, 1]], i % 2 ? cB : cA);
}
/** Halfronde balkonplaat (horizontaal) met balustrade; middelpunt (x, y) op de gevel, straal r. */
function halfBalkon(x, y, r, col, { balusters = 9, hoogte = 0.8, dik = 0.16 } = {}) {
  const n = 10, top = [], bot = [];
  for (let i = 0; i <= n; i++) { const a = (Math.PI * i) / n; top.push([x + r * Math.cos(a), y, WALL + r * Math.sin(a)]); }
  k.mat('pleister');
  const all = [...top.map((p) => [p[0], p[1], p[2]]), ...top.map((p) => [p[0], p[1] - dik, p[2]])];
  const nn = top.length;
  const faces = [[...Array(nn).keys()], [...Array(nn).keys()].map((i) => i + nn).reverse()];
  for (let i = 0; i < nn - 1; i++) faces.push([i, i + nn, i + nn + 1, i + 1]);
  faces.push([0, nn - 1, 2 * nn - 1, nn]);
  k.add(all, faces.map((f) => f), col);
  // balustrade: leuning + balusters op de rand
  const rr = r - 0.06;
  for (let i = 0; i < n; i++) {
    const a0 = (Math.PI * i) / n, a1 = (Math.PI * (i + 1)) / n;
    k.rod([x + rr * Math.cos(a0), y + hoogte, WALL + rr * Math.sin(a0)], [x + rr * Math.cos(a1), y + hoogte, WALL + rr * Math.sin(a1)], 0.04, col, { n: 5, caps: false });
  }
  for (let i = 0; i <= balusters; i++) {
    const a = (Math.PI * i) / balusters;
    k.turned(x + rr * Math.cos(a), y, WALL + rr * Math.sin(a), [[0, 0.04], [0.15, 0.05], [0.4, 0.035], [0.65, 0.05], [hoogte, 0.04]], col, { n: 5 });
  }
}
/** Rechte balustrade: rij balusters tussen x0 en x1 op hoogte y, dikte d (uit de gevel). */
function balustrade(x0, x1, y, z, h, col, { stap = 0.2, mat = 'natuursteen' } = {}) {
  k.mat(mat);
  k.block(x0, y + h - 0.08, z - 0.08, x1, y + h, z + 0.08, col);
  k.block(x0, y, z - 0.08, x1, y + 0.07, z + 0.08, col);
  for (let x = x0 + stap / 2; x < x1; x += stap) k.turned(x, y + 0.07, z, [[0, 0.04], [0.08, 0.05], [0.3, 0.032], [h - 0.15, 0.045]], col, { n: 5 });
}

// ═════════════════════════ Zuiderkerk (Stationsstraat 12a-d, BAG 0014100010917975) ═════════════════════════
// Gereformeerde Zuiderkerk 1900-01 (Tjeerd Kuipers/Y. van der Veen), rode baksteen met natuursteen: voorgevel van drie
// traveeën (twee rondbogige portalen en een groot segmentboogvenster), loggia, hoge pijlers, rechts een lage en links een
// hoge klokkentoren, daartussen de tuitgevel van het schip met roosvenster. Commons 26996127 (frontaal): gezien.
const gZK = gevel('0014100010917975', [-253.4, 601.2], [-251.5, 589.4]);
{
  k.node('zk-voor');
  const W = gZK.breedte, L = -W / 2, R = W / 2;
  const sc = W / 850;                                  // m per foto-pixel (850 px = BAG-breedte)
  const X = (px) => L + (px - 190) * sc;                // foto-x → modelstelsel
  const Y = (py) => (1925 - py) * sc;                    // foto-y → hoogte
  const C = { brick: '7d3523', brickD: '6a2b1e', stone: 'a29c88', stoneL: 'b9b3a0', roof: '3a3d41', glass: '2a3036', dark: '25252b', door: '2a1c14', amber: 'b9742a', red: '7a2424', gold: 'b8963c' };
  const hole = (x0px, x1px, y0px, y1px, rise) => archHole(X(x0px), Y(y0px), X(x1px), Y(y1px), rise * sc);
  const front0 = Y(1385), PAR = Y(1290);
  const holes = [
    hole(262, 395, 1920, 1665, 55),            // linker portaal
    hole(830, 1005, 1920, 1665, 60),           // rechter portaal
    hole(520, 722, 1855, 1690, 40),            // groot middenvenster
    ...[0, 1, 2, 3].map((i) => hole(512 + i * 52, 553 + i * 52, 1530, 1440, 20)), // loggia, vier boogvensters
    hole(868, 905, 1475, 1415, 18), hole(918, 955, 1475, 1415, 18),                 // rechts twee
  ];
  k.mat('baksteen').slab(rect(L, 0, R, Y(1345)), 0, WALL, C.brick, { holes });
  // portalen: gestapelde bogen (baksteen, steen) en zware dubbele deuren met cirkelbeslag
  for (const [x0, x1] of [[262, 395], [830, 1005]]) {
    const xm = (X(x0) + X(x1)) / 2, w = X(x1) - X(x0);
    k.mat('natuursteen');
    k.arch(xm, Y(1665) - 0.05, w + 0.35, 0.32 + w * 0.12, 0.17, 0, WALL + 0.1, C.stoneL);
    k.arch(xm, Y(1665) - 0.05, w + 0.8, 0.38 + w * 0.12, 0.22, 0, WALL + 0.06, C.brickD);
    k.mat('schrijnwerk');
    k.pane(xm, 0.15, Y(1665) + 0.05, w - 0.1, { z: WALL - 0.55, colour: C.door, glass: '15110e', cols: 2, frame: 0.1, panel: Y(1665) - 0.2, panelColour: C.door, arched: 0.55, depth: 0.12 });
    k.mat('natuursteen').block(xm - w / 2 - 0.3, 0, 0, xm + w / 2 + 0.3, 0.14, WALL + 0.55, C.stone);   // drempel/trede
  }
  // middenvenster: tracering van baksteen en glas-in-lood
  {
    const xm = (X(520) + X(722)) / 2, w = X(722) - X(520);
    k.mat('natuursteen');
    k.arch(xm, Y(1690), w + 0.3, 0.55, 0.15, 0, WALL + 0.08, C.stoneL);
    k.block(xm - w / 2 - 0.2, Y(1858), 0, xm + w / 2 + 0.2, Y(1858) + 0.18, WALL + 0.12, C.stone);
    k.pane(xm, Y(1855), Y(1650), w - 0.05, { z: WALL - 0.2, colour: C.amber, glass: '2f3a40', cols: 4, frame: 0.07, transom: Y(1760), top: { cols: 4 }, arched: 0.5, depth: 0.1 });
    k.mat('natuursteen').block(xm - w / 2 - 0.1, 0.0, 0, xm + w / 2 + 0.1, Y(1858) - 0.02, WALL + 0.35, C.stone); // stoep van natuursteen
  }
  // loggia op de verdieping: vier boogvensters met zuiltjes
  for (let i = 0; i < 4; i++) {
    const x0 = X(512 + i * 52), x1 = X(553 + i * 52), xm = (x0 + x1) / 2;
    k.mat('natuursteen').arch(xm, Y(1440), x1 - x0 + 0.1, 20 * sc, 0.07, 0, WALL + 0.05, C.stoneL);
    k.pane(xm, Y(1530), Y(1440), x1 - x0, { z: WALL - 0.2, colour: C.dark, glass: C.glass, cols: 1, frame: 0.05, arched: 0.2, depth: 0.08 });
    k.mat('natuursteen').turned((x1 + X(512 + (i + 1) * 52)) / 2, Y(1530), WALL - 0.05, [[0, 0.07], [0.12, 0.05], [Y(1440) - Y(1530) - 0.08, 0.05], [Y(1440) - Y(1530), 0.08]], C.stone, { n: 6 });
  }
  for (const [a, b] of [[868, 905], [918, 955]]) {
    const x0 = X(a), x1 = X(b), xm = (x0 + x1) / 2;
    k.mat('natuursteen').arch(xm, Y(1415), x1 - x0 + 0.1, 18 * sc, 0.07, 0, WALL + 0.05, C.stoneL);
    k.pane(xm, Y(1475), Y(1415), x1 - x0, { z: WALL - 0.2, colour: C.dark, glass: C.glass, cols: 1, frame: 0.05, arched: 0.18, depth: 0.08 });
  }
  // lijsten en stenen banden
  k.mat('natuursteen');
  k.block(L, Y(1655) - 0.05, 0, R, Y(1655), WALL + 0.07, C.stoneL);
  k.block(L, Y(1568), 0, R, Y(1568) + 0.09, WALL + 0.06, C.stoneL);
  k.block(L, Y(1350) - 0.06, 0, R, Y(1350) + 0.02, WALL + 0.12, C.stone);
  k.ledge(L, R, Y(1345) + 0.02, prof([[0.08, 0.06], [0.14, 0.08]]), C.stone, { ends: true });
  // linker en rechter balkon + balustrades
  balustrade(X(240), X(425), Y(1555), WALL + 0.1, 0.65, C.stone);
  balustrade(X(805), X(1032), Y(1520), WALL + 0.1, 0.65, C.stone);
  balustrade(X(492), X(733), Y(1340), WALL + 0.05, 0.7, C.stone, { stap: 0.17 });
  // bovenverdieping links en rechts (terugliggend, 1 m): kleine boogvensterparen en balustrade
  k.mat('baksteen').block(X(262), Y(1555), -1.0, X(430), Y(1400), 0.02, C.brick);
  for (const px of [337, 380]) { k.mat('natuursteen').arch(X(px), Y(1490), 0.42, 0.14, 0.06, -1.0, -0.96, C.stoneL); k.pane(X(px), Y(1490) - 0.5, Y(1490), 0.38, { z: -1.04, colour: C.dark, glass: C.glass, cols: 1, frame: 0.04, arched: 0.17, depth: 0.06 }); }
  balustrade(X(262), X(430), Y(1400), -0.9, 0.7, C.stone);
  // pijlers: links en rechts van het midden, tot ver boven de gevel, met afdekplaat en kruisbloem
  for (const [a, b] of [[420, 492], [735, 806]]) {
    k.mat('baksteen').block(X(a), 0, -0.3, X(b), Y(1190), WALL + 0.14, C.brick);
    k.mat('natuursteen');
    k.block(X(a) - 0.05, Y(1190) - 0.02, -0.35, X(b) + 0.05, Y(1190) + 0.14, WALL + 0.2, C.stone);
    k.block(X(a) - 0.04, Y(1590), -0.3, X(b) + 0.04, Y(1590) + 0.16, WALL + 0.2, C.stoneL);
    k.block(X(a) - 0.04, Y(1745), -0.3, X(b) + 0.04, Y(1745) + 0.14, WALL + 0.2, C.stoneL);
    const xm = (X(a) + X(b)) / 2;
    k.turned(xm, Y(1190) + 0.14, -0.05, [[0, 0.18], [0.2, 0.12], [0.42, 0.2], [0.6, 0.06]], C.stone, { n: 6 });
    k.block(xm - 0.04, Y(1190) + 0.45, -0.1, xm + 0.04, Y(1190) + 0.75, 0, C.stone);
  }
  // linker traptoren/trapgevel: smal baksteen vlak tot ~12 m naast de pijler, met schuine afdekking
  k.mat('baksteen').block(X(190), 0, -0.8, X(262), Y(1075), 0.05, C.brick);
  k.mat('natuursteen').block(X(190) - 0.04, Y(1075), -0.85, X(262) + 0.04, Y(1075) + 0.12, 0.1, C.stone);
  k.mat('baksteen').slab([[X(262), Y(1400)], [X(262), Y(1075)], [X(325), Y(1100)], [X(325), Y(1400)]], -0.5, -0.1, C.brick);
  // ── schip: tuitgevel met roosvenster en kantelen (z = -1,6) ──
  {
    const x0 = X(525), x1 = X(812), xm = (x0 + x1) / 2, y0 = Y(1345), zS = -1.6;
    const gab = [[x0, y0], [x1, y0], [x1, Y(1110)], [xm + 0.62, Y(960)], [xm + 0.62, Y(900)], [xm + 0.2, Y(900)], [xm + 0.2, Y(930)], [xm - 0.2, Y(930)], [xm - 0.2, Y(900)], [xm - 0.62, Y(900)], [xm - 0.62, Y(960)], [x0, Y(1110)]];
    const rw = X(740) - X(595), rx = (X(595) + X(740)) / 2;
    const hl = roundHole(rx - rw / 2, Y(1290), rx + rw / 2, Y(1210));
    k.mat('baksteen').slab(gab, zS - 0.4, zS, C.brick, { holes: [hl] });
    k.pane(rx, Y(1290), Y(1190), rw, { z: zS - 0.3, colour: C.amber, glass: '3a4650', cols: 5, frame: 0.07, rows: 2, arched: rw / 2, depth: 0.12 });
    // twee gesloten roode luiken in de top
    for (const px of [650, 690]) k.mat('schrijnwerk').block(X(px) - 0.16, Y(1130), zS, X(px) + 0.16, Y(1090), zS + 0.04, C.red);
    k.mat('natuursteen');
    k.ledgeAlong(x0 - 0.02, Y(1110), xm - 0.62, Y(960), prof([[0.08, 0.08]]), C.stone);
    k.ledgeAlong(x1 + 0.02, Y(1110), xm + 0.62, Y(960), prof([[0.08, 0.08]]), C.stone);
    k.mat('dak').add([[x0, y0, zS - 0.05], [x1, y0, zS - 0.05], [xm, Y(930), zS - 0.1], [x0, Y(1110), zS - 4], [x1, Y(1110), zS - 4], [xm, Y(930), zS - 5]], [[0, 1, 2], [0, 2, 3]], C.roof);
  }
  // ── grote toren (links): schacht, galmgaten, klokkenvak met twee wijzerplaten, galerij en leien spits ──
  {
    const x0 = X(322), x1 = X(520), xm = (x0 + x1) / 2, zT = -0.9, d = 2.9;
    k.mat('baksteen').block(x0, Y(1330), zT - d, x1, Y(385), zT, C.brick);
    k.mat('natuursteen');
    for (const py of [1130, 1000, 905, 690, 440]) k.block(x0 - 0.04, Y(py), zT - d, x1 + 0.04, Y(py) + 0.1, zT + 0.05, C.stoneL);
    // klein smal raam onder de galerij (glas-in-lood)
    k.pane(xm - 0.05, Y(1300), Y(1150), 0.4, { z: zT - 0.04, colour: C.stone, glass: '3a4650', cols: 1, frame: 0.05, depth: 0.05 });
    // galerij op consoles (op ~11,5 m) met roode luiken erboven
    k.mat('baksteen').block(xm - 0.8, Y(1130) - 0.55, zT - 0.2, xm + 0.55, Y(1130), zT + 0.55, C.brick);
    balustrade(xm - 0.85, xm + 0.6, Y(1130), zT + 0.55, 0.55, C.stone);
    k.mat('schrijnwerk').block(xm - 0.55, Y(1020), zT - 0.01, xm - 0.15, Y(985), zT + 0.03, C.red);
    // galmgaten: twee boogopeningen in diepe nis
    for (const dx of [-0.5, 0.5]) {
      k.mat('natuursteen').arch(xm + dx, Y(920) - 0.1, 0.55, 0.3, 0.07, zT, zT + 0.05, C.stoneL);
      k.mat('schrijnwerk').pane(xm + dx, Y(1000), Y(920), 0.42, { z: zT - 0.06, colour: '1b1b1d', glass: '121214', cols: 4, frame: 0.03, arched: 0.1, depth: 0.1 });
      k.pane(xm + dx, Y(1000) - 0.2, Y(1000) + 0.05, 0.1, { z: zT - 0.06, colour: '1b1b1d', glass: '121214', frame: 0.03, depth: 0.05 });
    }
    // wijzerplaat (voorzijde): witte schijf in steen met zwarte ring en gouden cijfers
    const cy = Y(590), cz = zT + 0.02;
    k.mat('natuursteen').block(xm - 0.85, cy - 0.85, zT - 0.02, xm + 0.85, cy + 0.85, cz + 0.06, C.stoneL);
    k.mat('schrijnwerk').rod([xm, cy, cz + 0.06], [xm, cy, cz + 0.1], 0.74, '1d1d20', { n: 20 });
    k.rod([xm, cy, cz + 0.1], [xm, cy, cz + 0.13], 0.66, 'e9e5d2', { n: 20 });
    for (let h = 0; h < 12; h++) { const a = (h * Math.PI) / 6; k.block(xm + Math.sin(a) * 0.52 - 0.03, cy + Math.cos(a) * 0.52 - 0.05, cz + 0.13, xm + Math.sin(a) * 0.52 + 0.03, cy + Math.cos(a) * 0.52 + 0.05, cz + 0.15, C.gold); }
    k.block(xm - 0.03, cy, cz + 0.13, xm + 0.03, cy + 0.5, cz + 0.16, '15151a');
    k.block(xm - 0.025, cy - 0.04, cz + 0.13, xm + 0.4, cy + 0.04, cz + 0.17, '15151a');
    // klokkenvak boven de wijzerplaat en kroonlijst
    for (const dx of [-0.35, 0.35]) k.mat('schrijnwerk').pane(xm + dx, Y(525), Y(470), 0.3, { z: zT - 0.06, colour: '1b1b1d', glass: '121214', cols: 2, frame: 0.03, arched: 0.1, depth: 0.1 });
    k.mat('natuursteen').ledge(x0 - 0.2, x1 + 0.2, Y(395), [[zT + 0.4, 0], [zT + 0.4, 0.16], [zT, 0.16], [zT, 0.34], [zT - d - 0.2, 0.34], [zT - d - 0.2, 0]], C.stone, { ends: true });
    // leien spits met vier uitstekende steenfiguren
    const yb = Y(385) + 0.3, ya = yb + 2.1;
    k.mat('dak').add([[x0 + 0.1, yb, zT + 0.1], [x1 - 0.1, yb, zT + 0.1], [x1 - 0.1, yb, zT - d + 0.1], [x0 + 0.1, yb, zT - d + 0.1], [xm, ya, zT - d / 2 + 0.1]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], C.roof);
    k.mat('ijzer').rod([xm, ya, zT - d / 2 + 0.1], [xm, ya + 1.0, zT - d / 2 + 0.1], 0.025, '25252a', { n: 4 });
    k.block(xm - 0.015, ya + 0.7, zT - d / 2, xm + 0.015, ya + 1.05, zT - d / 2 + 0.2, '25252a');
    k.mat('natuursteen');
    for (const [dx, dz] of [[-1, 0.2], [1, 0.2], [-1, -d - 0.2], [1, -d - 0.2]]) k.block(xm + dx * (x1 - x0) / 2 - 0.1, yb - 0.3, zT + dz - 0.1, xm + dx * (x1 - x0) / 2 + 0.1 + dx * 0.25, yb + 0.35, zT + dz + 0.1, C.stone);
  }
  // ── kleine toren (rechts): galmgaten en kantelen, kruisbloem ──
  {
    const x0 = X(908), x1 = X(1030), xm = (x0 + x1) / 2, zT = -0.7;
    k.mat('baksteen').block(x0, Y(1300), zT - 1.6, x1, Y(935), zT, C.brick);
    k.mat('natuursteen').block(x0 - 0.05, Y(935), zT - 1.65, x1 + 0.05, Y(935) + 0.1, zT + 0.05, C.stone);
    for (const dx of [-0.28, 0.28]) { k.pane(xm + dx, Y(960), Y(875), 0.3, { z: zT - 0.05, colour: '1b1b1d', glass: '121214', cols: 1, frame: 0.03, arched: 0.12, depth: 0.1 }); }
    k.mat('baksteen').block(x0 + 0.05, Y(935) + 0.1, zT - 1.5, x1 - 0.05, Y(790), zT - 0.1, C.brick);
    k.mat('natuursteen').block(xm - 0.18, Y(790), zT - 1.0, xm + 0.18, Y(745), zT - 0.4, C.stone);
    k.turned(xm, Y(745), zT - 0.7, [[0, 0.1], [0.15, 0.06], [0.35, 0.1], [0.5, 0.03]], C.stone, { n: 6 });
  }
  // dakje op de zijkant (achter de voorste rij: slate tentkapjes op de balkons)
  k.mat('dak');
  k.add([[X(240), Y(1555) + 0.7, 0.2], [X(425), Y(1555) + 0.7, 0.2], [X(425), Y(1400), -0.9], [X(240), Y(1400), -0.9]], [[0, 3, 2, 1]], C.roof);
}

// ═════════════════════════ Stationsstraat 14 (BAG 0014100010948923) ═════════════════════════
// Smal herenhuis (3 bouwlagen): rode baksteen met witte banden, deur met rondboog links... zie foto's.
// Commons 26996127 (rechterrand) en Mapillary 1954925065121827 (2025): gezien (rechterkant van de foto), maten geschat.
const g14 = gevel('0014100010948923', [-254.6, 607.1], [-253.7, 602.1]);
{
  k.node('ss14-voor');
  const W = g14.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7a3326', white: 'dcd7c6', frame: 'dcd7c6', glass: '2a3036', door: '4a1a22', stone: 'a29c88' };
  const G1 = 3.45, F1a = 4.1, F1b = 6.9, F2a = 8.3, F2b = 10.9, COR = 11.9;
  const ax = W * 0.5;
  const holes = [
    rect(s(0.35), 0.0, s(1.55), 2.9),                              // deur (links)
    rect(s(2.1), 0.7, s(W - 0.45), G1 - 0.3),                      // raam begane grond
    rect(s(ax) - 0.55, F1a, s(ax) + 0.55, F1b), rect(s(ax) - 0.55, F2a, s(ax) + 0.55, F2b),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, COR), 0, WALL, C.brick, { holes });
  // witte banden: plint, kordon, sporen onder de vensters, lateien met schuine hoeksteentjes
  k.mat('pleister');
  k.block(L, G1, 0, R, G1 + 0.14, WALL + 0.06, C.white);
  k.block(L, F2a - 0.15, 0, R, F2a - 0.05, WALL + 0.05, C.white);
  k.block(L, 0.0, 0, R, 0.45, WALL + 0.04, '8f8b80');
  for (const [a, b] of [[F1a, F1b], [F2a, F2b]]) {
    k.block(s(ax) - 0.7, b, 0, s(ax) + 0.7, b + 0.16, WALL + 0.07, C.white);
    for (const sg of [-1, 1]) k.block(s(ax) + sg * 0.62 - 0.06, a, 0, s(ax) + sg * 0.62 + 0.06, b, WALL + 0.05, C.white);
    k.block(s(ax) - 0.66, a - 0.12, 0, s(ax) + 0.66, a, WALL + 0.09, C.white);
    k.pane(s(ax), a, b, 1.1, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, transom: b - 0.7, top: { cols: 2 } });
  }
  k.arch(s(0.95), 2.9, 1.5, 0.35, 0.14, 0, WALL + 0.06, C.white);
  k.pane(s(0.95), 0.0, 2.9, 1.2, { z: WALL - 0.04, colour: C.door, glass: '1b1b1b', cols: 1, frame: 0.07, panel: 2.0, panelColour: C.door, transom: 2.5, top: { cols: 1 } });
  k.pane(s(2.1 + (W - 0.45 - 2.1) / 2), 0.7, G1 - 0.3, W - 0.45 - 2.1, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, transom: G1 - 0.9, top: { cols: 2 } });
  k.mat('pleister').block(s(2.0), 0.6, 0, s(W - 0.35), 0.7, WALL + 0.08, C.white);
  k.mat('pleister').ledge(L - 0.1, R + 0.1, COR - 0.1, prof([[0.1, 0.1], [0.28, 0.18], [0.48, 0.24]]), C.white, { ends: true });
  roofBack(L, R, COR + 0.12, COR + 2.4, 4.5, '3a3d41', { uit: 0.12 });
  // dakkapel
  k.mat('baksteen').block(s(ax) - 0.7, COR + 0.12, -0.2, s(ax) + 0.7, COR + 1.9, WALL + 0.05, C.brick);
  k.pane(s(ax), COR + 0.35, COR + 1.7, 0.75, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 1, frame: 0.05 });
  k.mat('pleister').block(s(ax) - 0.8, COR + 1.9, -0.2, s(ax) + 0.8, COR + 2.05, WALL + 0.12, C.white);
  k.mat('dak').add([[s(ax) - 0.75, COR + 2.05, WALL + 0.1], [s(ax) + 0.75, COR + 2.05, WALL + 0.1], [s(ax), COR + 2.7, -0.7], [s(ax) - 0.75, COR + 2.05, -1.5], [s(ax) + 0.75, COR + 2.05, -1.5]], [[0, 1, 2], [0, 2, 3], [1, 4, 2]], '3a3d41');
}

// ═════════════════════════ Coehoornsingel 117 (BAG 0014100010913576), hoek met de Stationsstraat ═════════════════════════
// Herenhuis 1893 in neorenaissance (RCE 485501): roodbruine baksteen met crème banden, souterrain met hardsteen en hek,
// drie traveeën aan de Stationsstraat (noordzijde met tuitgevel), afgeschuinde hoek van één travee, twee traveeën aan de
// Coehoornsingel met breed balkon op drie consoles en tuitgevel; oranje-witte zonneschermen; leien schilddak met kapellen.
// Commons 10835611 (2010-06-26, hoekfoto) en Mapillary 2018/2025: gezien, maten geschat.
const g117v = gevel('0014100010913576', [-256.2, 616.1], [-254.8, 608]);
const g117h = gevel('0014100010913576', [-254.9, 618.2], [-256.2, 616.1]);
const g117z = gevel('0014100010913576', [-250.2, 620.5], [-254.9, 618.2]);
const C117 = { brick: '6c2f26', brickD: '58261f', cream: 'd9ceaa', creamD: 'c6b98e', plint: '6f7074', frame: 'e6e1d0', glass: '2a3036', roof: '33363a', awnA: 'c9892c', awnB: 'e7e0cb', iron: '1d1d20' };
const PL = 1.15, GRND = [1.75, 4.05], VRD = [5.0, 7.25], COR117 = 8.25;
/** Venster met crème omlijsting, dorpel en lateikop; kruisroede-achtige indeling. */
function raam117(x, y0, y1, w, { arch = false, scherm: sw = true } = {}) {
  k.mat('pleister');
  k.block(x - w / 2 - 0.1, y0 - 0.12, 0, x + w / 2 + 0.1, y0, WALL + 0.1, C117.cream);
  for (const sg of [-1, 1]) k.block(x + sg * (w / 2 + 0.05) - 0.06, y0, 0, x + sg * (w / 2 + 0.05) + 0.06, y1, WALL + 0.05, C117.cream);
  if (arch) k.arch(x, y1, w + 0.2, 0.28, 0.14, 0, WALL + 0.07, C117.cream);
  else k.block(x - w / 2 - 0.12, y1, 0, x + w / 2 + 0.12, y1 + 0.16, WALL + 0.09, C117.cream);
  k.pane(x, y0, y1, w, { z: WALL - 0.08, colour: C117.frame, glass: C117.glass, cols: 2, frame: 0.06, transom: y1 - 0.55, top: { cols: 2 } });
  if (sw) scherm(x, y1 + (arch ? 0.4 : 0.15), w + 0.15, 0.85, C117.awnA, C117.awnB, { z: WALL + 0.06 });
}
{
  // — Stationsstraat-gevel (8,2 m): links (noord) tuitgevel-risaliet met twee assen, rechts één travee met pilasters —
  k.node('c117-voor');
  const W = g117v.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const ax = [1.2, 3.5, 6.35];
  const holes = [
    ...ax.map((x) => rect(s(x) - 0.65, GRND[0], s(x) + 0.65, GRND[1])), ...ax.map((x) => rect(s(x) - 0.65, VRD[0], s(x) + 0.65, VRD[1])),
  ];
  k.mat('baksteen').slab(rect(L, PL, R, COR117), 0, WALL, C117.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, PL, WALL + 0.04, C117.plint);
  k.mat('pleister');
  k.block(L, PL, 0, R, PL + 0.14, WALL + 0.07, C117.cream);
  k.block(L, 4.45, 0, R, 4.6, WALL + 0.07, C117.cream);
  k.block(L, 7.75, 0, R, 7.9, WALL + 0.07, C117.creamD);
  for (const x of ax) { raam117(x, GRND[0], GRND[1], 1.3, { arch: true }); raam117(x, VRD[0], VRD[1], 1.3); }
  // gemetselde pilasters in het rechter vak (over twee bouwlagen) met kapitelen
  for (const x of [4.95, 7.8]) { k.mat('baksteen').block(s(x) - 0.14, PL, 0, s(x) + 0.14, COR117 - 0.3, WALL + 0.06, '5f2a22'); k.mat('pleister').block(s(x) - 0.2, COR117 - 0.55, 0, s(x) + 0.2, COR117 - 0.3, WALL + 0.1, C117.cream); }
  k.mat('pleister').ledge(L - 0.12, R + 0.1, COR117 - 0.1, prof([[0.1, 0.12], [0.3, 0.2], [0.5, 0.26]]), C117.cream, { ends: true });
  // tuitgevel boven het noordelijke risaliet (assen 1 en 2): trapvormige schouders, kruisbloem, ronde zolderraam
  const gx0 = L, gx1 = s(4.65);
  const out = gableOutline('trap', { x0: gx0, x1: gx1, y0: COR117 + 0.05, top: COR117 + 3.9, neck: 0.9, steps: 2 });
  k.mat('baksteen').slab(out, -0.1, WALL, C117.brick);
  k.mat('pleister');
  k.ledgeAlong(gx0, COR117 + 0.2, (gx0 + gx1) / 2 - 0.45, COR117 + 3.9, prof([[0.06, 0.07]]), C117.cream);
  k.ledgeAlong(gx1, COR117 + 0.2, (gx0 + gx1) / 2 + 0.45, COR117 + 3.9, prof([[0.06, 0.07]]), C117.cream);
  k.pane((gx0 + gx1) / 2, COR117 + 1.3, COR117 + 2.6, 0.8, { z: WALL - 0.08, colour: C117.frame, glass: C117.glass, cols: 1, frame: 0.06 });
  k.mat('pleister').block((gx0 + gx1) / 2 - 0.55, COR117 + 2.6, 0, (gx0 + gx1) / 2 + 0.55, COR117 + 2.75, WALL + 0.08, C117.cream);
  scherm((gx0 + gx1) / 2, COR117 + 2.55, 0.95, 0.8, C117.awnA, C117.awnB, { z: WALL + 0.06 });
  k.mat('natuursteen').turned((gx0 + gx1) / 2, COR117 + 3.9, -0.02, [[0, 0.16], [0.18, 0.12], [0.38, 0.17], [0.7, 0.04]], C117.cream, { n: 6 });
  // dak (leien) erachter met twee dakkapellen met tentkapjes
  roofBack(L, R, COR117 + 0.2, 11.7, 5, C117.roof, { uit: 0.15 });
  const kap = s(6.35);
  k.mat('baksteen').block(kap - 0.7, COR117 + 0.2, -0.3, kap + 0.7, COR117 + 2.0, WALL + 0.02, C117.brick);
  k.pane(kap, COR117 + 0.45, COR117 + 1.8, 0.8, { z: WALL - 0.04, colour: C117.frame, glass: C117.glass, cols: 2, frame: 0.05 });
  k.mat('dak').add([[kap - 0.8, COR117 + 2.0, WALL + 0.1], [kap + 0.8, COR117 + 2.0, WALL + 0.1], [kap, COR117 + 3.0, -0.4], [kap - 0.8, COR117 + 2.0, -1.4], [kap + 0.8, COR117 + 2.0, -1.4]], [[0, 1, 2], [0, 2, 4, 1], [0, 3, 2], [1, 4, 2]], C117.roof);
  // souterrainhek langs de gevel is 0,4 m uit de gevel; hier alleen een lage rand
}
{
  // — afgeschuinde hoek (2,5 m), één travee: venster met scherm, kapel erboven —
  k.node('c117-hoek');
  const W = g117h.breedte, L = -W / 2, R = W / 2;
  const holes = [rect(-0.65, GRND[0], 0.65, GRND[1]), rect(-0.65, VRD[0], 0.65, VRD[1])];
  k.mat('baksteen').slab(rect(L, PL, R, COR117), 0, WALL, C117.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, PL, WALL + 0.04, C117.plint);
  k.mat('pleister');
  k.block(L, PL, 0, R, PL + 0.14, WALL + 0.07, C117.cream);
  k.block(L, 4.45, 0, R, 4.6, WALL + 0.07, C117.cream);
  k.block(L, 7.75, 0, R, 7.9, WALL + 0.07, C117.creamD);
  raam117(0, GRND[0], GRND[1], 1.3, { arch: true });
  raam117(0, VRD[0], VRD[1], 1.3);
  k.mat('pleister').ledge(L - 0.12, R + 0.12, COR117 - 0.1, prof([[0.1, 0.12], [0.3, 0.2], [0.5, 0.26]]), C117.cream, { ends: true });
  roofBack(L, R, COR117 + 0.2, 10.2, 3.2, C117.roof, { uit: 0.15 });
  // dakkapel met tentkapje op de hoek
  k.mat('baksteen').block(-0.7, COR117 + 0.2, -0.3, 0.7, COR117 + 2.0, WALL + 0.02, C117.brick);
  k.pane(0, COR117 + 0.45, COR117 + 1.8, 0.8, { z: WALL - 0.04, colour: C117.frame, glass: C117.glass, cols: 2, frame: 0.05 });
  k.mat('dak').add([[-0.8, COR117 + 2.0, WALL + 0.1], [0.8, COR117 + 2.0, WALL + 0.1], [0, COR117 + 3.0, -0.4], [-0.8, COR117 + 2.0, -1.4], [0.8, COR117 + 2.0, -1.4]], [[0, 1, 2], [0, 2, 4, 1], [0, 3, 2], [1, 4, 2]], C117.roof);
}
{
  // — Coehoornsingel-gevel (5,2 m): twee traveeën, trap van vier treden naar de deur, breed balkon op consoles, tuitgevel —
  k.node('c117-zij');
  const W = g117z.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const ax = [1.4, 3.85];
  const holes = [rect(s(ax[0]) - 0.65, GRND[0], s(ax[0]) + 0.65, GRND[1]), rect(s(ax[1]) - 0.6, 1.5, s(ax[1]) + 0.6, 3.3), rect(s(ax[0]) - 0.65, VRD[0] - 0.3, s(ax[1]) + 0.65, VRD[1])];
  k.mat('baksteen').slab(rect(L, PL, R, COR117), 0, WALL, C117.brick, { holes: [holes[0], holes[1], rect(s(ax[0]) - 0.65, VRD[0], s(ax[0]) + 0.65, VRD[1]), rect(s(ax[1]) - 0.65, VRD[0], s(ax[1]) + 0.65, VRD[1])] });
  k.mat('natuursteen').block(L, 0, 0, R, PL, WALL + 0.04, C117.plint);
  k.mat('pleister');
  k.block(L, PL, 0, R, PL + 0.14, WALL + 0.07, C117.cream);
  k.block(L, 4.45, 0, R, 4.6, WALL + 0.07, C117.cream);
  k.block(L, 7.75, 0, R, 7.9, WALL + 0.07, C117.creamD);
  raam117(s(ax[0]), GRND[0], GRND[1], 1.3, { arch: true });
  // deur met omlijsting en trap van vier treden (hardsteen) met ijzeren leuningen
  k.mat('pleister').block(s(ax[1]) - 0.8, 1.5, 0, s(ax[1]) + 0.8, 3.55, WALL + 0.07, C117.cream);
  k.pane(s(ax[1]), 1.5, 3.3, 1.2, { z: WALL - 0.06, colour: '3a2a1c', glass: '1b1b1b', cols: 1, frame: 0.07, panel: 2.3, panelColour: '3a2a1c', transom: 2.9, top: { cols: 1 } });
  k.mat('natuursteen');
  for (let i = 0; i < 4; i++) k.block(s(ax[1]) - 0.85 - (3 - i) * 0.0, 0, WALL, s(ax[1]) + 0.85, 1.5 - i * 0.3 - 0.0, WALL + 0.2 + (4 - i) * 0.28, C117.plint);
  k.mat('ijzer');
  for (const sg of [-1, 1]) { k.rod([s(ax[1]) + sg * 0.92, 1.5, WALL + 1.3], [s(ax[1]) + sg * 0.92, 2.4, WALL + 0.2], 0.025, C117.iron, { n: 4 }); }
  // breed balkon op drie consoles over beide traveeën
  const by = 4.55;
  k.mat('pleister').block(s(ax[0]) - 0.95, by, 0, s(ax[1]) + 0.95, by + 0.14, WALL + 0.62, C117.cream);
  for (const x of [s(ax[0]) - 0.55, (s(ax[0]) + s(ax[1])) / 2, s(ax[1]) + 0.55]) k.block(x - 0.1, by - 0.5, 0, x + 0.1, by, WALL + 0.45, C117.cream);
  balustrade(s(ax[0]) - 0.95, s(ax[1]) + 0.95, by + 0.14, WALL + 0.58, 0.78, C117.cream, { mat: 'pleister', stap: 0.17 });
  raam117(s(ax[0]), VRD[0], VRD[1], 1.3);
  raam117(s(ax[1]), VRD[0], VRD[1], 1.3);
  // souterrainhek langs de gevel
  k.mat('ijzer');
  k.block(L, 0.95, WALL + 0.62, R, 1.0, WALL + 0.67, C117.iron);
  for (let x = L + 0.1; x < R; x += 0.18) k.block(x - 0.012, 0, WALL + 0.62, x + 0.012, 0.95, WALL + 0.66, C117.iron);
  k.mat('pleister').ledge(L - 0.1, R + 0.12, COR117 - 0.1, prof([[0.1, 0.12], [0.3, 0.2], [0.5, 0.26]]), C117.cream, { ends: true });
  // tuitgevel
  const out = gableOutline('trap', { x0: L, x1: R, y0: COR117 + 0.05, top: COR117 + 3.8, neck: 0.9, steps: 2 });
  k.mat('baksteen').slab(out, -0.1, WALL, C117.brick);
  k.pane(0, COR117 + 1.2, COR117 + 2.5, 0.8, { z: WALL - 0.08, colour: C117.frame, glass: C117.glass, cols: 1, frame: 0.06 });
  k.mat('pleister');
  k.ledgeAlong(L, COR117 + 0.2, -0.45, COR117 + 3.8, prof([[0.06, 0.07]]), C117.cream);
  k.ledgeAlong(R, COR117 + 0.2, 0.45, COR117 + 3.8, prof([[0.06, 0.07]]), C117.cream);
  k.mat('natuursteen').turned(0, COR117 + 3.8, -0.02, [[0, 0.16], [0.18, 0.12], [0.38, 0.17], [0.7, 0.04]], C117.cream, { n: 6 });
  roofBack(L, R, COR117 + 0.2, 11.4, 4.2, C117.roof, { uit: 0.15 });
}

// ═════════════════════════ Stationsstraat 11 (BAG 0014100010941730), hoek Ganzevoortsingel ═════════════════════════
// Herenhuis 1881 (RCE 486371): roodbruine baksteen met grijs geschilderde stuc (gebosseerde blokken op de begane grond,
// gecanneleerde pilasters op de verdieping), vier traveeën waarvan de twee middelste inspringen (ingang in de linker van
// die twee), halfronde witte balkons op de buitenste traveeën, afgeschuinde hoek met opbouw en torendak, grijs-witte
// geruite zonneschermen. Mapillary 2018-09-04 (308866377430979, 2806916952951859) en Commons 10025187: gezien.
const g11v = gevel('0014100010941730', [-267.6, 594.7], [-270.2, 609.3]);
const g11h = gevel('0014100010941730', [-270.2, 609.3], [-272.5, 610.5]);
const g11z = gevel('0014100010941730', [-272.5, 610.5], [-276.8, 608.5]);
const C11 = { brick: '6a3226', grey: '8d8e8b', greyD: '777876', greyL: 'a3a4a0', white: 'e3e1d8', glass: '2a3036', roof: '36393d', awnA: '8a8b90', awnB: 'e6e4dc', frame: 'e6e4dc', iron: '1d1d20' };
const P11 = 1.0, G11 = [1.35, 4.0], V11 = [5.2, 8.0], COR11 = 9.2, MID = 4.5;
/** Gevelvlak van 11: plint, bosseerblokken, band, pilasters; vensters op de assen. */
function stuc11(L, R, axes, w, { diep = 0 } = {}) {
  const holes = axes.flatMap((x) => [rect(x - w / 2, G11[0], x + w / 2, G11[1]), rect(x - w / 2, V11[0], x + w / 2, V11[1])]);
  k.mat('baksteen').slab(rect(L, P11, R, COR11), 0, WALL, C11.brick, { holes });
  k.mat('pleister').block(L, 0, 0, R, P11, WALL + 0.05, C11.greyD);
  // gebosseerde blokkenreeks op de begane grond tussen de vensters, grijze speklagen
  k.block(L, G11[1] + 0.22, 0, R, G11[1] + 0.34, WALL + 0.06, C11.grey);
  k.block(L, MID - 0.15, 0, R, MID + 0.25, WALL + 0.09, C11.grey);
  k.block(L, G11[0] - 0.4, 0, R, G11[0] - 0.3, WALL + 0.05, C11.grey);
  k.block(L, V11[1] + 0.3, 0, R, V11[1] + 0.42, WALL + 0.06, C11.grey);
  const edges = [L, ...axes.slice(0, -1).map((x, i) => (x + axes[i + 1]) / 2), R];
  for (const e of edges) {
    for (const sg of [-1, 1]) {
      const ex = e + sg * 0.19;
      if (ex - 0.1 < L - 1e-3 || ex + 0.1 > R + 1e-3) continue;
      for (let y = P11 + 0.1; y < G11[1] + 0.2; y += 0.42) k.block(ex - 0.15, y, 0, ex + 0.15, y + 0.28, WALL + 0.06, C11.grey);   // blokken
      k.block(ex - 0.1, MID + 0.25, 0, ex + 0.1, COR11 - 0.35, WALL + 0.07, C11.grey);                                                     // gecanneleerde pilaster
    }
  }
  for (const x of axes) {
    for (const [a, b] of [G11, V11]) {
      k.mat('pleister');
      k.block(x - w / 2 - 0.12, a - 0.12, 0, x + w / 2 + 0.12, a, WALL + 0.09, C11.grey);
      k.block(x - w / 2 - 0.14, b, 0, x + w / 2 + 0.14, b + 0.16, WALL + 0.09, C11.greyL);
      k.pane(x, a, b, w, { z: WALL - 0.08, colour: C11.frame, glass: C11.glass, cols: 2, frame: 0.07, transom: b - 0.75, top: { cols: 2 } });
      scherm(x, b + 0.15, w + 0.2, 0.9, C11.awnA, C11.awnB, { n: 6, z: WALL + 0.07 });
    }
  }
  k.mat('pleister').ledge(L - 0.1, R + 0.1, COR11 - 0.12, prof([[0.12, 0.12], [0.3, 0.22], [0.5, 0.3]]), C11.white, { ends: true });
}
{
  k.node('ss11-voor');
  const W = g11v.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  // vier traveeën: buiten 3,9 m (met balkon), midden 3,5 m (inspringend, 0,5 m), as-posities
  const axes = [s(1.95), s(5.65), s(9.2), s(12.8)];
  stuc11(L, R, axes, 1.35);
  // ingang in de linker van de twee middelste traveeën: deur met hardstenen stoep (3 treden) onder een witte luifel
  k.mat('pleister').block(axes[1] - 0.85, 0, 0, axes[1] + 0.85, 0.01, 0, C11.grey);
  k.pane(axes[1] + 0.9, 0, 2.8, 1.1, { z: WALL - 0.14, colour: 'e6e4dc', glass: '1b1b1b', cols: 1, frame: 0.07, panel: 1.8, panelColour: 'e6e4dc', transom: 2.4, top: { cols: 1 } });
  k.mat('natuursteen');
  for (let i = 0; i < 3; i++) k.block(axes[1] + 0.35, 0, WALL, axes[1] + 1.45, 0.17 * (3 - i), WALL + 0.25 + 0.28 * (i + 1), '9a9a96');
  // halfronde balkons op de buitenste traveeën (verdieping)
  halfBalkon(axes[0], 4.55, 0.85, C11.white, { balusters: 8 });
  halfBalkon(axes[3], 4.55, 0.85, C11.white, { balusters: 8 });
  // opschrift: orthodontiepraktijk op de ramen van de begane grond
  k.mat('neon');
  letters(k, 'orthodontiepraktijk', axes[0], 2.35, WALL - 0.05, 1.3, 0.12, { font: 'archivo', colour: 'c8c3e0', depth: 0.005 });
  letters(k, 'h.g. buitenveld', axes[0], 2.1, WALL - 0.05, 1.0, 0.09, { font: 'archivo', colour: 'c8c3e0', depth: 0.005 });
  roofBack(L, R, COR11 + 0.1, 11.4, 5, C11.roof, { uit: 0.15 });
}
{
  // afgeschuinde hoek met één travee, balkon op consoles en de dichte opbouw met torendak
  k.node('ss11-hoek');
  const W = g11h.breedte, L = -W / 2, R = W / 2;
  stuc11(L, R, [0], 1.35);
  halfBalkon(0, 4.55, 0.85, C11.white, { balusters: 8 });
  k.mat('baksteen').block(L, COR11 + 0.1, -1.8, R, COR11 + 2.6, WALL - 0.05, C11.brick);
  k.pane(0, COR11 + 0.5, COR11 + 2.0, 0.8, { z: WALL - 0.12, colour: C11.frame, glass: C11.glass, cols: 1, frame: 0.05, arched: 0.35 });
  k.mat('pleister').ledge(L - 0.12, R + 0.12, COR11 + 2.5, prof([[0.1, 0.1], [0.25, 0.18]]), C11.white, { ends: true });
  // ingezwenkt, afgeknot trapeziumvormig torendak (leien) met gietijzeren kam
  k.mat('dak').add([[L - 0.1, COR11 + 2.7, WALL + 0.1], [R + 0.1, COR11 + 2.7, WALL + 0.1], [R - 0.25, COR11 + 3.7, -0.9], [L + 0.25, COR11 + 3.7, -0.9], [L - 0.1, COR11 + 2.7, -2.2], [R + 0.1, COR11 + 2.7, -2.2], [R - 0.25, COR11 + 3.7, -1.9], [L + 0.25, COR11 + 3.7, -1.9]], [[0, 1, 2, 3], [0, 3, 7, 4], [1, 5, 6, 2], [4, 7, 6, 5], [3, 2, 6, 7]], C11.roof);
  k.mat('ijzer').rod([L + 0.3, COR11 + 3.7, -1.4], [R - 0.3, COR11 + 3.7, -1.4], 0.03, C11.iron, { n: 4 });
  roofBack(L, R, COR11 + 0.1, 10.6, 3, C11.roof, { uit: 0.15 });
}
{
  // korte gevel aan de Ganzevoortsingel (4,7 m): één travee, breed balkon op consoles
  k.node('ss11-zij');
  const W = g11z.breedte, L = -W / 2, R = W / 2;
  stuc11(L, R, [0], 1.5);
  k.mat('pleister').block(-1.5, 4.5, 0, 1.5, 4.64, WALL + 0.7, C11.white);
  for (const x of [-1.1, 0, 1.1]) k.block(x - 0.08, 4.0, 0, x + 0.08, 4.5, WALL + 0.5, C11.white);
  balustrade(-1.5, 1.5, 4.64, WALL + 0.66, 0.8, C11.white, { mat: 'pleister', stap: 0.16 });
  roofBack(L, R, COR11 + 0.1, 10.8, 3.5, C11.roof, { uit: 0.15 });
}

// ═════════════════════════ Stationsstraat 9 (BAG 0014100010951569) ═════════════════════════
// Herenhuis 1882 (W. van der Heide, RCE 486357): vijf symmetrische traveeën, begane grond gepleisterd met zware gebosseerde
// blokken in zandgeel, ingangsportiek in het midden (drie treden, rozet) met balkon op bewerkte consoles, verdieping
// grijsbruine baksteen met gepaarde pilasters, afgeknotte-boogvensters met sluitstenen en smeedijzeren sierankers,
// bakgoot op gepaarde consoles met geveltop (ovaal venster), afgeknot schilddak met zwarte Friese pannen.
// Mapillary 2018-09-04 (308866377430979, 486650305890554, 184395296888548, 2806916952951859): gezien, maten geschat.
const g9 = gevel('0014100010951569', [-265.3, 582], [-267.6, 594.7]);
{
  k.node('ss9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { sand: 'b79c62', sandL: 'c9b078', brick: '5e4136', brickD: '4e362d', plint: '85857f', frame: 'e8e2cc', glass: '2a3036', roof: '36393d', iron: '1d1d20' };
  const sp = W / 5, ax = [0, 1, 2, 3, 4].map((i) => s(sp * (i + 0.5)));
  const G0 = 0.95, G1 = 3.55, C1 = 4.35, F0 = 5.0, F1 = 8.15, COR = 9.45;
  // begane grond (zandgeel stuc, gebosseerd): vensters op de assen 0,1,3,4, portiek in het midden
  const gh = [0, 1, 3, 4].map((i) => rect(ax[i] - 0.7, G0, ax[i] + 0.7, G1));
  k.mat('pleister').slab(rect(L, 0, R, C1), 0, WALL + 0.02, C.sand, { holes: [...gh, archHole(ax[2] - 0.8, 0.2, ax[2] + 0.8, 3.0, 0.5)] });
  // bosseerlagen (kleur iets lichter) en plint
  for (let y = 0.55; y < C1 - 0.2; y += 0.5) k.block(L, y, 0, R, y + 0.07, WALL + 0.06, C.sandL);
  k.block(L, 0, 0, R, 0.5, WALL + 0.06, C.plint);
  // verdieping: grijsbruine baksteen, vensters met afgeknotte boog
  const fh = ax.map((x) => archHole(x - 0.62, F0, x + 0.62, F1 - 0.35, 0.35));
  k.mat('baksteen').slab(rect(L, C1, R, COR), 0, WALL, C.brick, { holes: fh });
  k.mat('pleister');
  k.block(L, C1, 0, R, C1 + 0.5, WALL + 0.1, C.sandL);
  k.block(L, C1 + 0.5, 0, R, C1 + 0.58, WALL + 0.07, C.sand);
  for (const [i, x] of ax.entries()) {
    if (i !== 2) {
      k.pane(x, G0, G1, 1.4, { z: WALL - 0.04, colour: C.frame, glass: C.glass, cols: 2, frame: 0.07, transom: G1 - 0.8, top: { cols: 2 } });
      k.block(x - 0.82, G1, 0, x + 0.82, G1 + 0.14, WALL + 0.1, C.sandL);
      k.block(x - 0.8, G0 - 0.12, 0, x + 0.8, G0, WALL + 0.1, C.sandL);
    }
    k.arch(x, F1 - 0.35, 1.24 + 0.26, 0.35, 0.16, 0, WALL + 0.08, C.sandL);
    k.block(x - 0.12, F1 + 0.0, 0, x + 0.12, F1 + 0.28, WALL + 0.1, C.sandL);                 // sluitsteen
    k.pane(x, F0, F1, 1.24, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06, transom: F1 - 0.9, top: { cols: 2 }, arched: 0.3 });
    k.block(x - 0.72, F0 - 0.12, 0, x + 0.72, F0, WALL + 0.09, C.sandL);
  }
  // gepaarde pilasters tussen de verdiepingsvensters (gemetseld, gestucte voet en kapiteel)
  for (const e of [L + 0.0, ...ax.slice(0, -1).map((x, i) => (x + ax[i + 1]) / 2), R]) for (const sg of [-1, 1]) {
    const ex = e + sg * 0.15;
    if (ex - 0.1 < L - 1e-3 || ex + 0.1 > R + 1e-3) continue;
    k.mat('baksteen').block(ex - 0.09, C1 + 0.58, 0, ex + 0.09, COR - 0.5, WALL + 0.07, C.brickD);
    k.mat('pleister').block(ex - 0.12, C1 + 0.58, 0, ex + 0.12, C1 + 0.8, WALL + 0.09, C.sand);
    k.block(ex - 0.12, COR - 0.8, 0, ex + 0.12, COR - 0.5, WALL + 0.09, C.sand);
  }
  // portiek: stoep van drie treden, deuren, rozet; balkon op bewerkte consoles
  k.mat('pleister').arch(ax[2], 3.0, 1.6 + 0.2, 0.5, 0.15, 0, WALL + 0.06, C.sandL);
  k.pane(ax[2], 0.3, 3.0, 1.3, { z: WALL - 0.4, colour: '3a2a1c', glass: '16120f', cols: 2, frame: 0.07, panel: 1.8, panelColour: '3a2a1c', arched: 0.45, depth: 0.1 });
  k.mat('natuursteen');
  for (let i = 0; i < 3; i++) k.block(ax[2] - 1.0 - 0.1 * (2 - i), 0, WALL - 0.4, ax[2] + 1.0 + 0.1 * (2 - i), 0.17 * (3 - i), WALL + 0.25 * (i + 1) + 0.1, '9a9a96');
  const by = C1 - 0.02;
  k.mat('pleister');
  k.block(ax[2] - 1.15, by, 0, ax[2] + 1.15, by + 0.15, WALL + 0.8, C.sandL);
  for (const dx of [-0.85, 0.85]) {
    k.block(ax[2] + dx - 0.1, by - 0.9, 0, ax[2] + dx + 0.1, by, WALL + 0.45, C.sandL);
    k.turned(ax[2] + dx, by - 0.9, WALL + 0.45, [[0, 0.1], [-0.2, 0.06]], C.sandL, { n: 6 });
  }
  balustrade(ax[2] - 1.15, ax[2] + 1.15, by + 0.15, WALL + 0.76, 0.8, 'f0ead6', { mat: 'pleister', stap: 0.16 });
  // bakgoot op gepaarde consoles, geveltop met ovaal venster in het midden
  k.mat('pleister').ledge(L - 0.14, R + 0.14, COR - 0.12, prof([[0.12, 0.12], [0.34, 0.2], [0.58, 0.3]]), C.sandL, { ends: true });
  for (const x of [...ax.map((a) => a - 0.7), ...ax.map((a) => a + 0.7)]) k.block(x - 0.07, COR - 0.7, 0, x + 0.07, COR - 0.3, WALL + 0.26, C.sand);
  k.slab([[ax[2] - 1.6, COR + 0.05], [ax[2] + 1.6, COR + 0.05], [ax[2] + 0.5, COR + 1.5], [ax[2] - 0.5, COR + 1.5]], -0.1, WALL, C.sand);
  k.mat('schrijnwerk').rod([ax[2], COR + 0.8, WALL - 0.02], [ax[2], COR + 0.8, WALL + 0.06], 0.3, '4a4338', { n: 12 });
  k.mat('pleister').block(ax[2] - 0.52, COR + 1.5, -0.1, ax[2] + 0.52, COR + 1.62, WALL + 0.1, C.sandL);
  // smeedijzeren sierankers boven de pilasters
  k.mat('ijzer');
  for (const x of [...ax.slice(0, -1).map((a, i) => (a + ax[i + 1]) / 2)]) k.block(x - 0.05, COR - 1.15, WALL, x + 0.05, COR - 0.9, WALL + 0.06, C.iron);
  // afgeknot schilddak met zwarte Friese pannen
  roofBack(L, R, COR + 0.15, COR + 2.3, 5, C.roof, { uit: 0.3 });
}

save('stationsstraat-1', k, [
  { knoop: 'zk-voor', bag: '0014100010917975', gevel: gZK },
  { knoop: 'ss14-voor', bag: '0014100010948923', gevel: g14 },
  { knoop: 'c117-voor', bag: '0014100010913576', gevel: g117v },
  { knoop: 'c117-hoek', bag: '0014100010913576', gevel: g117h },
  { knoop: 'c117-zij', bag: '0014100010913576', gevel: g117z },
  { knoop: 'ss11-voor', bag: '0014100010941730', gevel: g11v },
  { knoop: 'ss11-hoek', bag: '0014100010941730', gevel: g11h },
  { knoop: 'ss11-zij', bag: '0014100010941730', gevel: g11z },
  { knoop: 'ss9-voor', bag: '0014100010951569', gevel: g9 },
], { bron: 'docs/panden/stationsstraat-1.md', append: true });
for (const [n, g] of Object.entries({ gZK, g14, g117v, g117h, g117z, g11v, g11h, g11z, g9 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
