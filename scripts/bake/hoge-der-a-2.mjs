// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoge der A, plak 2 (zuidelijk deel van de wand langs de Aa), van noord (links) naar zuid (rechts) gezien vanaf de kade:
// 28 (greige gepleisterde gevel, drie lagen, witte kroonlijst met zolder), 27 (eclectische baksteengevel met trapgevel
// en witte banden), strook in het BAG-gat 27|26 (crème zijmuur), 26 (baksteen met witte kroonlijst op consoles en
// schilddak), strook in het BAG-gat 26|25, 25 (zandkleurige baksteen, groene zonneschermen, schilddak),
// 24 (grijs betonblok, schilddak) en de drie pakhuisgevels van 22/23 (één BAG-pand met een verspringende gevellijn):
// twee naast elkaar vooruit, de derde ('Voorheen J.G. Adriani') 2,5 m achteruit, met de zijwand ertussen.
// Zie docs/panden/hoge-der-a-2.md. Bakken: node scripts/bake/hoge-der-a-2.mjs.
// Assen per knoop: x rechts gezien vanaf de kade (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
// Maten: uit frontale Commons-foto's geschaald op de BAG-breedte (28, 27, 26, 22), 25/24 uit de RCE-foto 1965 en
// de gevelreeks 2016 (bijna frontaal); zie de doc voor gezien vs geschat.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';
import { bagPand } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const archHole = (x0, y0, x1, y1, rise) => {
  const n = 6, pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1;
    pts.push([x, y1 + rise * (1 - u * u)]);
  }
  return pts;
};
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Deel van een gevellijn: van s0 tot s1 (meter vanaf de linkerhoek van `g`), met dezelfde uitstek als `g`. */
const sub = (g, bag, s0, s1) => {
  const L = g.breedte, e = [(g.rechtsHoek[0] - g.links[0]) / L, (g.rechtsHoek[1] - g.links[1]) / L];
  const P = (s) => [g.links[0] + e[0] * s, g.links[1] + e[1] * s];
  const pl = edgePlacement(P(s0), P(s1), bagPand(bag).footprint);
  const anker = [+(pl.anker[0] + pl.normaal[0] * g.uit).toFixed(3), +(pl.anker[1] + pl.normaal[1] * g.uit).toFixed(3)];
  return { ...pl, anker, uit: g.uit, links: P(s0), rechtsHoek: P(s1) };
};
/** Smal BAG-gat: richting van de buurgevel, breedte = het gat langs de gevel, anker in het midden. */
const gapStrip = (a, b, ref) => {
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, off = 0.12;
  const breedte = +Math.max(0.2, Math.abs((b[0] - a[0]) * ref.rechts[0] + (b[1] - a[1]) * ref.rechts[1])).toFixed(3);
  return { anker: [+(mx + ref.normaal[0] * off).toFixed(3), +(mz + ref.normaal[1] * off).toFixed(3)], richting: ref.richting, breedte, normaal: ref.normaal, rechts: ref.rechts, links: a, rechtsHoek: b, uit: off };
};
const awning = (x0, x1, y, drop, out, c1, c2, n = 6) => {
  k.mat('schrijnwerk');
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, c = i % 2 ? c2 : c1;
    k.add([[a, y, WALL + 0.02], [b, y, WALL + 0.02], [b, y - drop, WALL + out], [a, y - drop, WALL + out]], [[0, 1, 2, 3], [0, 3, 2, 1]], c);
  }
  k.block(x0, y - drop - 0.16, WALL + out - 0.01, x1, y - drop, WALL + out + 0.01, c1);
};
/** Horizontale voegen in gestucte vlakken (ondiepe groeven). */
const grooves = (x0, x1, y0, y1, step, col, cut = []) => {
  for (let y = y0 + step; y < y1 - 0.05; y += step) {
    let segs = [[x0, x1]];
    for (const [a, b, ya, yb] of cut) if (y > ya - 0.02 && y < yb + 0.02) segs = segs.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, b), q]]);
    for (const [p, q] of segs) if (q - p > 0.05) k.block(p, y, WALL, q, y + 0.02, WALL + 0.006, col);
  }
};
/** Schuine witte band langs een gevelrand (zoals een hardstenen/stuc kantlijst). */
const verge = (x0, y0, x1, y1, dik, col, z1 = WALL + 0.07) => k.slab([[x0, y0], [x1, y1], [x1, y1 - dik], [x0, y0 - dik]], 0, z1, col);

