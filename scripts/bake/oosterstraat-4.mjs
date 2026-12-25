// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oosterstraat, plak 4 (docs/panden/oosterstraat-4.md). Westwand (kijkt naar het oosten): 39, 37, 35. Oostwand (kijkt naar het westen):
// 38, 30, 28, 26. Bakken: node scripts/bake/oosterstraat-4.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden),
// y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters, ovaal } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
/** Zuinig raam (alleen zichtbare vlakken): kozijn + roeden + glas; grote ruiten (etalage), bogen en deuren gaan naar k.pane. */
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => {
  if (o.arched || o.panel != null || w > 1.6 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
  const { z = 0.03, frame = 0.07, depth = 0.07, bar = 0.035, cols = 1, rows = 1, colour = 'f2eee2', glass = '2b3438' } = o;
  const prev = k.material;
  k.mat('schrijnwerk');
  const xm = x - w / 2, xp = x + w / 2;
  k.block(xm, y0, z, xm + frame, y1, z + depth, colour); k.block(xp - frame, y0, z, xp, y1, z + depth, colour);
  k.block(xm + frame, y0, z, xp - frame, y0 + frame, z + depth, colour); k.block(xm + frame, y1 - frame, z, xp - frame, y1, z + depth, colour);
  for (let i = 1; i < cols; i++) { const xx = xm + (w * i) / cols; k.block(xx - bar / 2, y0 + frame, z, xx + bar / 2, y1 - frame, z + depth * 0.8, colour); }
  for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; k.block(xm + frame, yy - bar / 2, z, xp - frame, yy + bar / 2, z + depth * 0.8, colour); }
  k.mat('glas').add([[xm + frame, y0 + frame, z + 0.01], [xp - frame, y0 + frame, z + 0.01], [xp - frame, y1 - frame, z + 0.01], [xm + frame, y1 - frame, z + 0.01]], [[0, 1, 2, 3]], glass);
  k.mat(prev);
  return k;
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const archHole = (xc, y0, w, yTop, rise = w * 0.5) => [[xc - w / 2, y0], [xc + w / 2, y0], ...k.roundTop(xc, yTop, w, { rise, n: 6 }).reverse()];
/** Dak achter de gevel: voorvlak van de dakrand (y0) naar de nok (y1) op `diep` achter de gevel. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const win = (x, y0, y1, w, o = {}) => k.pane(x, y0, y1, w, { z: WALL - 0.06, frame: 0.07, ...o });
const sill = (x, y, w, col) => k.mat('natuursteen').block(x - w / 2 - 0.06, y - 0.09, 0, x + w / 2 + 0.06, y, WALL + 0.07, col);
/** Luifel (schuin doek): van de muur (y0) naar de voorrand (y1) op uit; met een kantlijst. */
const awning = (x0, x1, y0, y1, uit, col, mat = 'schrijnwerk') => {
  k.mat(mat).add([[x0, y0, WALL], [x1, y0, WALL], [x1, y1, WALL + uit], [x0, y1, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y1 - 0.2, WALL + uit - 0.04, x1, y1, WALL + uit, col);
};
/** Dakrand: lijst met uitsteek, plus een rij klossen. */
const cornice = (L, R, y, col, big = 1) => k.mat('pleister').ledge(L - 0.08, R + 0.08, y, prof([[0.08 * big, 0.06], [0.2 * big, 0.14], [0.34 * big, 0.26]]), col, { ends: true });

// Kleuren: hex = kleur overdag (compensatie oude shader teruggedraaid, herkleur 2026-12-25; baksteen ×1,4); doek/luifel niet aangepast.
const C = { black: '18181a', glass: '1f282c', white: 'e9e4d6', glassD: '12161a', roof: '3a3f45' };

// ── Oosterstraat 39 (BAG 0014100010953817, 5,8 m; 1650 + verbouwing): zwarte houten pui met openslaande deuren, zwart doek-
//    luifeltje en zwart gepaneelde band met VIVE LA VIE (restaurant, OSM ook Vive la Vie), donkerrode baksteen erboven.
//    Gezien: Mapillary 948787330350098 (2024-07-07), 3949068235179430, 473534920614461 (2020, steigers). Bovenverdiepingen geschat. ──
const g39 = gevel('0014100010953817', [219.9, 257.2], [217.6, 251.9]);
{
  k.node('o39-voor');
  const W = g39.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BR = '6a3229', EAVE = 9.7, FL = [[5.1, 7.3], [7.9, 9.4]], cols = [1.5, 4.3];
  const holes = [rect(L + 0.01, 0, R - 0.01, 4.5)];
  for (const [y0, y1] of FL) for (const c of cols) holes.push(rect(s(c - 0.55), y0, s(c + 0.55), y1));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  // pui: plint, openslaande deuren (links), deur (midden-rechts), zijlicht rechts, band erboven
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.55, WALL + 0.06, C.black);
  k.pane(s(1.45), 0.55, 3.0, 2.0, { z: WALL - 0.06, colour: C.black, glass: C.glassD, cols: 2, rows: 1, transom: 2.45, top: { cols: 2, rows: 1 }, frame: 0.08, depth: 0.1 });
  k.pane(s(3.35), 0.2, 3.0, 1.0, { z: WALL - 0.06, colour: C.black, glass: C.glassD, cols: 1, rows: 1, transom: 2.45, top: { cols: 1, rows: 1 }, frame: 0.09, depth: 0.1, panel: 0.9, panelColour: C.black });
  k.pane(s(4.35), 0.55, 3.0, 0.8, { z: WALL - 0.06, colour: C.black, glass: C.glassD, cols: 1, rows: 1, frame: 0.08, depth: 0.1 });
  k.pane(s(5.25), 0.55, 3.0, 0.8, { z: WALL - 0.06, colour: C.black, glass: C.glassD, cols: 1, rows: 1, frame: 0.08, depth: 0.1 });
  k.mat('schrijnwerk').block(L, 3.0, 0, R, 4.5, WALL + 0.1, C.black); // zwart gepaneelde band
  for (const [a, b] of [[0.2, 1.9], [2.0, 3.7], [3.8, 5.55]]) k.block(s(a), 3.3, WALL + 0.1, s(b), 4.25, WALL + 0.15, '202023');
  awning(s(1.9), s(4.6), 3.05, 2.65, 0.9, C.black);
  letters(k, 'VIVE LA VIE', s(1.1), 3.78, WALL + 0.15, 2.0, 0.42, { font: 'archivo', colour: 'f0ece2', depth: 0.03 });
  // ovaal uithangbord (zwart, rode rand) haaks op de gevel, links
  for (const side of [1, -1]) k.at({ x: s(0.25) + side * 0.05, y: 3.6, z: WALL + 0.62, yaw: (side * Math.PI) / 2 }, () => {
    k.mat('schrijnwerk'); ovaal(k, 0, 0, 0, 0.58, 0.34, '7a1d1a', 0.03); ovaal(k, 0, 0, 0.03, 0.52, 0.29, '121214', 0.01);
    k.mat('neon'); letters(k, 'VIVE LA VIE', 0, 0.02, 0.04, 0.78, 0.17, { font: 'archivo', colour: 'f0ece2', depth: 0.01 });
  });
  k.mat('ijzer').block(s(0.25) - 0.02, 3.92, WALL, s(0.25) + 0.02, 3.98, WALL + 1.25, '2a2a2a');
  for (const [y0, y1] of FL) for (const c of cols) { win(s(c), y0, y1, 1.1, { colour: C.white, glass: C.glass, cols: 2, rows: 3 }); sill(s(c), y0, 1.1, C.white); }
  cornice(L, R, EAVE - 0.35, 'b9b19c');
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 10.9, 5, C.roof, { uit: 0.25 });
}

// ── Oosterstraat 37 (BAG 0014100010932589, 5,0 m; 1924): roodbruine baksteen, op de eerste verdieping een erker met wit
//    kozijn op zwart bekleed onderstuk, wit/grijze winkelpui met rolluik. 2020: Boretti (witte band), OSM 2026: Vegter's
//    Eierballen → OSM wint. Gezien: Mapillary 476579527002005, 155347196543878, 1412081152489324 (2020, grazend). ──
const g37 = gevel('0014100010932589', [217.6, 251.9], [215.7, 247.3]);
{
  k.node('o37-voor');
  const W = g37.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BR = '6f382d', EAVE = 9.9;
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.6), rect(s(3.55), 4.9, s(4.55), 7.2), rect(s(0.55), 7.9, s(1.65), 9.5), rect(s(3.55), 7.9, s(4.55), 9.5)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  // pui: witte pui, rolluik links (grijs, lamellen), donkere deur rechts
  k.mat('pleister').block(L, 0, 0, R, 0.3, WALL + 0.06, '2a2a2c');
  k.mat('ijzer').block(s(0.2), 0.3, WALL - 0.02, s(3.1), 3.0, WALL + 0.07, '7e8186');
  for (let y = 0.5; y < 3.0; y += 0.45) k.block(s(0.2), y, WALL + 0.07, s(3.1), y + 0.03, WALL + 0.09, '5d6064');
  k.mat('schrijnwerk').pane(s(4.05), 0.3, 3.0, 1.5, { z: WALL - 0.06, colour: C.black, glass: C.glassD, cols: 1, rows: 1, transom: 2.3, top: { cols: 1, rows: 1 }, frame: 0.1, depth: 0.1 });
  k.mat('pleister').block(L, 3.0, 0, R, 3.7, WALL + 0.12, 'd9d4c6'); // witte fascia
  merkBord(k, "Vegter's Eierballen", { x: s(1.7), y: 3.1, z: WALL + 0.12, w: 3.0, h: 0.5, tekst: "Vegter's Eierballen", bord: false, fg: '231f1d', font: 'archivo' });
  // erker: zwart bekleed onderstuk met witte driedelige erker, daarboven baksteen
  k.mat('schrijnwerk').block(s(0.2), 3.7, 0, s(3.2), 4.6, WALL + 0.5, '1c1c1e');
  k.mat('pleister').block(s(0.2) - 0.02, 4.6, 0, s(3.2) + 0.02, 4.72, WALL + 0.52, C.white);
  k.mat('schrijnwerk');
  win(s(1.7), 4.72, 7.5, 1.4, { z: WALL + 0.3, colour: C.white, glass: C.glass, cols: 2, rows: 2, depth: 0.1, transom: 6.3, top: { cols: 2, rows: 1 } });
  for (const side of [-1, 1]) win(s(1.7) + side * 0.95, 4.72, 7.5, 0.5, { z: WALL + 0.2, colour: C.white, glass: C.glass, cols: 1, rows: 3, depth: 0.1 });
  k.mat('pleister').block(s(0.2) - 0.05, 7.5, 0, s(3.2) + 0.05, 7.72, WALL + 0.56, C.white);
  win(s(4.05), 4.9, 7.2, 1.0, { colour: C.white, glass: C.glass, cols: 2, rows: 3 }); sill(s(4.05), 4.9, 1.0, C.white);
  for (const c of [1.1, 4.05]) { win(s(c), 7.9, 9.5, 1.0, { colour: C.white, glass: C.glass, cols: 2, rows: 2 }); sill(s(c), 7.9, 1.0, C.white); }
  cornice(L, R, EAVE - 0.3, 'c8c0aa');
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 10.5, 5, C.roof, { uit: 0.25 });
}

