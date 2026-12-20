// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Rodeweeshuisstraat, plak 1 (docs/panden/rodeweeshuisstraat-1.md). Bronnen: Mapillary (CC BY-SA 4.0, 2020), alleen in .cache.
//  · Oude Ebbingestraat 20 (BAG 0014100010941661): donkere 1950s-baksteen met witte luifel, Hans Anders;
//  · Rodeweeshuisstraat 1-5 (0014100010955904): nieuwbouw met baksteenpijler en glaslinten;
//  · Rodeweeshuisstraat 7 (0014100010903957): betonnen rasterfacade (jaren '60);
//  · Rodeweeshuisstraat 101-105 (0014100010913447): blauwgrijs geschilderde huizen met gele kozijnen;
//  · Rodeweeshuisstraat 113/119 (0014100010955905): laag baksteenhuis (geschat);
//  · Rodeweeshuisstraat 121-125 (0014100010939581): donkere baksteen met witte lijsten en café-boogramen;
//  · Rodeweeshuisstraat 12 / Stalstraat 2 (0014100010920495): natuurstenen kantoorblok met groene etalagekozijnen.
// Niet gebakken: Rodeweeshuisstraat 4 / Stalstraat 8-90 (0014100040019304): in de foto's (2020) een sloopruïne.
// Bakken: node scripts/bake/rodeweeshuisstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
/** Zuinig raam (alleen zichtbare vlakken); grote ruiten, bogen en deuren gaan naar het volledige k.pane. */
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
/** Vlakke glasruit (één quad, geen kozijn) op z. */
const glass = (x0, y0, x1, y1, z, col) => k.mat('glas').add([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[0, 1, 2, 3]], col);
/** Omlijsting (vier stroken) om een gat; de opening blijft vrij. */
function rim(x0, y0, x1, y1, band, z1, col, sill = band) {
  k.block(x0 - band, y0 - sill, 0, x0, y1 + band, z1, col);
  k.block(x1, y0 - sill, 0, x1 + band, y1 + band, z1, col);
  k.block(x0, y1, 0, x1, y1 + band, z1, col);
  k.block(x0 - band * 0.5, y0 - sill, 0, x1 + band * 0.5, y0, z1 + 0.03, col);
}
/** Platte kap: geeft de schil een dakvlak om te volgen (nok evenwijdig aan de gevel). */
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.4 } = {}) {
  const f = WALL + uit;
  k.mat('dak').add([[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]], [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
const delen = [];
const add = (knoop, bag, a, b) => { const g = gevel(bag, a, b); k.node(knoop); delen.push({ knoop, bag, gevel: g }); return g; };

// ═══ Oude Ebbingestraat 20 (hoek, Hans Anders): zuid- en oostgevel ═══
const C1 = { brick: '582820', white: 'b8b4aa', frame: 'c9c5b8', glass: '2a343c', dark: '2a2a2a', sign: '1a1a1a', red: 'c81e1e' };
function oe20(naam, a, b, { shop }) {
  const g = add(naam, '0014100010941661', a, b);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const TOP = 12.3, CAN = 3.55;
  const n = Math.max(2, Math.round((W - 1.4) / 2.15)), sp = (W - 1.4) / n;
  const wx = Array.from({ length: n }, (_, i) => s(1.1 + sp * (i + 0.5)));
  const holes = [];
  for (const y of [4.3, 7.1, 9.9]) for (const x of wx) holes.push(rect(x - 0.55, y, x + 0.55, y + 1.9));
  k.mat('baksteen').slab(rect(L, CAN, R, TOP), 0, WALL, C1.brick, { holes });
  for (const y of [4.3, 7.1, 9.9]) for (const x of wx) {
    k.pane(x, y, y + 1.9, 1.1, { z: WALL - 0.1, colour: C1.frame, glass: C1.glass, cols: 2, rows: 3, frame: 0.07, bar: 0.03 });
    k.mat('pleister').block(x - 0.62, y - 0.06, 0, x + 0.62, y, WALL + 0.07, C1.frame); // dorpel
  }
  // begane grond: baksteenpijler links, etalages tussen witte kolommen, luifel
  k.mat('baksteen').block(L, 0, 0, s(0.95), CAN, WALL, C1.brick);
  if (shop) {
    const x0 = s(1.1), x1 = R - 0.15, m = Math.max(1, Math.round((x1 - x0) / 2.6)), bw = (x1 - x0) / m;
    k.mat('baksteen').block(x0, 0, 0, x1, 0.55, WALL, C1.brick); // borstwering
    for (let i = 0; i < m; i++) k.pane(x0 + bw * (i + 0.5), 0.55, CAN - 0.1, bw - 0.25, { z: WALL - 0.12, colour: C1.white, glass: '3b4a52', cols: 1, rows: 1, frame: 0.06 });
    k.mat('pleister');
    for (let i = 0; i <= m; i++) k.block(x0 + bw * i - 0.1, 0, 0, x0 + bw * i + 0.1, CAN, WALL + 0.14, C1.white);
  } else k.mat('baksteen').block(s(0.95), 0, 0, R, CAN, WALL, C1.brick);
  k.mat('pleister').block(L - 0.05, CAN, 0, R + 0.05, CAN + 0.32, WALL + 1.5, C1.white); // luifel
  k.mat('pleister').block(L - 0.05, TOP - 0.05, 0, R + 0.05, TOP + 0.25, WALL + 0.22, C1.white); // dakrand
  return { g, L, R, s, W };
}
{
  const { L, R } = oe20('oe20-zuid', [3.0, -43.9], [-7.6, -40.2], { shop: true });
  merkBord(k, 'Hans Anders', { x: R - 3.4, y: 3.0, z: WALL + 0.12, w: 3.0, h: 0.5, tekst: 'HANS ANDERS', bg: C1.sign, fg: 'ffffff', font: 'archivo', bord: true, frac: 0.55, depth: 0.03 });
  k.mat('neon').block(R - 5.15, 3.0, WALL + 0.12, R - 4.65, 3.5, WALL + 0.17, C1.red); // logo: rood vierkant met ring
  k.block(R - 5.05, 3.1, WALL + 0.17, R - 4.75, 3.4, WALL + 0.2, 'f4f4f0'); k.block(R - 4.97, 3.18, WALL + 0.2, R - 4.83, 3.32, WALL + 0.23, C1.red);
}
oe20('oe20-oost', [1.2, -50.7], [3.0, -43.9], { shop: true });

// ═══ Rodeweeshuisstraat 1-5: nieuwbouw, baksteenpijler + glaslinten met donkere lamellen ═══
{
  const g = add('rwh1-zuid', '0014100010955904', [-7.6, -40.2], [-18.1, -36.4]);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5a2a22', louvre: '3a342e', glass: '4a5e70', frame: '2a2a2c', metal: '36383a' };
  const TOP = 12.6, PIER = 2.2;
  k.mat('baksteen').slab(rect(R - PIER, 0, R, TOP), 0, WALL + 0.1, C.brick); // oostelijke pijler (rechts), vol
  // begane grond: glazen pui met zwarte kozijnen, 4,2 m hoog
  glass(L, 0.15, R - PIER, 4.1, WALL - 0.12, '3a4a58');
  for (let i = 0; i <= 4; i++) k.mat('schrijnwerk').block(L + ((W - PIER) * i) / 4 - 0.05, 0.1, WALL - 0.14, L + ((W - PIER) * i) / 4 + 0.05, 4.2, WALL, C.frame);
  k.block(L, 4.1, WALL - 0.14, R - PIER, 4.25, WALL + 0.02, C.frame);
  // drie verdiepingen: lamellenband (donkerbruin, verticale latten) + glaslint met dunne stijlen en balustradeglas
  const bands = [[4.25, 5.15, 7.0], [7.05, 7.95, 9.8], [9.85, 10.75, 12.6]];
  for (const [y0, y1, y2] of bands) {
    k.mat('ijzer').block(L, y0, WALL - 0.12, R - PIER, y1, WALL + 0.05, C.louvre);
    for (let x = L + 0.12; x < R - PIER - 0.05; x += 0.22) k.block(x, y0, WALL + 0.05, x + 0.07, y1, WALL + 0.1, '4a4238'); // lamellen
    glass(L, y1, R - PIER, y2, WALL - 0.12, C.glass);
    for (let i = 1; i < 5; i++) k.mat('schrijnwerk').block(L + ((W - PIER) * i) / 5 - 0.03, y1, WALL - 0.13, L + ((W - PIER) * i) / 5 + 0.03, y2, WALL - 0.08, C.frame);
  }
  k.mat('ijzer').block(L, 12.45, WALL - 0.12, R - PIER, 12.65, WALL + 0.12, C.metal); // dakrand
}

// ═══ Rodeweeshuisstraat 7: betonnen raster (jaren '60), 16,4 m ═══
{
  const g = add('rwh7-zuid', '0014100010903957', [-21.4, -35.2], [-36.4, -29.9]);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { stone: '6c6a63', fin: 'a49e8e', band: 'b8b2a2', glass: '2a343c', gl: '4b5c5a' };
  const TOP = 16.1, n = 12, bw = W / n;
  k.mat('natuursteen').slab(rect(L, 0, R, TOP), 0, WALL, C.stone);
  // begane grond (4,3 m): grijsgroene etalages met betonnen kolommen
  glass(L + 0.3, 0.5, R - 0.3, 3.9, WALL + 0.02, C.gl);
  for (let i = 0; i <= 6; i++) k.mat('natuursteen').block(L + ((W - 0.0) * i) / 6 - 0.2, 0, 0, L + (W * i) / 6 + 0.2, 4.3, WALL + 0.25, C.fin);
  k.block(L, 4.3, 0, R, 4.7, WALL + 0.4, C.band);
  // verdiepingen: donkere ramen tussen verticale betonvinnen, om de verdieping een lichte band
  for (let f = 0; f < 4; f++) {
    const y0 = 4.7 + f * 2.85;
    for (let i = 0; i < n; i++) glass(L + bw * i + 0.12, y0 + 0.35, L + bw * (i + 1) - 0.12, y0 + 2.45, WALL + 0.03, C.glass);
    k.mat('natuursteen').block(L, y0 + 2.5, 0, R, y0 + 2.85, WALL + 0.3, C.band);
  }
  for (let i = 0; i <= n; i++) k.block(L + bw * i - 0.1, 4.7, 0, L + bw * i + 0.1, TOP, WALL + 0.32, C.fin);
  k.block(L - 0.05, TOP, 0, R + 0.05, TOP + 0.3, WALL + 0.4, C.band);
}

// ═══ Rodeweeshuisstraat 101-105: blauwgrijs geschilderde huizen, gele kozijnen, pannendak ═══
const C4 = { wall: '5f6470', frame: 'c9a42c', glass: '1f262c', cream: 'cfc6b0', roof: '5a3a30', door: '1c1d20' };
function huis(naam, bag, a, b, { n, door = [], dormers = [], tall = 2.6 }) {
  const g = add(naam, bag, a, b);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, sp = W / n;
  const EAVE = 7.3, holes = [];
  const cx = (i) => L + sp * (i + 0.5);
  for (let i = 0; i < n; i++) {
    if (door.includes(i)) holes.push(rect(cx(i) - 0.55, 0.1, cx(i) + 0.55, 2.8));
    else holes.push(rect(cx(i) - 0.55, 0.45, cx(i) + 0.55, 3.0));
    holes.push(rect(cx(i) - 0.55, 3.75, cx(i) + 0.55, 3.75 + tall));
  }
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C4.wall, { holes });
  k.block(L - 0.02, 0, 0, R + 0.02, 0.4, WALL + 0.03, '2e3138'); // plint
  for (let i = 0; i < n; i++) {
    const x = cx(i);
    if (door.includes(i)) {
      k.pane(x, 0.1, 2.8, 1.1, { z: WALL - 0.1, colour: C4.frame, glass: '16181a', panel: 2.0, panelColour: C4.door, transom: 2.2, cols: 1, rows: 1, frame: 0.1, top: { cols: 1, rows: 1 } });
    } else k.pane(x, 0.45, 3.0, 1.1, { z: WALL - 0.1, colour: C4.frame, glass: C4.glass, cols: 2, rows: 6, frame: 0.09, bar: 0.025 });
    k.pane(x, 3.75, 3.75 + tall, 1.1, { z: WALL - 0.1, colour: C4.frame, glass: C4.glass, cols: 2, rows: 6, frame: 0.09, bar: 0.025 });
    k.mat('pleister').block(x - 0.64, 3.69, 0, x + 0.64, 3.75, WALL + 0.07, '6a707c'); // dorpel
  }
  k.mat('schrijnwerk').ledge(L - 0.12, R + 0.12, EAVE - 0.05, prof([[0.1, 0.08], [0.2, 0.18], [0.3, 0.3]]), C4.frame, { ends: true }); // houten kroonlijst
  const Y0 = EAVE + 0.2, Y1 = 10.2, RID = 3.2, UIT = 0.3;
  saddle(L - 0.12, R + 0.12, Y0, Y1, RID, 6.5, C4.roof, { uit: UIT });
  for (const i of dormers) { // dakkapellen met gele kozijnen (foto: boven de reeks vensters)
    const x = cx(i), z0 = -0.9, yb = Y0 + ((WALL + UIT - z0) / (WALL + UIT + RID)) * (Y1 - Y0) - 0.1;
    k.mat('pleister').block(x - 0.7, yb, z0 - 0.2, x + 0.7, yb + 1.5, z0, C4.wall);
    k.pane(x, yb + 0.15, yb + 1.4, 1.0, { z: z0 - 0.02, colour: C4.frame, glass: C4.glass, cols: 2, rows: 3, frame: 0.07 });
    k.mat('dak').block(x - 0.85, yb + 1.5, z0 - 1.3, x + 0.85, yb + 1.65, z0 + 0.15, C4.roof);
  }
  return { g, L, R };
}
huis('rwh101-a', '0014100010913447', [-52.0, -24.4], [-58.8, -22.1], { n: 3, door: [2], dormers: [1] });
huis('rwh101-b', '0014100010913447', [-58.8, -22.1], [-69.2, -17.6], { n: 5, door: [1], dormers: [0, 2, 4] });

// ═══ Rodeweeshuisstraat 113/119: laag baksteenhuis met zwart pannendak (geschat) ═══
{
  const g = add('rwh113-voor', '0014100010955905', [-76.2, -14.5], [-82.0, -11.6]);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4a2a22', frame: 'd9d6ca', glass: '1c2226', roof: '2a2c30' };
  const EAVE = 6.4, holes = [];
  const xs = [s(1.5), s(W - 1.5)];
  for (const x of xs) { holes.push(rect(x - 0.55, 0.9, x + 0.55, 2.6), rect(x - 0.5, 3.9, x + 0.5, 5.6)); }
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  for (const x of xs) {
    k.pane(x, 0.9, 2.6, 1.1, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
    k.pane(x, 3.9, 5.6, 1.0, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
  }
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.04, '4a4a48');
  k.mat('pleister').ledge(L - 0.08, R + 0.08, EAVE - 0.05, prof([[0.06, 0.05], [0.14, 0.1], [0.2, 0.16]]), C.frame, { ends: true });
  saddle(L - 0.08, R + 0.08, EAVE + 0.15, 9.1, 2.6, 6, C.roof, { uit: 0.2 });
}

// ═══ Rodeweeshuisstraat 121-125: donkere baksteen met witte lijsten, café met boogramen ═══
{
  const g = add('rwh121-voor', '0014100010939581', [-90.7, -7.2], [-117.6, 6.7]);
  const W = g.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '5a3028', white: 'cfc8b6', cream: 'a8a08c', glass: '1c2226', roof: '30302e' };
  const EAVE = 8.3, n = 11, sp = W / n;
  const cx = (i) => L + sp * (i + 0.5);
  const holes = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) holes.push(rect(L + 0.8, 0.9, L + 4.5, 3.3));
    else if (i === 1) { /* café-erker: één breed boograam */ }
    else if (i === 2) holes.push(rect(cx(i) - 0.55, 0.9, cx(i) + 0.55, 3.1));
    else if (i === 5 || i === 9) holes.push(rect(cx(i) - 0.5, 0.15, cx(i) + 0.5, 2.7));
    else holes.push(rect(cx(i) - 0.55, 0.7, cx(i) + 0.55, 2.7));
    holes.push(rect(cx(i) - 0.55, 3.8, cx(i) + 0.55, 5.8));
    holes.push(rect(cx(i) - 0.5, 6.4, cx(i) + 0.5, 7.9));
  }
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.04, '5a5650');
  for (let i = 0; i < n; i++) {
    const x = cx(i);
    if (i === 0) { k.pane(L + 2.65, 0.9, 3.3, 3.7, { z: WALL - 0.1, colour: C.white, glass: '2a2018', cols: 3, rows: 1, transom: 2.5, frame: 0.1, bar: 0.07 }); rim(L + 0.8, 0.9, L + 4.5, 3.3, 0.16, WALL + 0.07, C.white); }
    else if (i === 1) { /* erker */ }
    else if (i === 2) { k.pane(x, 0.9, 3.1, 1.1, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.07 }); rim(x - 0.55, 0.9, x + 0.55, 3.1, 0.12, WALL + 0.06, C.white); }
    else if (i === 5 || i === 9) k.pane(x, 0.15, 2.7, 1.0, { z: WALL - 0.1, colour: C.white, glass: '16181a', panel: 1.4, panelColour: '2a2a2a', frame: 0.08 });
    else { k.pane(x, 0.7, 2.7, 1.1, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.07 }); rim(x - 0.55, 0.7, x + 0.55, 2.7, 0.08, WALL + 0.05, C.cream); }
    k.pane(x, 3.8, 5.8, 1.1, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 4, frame: 0.07 });
    rim(x - 0.55, 3.8, x + 0.55, 5.8, 0.1, WALL + 0.06, C.cream);
    k.pane(x, 6.4, 7.9, 1.0, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
  }
  k.mat('natuursteen').block(L, 6.0, 0, R, 6.15, WALL + 0.05, C.cream); // cordonlijst
  for (let x = L + 0.3; x < R - 0.3; x += 0.55) k.mat('natuursteen').block(x, EAVE - 0.45, WALL - 0.01, x + 0.25, EAVE - 0.15, WALL + 0.07, C.white); // tandlijst onder de goot
  k.mat('pleister').ledge(L - 0.1, R + 0.1, EAVE - 0.05, prof([[0.1, 0.08], [0.22, 0.16], [0.34, 0.24]]), C.white, { ends: true });
  saddle(L - 0.1, R + 0.1, EAVE + 0.3, 9.6, 3.5, 6, C.roof, { uit: 0.3 });
}

