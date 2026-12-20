// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Munnekeholm, plak 1: oostwand (even nrs 12-20, van noord naar zuid: 12 rode baksteen met erker, 14 en 16 donkere baksteen,
// 18 paarsbruine baksteen met boogvensters, 20 hoekwinkel met geel-rode pui) en westwand (3b/3c: lange donkere
// baksteenmuur met blinde bogen en het lage huis erachter; 5/5a: Galerie Muskee, 1997). Zie docs/panden/munnekeholm-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. Maten uit BAG-breedtes en
// Mapillary (2018-09 en 2021-04, schuin), voor de rest geschat. Bakken: node scripts/bake/munnekeholm-1.mjs.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Gat met rondboogkop: dagmaat x0..x1 vanaf y0, boog begint op ys en stijgt `rise`. */
const archHole = (cx, y0, w, ys, rise, n = 8) => [[cx - w / 2, y0], [cx + w / 2, y0], ...k.roundTop(cx, ys, w, { n, rise }).reverse()];
const roofBack = (x0, x1, y0, y1, diep, col, uit = 0.3) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Kroonlijst: profiel met druipneus (cream natuursteen/pleister), x0..x1 op hoogte y. */
const cornice = (x0, x1, y, col, uit = 0.3, h = 0.34, mat = 'natuursteen') =>
  k.mat(mat).ledge(x0, x1, y, [[0, 0], [uit * 0.55, 0], [uit * 0.55, 0.06], [uit, 0.1], [uit, 0.2], [uit * 0.7, 0.26], [uit * 0.45, h], [0, h]].map(([z, yy]) => [z + WALL - 0.02, yy]), col);

// ── Munnekeholm 20 (BAG 0014100010955952, 10,8 m): hoekwinkel. Bovenhuis licht greige pleister met drie grote ramen per
//    verdieping (witte kozijnen), begane grond grijsgroen met gele kozijnen, een bordeaux-rode luifelband (met rode strepen
//    aan de zijde van het kruispunt). Mapillary 523659125477200 (2021), 1165900327172512 (2021), 2760470810950446 (2018). ──
const g20 = gevel('0014100010955952', [-285.1, 480.2], [-286.9, 473.3]);
{
  k.node('mh20-voor');
  const W = g20.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { upper: 'd3ccb6', ground: '86876a', frame: 'efeee6', yellow: 'c4ad48', glass: '262d33', band: '45161b', stripe: '86292a', trim: 'cfc590' };
  const EAVE = 10.3, G = 3.6;
  const AX = [W * 0.18, W * 0.5, W * 0.82];
  const upperHoles = AX.flatMap((x) => [rect(s(x) - 0.62, 4.6, s(x) + 0.62, 6.7), rect(s(x) - 0.62, 7.7, s(x) + 0.62, 9.6)]);
  k.mat('pleister').slab(rect(L, G, R, EAVE), 0, WALL, C.upper, { holes: upperHoles });
  const gh = [rect(s(0.4), 0.85, s(2.4), 3.0), rect(s(2.7), 0.15, s(3.7), 3.0), rect(s(4.0), 0.85, s(W - 0.35), 3.0)];
  k.mat('pleister').slab(rect(L, 0, R, G), 0, WALL, C.ground, { holes: gh });
  for (const x of AX) for (const [y0, y1] of [[4.6, 6.7], [7.7, 9.6]]) {
    k.pane(s(x), y0, y1, 1.24, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 1, frame: 0.06, transom: y1 - 0.5, top: { cols: 2 } });
    k.mat('pleister').block(s(x) - 0.7, y0 - 0.07, 0, s(x) + 0.7, y0, WALL + 0.08, C.frame);
  }
  k.pane(s(1.4), 0.85, 3.0, 2.0, { z: WALL - 0.05, colour: C.yellow, glass: C.glass, cols: 1, frame: 0.1, transom: 2.5, top: { cols: 2 } });
  k.pane(s(3.2), 0.15, 3.0, 1.0, { z: WALL - 0.05, colour: C.yellow, glass: '2e2a26', cols: 1, frame: 0.09, panel: 1.1, panelColour: '5a3322', transom: 2.5, top: { cols: 1 } });
  k.pane(s(4.0 + (W - 4.35) / 2), 0.85, 3.0, W - 4.35, { z: WALL - 0.05, colour: C.yellow, glass: C.glass, cols: 2, frame: 0.1, transom: 2.5, top: { cols: 2 } });
  // luifelband en kleine kroonlijst
  k.mat('schrijnwerk').block(L - 0.04, 3.1, 0, R + 0.04, 3.95, WALL + 0.36, C.band);
  k.mat('schrijnwerk').block(s(W * 0.6), 3.5, WALL + 0.36, R + 0.04, 3.58, WALL + 0.38, C.stripe);
  k.mat('schrijnwerk').block(s(W * 0.6), 3.7, WALL + 0.36, R + 0.04, 3.78, WALL + 0.38, C.stripe);
  k.mat('natuursteen').block(L - 0.04, 3.95, 0, R + 0.04, 4.05, WALL + 0.42, C.trim);
  cornice(L - 0.03, R + 0.03, EAVE - 0.3, 'ddd7c4', 0.3, 0.34, 'pleister');
  roofBack(L, R, EAVE, 11.2, 6.0, '5a4a44', 0.3);
}

