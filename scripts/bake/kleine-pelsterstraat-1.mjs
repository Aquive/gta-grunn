// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Kleine Pelsterstraat, plak 1 (docs/panden/kleine-pelsterstraat-1.md): de noordwand (nr. 7 Café de Kleine Pelster, nr. 5 Cleopatra A.S.G.,
// nr. 1a, Herestraat 69/71 met Costes) en de zuidwand (nr. 6 Karakter, nr. 4 Hotel Friesland, nr. 2, Herestraat 73).
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. Bakken: node scripts/bake/kleine-pelsterstraat-1.mjs
import { createKit, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, schijfUithang } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const F = 0.14; // muurdikte: voorvlak van de gevel
{ const b0 = k.block; k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }

/** gevel() met vaste uitsteek 12 cm (de automatische uitsteek rekent mis op niet-convexe footprints, zie poststraat-1). */
function gv(id, a, b) {
  const g = gevel(id, a, b), off = 0.12;
  const base = [g.anker[0] - g.normaal[0] * g.uit, g.anker[1] - g.normaal[1] * g.uit];
  return { ...g, anker: [base[0] + g.normaal[0] * off, base[1] + g.normaal[1] * off], uit: off };
}
const quad = (m, x0, y0, x1, y1, z, c) => k.mat(m).add([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[0, 1, 2, 3]], c);
const C = {
  redBrick: '5e2a22', redDark: '4e2019', yellowBrick: '8a7a3a', greyBrick: '474d57', greyBrickD: '3a3e46', stone: '7d7a70', stoneL: '98948a',
  sand: '7a6c52', cream: 'b8b19c', white: 'cfcab8', plinth: '3a3c42', black: '16161a', wood: '3a2418', maroon: '4a141c', glass: '1f2a30',
  glassWarm: '6a5a46', yellow: '8f9626', red: 'a2181f', roof: '3a3d44', roofRed: '6a2e22', gold: '8a6a20',
};
/** Zuinig venster: omlijsting (blok), glasvlak, roeden (cols × rows ruiten), optioneel dorpel en latei in steen. */
function win(x, y0, y1, w, { sur = C.white, surr = 0.07, glass = C.glass, bc = C.white, cols = 1, rows = 2, mat = 'pleister', sill = null, lintel = null, z = F } = {}) {
  k.mat(mat).block(x - w / 2 - surr, y0 - surr, z, x + w / 2 + surr, y1 + surr, z + 0.05, sur);
  quad('glas', x - w / 2, y0, x + w / 2, y1, z + 0.055, glass);
  for (let i = 1; i < cols; i++) { const xx = x - w / 2 + (w * i) / cols; quad('schrijnwerk', xx - 0.02, y0, xx + 0.02, y1, z + 0.06, bc); }
  for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; quad('schrijnwerk', x - w / 2, yy - 0.02, x + w / 2, yy + 0.02, z + 0.06, bc); }
  if (sill) k.mat('natuursteen').block(x - w / 2 - surr - 0.08, y0 - surr - 0.09, z, x + w / 2 + surr + 0.08, y0 - surr, z + 0.14, sill);
  if (lintel) k.mat('natuursteen').block(x - w / 2 - surr - 0.1, y1 + surr, z, x + w / 2 + surr + 0.1, y1 + surr + 0.22, z + 0.1, lintel);
}
/** Boogvenster (rondboog): omlijsting als plaat, glas, één stijl en één regel. */
function awin(x, y0, y1, w, { sur = C.white, surr = 0.08, glass = C.glass, bc = C.white, rise = w / 2, z = F } = {}) {
  const contour = (ww, base) => [[x - ww / 2, base], [x + ww / 2, base], ...k.roundTop(x, y1 - rise, ww, { rise: rise + (ww - w) / 2, n: 8 }).reverse()];
  k.mat('pleister').slab(contour(w + 2 * surr, y0 - surr), z, z + 0.05, sur, { sides: false });
  k.mat('glas').slab(contour(w, y0), z + 0.055, z + 0.056, glass, { sides: false });
  quad('schrijnwerk', x - 0.02, y0, x + 0.02, y1 - rise * 0.4, z + 0.06, bc);
  quad('schrijnwerk', x - w / 2, y0 + (y1 - rise - y0) * 0.55 - 0.02, x + w / 2, y0 + (y1 - rise - y0) * 0.55 + 0.02, z + 0.06, bc);
}
/** Etalage: kozijn (donker), glasvlak vanaf y0 tot y1, optionele penant-stijlen. */
function shop(x0, x1, y0, y1, { frame = C.black, glass = C.glass, f = 0.1, posts = [], z = F, trim = null } = {}) {
  k.mat('schrijnwerk');
  k.block(x0 - f, y0, z, x0, y1 + f, z + 0.12, frame);
  k.block(x1, y0, z, x1 + f, y1 + f, z + 0.12, frame);
  k.block(x0, y1, z, x1, y1 + f, z + 0.12, frame);
  k.block(x0, y0 - 0.04, z, x1, y0 + 0.08, z + 0.12, frame);
  for (const p of posts) k.block(p - 0.04, y0, z, p + 0.04, y1, z + 0.1, frame);
  quad('glas', x0, y0 + 0.08, x1, y1, z + 0.05, glass);
  if (trim) k.block(x0, y1 - 0.06, z + 0.1, x1, y1, z + 0.14, trim);
}
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.35 } = {}) {
  const f = F + uit;
  k.mat('dak').add([[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
const cornice = (L, R, y, col, h = 0.3, out = 0.25, mat = 'pleister') =>
  k.mat(mat).ledge(L - 0.06, R + 0.06, y, [[F, 0], [F + out * 0.6, 0], [F + out, h * 0.5], [F + out, h], [F, h]], col, { ends: true });
const bandOf = (L, R, y, h, col, d = 0.05, mat = 'natuursteen') => k.mat(mat).block(L - 0.02, y, F, R + 0.02, y + h, F + d, col);
const wall = (L, R, y0, y1, col, mat = 'baksteen') => k.mat(mat).block(L, y0, 0, R, y1, F, col);
/** Cirkel (deurruit, bord) als plat veelvlak. */
function disc(x, y, z, r, col, m = 'glas', n = 14) {
  const pts = [[x, y, z], ...Array.from({ length: n }, (_, i) => [x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n), z])];
  k.mat(m).add(pts, Array.from({ length: n }, (_, i) => [0, 1 + i, 1 + ((i + 1) % n)]), col);
}
const neonNu = () => k.stats().perMaterial.neon ?? 0;
/** Teller voor de letters per opschrift (SIGNS=1 node …). */
const tel = (naam, fn) => { const a = neonNu(); fn(); if (process.env.SIGNS) console.log('letters', naam, neonNu() - a); };

const delen = [];
const knoop = (naam, bag, a, b, fn) => { const g = gv(bag, a, b); k.node(naam); const W = g.breedte; fn(W, -W / 2, W / 2, (v) => -W / 2 + v); delen.push({ knoop: naam, bag, gevel: g }); return g; };

// ═════════════ Noordwand (gezien vanaf de straat: links = west) ═════════════

// ── Kleine Pelsterstraat 7: Café de Kleine Pelster (BAG 0014100010934658), rode baksteen, gele banden, trapgevel ──
knoop('kp7', '0014100010934658', [60.4, 408.9], [66.4, 406.1], (W, L, R, s) => {
  const EAVE = 6.1;
  wall(L, R, 0.6, EAVE, C.redBrick);
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.7, F + 0.04, C.stone);
  bandOf(L, R, 3.45, 0.14, C.yellowBrick, 0.04, 'baksteen');
  bandOf(L, R, 5.65, 0.12, C.yellowBrick, 0.04, 'baksteen');
  // begane grond: links raam met kanten gordijn (Amstel), rechts etalagedeur met bord
  win(s(1.35), 0.95, 2.75, 1.7, { sur: C.white, glass: C.glassWarm, bc: C.white, cols: 2, rows: 3 });
  shop(s(3.35), s(5.45), 0.12, 2.75, { frame: C.white, glass: '2a2018', f: 0.09, posts: [s(4.4)] });
  k.mat('schrijnwerk').block(s(3.5), 0.12, F + 0.02, s(4.3), 2.62, F + 0.09, C.maroon); // rode deur
  tel('Café de Kleine Pelster', () => merkBord(k, 'Café de Kleine Pelster', { x: s(4.3), y: 2.95, z: F + 0.02, w: 2.5, h: 0.6, tekst: 'Café de Kleine Pelster', bord: true, bg: 'a8a07c', fg: '8a3a14', font: 'archivo', depth: 0.02, frac: 0.5, bordDiepte: 0.06 }));
  tel('Heineken', () => schijfUithang(k, { x: s(2.2), y: 3.7, z: F + 0.04, r: 0.38, uit: 0.15, bg: 'b5121b', rand: 'e8e8e0', tekst: 'Heineken', sterKleur: 'f2f2ee', fg: 'f2f2ee' }));
  // verdieping: boogvenster rechts, rechthoekig links
  awin(s(4.4), 3.95, 5.95, 1.5, { sur: C.white, glass: C.glass, rise: 0.75 });
  win(s(1.4), 3.95, 5.6, 1.1, { sur: C.white, cols: 2, rows: 3 });
  // trapgevel met bakstenen top
  k.mat('baksteen').slab(gableOutline('trap', { x0: L, x1: R, y0: EAVE, top: 8.4, neck: 1.5, steps: 3 }), 0, F, C.redBrick);
  win(s(W / 2), 6.5, 7.6, 0.8, { sur: C.white, cols: 1, rows: 2 });
  saddle(L - 0.05, R + 0.05, EAVE + 0.05, 8.3, 2.4, 5.5, C.roofRed, { uit: 0.12 });
});

// ── Kleine Pelsterstraat 5: Cleopatra A.S.G. (BAG 0014100010955998), gele pleisterwand met boogopeningen ──
knoop('kp5', '0014100010955998', [66.4, 406.1], [74.1, 402.7], (W, L, R, s) => {
  const EAVE = 7.0, GF = 3.75;
  wall(L, R, 0, GF, C.greyBrickD);
  wall(L, R, GF, EAVE, C.yellow, 'pleister');
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, F + 0.05, C.plinth);
  const ow = 1.45, pier = 0.55, edge = 0.4;
  for (let i = 0; i < 4; i++) {
    const x0 = s(edge + i * (ow + pier)), cx = x0 + ow / 2;
    // gele omlijsting (plaat) met boog, daarin glas en bordeauxrode dubbele deur
    const out = [[x0 - 0.16, 0], [x0 + ow + 0.16, 0], ...k.roundTop(cx, GF - 0.9, ow + 0.32, { rise: 0.85, n: 8 }).reverse()];
    k.mat('pleister').slab(out, F, F + 0.04, C.yellow, { sides: false });
    k.mat('schrijnwerk').block(x0, 0.02, F + 0.03, x0 + ow, 2.5, F + 0.09, C.maroon);
    quad('glas', x0 + 0.12, 0.9, x0 + ow - 0.12, 2.2, F + 0.095, i < 2 ? 'a8a038' : '4a2a2a');
    const arc = [[x0, 2.5], [x0 + ow, 2.5], ...k.roundTop(cx, 2.5, ow, { rise: 0.7, n: 8 }).reverse()];
    k.mat('glas').slab(arc, F + 0.035, F + 0.036, C.glass, { sides: false });
  }
  // verdieping: drie boogvensters met bordeauxrode kozijnen
  for (const c of [1.6, 4.1, 6.7]) awin(s(c), 4.55, 6.45, 1.0, { sur: C.maroon, surr: 0.07, glass: C.glass, bc: C.maroon, rise: 0.5 });
  cornice(L, R, EAVE - 0.05, C.yellow, 0.25, 0.22);
  tel('Cleopatra', () => merkUithang(k, 'Cleopatra', { x: s(4.2), y: 4.0, z: F + 0.02, w: 0.8, h: 0.55, d: 0.05, uit: 0.04, tekst: 'Cleopatra\nA.S.G.', fg: '2a2a2a', bg: 'd9b21c', font: 'archivo', frac: 0.4 }));
  saddle(L - 0.05, R + 0.05, EAVE + 0.1, 7.85, 2.4, 5.5, C.roofRed, { uit: 0.2 });
});

// ── Kleine Pelsterstraat 1a (BAG 0014100010920590): blauwgrijze baksteen met grote vensters en een luifel ──
knoop('kp1a', '0014100010920590', [74.1, 402.7], [87.6, 395.9], (W, L, R, s) => {
  const EAVE = 10.2;
  wall(L, R, 0, EAVE, C.greyBrick);
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, F + 0.04, C.stone);
  const cs = [1.7, 4.6, 7.5, 10.4, 13.3];
  for (const c of cs) {
    win(s(c), 0.95, 2.5, 1.5, { sur: C.stoneL, surr: 0.06, glass: C.glass, bc: 'a8a48a', cols: 2, rows: 1, mat: 'natuursteen', sill: C.stoneL });
    for (const [a, b] of [[3.95, 6.15], [6.95, 9.15]]) win(s(c), a, b, 1.5, { sur: C.stoneL, surr: 0.06, glass: C.glass, bc: 'b8b49a', cols: 2, rows: 3, mat: 'natuursteen', sill: C.stoneL, lintel: C.stoneL });
  }
  // luifel boven de ingang aan de westkant
  k.mat('schrijnwerk').block(s(0.1), 3.3, F, s(3.6), 3.6, 1.2, 'a89c78');
  cornice(L, R, EAVE - 0.05, C.stoneL, 0.3, 0.22, 'natuursteen');
  saddle(L - 0.05, R + 0.05, EAVE + 0.2, 11.2, 2.6, 6, C.roof, { uit: 0.25 });
});

