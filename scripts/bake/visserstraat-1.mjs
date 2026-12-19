// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Visserstraat, plak 1 (oostelijk stuk, hoek Oude Kijk in 't Jatstraat → westwaarts). Noordwand: Visserstraat 1 / OKJ 50-52
// (rode baksteen met winkelpui op de hoek). Zuidwand van oost naar west: OKJ 48 (hoekwinkel met gele kozijnen, glasblokken),
// Visserstraat 2 (donkerbruine baksteen, gele kozijnen en deur), 4 (groen geschilderde muur van een lage schuur), 10 (wit gepleisterd
// met teruggelegen erker en pijler) en 12 (roodbruine baksteen met boogvensters en zwarte deur met boogveld).
// Zie docs/panden/visserstraat-1.md. Bakken: node scripts/bake/visserstraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten. s = afstand vanaf de linkerhoek.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

const gOk48 = gevel('0014100010942222', [-341.7, -53.4], [-336.5, -55.7]);
const gV1 = gevel('0014100010944631', [-349, -56.9], [-339.1, -62]);
const gV2 = gevel('0014100010949418', [-341.7, -53.4], [-351.4, -48.2]);
const gV4 = gevel('0014100010910783', [-355.5, -46.1], [-351.4, -48.2]);
const gV10 = gevel('0014100010956498', [-368.6, -39.1], [-364.1, -41.9]);
const gV12 = gevel('0014100010921050', [-372.7, -37.3], [-369.3, -39.2]);

// ── OKJ 48 (BAG 0014100010942222, 5,7 m, 9,67 m): hoekwinkel. Gele houten pui met deur en etalage, crème kroonlijstje, band
//    glasblokken, donkerbruine baksteen erboven met twee gele kozijnen. Gezien (Mapillary 164145198975118). Maten geschat op foto. ──
{
  k.node('ok48-voor');
  const W = gOk48.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5a3d34', yellow: 'e2b92f', cream: 'e6d9a8', glass: '2a3236', block: '9aa5a0' };
  const CB = 9.2;
  k.mat('baksteen').slab(rect(L, 3.55, R, CB), 0, WALL, C.brick, { holes: [rect(s(1.5), 4.7, s(W - 1.5), 6.3), rect(s(1.5), 7.4, s(W - 1.5), 8.7)] });
  k.pane((L + R) / 2, 4.7, 6.3, W - 3.0, { colour: C.yellow, glass: C.glass, cols: 2, rows: 2, frame: 0.1 });
  k.pane((L + R) / 2, 7.4, 8.7, W - 3.0, { colour: C.yellow, glass: C.glass, cols: 2, frame: 0.1 });
  // band glasblokken
  k.mat('glas').add([[L + 0.2, 3.7, 0.04], [R - 0.2, 3.7, 0.04], [R - 0.2, 4.5, 0.04], [L + 0.2, 4.5, 0.04]], [[0, 1, 2, 3]], C.block);
  // pui: houten kozijnen geel, deur links, etalage rechts
  k.mat('schrijnwerk');
  k.block(L, 0.0, 0, R, 0.45, WALL + 0.08, C.yellow);
  k.block(L, 3.1, 0, R, 3.55, WALL + 0.45, C.cream);
  k.block(L, 2.95, 0, R, 3.1, WALL + 0.3, C.yellow);
  k.pane(s(0.65), 0.45, 3.0, 1.1, { z: WALL - 0.06, colour: C.yellow, glass: '1c2124', frame: 0.09, panel: 1.0, panelColour: C.yellow });
  k.pane(s(3.55), 0.45, 3.0, 3.6, { z: WALL - 0.06, colour: C.yellow, glass: C.glass, cols: 2, frame: 0.1 });
  k.mat('pleister').ledge(L - 0.05, R + 0.05, CB, prof([[0.1, 0.06], [0.2, 0.12], [0.3, 0.2]]), C.cream);
  roofBack(L, R, CB + 0.1, 10.9, 4.0, '3b3431');
  // opschrift: OSM (2026): Vulpunt, copyshop. Geen foto van het bord: bordvorm en kleur geschat.
  merkBord(k, 'Vulpunt', { x: s(3.55), y: 3.15, z: WALL + 0.45, w: 3.2, h: 0.38, tekst: 'VULPUNT', bg: '1d3a5f', fg: 'f2f0e8' });
}