// ── Oosterstraat 35 (BAG 0014100010904368, 5,55 m; 1924): roodbruine baksteen, drie verdiepingen met erker rechts (wit kozijn
//    op zwart onderstuk), crèmewitte pui met ronde hoek en grote etalage (2020 leeg; OSM ViVi Atelier). Gezien: Mapillary
//    476579527002005, 155347196543878, 1412081152489324 (2020). Bovenste verdieping en linkerpui geschat. ──
const g35 = gevel('0014100010904368', [215.7, 247.3], [213.5, 242.2]);
{
  k.node('o35-voor');
  const W = g35.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BR = '76382b', EAVE = 12.1, FL = [[4.65, 6.95], [7.55, 9.85], [10.4, 11.8]];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.9)];
  for (const [y0, y1] of FL) holes.push(rect(s(0.6), y0, s(1.6), y1));
  for (const [y0, y1] of FL.slice(0, 2)) holes.push(rect(s(3.2), y0, s(5.2), y1));
  holes.push(rect(s(3.5), FL[2][0], s(4.5), FL[2][1]));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  // pui: crème kozijnen met afgeronde hoek rechts, donkere deur links, zwart bekleed erkeronderstuk erboven
  k.mat('pleister').block(L, 0, 0, R, 0.45, WALL + 0.08, '25252a');
  k.mat('schrijnwerk').pane(s(1.0), 0.45, 3.0, 1.3, { z: WALL - 0.06, colour: C.black, glass: C.glassD, cols: 1, rows: 1, transom: 2.3, top: { cols: 1, rows: 1 }, frame: 0.1, depth: 0.1 });
  k.pane(s(3.7), 0.7, 3.0, 3.2, { z: WALL - 0.06, colour: 'ddd6c2', glass: '151a1e', cols: 2, rows: 1, frame: 0.12, depth: 0.14 });
  k.mat('pleister').block(L, 3.0, 0, R, 3.9, WALL + 0.1, 'cfc8b2'); // crème fascia
  merkBord(k, 'ViVi Atelier', { x: s(3.7), y: 3.25, z: WALL + 0.1, w: 2.4, h: 0.45, tekst: 'ViVi Atelier', bord: false, fg: '2a2622', font: 'playfair' });
  k.mat('schrijnwerk').block(s(3.0), 3.9, 0, R + 0.0, 4.65, WALL + 0.55, '1c1c1e'); // zwart bekleed onderstuk van de erker
  k.mat('pleister').block(s(3.0) - 0.02, 4.65, 0, R, 4.77, WALL + 0.57, C.white);
  for (const [y0, y1] of FL.slice(0, 2)) {
    win(s(4.2), y0 + (y0 < 5 ? 0.12 : 0), y1, 1.1, { z: WALL + 0.35, colour: C.white, glass: C.glass, cols: 2, rows: 2, depth: 0.1, frame: 0.07 });
    for (const side of [-1, 1]) win(s(4.2) + side * 0.7, y0 + (y0 < 5 ? 0.12 : 0), y1, 0.4, { z: WALL + 0.22, colour: C.white, glass: C.glass, cols: 1, rows: 3, depth: 0.1 });
  }
  win(s(4.0), FL[2][0], FL[2][1], 1.0, { colour: C.white, glass: C.glass, cols: 2, rows: 2 });
  for (const [y0, y1] of FL) { win(s(1.1), y0, y1, 1.0, { colour: C.white, glass: C.glass, cols: 2, rows: 3 }); sill(s(1.1), y0, 1.0, C.white); }
  cornice(L, R, EAVE - 0.3, 'c8c0aa');
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 12.7, 4, C.roof, { uit: 0.25 });
}