// ── Herestraat 69/71 (BAG 0014100010958781): hoekpand met Costes, houten etalagebogen en gepleisterde lijstgevel ──
knoop('h69', '0014100010958781', [87.6, 395.9], [107.2, 386.0], (W, L, R, s) => {
  const EAVE = 10.9, GF = 4.7;
  wall(L, R, 0, EAVE, C.cream, 'pleister');
  // begane grond: natuurstenen penanten met donkere houten etalagebogen en glas
  const px = [0.35, 3.6, 6.9, 10.2, 13.5, 16.8, 20.1];
  k.mat('natuursteen');
  for (const p of px) k.block(s(p) - 0.32, 0, 0, s(p) + 0.32, GF, F + 0.12, C.stone);
  for (let i = 0; i < px.length - 1; i++) {
    const x0 = s(px[i]) + 0.32, x1 = s(px[i + 1]) - 0.32;
    quad('glas', x0, 0.3, x1, 3.5, F + 0.04, C.glass);
    k.mat('schrijnwerk');
    k.block(x0, 3.5, F, x1, GF - 0.1, F + 0.16, C.wood); // houten kop met kleine ruiten
    for (let j = 1; j < 5; j++) quad('glas', x0 + ((x1 - x0) * (j - 0.9)) / 5, 3.65, x0 + ((x1 - x0) * (j - 0.1)) / 5, GF - 0.3, F + 0.17, '2a3a40');
    k.block(x0, 0.0, F, x1, 0.32, F + 0.12, C.wood);
  }
  bandOf(L, R, GF - 0.1, 0.3, C.stone, 0.18);
  // eerste verdieping: houten vensters met gebrand glas
  for (const c of [2.0, 5.3, 8.6, 11.9, 15.2, 18.5]) win(s(c), 5.35, 7.35, 2.2, { sur: C.wood, surr: 0.12, glass: '1c2a2e', bc: C.wood, cols: 5, rows: 2, mat: 'schrijnwerk' });
  // tweede verdieping: witte schuiframen
  for (let i = 0; i < 10; i++) win(s(1.4 + i * 2.1), 8.45, 10.2, 0.95, { sur: C.white, surr: 0.06, glass: C.glass, bc: C.white, cols: 2, rows: 3 });
  cornice(L, R, EAVE - 0.05, C.white, 0.4, 0.4);
  tel('Costes', () => merkUithang(k, 'Costes', { x: s(2.2), y: 3.1, z: F + 0.1, w: 0.85, h: 0.95, d: 0.05, uit: 0.05, tekst: 'C\nCOSTES', fg: 'f2f2f0', bg: '141416', font: 'archivo', frac: 0.5 }));
  saddle(L - 0.05, R + 0.05, EAVE + 0.35, 12.2, 3.2, 7, C.roof, { uit: 0.4 });
});