// ── Hoge der A 28 (BAG 0014100010947906): greige gestucte gevel (horizontale rustica-voegen), drie assen en drie lagen,
//    witte kozijnen met donkergroene ramen en donkere hardstenen dorpels; deur rechts met bovenlicht; zware witte
//    kroonlijst met een zolderfries met drie donkere luiken. Gezien: Commons 28203873 (HenkvD 2013, frontaal). ──
const g28 = gevel('0014100010947906', [-524.6, 97.1], [-521.4, 101.3]);
{
  k.node('hda28-voor');
  const W = g28.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: '8e8269', groove: '7d725b', white: 'f1efe8', frame: 'f2f0ea', sash: '2d3a36', glass: '27302f', sill: '5a5d5f', door: '24362f', iron: '2a2c2e' };
  const AX = [[0.35, 1.35], [1.7, 2.7], [3.25, 4.3]]; // x van de drie assen
  const F0 = [1.03, 3.4], F1 = [4.9, 6.95], F2 = [8.1, 9.75], CORN = 10.1, ATT = [10.35, 11.55], TOP = 12.0;
  const holes = [
    rect(s(AX[0][0]), F0[0], s(AX[0][1]), F0[1]), rect(s(AX[1][0]), F0[0], s(AX[1][1]), F0[1]), rect(s(AX[2][0]), 0, s(AX[2][1]), 3.6),
    ...AX.flatMap(([a, b]) => [rect(s(a), F1[0], s(b), F1[1]), rect(s(a), F2[0], s(b), F2[1])]),
  ];
  k.mat('pleister').slab(rect(L, 0, R, CORN), 0, WALL, C.wall, { holes });
  grooves(L, R, 0.2, CORN - 0.15, 0.92, C.groove, [...AX.map(([a, b]) => [s(a) - 0.1, s(b) + 0.1, F0[0] - 0.05, F0[1]]), ...AX.map(([a, b]) => [s(a) - 0.1, s(b) + 0.1, F1[0] - 0.1, F1[1]]), ...AX.map(([a, b]) => [s(a) - 0.1, s(b) + 0.1, F2[0] - 0.1, F2[1]])]);
  AX.forEach(([a, b], i) => {
    const x = s((a + b) / 2), w = b - a;
    if (i < 2) k.pane(x, F0[0], F0[1], w, { colour: C.frame, glass: C.glass, cols: 2, transom: 2.15, frame: 0.07 });
    k.pane(x, F1[0], F1[1], w, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.9, frame: 0.07 });
    k.pane(x, F2[0], F2[1], w, { colour: C.frame, glass: C.glass, cols: 2, transom: 8.9, frame: 0.07 });
    k.mat('natuursteen');
    for (const F of i < 2 ? [F0, F1, F2] : [F1, F2]) k.block(s(a) - 0.1, F[0] - 0.1, 0, s(b) + 0.1, F[0], WALL + 0.07, C.sill);
  });
  k.pane(s((AX[2][0] + AX[2][1]) / 2), 0, 3.6, AX[2][1] - AX[2][0], { z: WALL - 0.08, colour: C.frame, glass: C.glass, panel: 2.7, panelColour: C.door, transom: 2.75, frame: 0.07 });
  k.mat('pleister');
  k.block(s(4.55), 1.05, WALL, s(4.62), 1.95, WALL + 0.03, C.iron);
  k.ledge(L, R, CORN, prof([[0.05, 0.08], [0.14, 0.12], [0.28, 0.14], [0.36, 0.1]]), C.white, { ends: true });
  // zolderfries met drie donkere luiken tussen witte pilasters
  k.slab(rect(L, CORN, R, ATT[1]), 0, WALL + 0.02, C.white, { holes: AX.map(([a, b]) => rect(s(a) + 0.05, 10.75, s(b) - 0.05, 11.25)) });
  for (const [a, b] of AX) k.mat('schrijnwerk').block(s(a) + 0.05, 10.75, WALL - 0.05, s(b) - 0.05, 11.25, WALL - 0.01, '222628');
  k.mat('pleister').ledge(L - 0.04, R + 0.04, ATT[1], prof([[0.06, 0.08], [0.16, 0.12], [0.32, 0.12], [0.46, 0.1]]), C.white, { ends: true });
  roofBack(L, R, ATT[1] + 0.5, 12.9, 5.0, '3f4247', { uit: 0.3 });
}