// ── Visserstraat 1 / OKJ 50-52 (BAG 0014100010944631, 11,1 m, 8,03 m): rode baksteen, drie lagen, tweedelige witte vensters,
//    groene deur links, etalage met crème kozijnen en donkerblauwe kap op de hoek. Gezien (164145198975118, 829090797699179). ──
{
  k.node('v1-voor');
  const W = gV1.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5c382f', cream: 'ece4cf', glass: '2b3438', teal: '1f4d4f', navy: '1f2e45', roof: '3a3532' };
  const CB = 7.4, AX = [1.4, 3.7, 6.2, 8.6].map(s);
  const holes = [];
  for (const x of AX) holes.push(rect(x - 0.55, 4.0, x + 0.55, 5.9), rect(x - 0.55, 6.5 - 0.0, x + 0.55, 7.2));
  k.mat('baksteen').slab(rect(L, 3.4, R, CB), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, 4.0, 5.9, 1.1, { colour: C.cream, glass: C.glass, cols: 2, rows: 2, transom: 5.2, frame: 0.08 });
    k.pane(x, 6.5, 7.2, 1.1, { colour: C.cream, glass: C.glass, cols: 2, frame: 0.07 });
    k.mat('natuursteen').block(x - 0.65, 3.93, 0, x + 0.65, 4.0, WALL + 0.07, 'c9c3b6');
  }
  // begane grond: stenen plint, deur links, ramen, hoekwinkel rechts
  k.mat('baksteen').block(L, 0, 0, R, 3.4, WALL, C.brick);
  k.mat('schrijnwerk');
  k.pane(s(0.8), 0.15, 2.8, 1.1, { z: WALL - 0.04, colour: C.teal, glass: '163536', frame: 0.1, panel: 1.1, panelColour: C.teal });
  k.pane(s(2.9), 0.9, 2.6, 1.0, { z: WALL, colour: C.cream, glass: C.glass, cols: 1, rows: 2, frame: 0.08 });
  k.pane(s(5.0), 0.9, 2.6, 1.0, { z: WALL, colour: C.cream, glass: C.glass, cols: 1, rows: 2, frame: 0.08 });
  k.pane(s(8.7), 0.35, 2.9, 3.2, { z: WALL - 0.04, colour: C.cream, glass: '3b2d2c', cols: 3, rows: 1, transom: 2.3, frame: 0.07 });
  k.block(s(7.0), 2.95, 0, R, 3.4, WALL + 0.35, C.navy); // donkerblauwe luifel/kap
  k.mat('pleister').ledge(L - 0.05, R + 0.05, CB, prof([[0.1, 0.08], [0.2, 0.16], [0.35, 0.22]]), C.cream);
  roofBack(L, R, CB + 0.2, 9.2, 4.5, C.roof);
}

// ── Visserstraat 2, 2a (BAG 0014100010949418, 11,0 m, 9,67 m): donkerbruine baksteen (1800), strekken boven de ramen, gele
//    houten kozijnen, crème deur met bovenlicht en trede; dakgoot crème. Gezien (829090797699179, 164145198975118). ──
{
  k.node('v2-voor');
  const W = gV2.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '52382d', brickD: '40291f', yellow: 'e0b52e', door: 'e9deb6', glass: '262d31', gutter: 'e6dcb6', roof: '36302d' };
  // van oost (links) naar west (rechts): kleine ramen, groot raam, kleine ramen, deur
  const GR = [[1.5, 0.9, 1.3], [3.1, 0.9, 1.3], [5.5, 1.7, 1.55]], DOOR = 9.7;
  const FL = [[4.1, 6.0], [6.9, 8.3]];
  const holes = [];
  for (const [x, w, wh] of GR) holes.push(rect(s(x) - w / 2, 0.9, s(x) + w / 2, 0.9 + 1.85 + (w > 1.5 ? 0.2 : 0)));
  holes.push(rect(s(DOOR) - 0.55, 0.12, s(DOOR) + 0.55, 3.0));
  const UP = [1.5, 3.1, 5.5, 7.4, 9.7];
  for (const x of UP) for (const [a, b] of FL) holes.push(rect(s(x) - 0.45, a, s(x) + 0.45, b));
  k.mat('baksteen').slab(rect(L, 0, R, 8.8), 0, WALL, C.brick, { holes });
  for (const [x, w] of GR) {
    const hgt = 1.85 + (w > 1.5 ? 0.2 : 0);
    k.pane(s(x), 0.9, 0.9 + hgt, w, { colour: C.yellow, glass: C.glass, cols: w > 1.5 ? 2 : 1, rows: 2, transom: 0.9 + hgt - 0.5, frame: 0.08 });
    k.mat('baksteen').arch(s(x), 0.9 + hgt + 0.02, w + 0.2, 0.12, 0.2, WALL, WALL + 0.02, C.brickD, { n: 6 });
  }
  k.pane(s(DOOR), 0.12, 3.0, 1.1, { colour: C.yellow, glass: '3a3a34', frame: 0.1, panel: 1.35, panelColour: C.door, transom: 2.1, cols: 2, rows: 2 });
  k.mat('natuursteen').block(s(DOOR) - 0.7, 0, 0, s(DOOR) + 0.7, 0.14, WALL + 0.4, '8a867e'); // trede
  for (const x of UP) for (const [a, b] of FL) {
    k.pane(s(x), a, b, 0.9, { colour: C.yellow, glass: C.glass, cols: 2, rows: 2, transom: b - 0.5, frame: 0.075 });
    k.mat('baksteen').arch(s(x), b + 0.02, 1.1, 0.1, 0.18, WALL, WALL + 0.02, C.brickD, { n: 6 });
  }
  k.mat('natuursteen').block(L, 0, 0, R, 0.3, WALL + 0.03, '4d4a46'); // plint
  k.mat('pleister').ledge(L - 0.06, R + 0.06, 8.8, prof([[0.12, 0.1], [0.3, 0.18]]), C.gutter);
  roofBack(L, R, 9.0, 10.6, 4.2, C.roof);
}