// ═════════════ Zuidwand (gezien vanaf de straat: links = oost) ═════════════

// ── Herestraat 73 (BAG 0014100010906609): wederopbouw 1948, rood-gele baksteen met grijze betonomlijstingen en brede etalage ──
knoop('h73', '0014100010906609', [105.5, 396.3], [91.7, 403.2], (W, L, R, s) => {
  const EAVE = 15.9;
  wall(L, R, 0, EAVE, '6c4a36');
  // penanten in beton aan beide kanten, met reliëfpaneel links
  k.mat('natuursteen').block(s(0.1), 0, 0, s(1.4), EAVE, F + 0.1, C.stoneL);
  k.block(s(W - 1.3), 0, 0, s(W - 0.1), EAVE, F + 0.1, C.stoneL);
  k.mat('pleister').block(s(0.25), 6.0, F + 0.1, s(1.25), 9.0, F + 0.14, '7f98a8'); // blauw-wit reliëf (Delfts blauw)
  // begane grond: zwarte etalage met gouden bies
  shop(s(1.9), s(W - 1.9), 0.25, 3.7, { frame: C.black, glass: '3a3228', f: 0.14, posts: [s(5.5), s(9.2)], trim: C.gold });
  k.mat('schrijnwerk').block(s(1.55), 0, F, s(W - 1.55), 0.25, F + 0.1, C.black);
  k.block(s(1.45), 3.85, F, s(W - 1.45), 4.55, F + 0.16, C.black); // fascia
  k.mat('natuursteen').block(s(0.1), 4.55, F, s(W - 0.1), 4.85, 0.7, C.stone); // betonluifel
  // verdiepingen: vier rijen vensters met brede betonomlijsting
  for (const y0 of [5.4, 8.35, 11.3, 14.25]) for (const c of [3.2, 6.1, 9.0, 11.9]) win(s(c), y0, y0 + 1.75, 1.15, { sur: C.stoneL, surr: 0.12, glass: C.glass, bc: 'cfcab8', cols: 2, rows: 2, mat: 'natuursteen' });
  cornice(L, R, EAVE - 0.05, C.stoneL, 0.35, 0.3, 'natuursteen');
  saddle(L - 0.05, R + 0.05, EAVE + 0.3, 16.85, 2.6, 6, C.roof, { uit: 0.3 });
});