// ── Hoge der A 27 (BAG 0014100010912479): eclectische baksteengevel 1890 met witte banden en lateien, trapgevel met
//    fronton links, drie lagen, rechts een kroonlijst met tandlijst. Gezien: Commons 28203874 (2013, frontaal). ──
const g27 = gevel('0014100010912479', [-519.8, 100.2], [-515.0, 106.3]);
{
  k.node('hda27-voor');
  const W = g27.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6c3027', white: 'f3f1ea', frame: 'f0eee6', glass: '2a3034', door: '1f3a2b', sill: 'b9b6ae', slate: '3d3f43' };
  // assen: links (deur / venster / venster-met-fronton), midden en rechts
  const AXL = [1.08, 2.15], AXM = [3.7, 4.9], AXR = [5.35, 6.75];
  const holes = [
    rect(s(AXL[0]), 0, s(AXL[1]), 3.1), rect(s(AXM[0]), 0.62, s(AXM[1]), 3.3), rect(s(AXR[0]), 0.65, s(AXR[1]), 3.3),
    rect(s(AXL[0]), 4.5, s(AXL[1]), 7.3), rect(s(AXM[0]), 4.9, s(AXM[1]), 8.0), rect(s(AXR[0]), 4.95, s(AXR[1]), 8.1),
    rect(s(AXL[0]), 8.65, s(AXL[1]), 9.65), rect(s(AXM[0]), 9.35, s(AXM[1]), 10.45), rect(s(AXR[0]), 9.8, s(AXR[1]), 11.0),
  ];
  const outline = [[L, 0], [R, 0], [R, 12.35], [s(2.85), 12.35], [s(1.75), 14.2], [L, 10.3]];
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  // ramen
  const win = (x0, x1, y0, y1, tr) => k.pane((s(x0) + s(x1)) / 2, y0, y1, x1 - x0, { colour: C.frame, glass: C.glass, cols: 2, transom: tr, frame: 0.07 });
  k.pane(s((AXL[0] + AXL[1]) / 2), 0, 3.1, AXL[1] - AXL[0], { z: WALL - 0.08, colour: C.frame, glass: C.glass, panel: 2.45, panelColour: C.door, transom: 2.5, frame: 0.07 });
  win(AXM[0], AXM[1], 0.62, 3.3, 2.5); win(AXR[0], AXR[1], 0.65, 3.3, 2.5);
  win(AXL[0], AXL[1], 4.5, 7.3, 6.3); win(AXM[0], AXM[1], 4.9, 8.0, 6.9); win(AXR[0], AXR[1], 4.95, 8.1, 7.0);
  win(AXL[0], AXL[1], 8.65, 9.65, 9.2); win(AXM[0], AXM[1], 9.35, 10.45, 9.9); win(AXR[0], AXR[1], 9.8, 11.0, 10.4);
  // witte banden (stuc): onder en boven de verdiepingen, dorpels en lateien
  k.mat('pleister');
  for (const [y0, y1] of [[3.62, 3.95], [8.25, 8.5], [11.95, 12.15]]) k.block(L, y0, 0, R, y1, WALL + 0.05, C.white);
  for (const y of [0.6, 1.9, 2.55]) if (y < 3) k.block(s(AXM[0]) - 3.0, y, 0, s(AXR[1]) + 0.9, y + 0.07, WALL + 0.02, C.white);
  for (const [a, b, y0, y1] of [[AXL[0], AXL[1], 4.5, 7.3], [AXM[0], AXM[1], 4.9, 8.0], [AXR[0], AXR[1], 4.95, 8.1], [AXL[0], AXL[1], 8.65, 9.65], [AXM[0], AXM[1], 9.35, 10.45], [AXR[0], AXR[1], 9.8, 11.0], [AXM[0], AXM[1], 0.62, 3.3], [AXR[0], AXR[1], 0.65, 3.3]]) {
    k.block(s(a) - 0.12, y1, 0, s(b) + 0.12, y1 + 0.18, WALL + 0.05, C.white);
    k.block(s(a) - 0.1, y0 - 0.1, 0, s(b) + 0.1, y0, WALL + 0.06, C.white);
    k.block(s(a) - 0.12, y0, 0, s(a), y1, WALL + 0.03, C.white);
    k.block(s(b), y0, 0, s(b) + 0.12, y1, WALL + 0.03, C.white);
  }
  // fronton boven het linker venster op de tweede verdieping
  k.slab([[s(AXL[0]) - 0.25, 9.95], [s(AXL[1]) + 0.25, 9.95], [s((AXL[0] + AXL[1]) / 2), 10.9]], 0, WALL + 0.1, C.white);
  // trapgevel: witte kantlijnen langs de schuine randen, pilaster en pinakels
  verge(L, 10.3, s(1.75), 14.2, 0.3, C.white);
  verge(s(1.75), 14.2, s(2.85), 12.35, 0.3, C.white);
  k.block(s(1.55), 12.6, 0, s(1.95), 13.9, WALL + 0.08, C.white);
  k.block(s(0.1), 10.2, 0, s(0.45), 11.0, WALL + 0.14, C.white);
  // kroonlijst met tandlijst rechts van de top
  k.ledge(s(2.85), R + 0.04, 12.35, prof([[0.05, 0.08], [0.14, 0.14], [0.28, 0.13]]), C.white, { ends: true });
  for (let x = s(3.0); x < R - 0.1; x += 0.3) k.block(x, 12.05, WALL, x + 0.14, 12.35, WALL + 0.12, C.white);
  k.mat('natuursteen').block(L, 0, 0, R, 0.4, WALL + 0.04, '7b7872');
  roofBack(s(2.85), R, 12.35, 13.5, 5.0, C.slate, { uit: 0.25 });
  roofBack(L, s(1.75), 10.3, 13.0, 5.5, C.slate, { uit: 0.0 });
}

