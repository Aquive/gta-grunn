// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkhof, plak 3, docs/panden/akerkhof-3.md. Noordwand (kijkt naar het zuiden): 45, 43-1..7, 43, 41, 39.
// Hoek Brugstraat 2 / Akerkhof 40 en de westwand 36-40c (kijken naar het oosten).
// Bakken: node scripts/bake/akerkhof-3.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
if (process.env.DBG) { const n = k.node.bind(k); let last = 0; k.node = (name) => { const t = k.stats().tris; console.log('  +', t - last); last = t; return n(name); }; }
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const archHole = (xc, y0, w, yTop, rise = w * 0.5) => [[xc - w / 2, y0], [xc + w / 2, y0], ...k.roundTop(xc, yTop, w, { rise, n: 8 }).reverse()];
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const win = (x, y0, y1, w, o = {}) => k.pane(x, y0, y1, w, { z: WALL - 0.06, frame: 0.07, ...o });
const sill = (x, y, w, col) => k.mat('natuursteen').block(x - w / 2 - 0.06, y - 0.09, 0, x + w / 2 + 0.06, y, WALL + 0.07, col);

// ── Akerkhof 45 (BAG 0014100010942189, 8,4 m, 1913): bakstenen trapgevel met drie boogvensters per verdieping in witte
//    omlijsting, wit kroonlijstje, zwarte pui (The Outlet). Gezien: Mapillary 1461733034164997 (2021-04-20, 18° t.o.v. de normaal).
//    Geschat: dak/nokrichting, aantal en breedte van de vensters (± 0,2 m). ──
const g45 = gevel('0014100010942189', [-331.3, 296.5], [-323.2, 294.1]);
{
  k.node('ak45-voor');
  const W = g45.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5a2e24', white: 'e6e0d0', glass: '2a3236', black: '1c1c1e', roof: '8a4a32' };
  const EAVE = 8.6, GAB = 10.2;
  const outline = [[L, 0], [R, 0], [R, EAVE], [R * 0.4, EAVE], [R * 0.4, GAB], [L * 0.4, GAB], [L * 0.4, EAVE], [L, EAVE]];
  const xs = [W * 0.17, W * 0.5, W * 0.83];
  const holes = [rect(s(0.3), 0.3, s(W - 0.3), 3.55)];
  for (const x of xs) { holes.push(archHole(s(x), 4.4, 1.15, 6.9, 0.5)); holes.push(archHole(s(x), 7.5, 1.0, 9.1, 0.4)); }
  holes.pop(); holes.pop(); holes.pop(); // bovenrij: alleen een dakvenster in de top
  holes.push(rect(-0.4, 8.9, 0.4, 9.9));
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  k.mat('schrijnwerk').pane(0, 0.3, 3.55, W - 0.6, { z: WALL - 0.06, colour: C.black, glass: '1a1d20', cols: 3, rows: 1, transom: 2.6, top: { cols: 3, rows: 1 }, frame: 0.1, depth: 0.1 });
  k.mat('pleister').block(L, 3.6, 0, R, 4.0, WALL + 0.05, C.black);
  merkBord(k, 'THE OUTLET', { x: s(W * 0.5), y: 3.8, z: WALL + 0.05, w: 2.6, h: 0.34, tekst: 'THE OUTLET', bg: '111111', fg: 'f2f2f2', font: 'archivoBlack' }); // zwart bord, witte letters (foto)
  for (const x of xs) {
    win(s(x), 4.4, 7.4, 1.15, { colour: C.white, glass: C.glass, cols: 2, rows: 3, arched: 0.5, transom: 6.2, top: { cols: 2, rows: 1 } });
    k.mat('natuursteen').arch(s(x), 6.9, 1.15, 0.5, 0.12, 0, WALL + 0.04, C.white);
    sill(s(x), 4.4, 1.15, C.white);
  }
  win(0, 8.9, 9.9, 0.8, { colour: C.white, glass: C.glass, cols: 2, rows: 2 });
  k.mat('pleister').ledge(L - 0.1, R + 0.1, EAVE - 0.35, prof([[0.1, 0.08], [0.24, 0.18], [0.38, 0.3]]), C.white, { ends: true });
  k.mat('baksteen').block(L * 0.4 - 0.15, EAVE, 0, R * 0.4 + 0.15, EAVE + 0.1, WALL + 0.1, C.brick);
  roofBack(L + 0.1, R - 0.1, EAVE + 0.1, 11.5, 5, C.roof, { uit: 0.3 });
}