// ── Oosterstraat 38 (BAG 0014100010946665, 6,8 m; 1915): roodbruine baksteen met rondboogvensters in witte omlijsting
//    (eerste verdieping groot, met roedeverdeling bovenin), witte kroonlijst met tandlijst; kopergebruinde luifel boven de
//    winkelpui; blauw uithangbord VRIND (driehoek met hoofd). Gezien: Mapillary 476579527002005, 155347196543878 (2020, schuin),
//    2982094968781814. Bovenverdieping en breedte van de vensters geschat. ──
const g38 = gevel('0014100010946665', [226.0, 238.4], [228.6, 244.7]);
{
  k.node('o38-voor');
  const W = g38.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BR = '843b30', EAVE = 9.1;
  const big = [1.7, 5.1], top = [1.1, 3.4, 5.7];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.6)];
  for (const c of big) holes.push(archHole(s(c), 4.15, 1.5, 6.3, 0.45));
  for (const c of top) holes.push(archHole(s(c), 7.35, 0.9, 8.35, 0.3));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  // pui: bruine houten etalage, deur rechts
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.7, WALL + 0.06, '4a2f22');
  k.pane(s(2.9), 0.7, 3.1, 5.0, { z: WALL - 0.06, colour: '5a3a28', glass: '2a2218', cols: 4, rows: 1, frame: 0.1, depth: 0.12 });
  k.pane(s(6.0), 0.2, 3.1, 1.0, { z: WALL - 0.06, colour: '5a3a28', glass: '2a2218', cols: 1, rows: 1, frame: 0.1, depth: 0.12, panel: 1.1, panelColour: '5a3a28' });
  k.mat('schrijnwerk').block(L, 3.1, 0, R, 3.6, WALL + 0.12, '4a2f22');
  awning(s(0.1), R + 0.0, 3.6, 3.05, 1.0, '5a4630', 'dak'); // koperkleurige luifel
  for (const c of big) {
    k.mat('natuursteen').arch(s(c), 6.3 - 0.0, 1.5 + 0.0, 0.45, 0.12, 0, WALL + 0.05, C.white);
    win(s(c) - 0.37, 4.15, 6.3, 0.72, { colour: C.white, glass: C.glass, cols: 2, rows: 5, frame: 0.06 });
    win(s(c) + 0.37, 4.15, 6.3, 0.72, { colour: C.white, glass: C.glass, cols: 2, rows: 5, frame: 0.06 });
    sill(s(c), 4.15, 1.5, C.white);
  }
  for (const c of top) {
    k.mat('natuursteen').arch(s(c), 8.35, 0.9, 0.3, 0.1, 0, WALL + 0.05, C.white);
    win(s(c), 7.35, 8.35, 0.9, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
    sill(s(c), 7.35, 0.9, C.white);
  }
  cornice(L, R, EAVE - 0.4, 'e6e0d0', 1.2);
  for (let x = L + 0.2; x < R; x += 0.35) k.mat('pleister').block(x, EAVE - 0.4, WALL + 0.02, x + 0.15, EAVE - 0.3, WALL + 0.2, 'e6e0d0'); // tandlijst
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 9.9, 5, '2e3338', { uit: 0.25 });
  // VRIND: marineblauwe driehoek met hoofd, haaks op de gevel
  for (const side of [1, -1]) k.at({ x: s(5.0) + side * 0.04, y: 4.2, z: WALL + 0.12, yaw: (side * Math.PI) / 2 }, () => {
    k.mat('schrijnwerk');
    k.slab([[-0.38, 0], [0.38, 0], [0, 0.9]].map(([a, b]) => [a, b + 0.0]), 0, 0.04, '1d3a6b');
    ovaal(k, 0, 1.05, 0, 0.26, 0.3, '1d3a6b', 0.04);
    k.mat('neon'); letters(k, 'VRIND', 0, 0.2, 0.05, 0.56, 0.13, { font: 'archivoBlack', colour: 'f0ece2', depth: 0.01 });
  });
  k.mat('ijzer').block(s(5.0) - 0.02, 4.9, WALL, s(5.0) + 0.02, 4.96, WALL + 0.55, '222222');
}