// ── Strook in het BAG-gat 27|26 (1,2 m): crème zijmuur met een grijze garagedeur. Gezien: Commons 20100806 (26),
//    28203874 (27) rechts. ──
const g26 = gevel('0014100010919550', [-513.9, 106.8], [-508.4, 114.0]);
const gS1 = gapStrip([-515.0, 106.3], [-513.9, 106.8], g26);
{
  k.node('hda27-strook');
  const W = gS1.breedte, L = -W / 2, R = W / 2;
  k.mat('pleister').block(L - 0.02, 0, 0, R + 0.02, 10.0, WALL, 'e6e0cd');
  k.mat('schrijnwerk').block(L, 0, WALL, R, 2.3, WALL + 0.03, '45494b');
  k.mat('baksteen').block(L - 0.02, 10.0, 0, R + 0.02, 11.2, WALL, '7b392d');
}

// ── Hoge der A 26 (BAG 0014100010919550; rijksmonument 18529): rode baksteen, drie assen, drie lagen en een witte
//    zolder; witte omlijstingen, kroonlijst op vier acanthus-consoles, leien schilddak met schoorsteen. Voordeur links
//    met bovenlicht en hardstenen stoep. Gezien: Commons 20100806 (Wutsje, frontaal, perspectief gecorrigeerd). ──
{
  k.node('hda26-voor');
  const W = g26.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6e3128', white: 'f4f2ea', frame: 'f2f0ea', glass: '262c31', door: '212a28', slate: '35373b', step: '8a8a88' };
  const AX = [[1.6, 3.3], [4.65, 6.15], [7.2, 8.4]];
  const G = [0.83, 3.5], F1 = [3.7, 5.65], F2 = [6.5, 9.4], AT = [9.9, 10.8], CORN = 11.4;
  const holes = [
    rect(s(AX[0][0]), 0, s(AX[0][1]), 3.8), rect(s(AX[1][0]), G[0], s(AX[1][1]), G[1]), rect(s(AX[2][0]), G[0], s(AX[2][1]), G[1]),
    ...AX.map(([a, b]) => rect(s(a), F1[0], s(b), F1[1])), ...AX.map(([a, b]) => rect(s(a), F2[0], s(b), F2[1])),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, AT[0]), 0, WALL, C.brick, { holes });
  k.mat('pleister').slab(rect(L, AT[0], R, CORN), 0, WALL + 0.03, C.white, { holes: AX.map(([a, b]) => rect(s(a) + 0.1, AT[0] + 0.2, s(b) - 0.1, AT[1])) });
  AX.forEach(([a, b], i) => {
    const x = s((a + b) / 2), w = b - a;
    if (i === 0) k.pane(x, 0, 3.8, w - 0.15, { z: WALL - 0.08, colour: C.frame, glass: C.glass, panel: 3.1, panelColour: C.door, transom: 3.15, frame: 0.07 });
    else k.pane(x, G[0], G[1], w, { colour: C.frame, glass: C.glass, cols: 2, transom: 2.2, frame: 0.07 });
    k.pane(x, F1[0], F1[1], w, { colour: C.frame, glass: C.glass, cols: 2, transom: 4.8, frame: 0.07 });
    k.pane(x, F2[0], F2[1], w, { colour: C.frame, glass: C.glass, cols: 2, transom: 8.0, frame: 0.07 });
    k.pane(x, AT[0] + 0.2, AT[1], w - 0.2, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.06 });
    k.mat('pleister');
    // witte omlijsting (stijlen, latei, dorpel) om elk venster
    const fr = (y0, y1) => {
      k.block(s(a) - 0.12, y0 - 0.12, 0, s(b) + 0.12, y0, WALL + 0.06, C.white);
      k.block(s(a) - 0.12, y1, 0, s(b) + 0.12, y1 + 0.16, WALL + 0.05, C.white);
      k.block(s(a) - 0.12, y0, 0, s(a), y1, WALL + 0.03, C.white);
      k.block(s(b), y0, 0, s(b) + 0.12, y1, WALL + 0.03, C.white);
    };
    if (i) fr(G[0], G[1]); else { fr(0.0, 3.8); k.block(s(a) - 0.3, 3.8, 0, s(b) + 0.3, 3.95, WALL + 0.2, C.white); }
    fr(F1[0], F1[1]); fr(F2[0], F2[1]);
  });
  k.mat('natuursteen');
  for (let i = 0; i < 3; i++) k.block(s(1.45) - i * 0.2, i * 0.14, 0, s(3.45) + i * 0.2, (i + 1) * 0.14, WALL + 0.3 + (2 - i) * 0.25, C.step);
  // kroonlijst op vier consoles (acanthus)
  k.mat('pleister');
  k.ledge(L - 0.08, R + 0.08, CORN, prof([[0.05, 0.1], [0.18, 0.16], [0.36, 0.2], [0.5, 0.14]]), C.white, { ends: true });
  for (const v of [0.9, 4.2, 6.9, 8.9]) { k.block(s(v) - 0.14, CORN - 1.35, WALL, s(v) + 0.14, CORN, WALL + 0.34, C.white); k.block(s(v) - 0.2, CORN - 0.55, WALL, s(v) + 0.2, CORN - 0.3, WALL + 0.4, C.white); }
  roofBack(L, R, CORN + 0.4, 13.1, 5.4, C.slate, { uit: 0.5 });
  k.mat('baksteen').block(s(3.4), 12.0, -2.4, s(4.2), 14.2, -1.7, '7a3a2e');
  k.mat('pleister').block(s(3.32), 14.2, -2.48, s(4.28), 14.38, -1.62, C.white);
}