// ── Akerkhof 43-1..7 (BAG 0014100010956471, 7,0 m, 1951) en 43 (0014100010949377, 6,9 m, 1913): hoge lichtroze gepleisterde
//    betonskeletgevels (vijf lagen) met diepe donkere vensteromlijstingen; begane grond oranjebruine pui met zwarte
//    luifel (Van der Velde-boekhandel). Gezien schuin (Mapillary 1461733034164997, 204000851541412, 2929855313929184). ──
function toren(id, a, b, naam, o) {
  const g = gevel(id, a, b);
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: o.wall, frame: o.frame, glass: '1f2a2e', pui: 'a4552a', luifel: '23262a' };
  const EAVE = o.eave, GF = 3.8, FL = o.floors; // [[y0,y1],…] per verdieping
  const holes = [rect(s(0.35), 0.35, s(W - 0.35), 3.2)];
  for (const [y0, y1] of FL) for (const [c, w] of o.bays(W)) holes.push(rect(s(c - w / 2), y0, s(c + w / 2), y1));
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C.wall, { holes });
  k.mat('schrijnwerk').pane(0, 0.35, 3.2, W - 0.7, { z: WALL - 0.06, colour: C.pui, glass: '231a14', cols: 3, rows: 1, transom: 2.4, top: { cols: 3, rows: 1 }, frame: 0.1, depth: 0.1 });
  k.block(L, 0, 0, R, 0.35, WALL + 0.05, '3a2418');
  k.mat('ijzer').block(L - 0.05, 3.3, WALL, R + 0.05, 3.5, WALL + 1.3, C.luifel); // luifel
  for (const [y0, y1] of FL) for (const [c, w] of o.bays(W)) {
    // diepe donkere omlijsting en wit-gekaderd glas
    k.mat('schrijnwerk').block(s(c - w / 2) - 0.12, y1, 0, s(c + w / 2) + 0.12, y1 + 0.12, WALL + 0.1, C.frame);
    k.block(s(c - w / 2) - 0.12, y0 - 0.12, 0, s(c + w / 2) + 0.12, y0, WALL + 0.1, C.frame);
    k.block(s(c - w / 2) - 0.12, y0, 0, s(c - w / 2), y1, WALL + 0.1, C.frame);
    k.block(s(c + w / 2), y0, 0, s(c + w / 2) + 0.12, y1, WALL + 0.1, C.frame);
    win(s(c), y0, y1, w, { colour: o.kozijn, glass: C.glass, cols: 2, rows: 1, transom: y1 - 0.55, top: { cols: 2, rows: 1 } });
  }
  k.mat('pleister').block(L - 0.05, EAVE - 0.25, 0, R + 0.05, EAVE + 0.15, WALL + 0.12, o.wall);
  if (o.bord) merkBord(k, o.bord.naam, { x: s(o.bord.x), y: 3.75, z: WALL + 0.05, w: o.bord.w, h: 0.4, tekst: o.bord.naam, bg: o.bord.bg, fg: o.bord.fg, font: 'archivoBlack' });
  roofBack(L + 0.1, R - 0.1, EAVE + 0.15, EAVE + 1.2, 3, '3a3f45', { uit: 0.2 });
  return g;
}
const F5 = [[4.5, 6.6], [7.6, 9.7], [10.7, 12.8], [13.8, 15.9]];
const g43a = toren('0014100010956471', [-323.2, 294.1], [-316.5, 292.0], 'ak43a-voor', {
  wall: 'bfa598', frame: '3a3a3c', kozijn: '2e2e30', eave: 17.7, floors: F5,
  bays: () => [[1.4, 1.8], [3.5, 1.6], [5.5, 1.5]],
});
const g43 = toren('0014100010949377', [-316.5, 292.0], [-309.9, 289.9], 'ak43-voor', {
  wall: 'c9b8ae', frame: '55575a', kozijn: 'e6e2d6', eave: 17.7, floors: F5,
  bays: () => [[1.3, 1.3], [3.45, 1.3], [5.6, 1.3]],
  bord: { naam: 'Van der Velde', x: 4.2, w: 2.6, bg: 'c4281f', fg: 'f6f2e8' }, // rood bord boven de ingang (foto)
});