// ── Munnekeholm 18 (BAG 0014100010941711, 12,2 m, 1933): paarsbruine baksteen, cream omlijsting. Begane grond: ingang
//    links en twee boogvensters; eerste verdieping drie boogvensters met balkonbalustrade; tweede verdieping drie
//    rechte vensters; kroonlijst. Mapillary 1165900327172512, 1143099572824690 (2021), 2760470810950446 (2018). ──
function boogHuis(naam, g, { brick, cream, EAVE, TOP, deur = 'links', verdiepingen = 3, plint = '2c2a2c' }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const pitch = W / 3, cx = (i) => s(pitch * (i + 0.5)), ww = Math.min(1.05, pitch - 0.55);
  const bays = deur === 'links' ? [0, 1, 2] : [2, 1, 0];
  const Y = { g0: 0.25, gs: 2.55, g1: 3.6, f0: 4.5, fs: 6.1, f1: 6.7 };
  const holes = [];
  bays.forEach((b, i) => { if (i === 0) holes.push(archHole(cx(b), 0.05, ww + 0.1, 2.4, 0.55)); else holes.push(archHole(cx(b), 0.85, ww + 0.1, Y.gs, 0.5)); });
  for (let i = 0; i < 3; i++) holes.push(archHole(cx(i), Y.f0, ww, Y.fs, 0.42));
  if (verdiepingen === 3) for (let i = 0; i < 3; i++) holes.push(rect(cx(i) - 0.45, 8.3, cx(i) + 0.45, 10.0));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.55, WALL + 0.04, plint);
  bays.forEach((b, i) => {
    if (i === 0) { // ingang: diepe nis met donkere deur
      k.pane(cx(b), 0.05, 2.4, ww + 0.1, { z: WALL - 0.12, colour: '3a2a22', glass: '2a2a2a', cols: 1, frame: 0.07, panel: 1.5, panelColour: '4a3a30', arched: 0.55 });
      k.mat('natuursteen').block(cx(b) - ww / 2 - 0.2, 0.55, 0, cx(b) - ww / 2 - 0.06, 3.0, WALL + 0.07, cream);
      k.mat('natuursteen').block(cx(b) + ww / 2 + 0.06, 0.55, 0, cx(b) + ww / 2 + 0.2, 3.0, WALL + 0.07, cream);
    } else {
      k.pane(cx(b), 0.85, Y.gs, ww + 0.1, { z: WALL - 0.05, colour: cream, glass: '2a3238', cols: 2, frame: 0.07, transom: 1.9, arched: 0.5 });
      k.mat('natuursteen').block(cx(b) - ww / 2 - 0.12, 0.8, 0, cx(b) + ww / 2 + 0.12, 0.88, WALL + 0.1, cream);
      k.arch(cx(b), Y.gs + 0.08, ww + 0.1, 0.5, 0.14, WALL - 0.03, WALL + 0.05, cream);
    }
  });
  for (let i = 0; i < 3; i++) {
    k.pane(cx(i), Y.f0, Y.fs, ww, { z: WALL - 0.05, colour: cream, glass: '2a3238', cols: 1, frame: 0.065, transom: 5.3, arched: 0.42, top: { cols: 1 } });
    k.mat('natuursteen').block(cx(i) - ww / 2 - 0.1, Y.f0 - 0.1, 0, cx(i) + ww / 2 + 0.1, Y.f0, WALL + 0.12, cream);
    k.arch(cx(i), Y.fs + 0.06, ww, 0.42, 0.12, WALL - 0.03, WALL + 0.05, cream);
  }
  if (verdiepingen === 3) for (let i = 0; i < 3; i++) {
    k.pane(cx(i), 8.3, 10.0, 0.9, { z: WALL - 0.05, colour: cream, glass: '2a3238', cols: 1, frame: 0.06, transom: 9.3, top: { cols: 1 } });
    k.mat('natuursteen').block(cx(i) - 0.55, 8.2, 0, cx(i) + 0.55, 8.3, WALL + 0.1, cream);
  }
  // waterlijst op de eerste verdieping en kroonlijst (cream natuursteen)
  k.mat('natuursteen').block(L - 0.02, Y.g1 + 0.1, 0, R + 0.02, Y.g1 + 0.3, WALL + 0.1, cream);
  cornice(L - 0.03, R + 0.03, EAVE - 0.34, cream, 0.32, 0.34);
  roofBack(L, R, EAVE, TOP, 5.0, '2d2e33', 0.32);
}
const g18 = gevel('0014100010941711', [-286.9, 473.3], [-288.1, 468.3]);
boogHuis('mh18-voor', g18, { brick: '3c2420', cream: 'e4dcc4', EAVE: 11.3, TOP: 12.8, deur: 'links' });