// ── Strook in het BAG-gat 26|25 (1,1 m): zandkleurige baksteen van 25. ──
const g25 = gevel('0014100010926629', [-507.5, 113.3], [-504.2, 117.7]);
const gS2 = gapStrip([-508.4, 114.0], [-507.5, 113.3], g25);
{
  k.node('hda26-strook');
  const W = gS2.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L - 0.02, 0, 0, R + 0.02, 11.4, WALL, 'a89868');
}

// ── Hoge der A 25 (BAG 0014100010926629; De Laan 2-2): wederopbouwblok 1950 van zandkleurige baksteen, drie assen en
//    drie lagen, witte kozijnen, groene zonneschermen boven de eerste verdieping, glazen pui onderin en een rij
//    kleine vensters onder een leien schilddak met schoorsteen. Gezien: RCE 20093971 (1965, bijna frontaal) en
//    een rand van Commons 20100806 (26); breedtes ± 0,2 m, hoogtes geschat. ──
{
  k.node('hda25-voor');
  const W = g25.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'a99a6c', frame: 'f1efe6', glass: '2a3034', green: '2f6f52', greenW: 'e7efe2', slate: '3a3c40', band: 'e4dfcf' };
  const AX = [[0.5, 1.75], [2.1, 3.4], [3.75, 5.0]];
  const holes = [rect(s(0.35), 0.4, s(W - 0.35), 2.95), ...AX.flatMap(([a, b]) => [rect(s(a), 4.2, s(b), 5.8), rect(s(a), 7.2, s(b), 8.8), rect(s(a) + 0.1, 10.1, s(b) - 0.1, 10.8)])];
  k.mat('baksteen').slab(rect(L, 0, R, 11.3), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.4, WALL + 0.04, '7d7a72');
  k.pane(s(W / 2), 0.4, 2.95, W - 0.7, { colour: C.frame, glass: C.glass, cols: 4, transom: 2.4, frame: 0.07 });
  for (const [a, b] of AX) {
    const x = s((a + b) / 2), w = b - a;
    k.pane(x, 4.2, 5.8, w, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.2, frame: 0.06 });
    k.pane(x, 7.2, 8.8, w, { colour: C.frame, glass: C.glass, cols: 2, transom: 8.2, frame: 0.06 });
    k.pane(x, 10.1, 10.8, w - 0.2, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.05 });
    awning(s(a) - 0.1, s(b) + 0.1, 5.95, 0.85, 0.85, C.green, C.greenW, 6);
    k.mat('natuursteen').block(s(a) - 0.06, 4.1, 0, s(b) + 0.06, 4.2, WALL + 0.05, C.band);
    k.block(s(a) - 0.06, 7.1, 0, s(b) + 0.06, 7.2, WALL + 0.05, C.band);
  }
  k.mat('natuursteen').block(L, 3.0, 0, R, 3.2, WALL + 0.05, C.band);
  k.ledge(L - 0.04, R + 0.04, 11.3, prof([[0.06, 0.08], [0.2, 0.1]]), C.band, { ends: true });
  roofBack(L, R, 11.5, 13.9, 5.0, C.slate, { uit: 0.2 });
  k.mat('baksteen').block(s(1.0), 12.6, -2.3, s(1.6), 15.0, -1.7, '7a3a2e');
}