// ═══ Rodeweeshuisstraat 12 / Stalstraat 2: natuurstenen kantoorblok, groene etalagekozijnen ═══
{
  const g = add('rwh12-voor', '0014100010920495', [-116.1, 18.9], [-88.9, 4.9]);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { stone: '827a6c', col: 'a29e94', green: '1c3326', glass: '2a3a38', band: '6e665a' };
  const TOP = 13.6, GH = 4.3, nb = 10, bw = (W - 0.6) / nb;
  k.mat('natuursteen').slab(rect(L, GH, R, TOP), 0, WALL + 0.1, C.stone);
  // begane grond: glas met dunne donkergroene stijlen, slanke betonkolommen om de drie traveeën
  glass(L + 0.3, 0.3, R - 0.3, GH, WALL - 0.12, C.glass);
  k.mat('pleister').block(L, 0, 0, R, 0.3, WALL + 0.05, 'c8c6c0'); // witte plint
  for (let i = 0; i <= nb; i++) {
    const x = L + 0.3 + bw * i;
    if (i % 3 === 0) k.mat('pleister').block(x - 0.2, 0, 0, x + 0.2, GH, WALL + 0.25, C.col);
    if (i < nb) for (let j = 0; j < 5; j++) k.mat('schrijnwerk').block(x + (bw * j) / 5 - 0.03, 0.3, WALL - 0.14, x + (bw * j) / 5 + 0.03, GH, WALL - 0.08, C.green);
  }
  k.mat('schrijnwerk').block(L + 0.3, GH - 0.12, WALL - 0.14, R - 0.3, GH, WALL - 0.04, C.green);
  k.block(L + 0.3, 0.3, WALL - 0.14, R - 0.3, 0.45, WALL - 0.04, C.green);
  k.block(L + 0.3, 2.35, WALL - 0.14, R - 0.3, 2.42, WALL - 0.08, C.green); // bovenlichtlijn
  // verdiepingen: drie smalle glaslinten in de steengevel
  for (const [y0, y1] of [[5.5, 6.7], [8.0, 9.2], [10.5, 11.7]]) {
    glass(L + 0.5, y0, R - 0.5, y1, WALL + 0.12, '3a4c4a');
    for (let i = 1; i < 20; i++) k.mat('schrijnwerk').block(L + 0.5 + ((W - 1) * i) / 20 - 0.025, y0, WALL + 0.1, L + 0.5 + ((W - 1) * i) / 20 + 0.025, y1, WALL + 0.14, '2c2c2c');
    k.mat('natuursteen').block(L + 0.5, y0 - 0.12, WALL + 0.1, R - 0.5, y0, WALL + 0.2, C.band);
  }
  k.mat('natuursteen').block(L - 0.05, TOP, 0, R + 0.05, TOP + 0.3, WALL + 0.4, C.band);
}

save('rodeweeshuisstraat-1', k, delen, { bron: 'docs/panden/rodeweeshuisstraat-1.md' });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