// ── Oosterstraat 30 (BAG 0014100010910978, 9,0 m; 1500): crème-gele gepleisterde gevel met twee rijen hoge witte schuiframen
//    en een kroonlijst; zwarte pui met witte etalage met ronde hoeken. 2020: El Santo (rode letters), OSM 2026: La Cubanita →
//    OSM wint, huisstijl geschat. Gezien: Mapillary 2628814510748928 (2020-07-05, schuin). Verdelingen geschat. ──
const g30 = gevel('0014100010910978', [215.2, 213.3], [218.8, 221.5]);
{
  k.node('o30-voor');
  const W = g30.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const YW = 'a8996e', EAVE = 10.2, FL = [[4.5, 7.0], [7.6, 9.8]], cols = [1.5, 4.5, 7.5];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.9)];
  for (const [y0, y1] of FL) for (const c of cols) holes.push(rect(s(c - 0.65), y0, s(c + 0.65), y1));
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, YW, { holes });
  k.block(L, 0, 0, R, 0.6, WALL + 0.06, '2a2a2d');
  k.mat('schrijnwerk').pane(s(1.5), 0.6, 3.0, 1.9, { z: WALL - 0.06, colour: C.black, glass: C.glassD, cols: 2, rows: 1, transom: 2.4, top: { cols: 2, rows: 1 }, frame: 0.1, depth: 0.1 });
  k.pane(s(6.2), 0.6, 3.0, 4.6, { z: WALL - 0.06, colour: 'e6e0d2', glass: '1a1512', cols: 3, rows: 1, frame: 0.14, depth: 0.16 }); // witte etalage met dikke rand
  k.mat('pleister').block(L, 3.0, 0, R, 3.9, WALL + 0.1, '1c1c1f');
  merkBord(k, 'La Cubanita', { x: s(5.4), y: 3.15, z: WALL + 0.1, w: 3.6, h: 0.55, tekst: 'La Cubanita', bord: false, fg: 'd9a441', font: 'lobster' });
  for (const [y0, y1] of FL) for (const c of cols) {
    k.mat('pleister');
    k.block(s(c - 0.65) - 0.1, y0 - 0.1, 0, s(c + 0.65) + 0.1, y0, WALL + 0.07, C.white);
    k.block(s(c - 0.65) - 0.1, y1, 0, s(c + 0.65) + 0.1, y1 + 0.12, WALL + 0.07, C.white);
    win(s(c), y0, y1, 1.3, { colour: C.white, glass: C.glass, cols: 2, rows: 3, transom: y1 - 0.65, top: { cols: 2, rows: 1 } });
  }
  cornice(L, R, EAVE - 0.5, 'e3ddcc', 1.4);
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 11.6, 5, C.roof, { uit: 0.25 });
}