// ── Hoge der A 24 (BAG 0014100010949407; De Laan 2-1): wederopbouwblok 1950, grijs betonwerk met grote witte kozijnen
//    en balkonhekken op de eerste en tweede verdieping, een rij kleine vensters in een bakstenen band onder een leien
//    schilddak met schoorsteen; begane grond met witte vensters en rechts een wit traliedeurtje. Gezien: RCE
//    20093971 (1965, bijna frontaal) en Commons 11617173 (2010, schuin; kleur). ──
const g24 = gevel('0014100010949407', [-504.2, 117.7], [-500.7, 122.8]);
{
  k.node('hda24-voor');
  const W = g24.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { conc: 'aaa9a2', brick: '84493a', frame: 'f4f2ea', glass: '2b3236', rail: 'f0efe9', slate: '3b3d41', band: 'd7d5cc' };
  const AX = [[0.45, 2.0], [2.35, 3.8], [4.25, 5.7]];
  const holes = [
    ...AX.slice(0, 2).map(([a, b]) => rect(s(a), 0.5, s(b), 2.9)), rect(s(4.25), 0, s(5.4), 2.7),
    ...AX.flatMap(([a, b]) => [rect(s(a), 3.8, s(b), 5.8), rect(s(a), 6.7, s(b), 8.7)]),
  ];
  k.mat('pleister').slab(rect(L, 0, R, 9.6), 0, WALL, C.conc, { holes });
  AX.forEach(([a, b], i) => {
    const x = s((a + b) / 2), w = b - a;
    if (i < 2) k.pane(x, 0.5, 2.9, w, { colour: C.frame, glass: C.glass, cols: 2, transom: 2.3, frame: 0.07 });
    k.pane(x, 3.8, 5.8, w, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.0, frame: 0.07 });
    k.pane(x, 6.7, 8.7, w, { colour: C.frame, glass: C.glass, cols: 2, transom: 7.9, frame: 0.07 });
    k.mat('pleister');
    for (const y of [3.8, 6.7]) k.block(s(a) - 0.1, y - 0.08, 0, s(b) + 0.1, y, WALL + 0.08, C.band);
  });
  // wit traliedeurtje rechts
  k.pane(s(4.85), 0, 2.7, 1.15, { z: WALL - 0.04, colour: C.frame, glass: '1b1f22', cols: 5, frame: 0.05 });
  // balkonhekken in het midden en rechts
  k.mat('ijzer');
  for (const [a, b] of [AX[1], AX[1]]) for (const y of [3.8, 6.7]) { k.block(s(a), y, WALL + 0.1, s(b), y + 0.05, WALL + 0.14, C.rail); k.block(s(a), y + 0.9, WALL + 0.1, s(b), y + 0.95, WALL + 0.14, C.rail); }
  k.mat('natuursteen').block(L, 8.9, 0, R, 9.0, WALL + 0.06, C.band);
  // bakstenen band met rij kleine vensters
  const sm = AX.map(([a, b]) => [s(a) + 0.1, s(b) - 0.1]);
  k.mat('baksteen').slab(rect(L, 9.6, R, 11.2), 0, WALL, C.brick, { holes: sm.map(([a, b]) => rect(a, 10.1, b, 10.75)) });
  for (const [a, b] of sm) k.pane((a + b) / 2, 10.1, 10.75, b - a, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.05 });
  k.mat('natuursteen').ledge(L - 0.04, R + 0.04, 11.2, prof([[0.06, 0.08], [0.2, 0.1]]), C.band, { ends: true });
  roofBack(L, R, 11.5, 13.6, 4.8, C.slate, { uit: 0.2 });
  k.mat('baksteen').block(s(0.8), 12.2, -2.2, s(1.4), 14.6, -1.6, '7a3a2e');
}