// ── Akerkhof 41 (BAG 0014100010909327, 4,9 m, 1650; OSM RAU opticien) en 39 (0014100010928117, 5,3 m; Wereldburgers):
//    lage, smalle rozerode bakstenen huizen. Gezien alleen grazend (Mapillary 2929855313929184, 204000851541412): wit/zwarte
//    kozijnen, donkere luifel boven Wereldburgers. Verdiepingen geschat. ──
function huis(id, a, b, naam, o) {
  const g = gevel(id, a, b);
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const holes = [rect(s(0.3), 0.3, s(W - 0.3), 3.1)];
  for (const [y0, y1] of o.floors) holes.push(rect(s(W * 0.2), y0, s(W * 0.8), y1));
  k.mat('baksteen').slab(rect(L, 0, R, o.eave), 0, WALL, o.brick, { holes });
  k.mat('schrijnwerk').pane(0, 0.3, 3.1, W - 0.6, { z: WALL - 0.06, colour: o.pui, glass: '1a1d20', cols: 2, rows: 1, transom: 2.3, top: { cols: 2, rows: 1 }, frame: 0.1, depth: 0.1 });
  k.mat('ijzer').block(L - 0.05, 3.2, WALL, R + 0.05, 3.4, WALL + 1.2, '23262a');
  for (const [y0, y1] of o.floors) {
    win(0, y0, y1, W * 0.6, { colour: o.kozijn, glass: '262d31', cols: 3, rows: 3, transom: y1 - 0.5, top: { cols: 3, rows: 1 } });
    sill(0, y0, W * 0.6, 'cfc6ad');
  }
  if (o.bord) merkBord(k, o.bord, { x: 0, y: 3.8, z: WALL + 0.05, w: W - 0.8, h: 0.4, tekst: o.bord, bg: '2a2420', fg: 'efe6d2', font: 'archivoBlack' });
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, o.eave - 0.3, prof([[0.08, 0.06], [0.2, 0.14], [0.3, 0.25]]), 'cfc6ad', { ends: true });
  roofBack(L + 0.1, R - 0.1, o.eave + 0.1, o.eave + 2.2, 5, '3a3f45', { uit: 0.2 });
  return g;
}
const g41 = huis('0014100010909327', [-309.9, 289.9], [-305.3, 288.3], 'ak41-voor', { brick: '8a4a3a', kozijn: 'e9e5d8', pui: '2a2a2c', floors: [[4.2, 6.4], [7.2, 9.4], [10.0, 11.6]], eave: 12.0 });
const g39 = huis('0014100010928117', [-305.3, 288.5], [-300.2, 286.9], 'ak39-voor', { brick: '8e4e3e', kozijn: '2a2a2c', pui: '2a2a2c', floors: [[4.1, 6.3], [6.9, 7.6]], eave: 8.0, bord: 'WERELDBURGERS' });