// ── Kleine Pelsterstraat 2 (BAG 0014100010916231): rode baksteen met zandstenen portaal en rode art-decodeur ──
knoop('kp2', '0014100010916231', [91.7, 403.2], [79.0, 409.5], (W, L, R, s) => {
  const EAVE = 12.8;
  wall(L, R, 0, EAVE, C.redBrick);
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.6, F + 0.05, C.sand);
  bandOf(L, R, 3.35, 0.2, C.sand, 0.07);
  shop(s(0.4), s(2.2), 0.3, 3.0, { frame: C.black, glass: C.glass, f: 0.1 });
  // portaal met rode deur en twee ronde ruiten
  k.mat('natuursteen').block(s(4.0), 0, F, s(6.9), 3.1, F + 0.12, C.sand);
  k.mat('schrijnwerk').block(s(4.6), 0.05, F + 0.1, s(6.3), 2.85, F + 0.2, C.white);
  k.block(s(4.75), 0.12, F + 0.2, s(6.15), 2.75, F + 0.25, C.red);
  disc(s(5.45), 2.1, F + 0.26, 0.34, 'e8e4d8', 'schrijnwerk');
  disc(s(5.45), 1.2, F + 0.26, 0.4, 'e8e4d8', 'schrijnwerk');
  k.mat('natuursteen').block(s(3.8), 3.1, F, s(7.1), 3.45, 0.7, C.sand); // stenen kap
  // houten dubbele deur met stenen omlijsting rechts
  k.mat('natuursteen').block(s(W - 2.5), 0, F, s(W - 0.1), 3.3, F + 0.1, C.sand);
  k.mat('schrijnwerk').block(s(W - 2.2), 0.05, F + 0.1, s(W - 0.4), 3.0, F + 0.17, '4a1e10');
  win(s(8.9), 1.2, 2.5, 0.9, { sur: C.stone, glass: C.glass, bc: C.stone, cols: 1, rows: 2, mat: 'natuursteen' });
  // verdiepingen: kleine donkere vensters met stenen dorpel
  for (const y0 of [4.4, 7.4, 10.4]) for (const c of [1.3, 4.0, 6.6, 9.3, 12.0]) win(s(c), y0, y0 + 1.5, 0.85, { sur: C.sand, surr: 0.06, glass: C.glass, bc: 'a89c78', cols: 1, rows: 2, mat: 'natuursteen', sill: C.sand });
  cornice(L, R, EAVE - 0.05, C.sand, 0.3, 0.22, 'natuursteen');
  saddle(L - 0.05, R + 0.05, EAVE + 0.2, 13.5, 2.2, 6, C.roof, { uit: 0.25 });
});