// ── Visserstraat 4 (BAG 0014100010910783, 4,6 m, 4,49 m): lage schuur/transformatorhuisje, olijfgroen geschilderd met
//    messing plaatje; plat dak. Gezien (829090797699179). ──
{
  k.node('v4-voor');
  const W = gV4.breedte, L = -W / 2, R = W / 2;
  k.mat('pleister').block(L, 0, 0, R, 4.2, WALL, '6c7a5a');
  k.mat('pleister').block(L - 0.03, 4.0, 0, R + 0.03, 4.3, WALL + 0.12, '5d6a4e');
  k.mat('ijzer').block(R - 1.6, 2.6, WALL, R - 1.35, 2.78, WALL + 0.02, 'b99a3a'); // messing plaatje
  k.mat('natuursteen').block(L, 0, 0, R, 0.2, WALL + 0.04, '55524d');
  k.mat('dak').block(L, 4.3, -3.0, R, 4.45, WALL + 0.12, '3d3a38');
}

// ── Visserstraat 10, 10a (BAG 0014100010956498, 5,3 m, 9,26 m): wit gepleisterd (grof crépi), drie lagen: begane grond met
//    ronde pijler en teruggelegen erkerraam, erboven smalle hoge schuiframen en een uitkragend hoekvolume. Gezien (491190381928335). ──
{
  k.node('v10-voor');
  const W = gV10.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e9e2d0', pil: 'e3dccb', plint: '5a5a58', frame: 'efeadc', glass: '2b3336', dark: '3c3a38' };
  const CB = 8.7;
  const holes = [rect(s(0.55), 3.95, s(0.95), 6.2), rect(s(1.35), 3.95, s(1.75), 6.2), rect(s(2.4), 4.1, s(3.0), 6.1), rect(s(0.55), 7.0, s(0.95), 8.3), rect(s(1.35), 7.0, s(1.75), 8.3), rect(s(3.4), 7.0, s(4.8), 8.3)];
  k.mat('pleister').slab(rect(L, 3.4, R, CB), 0, WALL, C.wall, { holes });
  for (const [x0, x1, y0, y1] of [[0.55, 0.95, 3.95, 6.2], [1.35, 1.75, 3.95, 6.2], [0.55, 0.95, 7.0, 8.3], [1.35, 1.75, 7.0, 8.3]]) k.pane(s((x0 + x1) / 2), y0, y1, x1 - x0, { colour: C.frame, glass: C.glass, rows: 3, transom: y1 - 0.6, frame: 0.05 });
  k.pane(s(2.7), 4.1, 6.1, 0.6, { colour: C.frame, glass: C.glass, rows: 2, frame: 0.05 });
  k.pane(s(4.1), 7.0, 8.3, 1.4, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.06 });
  // begane grond: muur links met smalle ramen, ronde pijler, teruggelegen erker rechts (west)
  k.mat('pleister').slab(rect(L, 0.25, s(2.5), 3.4), 0, WALL, C.wall, { holes: [rect(s(0.55), 0.9, s(0.95), 3.0), rect(s(1.35), 0.9, s(1.75), 3.0)] });
  for (const x of [0.75, 1.55]) k.pane(s(x), 0.9, 3.0, 0.4, { colour: C.frame, glass: C.glass, rows: 3, transom: 2.4, frame: 0.04 });
  k.turned(s(2.75), 0, WALL + 0.1, [[0, 0.3], [0.2, 0.28], [3.4, 0.28], [3.4, 0.0]], C.pil, { n: 12 });
  k.mat('pleister').block(s(3.0), 3.0, -0.5, R, 3.4, WALL + 0.1, C.wall);
  k.block(s(3.0), 0.0, -0.75, R, 3.0, -0.55, C.wall); // achterwand van de nis (anders schemert de BAG-schil erdoor)
  k.block(R - 0.15, 0.0, -0.75, R, 3.4, WALL, C.wall);
  k.pane(s(4.1), 0.7, 3.0, 2.0, { z: -0.45, colour: C.frame, glass: C.glass, rows: 2, transom: 2.1, frame: 0.06 });
  k.mat('pleister').block(s(3.0), 0.0, -0.55, s(3.15), 3.0, -0.4, C.wall);
  k.mat('natuursteen').block(L, 0, 0, s(2.5), 0.25, WALL + 0.03, C.plint);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, CB, prof([[0.1, 0.06], [0.2, 0.1]]), 'f1ecdd');
  roofBack(L, R, CB + 0.1, 10.2, 4.0, '3a3633');
}