// ── Hoek Brugstraat 2 / Akerkhof 40 (BAG 0014100010927732, 7,5 m aan het Akerkhof en 7,0 m aan de Brugstraat, 1905): donkerbruine
//    baksteen, witte schuiframen, begane grond doppio met witte kozijnen en grijs stalen stootbord. Gezien frontaal-schuin
//    (Mapillary 502096041130783, 494728054933339, 325227392651694: 11–17° t.o.v. de normaal). Brugstraatgevel geschat. ──
function hoek(a, b, naam, o) {
  const g = gevel('0014100010927732', a, b);
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5c3328', white: 'ece6d6', glass: '262d31', steel: '6c7075' };
  const EAVE = 13.4, F = [[4.7, 6.9], [7.9, 10.1], [11.0, 13.0]];
  const holes = [rect(s(o.shop[0]), 0.95, s(o.shop[1]), 3.6)];
  for (const [y0, y1] of F) for (const c of o.win) holes.push(rect(s(c - 0.8), y0, s(c + 0.8), y1));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.block(L, 0, 0, R, 0.95, WALL + 0.04, C.steel); // grijs stalen stootbord
  k.mat('schrijnwerk').pane((s(o.shop[0]) + s(o.shop[1])) / 2, 0.95, 3.6, o.shop[1] - o.shop[0], { z: WALL - 0.06, colour: C.white, glass: '1a1d20', cols: o.shopCols, rows: 1, transom: 2.8, top: { cols: o.shopCols, rows: 1 }, frame: 0.08, depth: 0.08 });
  k.mat('pleister').block(L, 3.7, 0, R, 3.95, WALL + 0.08, C.white); // gevelband
  for (const [y0, y1] of F) for (const c of o.win) {
    win(s(c), y0, y1, 1.6, { colour: C.white, glass: C.glass, cols: 2, rows: 2, transom: y1 - 0.65, top: { cols: 2, rows: 1 } });
    sill(s(c), y0, 1.6, C.white);
  }
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, EAVE - 0.3, prof([[0.08, 0.06], [0.2, 0.14], [0.3, 0.25]]), 'cfc6ad', { ends: true });
  roofBack(L + 0.1, R - 0.1, EAVE + 0.1, 15.2, 6, '3a3f45', { uit: 0.2 });
  if (o.bord) merkBord(k, 'doppio', { x: s(o.bord), y: 3.35, z: WALL + 0.05, w: 1.5, h: 0.28, tekst: 'doppio', bg: '1a1a1a', fg: 'f2f2f2', font: 'archivo' });
  return g;
}
const gH = hoek([-339.8, 331.4], [-340.8, 324.0], 'ak40-oost', { shop: [0.3, 7.2], shopCols: 4, win: [2.0, 5.4], bord: 5.6 });
const gB = hoek([-342.3, 322.9], [-349.3, 323.3], 'ak40-noord', { shop: [0.4, 6.6], shopCols: 3, win: [1.9, 5.0] });