// ── Kleine Pelsterstraat 4a-4c: Hotel Friesland (BAG 0014100010934659): crème onderbouw met zwarte deuren, rode baksteen erboven ──
knoop('kp4', '0014100010934659', [79.0, 409.4], [67.4, 415.6], (W, L, R, s) => {
  const EAVE = 14.9, GF = 3.4;
  wall(L, R, 0, GF, C.cream, 'pleister');
  wall(L, R, GF, EAVE, C.redBrick);
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.65, F + 0.06, C.plinth);
  // deuren: twee kleine, de ingang met nummer 4, twee grote zwarte deuren
  const doors = [[0.55, 1.35, 2.7], [2.1, 2.9, 2.7], [4.0, 5.3, 3.0], [6.1, 8.3, 3.1], [9.6, 12.0, 3.15]];
  for (const [a, b, h] of doors) {
    k.mat('natuursteen').block(s(a) - 0.12, 0, F, s(b) + 0.12, 0.2, F + 0.3, C.plinth); // stoeprand/trede
    k.mat('schrijnwerk').block(s(a), 0.2, F + 0.02, s(b), h, F + 0.1, C.black);
    if (b - a > 1.5) quad('schrijnwerk', s(a) + 0.15, 0.4, s(b) - 0.15, h - 0.3, F + 0.11, '24262c');
  }
  bandOf(L, R, GF - 0.05, 0.38, C.white, 0.45, 'pleister'); // doorlopende witte kap boven de onderbouw
  // verdiepingen: witte kozijnen met roeden, gele banden bij de vloeren
  for (const y of [6.4, 9.35, 12.3]) bandOf(L, R, y, 0.12, C.yellowBrick, 0.04, 'baksteen');
  for (const y0 of [4.3, 7.25, 10.2, 13.1]) for (const c of [1.4, 4.2, 6.8, 9.4, 11.8]) win(s(c), y0, y0 + 1.75, 1.05, { sur: C.white, surr: 0.07, glass: C.glass, bc: C.white, cols: 2, rows: 3 });
  tel('Hotel Friesland', () => merkUithang(k, 'Hotel Friesland', { x: s(0.7), y: 5.6, z: F + 0.02, w: 0.9, h: 1.0, d: 0.05, uit: 0.05, tekst: 'HOTEL\nFRIESLAND', fg: '1f4a3a', bg: 'e4e2d6', font: 'archivo', frac: 0.34 }));
  cornice(L, R, EAVE - 0.05, C.white, 0.35, 0.3);
  saddle(L - 0.05, R + 0.05, EAVE + 0.3, 15.4, 2.4, 6, C.roof, { uit: 0.3 });
});