// ── Visserstraat 12, 12a, 12b (BAG 0014100010921050, 3,9 m, 12,2 m): roodbruine baksteen, vier lagen met witte boogvensters
//    (strek/boogveld van baksteen), zwarte deur met bovenlicht in een witte omlijsting links, hoge smalle gevel. Gezien (491190381928335, 313106213595231). ──
{
  k.node('v12-voor');
  const W = gV12.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5a3329', brickD: '4a2a21', white: 'f2eee4', glass: '2a3236', door: '1b1c1d', plint: '8a8780', roof: '3a3633' };
  const AX = [s(0.95), s(2.85)], FL = [[3.9, 5.7], [6.7, 8.5], [9.5, 11.3]];
  const holes = [[[s(0.95) - 0.5, 0.15], [s(0.95) + 0.5, 0.15], ...k.roundTop(s(0.95), 2.7, 1.0, { rise: 0.3 }).slice(0, -1).reverse().slice(0)], rect(s(2.85) - 0.45, 0.8, s(2.85) + 0.45, 2.8)];
  for (const x of AX) for (const [a, b] of FL) holes.push(rect(x - 0.45, a, x + 0.45, b));
  k.mat('baksteen').slab(rect(L, 0, R, 11.9), 0, WALL, C.brick, { holes });
  k.pane(s(0.95), 0.15, 3.0, 1.0, { colour: C.white, glass: '151617', frame: 0.1, panel: 2.6, panelColour: C.door, arched: 0.3 });
  k.pane(s(2.85), 0.8, 2.8, 0.9, { colour: C.white, glass: C.glass, cols: 2, rows: 2, transom: 2.3, frame: 0.08 });
  for (const x of AX) for (const [a, b] of FL) {
    k.pane(x, a, b, 0.9, { colour: C.white, glass: C.glass, cols: 2, rows: 3, transom: b - 0.55, frame: 0.07 });
    k.mat('baksteen').arch(x, b + 0.02, 1.1, 0.14, 0.2, WALL, WALL + 0.025, C.brickD, { n: 8 });
  }
  k.mat('natuursteen').block(L, 0, 0, R, 0.15, WALL + 0.07, C.plint);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, 11.9, prof([[0.1, 0.08], [0.2, 0.16], [0.35, 0.2]]), 'f0ebe0');
  roofBack(L, R, 12.1, 13.6, 4.5, C.roof);
}

save('visserstraat-1', k, [
  { knoop: 'ok48-voor', bag: '0014100010942222', gevel: gOk48 },
  { knoop: 'v1-voor', bag: '0014100010944631', gevel: gV1 },
  { knoop: 'v2-voor', bag: '0014100010949418', gevel: gV2 },
  { knoop: 'v4-voor', bag: '0014100010910783', gevel: gV4 },
  { knoop: 'v10-voor', bag: '0014100010956498', gevel: gV10 },
  { knoop: 'v12-voor', bag: '0014100010921050', gevel: gV12 },
], { bron: 'docs/panden/visserstraat-1.md', append: true });
for (const [n, g] of Object.entries({ gOk48, gV1, gV2, gV4, gV10, gV12 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