// ── Akerkhof 36-40c westwand (BAG 0014100010927733, 26,9 m): noordelijk (rechts) het bankgebouw: grijze natuurstenen
//    begane grond met portaal en bolle lampen, bruine baksteen met stenen venstergewanden erboven; zuidelijk (links) lager,
//    bruine baksteen met witte schuiframen. Gezien: Mapillary 1196699874088934, 523403495340945, 325227392651694; Commons
//    "Groningen Akerkhof 34.JPG" (CWKramer, CC BY-SA 3.0, 2010-10-14, bank rechts). Zuidelijk deel geschat. ──
const gW = gevel('0014100010927733', [-336.0, 358.0], [-339.8, 331.4]);
{
  k.node('ak36-voor');
  const W = gW.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5c3328', stone: '8e8a80', stoneL: 'a39d90', white: 'ece6d6', glass: '262d31', door: '2a1c14' };
  const BK = 13; // bank: 12,6 m breed, rechts
  const bx0 = W - BK;
  const E1 = 11.2, E2 = 9.6;
  const PT = [10.4, 12.0], BW = [[0.5, 2.3], [2.9, 4.7], [5.3, 7.1], [7.7, 9.5]]; // portaal naast de hoek (foto: ± 2 m wand tot doppio)
  const holes = [];
  // bank: portaal + etalage links ervan; drie verdiepingen vensters
  holes.push(rect(s(bx0 + PT[0]), 0.3, s(bx0 + PT[1]), 3.6)); // portaaldeur
  for (const [a, b] of BW) holes.push(rect(s(bx0 + a), 0.9, s(bx0 + b), 3.2));
  const upW = [1.4, 3.8, 6.2, 8.6, 11.2];
  for (const [y0, y1] of [[4.6, 7.0], [8.0, 10.4]]) for (const c of upW) holes.push(rect(s(bx0 + c - 0.7), y0, s(bx0 + c + 0.7), y1));
  // zuidelijk deel: begane grond etalages en twee verdiepingen
  const sw = [1.8, 4.6, 7.4, 10.2];
  for (const c of sw) { holes.push(rect(s(c - 1.0), 0.8, s(c + 1.0), 3.3)); for (const [y0, y1] of [[4.3, 6.4], [7.4, 9.0]]) holes.push(rect(s(c - 0.7), y0, s(c + 0.7), y1)); }
  const outline = [[L, 0], [R, 0], [R, E1], [s(bx0), E1], [s(bx0), E2], [L, E2]];
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  const stoneHoles = [rect(s(bx0 + PT[0]), 0.3, s(bx0 + PT[1]), 3.6), ...BW.map(([a, b]) => rect(s(bx0 + a), 0.9, s(bx0 + b), 3.2))];
  k.mat('natuursteen').slab(rect(s(bx0), 0, R, 3.9), 0, WALL + 0.06, C.stone, { holes: stoneHoles }); // stenen begane grond van de bank
  k.block(s(bx0), 3.9, 0, R, 4.05, WALL + 0.1, C.stoneL);
  k.mat('schrijnwerk').pane(s(bx0 + (PT[0] + PT[1]) / 2), 0.3, 3.6, PT[1] - PT[0], { z: WALL - 0.06, colour: C.door, glass: '15171a', panel: 2.6, panelColour: C.door, frame: 0.1 });
  for (const [a, b] of BW) win(s(bx0 + (a + b) / 2), 0.9, 3.2, b - a, { colour: C.white, glass: C.glass, cols: 2, rows: 1, transom: 2.4, top: { cols: 2, rows: 1 } });
  for (const [y0, y1] of [[4.6, 7.0], [8.0, 10.4]]) for (const c of upW) {
    const x = s(bx0 + c);
    win(x, y0, y1, 1.4, { colour: C.white, glass: C.glass, cols: 2, rows: 1, transom: y1 - 0.7, top: { cols: 2, rows: 1 } });
    k.mat('natuursteen').block(x - 0.85, y0 - 0.12, 0, x + 0.85, y0, WALL + 0.1, C.stoneL);
    k.block(x - 0.85, y1, 0, x + 0.85, y1 + 0.15, WALL + 0.1, C.stoneL);
    k.block(x - 0.85, y0, 0, x - 0.7, y1, WALL + 0.08, C.stoneL);
    k.block(x + 0.7, y0, 0, x + 0.85, y1, WALL + 0.08, C.stoneL);
  }
  for (const c of sw) {
    win(s(c), 0.8, 3.3, 2.0, { colour: C.white, glass: C.glass, cols: 2, rows: 1, transom: 2.5, top: { cols: 2, rows: 1 } });
    for (const [y0, y1] of [[4.3, 6.4], [7.4, 9.0]]) { win(s(c), y0, y1, 1.4, { colour: C.white, glass: C.glass, cols: 2, rows: 1 }); sill(s(c), y0, 1.4, C.white); }
  }
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, E2 - 0.3, prof([[0.08, 0.06], [0.2, 0.14], [0.3, 0.25]]), 'cfc6ad', { ends: true });
  k.ledge(s(bx0) - 0.05, R + 0.05, E1 - 0.35, prof([[0.1, 0.08], [0.26, 0.18], [0.4, 0.32]]), 'cfc6ad', { ends: true });
  roofBack(L + 0.1, R - 0.1, E2 + 0.1, E2 + 2.2, 6, '3a3f45', { uit: 0.2 });
  // bolle lampen bij het portaal
  k.mat('neon');
  for (const dx of [-1.3, 1.3]) k.turned(s(bx0 + (PT[0] + PT[1]) / 2) + dx, 3.2, WALL + 0.4, [[0, 0.0], [0.2, 0.2], [0.38, 0.2], [0.55, 0.0]], 'f2eed8', { n: 8 });
}

save('akerkhof-3', k, [
  { knoop: 'ak45-voor', bag: '0014100010942189', gevel: g45 },
  { knoop: 'ak43a-voor', bag: '0014100010956471', gevel: g43a },
  { knoop: 'ak43-voor', bag: '0014100010949377', gevel: g43 },
  { knoop: 'ak41-voor', bag: '0014100010909327', gevel: g41 },
  { knoop: 'ak39-voor', bag: '0014100010928117', gevel: g39 },
  { knoop: 'ak40-oost', bag: '0014100010927732', gevel: gH },
  { knoop: 'ak40-noord', bag: '0014100010927732', gevel: gB },
  { knoop: 'ak36-voor', bag: '0014100010927733', gevel: gW },
], { bron: 'docs/panden/akerkhof-3.md', append: true });