// ── Hoge der A 22/23 (BAG 0014100010910782; rijksmonumenten 18527/18528): drie pakhuisgevels van rode baksteen met
//    steile punt (10 m muur, nok ~15 m), lichte baksteen op de begane grond, boogvensters in vier lagen met een
//    gebogen balkonhekje in het midden en kleine boogvensters aan de zijkanten. Gezien: Commons 62117846 (2016,
//    bijna frontaal), 11617173 (2010), 28203683 (22 frontaal) en RCE 24045356/23554375. ──
const gL = gevel('0014100010910782', [-500.7, 122.8], [-493.7, 133.0]);
const gA = sub(gL, '0014100010910782', 0, 6.0);
const gB = sub(gL, '0014100010910782', 6.0, gL.breedte);
const gC = gevel('0014100010910782', [-491.7, 131.5], [-487.4, 137.3]);
const gZ = gevel('0014100010910782', [-493.7, 133.0], [-491.7, 131.5]);
const BRICK = '713026', BRICKG = '8a5a4a', PLINTH = '4d3d3d', CREAM = 'e0cf9f', TERRA = 'a65a3c';
/** Pakhuisgevel: top = nok, E = muurhoogte voor de punt; centrale boogvensters op as, kleine zijvensters. */
function pakhuis(name, g, { top, E = 9.8, side = [[4.6, 5.65], [6.9, 7.75], [9.1, 9.8]], ground = 'boog', sideX = [0.22, 0.78] } = {}) {
  k.node(name);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const cx = W / 2, sw = 0.7, FR = 'f1efe6', GL = '25292c';
  const center = [[3.8, 5.5, 1.45, true], [6.0, 7.6, 1.2], [8.3, 9.9, 1.2], [10.4, 11.8, 1.1]]; // [y0, y1, breedte, balkon]
  const sideC = [cx - 1.85, cx + 1.85];
  const holes = [];
  center.forEach(([y0, y1, w], i) => holes.push(i === 0 ? rect(cx - w / 2 + L, y0, cx + w / 2 + L, y1) : archHole(L + cx - w / 2, y0, L + cx + w / 2, y1 - w * 0.4, w * 0.4)));
  for (const c of sideC) for (const [y0, y1] of side) holes.push(archHole(s(c) - sw / 2, y0, s(c) + sw / 2, y1 - 0.2, 0.2));
  // ground floor openings
  const G = [];
  if (ground === 'boog') {
    G.push([L + 1.0, 0.9, L + 1.5, 2.75, 'a'], [L + cx - 0.7, 0.3, L + cx + 0.7, 3.0, 'a'], [L + W - 1.5, 0.9, L + W - 1.0, 2.75, 'a']);
  }
  for (const [x0, y0, x1, y1] of G) holes.push(archHole(x0, y0, x1, y1 - 0.25, 0.25));
  // muurplaat in twee delen: onderkant (begane grond, lichter) en bovenkant
  const lower = holes.filter((p) => Math.max(...p.map((q) => q[1])) <= 3.5), upper = holes.filter((p) => !lower.includes(p));
  if (ground === 'boog') { k.mat('baksteen').slab(rect(L, 0, R, 3.5), 0, WALL, BRICKG, { holes: lower }); k.mat('baksteen').block(L, 0, 0, R, 0.5, WALL + 0.03, PLINTH); }
  k.mat('baksteen').slab([[L, 3.5], [R, 3.5], [R, E], [0, top], [L, E]], 0, WALL, BRICK, { holes: upper });
  // vensters
  center.forEach(([y0, y1, w, balkon], i) => {
    const x = s(cx);
    if (i === 0) { k.pane(x, y0, y1, w, { colour: FR, glass: GL, cols: 2, transom: 4.8, frame: 0.07 }); }
    else k.pane(x, y0, y1 - w * 0.4, w, { colour: FR, glass: GL, cols: 2, frame: 0.06, arched: w * 0.4 });
    k.mat('ijzer').block(x - w / 2 - 0.05, y0 + 0.02, WALL + 0.1, x + w / 2 + 0.05, y0 + 0.06, WALL + 0.16, '2e3033');
    k.block(x - w / 2 - 0.05, y0 + 0.95, WALL + 0.1, x + w / 2 + 0.05, y0 + 0.99, WALL + 0.16, '2e3033');
  });
  for (const c of sideC) for (const [y0, y1] of side) k.pane(s(c), y0, y1 - 0.2, sw, { colour: FR, glass: GL, cols: 1, frame: 0.05, arched: 0.2 });
  k.mat('natuursteen');
  // kordon (gevelband) boven de begane grond
  k.ledge(L - 0.02, R + 0.02, 3.5, prof([[0.06, 0.06], [0.14, 0.1]]), CREAM, { ends: true });
  // ontlastingsbogen: lichte baksteen om de grote vensters
  for (const [y0, y1, w] of center.slice(1)) {
    k.mat('baksteen').arch(s(cx), y1 - w * 0.4, w + 0.32, w * 0.4 + 0.1, 0.1, WALL, WALL + 0.04, 'bd6a52', { n: 8 });
  }
  // gootkanten van de punt (kantelen) en kap
  verge(L, E, 0, top, 0.22, '6e2f24', WALL + 0.06);
  verge(0, top, R, E, 0.22, '6e2f24', WALL + 0.06);
  k.mat('natuursteen').block(-0.3, top - 0.35, 0, 0.3, top + 0.35, WALL + 0.1, CREAM);
  k.block(L - 0.12, E - 0.32, 0, L + 0.2, E, WALL + 0.12, CREAM);
  k.block(R - 0.2, E - 0.32, 0, R + 0.12, E, WALL + 0.12, CREAM);
  // dakvlakken achter de punt (pannen): van de rand tot 8 m diep
  k.mat('dak').add([[L, E, 0], [0, top, 0], [0, top, -8], [L, E, -8]], [[0, 1, 2, 3], [0, 3, 2, 1]], TERRA);
  k.mat('dak').add([[0, top, 0], [R, E, 0], [R, E, -8], [0, top, -8]], [[0, 1, 2, 3], [0, 3, 2, 1]], TERRA);
}
pakhuis('hda22a-voor', gA, { top: 14.7, E: 9.7 });
pakhuis('hda22b-voor', gB, { top: 15.1, E: 9.8 });
pakhuis('hda22c-voor', gC, { top: 14.9, E: 9.9, ground: 'adriani' });
{
  // Adriani: begane grond van de derde gevel — lichte baksteen met twee vensters, doorgang met brievenbussen en een
  // groene deur; opschrift VOORHEEN J.G. ADRIANI op een donkere band (gezien: Commons 28203683).
  k.node('hda22c-adriani');
  const W = gC.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const FR = 'f1efe6', GR = '1f4a37';
  k.mat('baksteen').slab(rect(L, 0, R, 3.06), 0, WALL, BRICKG, { holes: [rect(s(0.42), 0.95, s(1.45), 3.0), rect(s(5.2), 0.95, s(6.15), 3.0), rect(s(1.85), 0.0, s(4.75), 3.0)] });
  k.block(L, 0, 0, R, 0.5, WALL + 0.03, PLINTH);
  k.pane(s(0.93), 0.95, 3.0, 1.03, { colour: GR, glass: '1f2a2c', cols: 3, transom: 2.0, frame: 0.06 });
  k.pane(s(5.68), 0.95, 3.0, 0.95, { colour: GR, glass: '1f2a2c', cols: 3, transom: 2.0, frame: 0.06 });
  // doorgang: donkere achterwand, witte brievenbussen, groene deur rechts
  k.block(s(1.85), 0, -0.4, s(4.75), 3.0, -0.3, '4a3a34');
  k.mat('pleister').block(s(2.1), 0.9, -0.3, s(3.6), 1.9, -0.26, 'e9e7e0');
  k.mat('schrijnwerk');
  k.pane(s(4.3), 0, 3.0, 0.9, { z: -0.28, colour: GR, glass: '25302c', cols: 2, transom: 2.0, frame: 0.06 });
  k.block(s(1.85), 3.0, -0.4, s(4.75), 3.06, WALL, '3a2e2a');
  // fries met opschrift
  k.mat('baksteen').block(L, 3.06, 0, R, 3.5, WALL + 0.03, '5b4143');
  k.mat('natuursteen').sign('VOORHEEN J.G. ADRIANI', 0, 3.28, WALL + 0.045, { font: archivo, fit: Math.min(6.0, W - 0.6), depth: 0.025, colour: 'e8ddc9', curveSegments: 1 });
  k.ledge(L - 0.02, R + 0.02, 3.5, prof([[0.06, 0.06], [0.14, 0.1]]), CREAM, { ends: true });
}
{
  // zijwand van de tweede gevel, zichtbaar omdat de derde 2,5 m achteruit ligt (BAG-gat in de gevellijn)
  k.node('hda22-zij');
  const W = gZ.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L - 0.02, 0, 0, R + 0.02, 9.8, WALL, BRICK);
  k.block(L - 0.02, 0, WALL, R + 0.02, 3.5, WALL + 0.02, BRICKG);
  k.mat('natuursteen').block(L - 0.04, 3.4, 0, R + 0.04, 3.55, WALL + 0.06, CREAM);
  k.mat('ijzer').block(R - 0.35, 0, WALL + 0.02, R - 0.25, 9.5, WALL + 0.1, '6f7276'); // regenpijp
}