// ── Oosterstraat 28 (BAG 0014100010930328, 5,5 m; 1550): blauwgrijs geschilderde gevel, twee verdiepingen met drie smalle
//    witte schuiframen, witte kroonlijst, donkergrijze natuurstenen pui met etalage. OSM: Las Sabrozas (2020 hing hier het
//    ronde El Santo-bord). Gezien: Mapillary 2628814510748928 (2020-07-05). Pui en verdelingen geschat. ──
const g28 = gevel('0014100010930328', [215.2, 212.9], [212.9, 207.9]);
{
  k.node('o28-voor');
  const W = g28.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const GR = '737c86', EAVE = 9.9, FL = [[4.45, 6.95], [7.5, 9.35]], cols = [0.95, 2.75, 4.55];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.6)];
  for (const [y0, y1] of FL) for (const c of cols) holes.push(rect(s(c - 0.45), y0, s(c + 0.45), y1));
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, GR, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 3.6, WALL + 0.05, '4a4e54'); // donkergrijze steen
  k.mat('schrijnwerk').pane(s(2.0), 0.5, 3.1, 3.2, { z: WALL - 0.06, colour: '1c1c1f', glass: '14181b', cols: 2, rows: 1, frame: 0.1, depth: 0.12 });
  k.pane(s(4.5), 0.2, 3.1, 0.95, { z: WALL - 0.06, colour: '1c1c1f', glass: '14181b', cols: 1, rows: 1, frame: 0.1, depth: 0.12, panel: 1.0, panelColour: '1c1c1f' });
  merkBord(k, 'Las Sabrozas', { x: s(W / 2), y: 3.15, z: WALL + 0.05, w: 3.2, h: 0.42, tekst: 'Las Sabrozas', bord: false, fg: 'ece6d6', font: 'pacifico' });
  for (const [y0, y1] of FL) for (const c of cols) { win(s(c), y0, y1, 0.9, { colour: C.white, glass: C.glass, cols: 2, rows: 3 }); sill(s(c), y0, 0.9, C.white); }
  cornice(L, R, EAVE - 0.45, 'e8e3d3', 1.4);
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 10.5, 5, '3b2e2a', { uit: 0.25 });
}