// ── Munnekeholm 16 (BAG 0014100010958787, 11,9 m, 1905, OSM: Marc's): donkere baksteen; zwarte natuursteen pui op de begane
//    grond, erker (wit) op de bovenste verdieping. Schuin gezien (Mapillary 1143099572824690, 1165900327172512, 2021). ──
const g16 = gevel('0014100010958787', [-288.1, 468.3], [-289.5, 463]);
{
  k.node('mh16-voor');
  const W = g16.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '3a2220', cream: 'e4dcc4', stone: '24262a', glass: '2a3238' };
  const EAVE = 10.6, G = 3.5;
  const holes = [rect(s(0.55), 0.7, s(W - 0.55), 3.0), rect(s(0.75), 4.5, s(1.85), 6.5), rect(s(W - 1.85), 4.5, s(W - 0.75), 6.5), rect(s(1.0), 7.9, s(W - 1.0), 9.9)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.6, WALL + 0.04, C.stone);
  k.mat('natuursteen').block(L, 0.6, 0, s(0.55), G, WALL + 0.06, C.stone);
  k.mat('natuursteen').block(s(W - 0.55), 0.6, 0, R, G, WALL + 0.06, C.stone);
  k.mat('natuursteen').block(L, 3.0, 0, R, G, WALL + 0.06, C.stone);
  k.pane(s(W / 2), 0.7, 3.0, W - 1.1, { z: WALL - 0.05, colour: '1c1e20', glass: C.glass, cols: 3, frame: 0.07, transom: 2.5, top: { cols: 3 } });
  for (const x of [1.3, W - 1.3]) {
    k.pane(s(x), 4.5, 6.5, 1.1, { z: WALL - 0.05, colour: C.cream, glass: C.glass, cols: 1, frame: 0.065, transom: 5.8, top: { cols: 1 } });
    k.mat('natuursteen').block(s(x) - 0.65, 4.4, 0, s(x) + 0.65, 4.5, WALL + 0.1, C.cream);
  }
  k.mat('natuursteen').block(L - 0.02, G, 0, R + 0.02, G + 0.2, WALL + 0.1, C.cream);
  // erker op de bovenste verdieping: witte kast voor de gevel
  k.mat('pleister').block(s(0.85), 7.5, 0, s(W - 0.85), 10.3, WALL + 0.6, 'e9e6dc');
  k.pane(s(W / 2), 7.9, 9.9, W - 1.9, { z: WALL + 0.58, colour: 'f1efe8', glass: C.glass, cols: 3, frame: 0.06, transom: 9.2, top: { cols: 3 } });
  cornice(L - 0.03, R + 0.03, EAVE - 0.34, C.cream, 0.32, 0.34);
  roofBack(L, R, EAVE, 11.9, 5.0, '2d2e33', 0.32);
}