save('hoge-der-a-2', k, [
  { knoop: 'hda28-voor', bag: '0014100010947906', gevel: g28 },
  { knoop: 'hda27-voor', bag: '0014100010912479', gevel: g27 },
  { knoop: 'hda27-strook', bag: '0014100010912479', gevel: gS1 },
  { knoop: 'hda26-voor', bag: '0014100010919550', gevel: g26 },
  { knoop: 'hda26-strook', bag: '0014100010926629', gevel: gS2 },
  { knoop: 'hda25-voor', bag: '0014100010926629', gevel: g25 },
  { knoop: 'hda24-voor', bag: '0014100010949407', gevel: g24 },
  { knoop: 'hda22a-voor', bag: '0014100010910782', gevel: gA },
  { knoop: 'hda22b-voor', bag: '0014100010910782', gevel: gB },
  { knoop: 'hda22-zij', bag: '0014100010910782', gevel: gZ },
  { knoop: 'hda22c-voor', bag: '0014100010910782', gevel: gC },
  { knoop: 'hda22c-adriani', bag: '0014100010910782', gevel: gC },
], { bron: 'docs/panden/hoge-der-a-2.md', append: true });
for (const [n, g] of Object.entries({ g28, g27, gS1, g26, gS2, g25, g24, gA, gB, gZ, gC })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