// ── Kleine Pelsterstraat 6 / 6a: Karakter (BAG 0014100010909274), gemeentelijk monument 1897, rode baksteen met gele banden ──
knoop('kp6', '0014100010909274', [67.3, 415.7], [62.5, 418.1], (W, L, R, s) => {
  const EAVE = 12.3, GF = 3.65;
  wall(L, R, 0, EAVE, C.redBrick);
  // winkelpui: zwart, donker glas, ingang met nummer 6 links, bord KARAKTER
  k.mat('schrijnwerk').block(L, 0, 0, R, GF, F + 0.1, C.black);
  quad('schrijnwerk', s(1.55), 0.35, s(W - 0.2), 2.95, F + 0.12, '0c1410'); // donker, bijna ondoorzichtig (foto)
  k.mat('schrijnwerk').block(s(0.3), 0.1, F + 0.1, s(1.3), 2.8, F + 0.15, '1d2a22');
  tel('Karakter', () => merkBord(k, 'Karakter', { x: s(3.5), y: 3.05, z: F + 0.1, w: 1.8, h: 0.5, tekst: 'KARAKTER', bord: false, fg: 'e8e0c0', font: 'archivo', depth: 0.02, frac: 0.5 }));
  // eerste verdieping: drie boognissen met gele omlijsting, daarboven gele banden
  bandOf(L, R, GF, 0.14, C.yellowBrick, 0.06, 'baksteen');
  for (const c of [0.95, 2.7, 4.45]) {
    const w = 1.2, contour = [[s(c) - w / 2, 4.1], [s(c) + w / 2, 4.1], ...k.roundTop(s(c), 4.5, w, { rise: 0.6, n: 8 }).reverse()];
    k.mat('natuursteen').slab(contour, F, F + 0.05, C.sand, { sides: false });
  }
  bandOf(L, R, 5.25, 0.14, C.yellowBrick, 0.05, 'baksteen');
  for (const [y0, y1] of [[5.8, 8.0], [8.9, 11.0]]) for (const c of [1.35, 4.05]) win(s(c), y0, y1, 1.0, { sur: C.white, surr: 0.07, glass: C.glass, bc: C.white, cols: 2, rows: 3 });
  bandOf(L, R, 8.45, 0.12, C.yellowBrick, 0.05, 'baksteen');
  cornice(L, R, EAVE - 0.05, C.sand, 0.35, 0.3, 'natuursteen');
  saddle(L - 0.05, R + 0.05, EAVE + 0.3, 13.0, 2.4, 5.5, C.roof, { uit: 0.3 });
});

save('kleine-pelsterstraat-1', k, delen, { bron: 'docs/panden/kleine-pelsterstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