// ── Munnekeholm 14 (BAG 0014100010920612, 13,0 m, 1905): paarsbruine baksteen met boogvensters (zoals 18). Mapillary
//    2830211167270673 (2018), 1143099572824690 (2021); schuin, indeling geschat. ──
const g14 = gevel('0014100010920612', [-289.5, 463], [-290.9, 457.9]);
boogHuis('mh14-voor', g14, { brick: '45292a', cream: 'e0d8bf', EAVE: 11.6, TOP: 13.1, deur: 'links' });

// ── Munnekeholm 12 (BAG 0014100010934717, 7,3 m, 1813): rode baksteen, twee lagen met zware crème kroonlijst, zwart
//    natuurstenen winkelpui met gele tegelplint en een witte erker op de eerste verdieping. Mapillary 2830211167270673,
//    307980967522860 (2018), 498648281357055 (2021). ──
const g12 = gevel('0014100010934717', [-293.7, 448], [-291.1, 457.1]);
{
  k.node('mh12-voor');
  const W = g12.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '562a20', cream: 'e4dcc4', stone: '1f2124', glass: '2a3238', tile: 'b99a3a' };
  const EAVE = 6.9, G = 3.3;
  const holes = [rect(s(0.5), 0.55, s(W - 3.2), 2.9), rect(s(W - 2.7), 0.1, s(W - 1.7), 2.9), rect(s(W - 1.3), 4.2, s(W - 0.4), 6.0), rect(s(0.7), 4.2, s(3.6), 6.0)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.55, WALL + 0.05, C.stone);
  k.mat('natuursteen').block(L, 2.9, 0, R, G, WALL + 0.07, C.stone);
  k.mat('natuursteen').block(s(W - 3.2), 0.55, 0, s(W - 2.7), 2.9, WALL + 0.07, C.stone);
  k.mat('natuursteen').block(s(W - 1.7), 0.55, 0, R, 2.9, WALL + 0.07, C.stone);
  k.mat('natuursteen').block(L, 0.55, 0, s(0.5), 2.9, WALL + 0.07, C.stone);
  k.pane(s(0.5 + (W - 3.7) / 2), 0.55, 2.9, W - 3.7, { z: WALL - 0.05, colour: '1c1e20', glass: C.glass, cols: 3, frame: 0.07, transom: 2.4, top: { cols: 3 } });
  k.pane(s(W - 2.2), 0.1, 2.9, 1.0, { z: WALL - 0.05, colour: '4a2c1e', glass: '2a2a2a', cols: 1, frame: 0.08, panel: 1.1, panelColour: '4a2c1e', transom: 2.3, top: { cols: 1 } });
  k.mat('natuursteen').block(L, 0.0, WALL, s(0.5), 0.55, WALL + 0.02, C.tile); // gele tegelplint bij de ingang (geschat)
  k.pane(s(W - 0.85), 4.2, 6.0, 0.9, { z: WALL - 0.05, colour: C.cream, glass: C.glass, cols: 1, frame: 0.06, transom: 5.2, top: { cols: 1 } });
  // erker (wit) op de eerste verdieping
  k.mat('pleister').block(s(0.7), 3.3, 0, s(3.9), 6.4, WALL + 0.65, 'ebe8de');
  k.pane(s(2.3), 4.2, 6.0, 2.7, { z: WALL + 0.63, colour: 'f2f0ea', glass: C.glass, cols: 3, frame: 0.06, transom: 5.3, top: { cols: 3 } });
  k.mat('natuursteen').block(L - 0.03, EAVE - 0.55, 0, R + 0.03, EAVE, WALL + 0.34, C.cream);
  roofBack(L, R, EAVE, 8.2, 5.0, '3a3a3e', 0.34);
}