// ── Oosterstraat 26 (BAG 0014100022189679, 5,4 m; 1450): roodbruine baksteen met hoge witte vensters met roeden in het bovenlicht,
//    twee verdiepingen, kroonlijst; zwarte pui met houten deuromlijsting (KokoToko). Gezien: Mapillary 949687855766756
//    (2020-06-17), 2628814510748928. Dakkapel en verdelingen geschat. ──
const g26 = gevel('0014100022189679', [212.6, 207.3], [210.4, 202.4]);
{
  k.node('o26-voor');
  const W = g26.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BR = '7b382b', EAVE = 8.4, FL = [[3.9, 6.1], [6.7, 8.0]], cols = [1.2, 3.1, 4.6].map((c) => c);
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.4)];
  for (const [y0, y1] of FL) for (const c of cols.slice(0, 2)) holes.push(rect(s(c - 0.55), y0, s(c + 0.55), y1));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.5, WALL + 0.06, '1c1c1e');
  k.pane(s(1.5), 0.5, 3.0, 2.6, { z: WALL - 0.06, colour: C.black, glass: '161a1d', cols: 2, rows: 1, frame: 0.1, depth: 0.12 }); // etalage
  // houten deuromlijsting met glazen deur rechts
  k.mat('schrijnwerk').block(s(3.7), 0, 0, s(4.9), 3.2, WALL + 0.07, '9a5b2a');
  k.pane(s(4.3), 0.15, 2.95, 0.75, { z: WALL, colour: '2a2a2c', glass: '15191c', cols: 1, rows: 1, frame: 0.06, depth: 0.08 });
  k.mat('schrijnwerk').block(L, 3.0, 0, R, 3.4, WALL + 0.1, '1c1c1e');
  letters(k, 'KOKO TOKO', s(4.3), 2.45, WALL + 0.09, 0.6, 0.1, { font: 'archivo', colour: 'f0ece2', depth: 0.01 });
  for (const [y0, y1] of FL) for (const c of cols.slice(0, 2)) {
    win(s(c), y0, y1, 1.1, { colour: C.white, glass: C.glass, cols: 2, rows: y1 - y0 > 2 ? 3 : 2, transom: y1 - 0.6, top: { cols: 2, rows: 1 } });
    sill(s(c), y0, 1.1, C.white);
  }
  cornice(L, R, EAVE - 0.4, 'd7d0bc', 1.2);
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 9.6, 6, '3b2e2a', { uit: 0.25 });
}

const delen = [
  { knoop: 'o39-voor', bag: '0014100010953817', gevel: g39 },
  { knoop: 'o37-voor', bag: '0014100010932589', gevel: g37 },
  { knoop: 'o35-voor', bag: '0014100010904368', gevel: g35 },
  { knoop: 'o38-voor', bag: '0014100010946665', gevel: g38 },
  { knoop: 'o30-voor', bag: '0014100010910978', gevel: g30 },
  { knoop: 'o28-voor', bag: '0014100010930328', gevel: g28 },
  { knoop: 'o26-voor', bag: '0014100022189679', gevel: g26 },
];
save('oosterstraat-4', k, delen, { bron: 'docs/panden/oosterstraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