// ── Munnekeholm 3b/3c (BAG 0014100010925011, 1775): westwand, 27,8 m. Van het zuiden (links gezien vanaf de straat) eerst
//    een hoge donkere baksteenmuur met blinde bogen en een natuurstenen hoek met naambordje (3A t/m 3C), daarachter het lage
//    donkere huis met hoge crème kozijnen, een ingang met pilasters en een leien dak. Mapillary 461229685108896,
//    2830211167270673, 2760470810950446 (2018), 498648281357055, 1176862772775992 (2021). ──
const g3 = gevel('0014100010925011', [-305.6, 439.1], [-298.3, 465.9]);
{
  k.node('mh3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v; // x = 0 (links) is de zuidhoek (z = 466)
  const C = { brick: '3a2420', cream: 'e2dac2', stone: '5a584f', glass: '262d33' };
  const WALLH = 3.9, EAVE = 4.9, MURL = 10.4, X0 = MURL;
  // muur met blinde bogen (diepe nissen: gaten waar een donkere plaat achter komt)
  const nis = [2.2, 5.5, 8.4].map((x) => archHole(s(x), 1.0, 1.5, 2.3, 0.75));
  k.mat('baksteen').slab(rect(L, 0, s(MURL), WALLH), 0, WALL, C.brick, { holes: nis });
  for (const x of [2.2, 5.5, 8.4]) k.mat('baksteen').slab(archHole(s(x), 1.0, 1.5, 2.3, 0.75), -0.12, -0.1, '3a2320', { sides: false });
  k.mat('natuursteen').block(L, 0, 0, s(1.0), 1.4, WALL + 0.1, C.stone); // hoeksteen met bord
  k.mat('natuursteen').block(L, 1.4, 0, s(1.0), 3.9, WALL + 0.05, C.stone);
  k.mat('natuursteen').block(L, 0, 0, s(MURL), 0.35, WALL + 0.08, '2d2b28'); // zwarte plint
  k.mat('natuursteen').block(L, WALLH, 0, s(MURL), WALLH + 0.15, WALL + 0.1, C.stone); // afdekking
  // lage huis
  const bays = [0, 1, 2, 3, 4, 5, 6].map((i) => X0 + 1.2 + i * 2.35);
  const doorAt = 3; // vierde travee = ingang
  const holes = bays.map((x, i) => (i === doorAt ? rect(s(x) - 0.55, 0.1, s(x) + 0.55, 3.3) : rect(s(x) - 0.62, 0.95, s(x) + 0.62, 3.35)));
  k.mat('baksteen').slab(rect(s(MURL), 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(s(MURL), 0, 0, R, 0.45, WALL + 0.04, '2d2b28');
  bays.forEach((x, i) => {
    if (i === doorAt) {
      k.pane(s(x), 0.1, 3.3, 1.1, { z: WALL - 0.05, colour: '1f2a22', glass: '2a2a2a', cols: 1, frame: 0.08, panel: 2.2, panelColour: '1f2a22', transom: 2.9, top: { cols: 3 } });
      k.mat('natuursteen').block(s(x) - 0.75, 0.1, 0, s(x) - 0.55, 3.6, WALL + 0.1, C.cream);
      k.mat('natuursteen').block(s(x) + 0.55, 0.1, 0, s(x) + 0.75, 3.6, WALL + 0.1, C.cream);
      k.mat('natuursteen').block(s(x) - 0.8, 3.6, 0, s(x) + 0.8, 3.78, WALL + 0.16, C.cream);
    } else {
      k.pane(s(x), 0.95, 3.35, 1.24, { z: WALL - 0.05, colour: 'ece6d0', glass: C.glass, cols: 3, rows: 3, frame: 0.07, transom: 2.7, top: { cols: 3, rows: 2 } });
      k.mat('pleister').block(s(x) - 0.72, 0.87, 0, s(x) + 0.72, 0.95, WALL + 0.12, 'efe9d6');
    }
  });
  k.mat('natuursteen').block(s(MURL) - 0.02, EAVE - 0.4, 0, R + 0.02, EAVE, WALL + 0.34, C.cream);
  roofBack(s(MURL), R, EAVE, 7.0, 4.5, '2d2e33', 0.34);
}

// ── Munnekeholm 5/5a (BAG 0014100010948917, 9,5 m, 1997): Galerie Muskee. Oostgevel 13,8 m: grote lichtgrijs-groene
//    steenplaten met dunne voegen, diepe donkere granieten pilasters met roestvrijstalen handgrepen en zwarte deuren/glas
//    ertussen; rode letters 'Galerie Muskee'. Bovenverdiepingen geschat (alleen de begane grond is goed gezien).
//    Mapillary 813008195999591, 156652543071610, 3736479266451673 (2018). ──
const g5 = gevel('0014100010948917', [-295.5, 475], [-299.6, 488.2]);
{
  k.node('mh5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { plate: 'a8a894', granite: '2c2e32', glass: '15181b', steel: 'b8bcc0', red: 'c1272d' };
  const EAVE = 8.6, G = 4.2;
  const P = 2.55; // pitch
  const nb = Math.floor(W / P), bw = W / nb;
  const holes = [];
  for (let i = 0; i < nb; i++) holes.push(rect(s(bw * i) + 0.5, 0.2, s(bw * (i + 1)) - 0.3, 3.4));
  for (let i = 0; i < nb; i++) holes.push(rect(s(bw * (i + 0.5)) - 0.65, 5.4, s(bw * (i + 0.5)) + 0.65, 7.4));
  k.mat('steenplaat').slab(rect(L, 0, R, EAVE), 0, WALL, C.plate, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.2, WALL + 0.1, C.granite);
  for (let i = 0; i <= nb; i++) {
    const x = bw * i;
    k.mat('natuursteen').block(s(Math.max(0, x - 0.3)), 0.2, 0, s(Math.min(W, x + 0.3)), 3.9, WALL + 0.35, C.granite);
  }
  for (let i = 0; i < nb; i++) {
    const x0 = s(bw * i) + 0.5, x1 = s(bw * (i + 1)) - 0.3;
    k.pane((x0 + x1) / 2, 0.2, 3.4, x1 - x0, { z: WALL - 0.12, colour: '15181b', glass: C.glass, cols: 1, frame: 0.08, panel: 0.0, transom: 2.6, top: { cols: 2 } });
    k.mat('ijzer').rod([x0 + 0.1, 1.0, WALL + 0.08], [x0 + 0.1, 1.7, WALL + 0.08], 0.02, C.steel, { n: 5 });
  }
  for (let i = 0; i < nb; i++) {
    const cxw = s(bw * (i + 0.5));
    k.pane(cxw, 5.4, 7.4, 1.3, { z: WALL - 0.05, colour: '3a3c40', glass: C.glass, cols: 2, frame: 0.07, transom: 6.7, top: { cols: 2 } });
  }
  k.mat('natuursteen').block(L - 0.02, 3.9, 0, R + 0.02, G, WALL + 0.38, C.granite);
  k.mat('natuursteen').block(L - 0.03, EAVE - 0.25, 0, R + 0.03, EAVE, WALL + 0.2, '3a3c40');
  merkBord(k, 'Galerie Muskee', { x: s(W * 0.34), y: 4.3, z: WALL + 0.38, w: 4.2, h: 0.55, tekst: 'Galerie Muskee', bord: false, fg: C.red, font: 'varela', frac: 0.85, depth: 0.03, slant: 0.14 });
  roofBack(L, R, EAVE, 9.4, 5.0, '4a4a4e', 0.2);
}

save('munnekeholm-1', k, [
  { knoop: 'mh12-voor', bag: '0014100010934717', gevel: g12 },
  { knoop: 'mh14-voor', bag: '0014100010920612', gevel: g14 },
  { knoop: 'mh16-voor', bag: '0014100010958787', gevel: g16 },
  { knoop: 'mh18-voor', bag: '0014100010941711', gevel: g18 },
  { knoop: 'mh20-voor', bag: '0014100010955952', gevel: g20 },
  { knoop: 'mh3-voor', bag: '0014100010925011', gevel: g3 },
  { knoop: 'mh5-voor', bag: '0014100010948917', gevel: g5 },
], { bron: 'docs/panden/munnekeholm-1.md', append: true });
