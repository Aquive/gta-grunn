// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westerbinnensingel, plak 1 (docs/panden/westerbinnensingel-1.md): Westelijke Bewaarschool (nr. 48; oost-, zuid- en noordgevel),
// Westerbinnensingel 83-99 (westgevel, twee vlakken), 23, 21, 19, 11 (westgevels), Astraat 13 (Barista Cafe; zuid- en oostgevel)
// en de hoek Westerbinnensingel 1 / Astraat 9-11 (Napoli; west- en zuidgevel).
// Bakken: node scripts/bake/westerbinnensingel-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, gableOutline, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadBakeFont } from './ttf.mjs';
import { loadMerkFonts, letters, ovaal } from './merk.mjs';

const k = createKit();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => { // zuinig raam: kozijn, roedekruis, glas
  if (o.arched || o.panel != null || w > 1.6 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
  const { z = 0.03, frame = 0.07, depth = 0.07, bar = 0.035, colour = 'f2eee2', glass = '2b3438' } = o;
  const cols = Math.min(o.cols ?? 1, 2), rows = Math.min(o.rows ?? 1, 2); // zuinig: hooguit één roedekruis
  const prev = k.material; k.mat('schrijnwerk');
  const xm = x - w / 2, xp = x + w / 2;
  k.block(xm, y0, z, xm + frame, y1, z + depth, colour); k.block(xp - frame, y0, z, xp, y1, z + depth, colour);
  k.block(xm + frame, y0, z, xp - frame, y0 + frame, z + depth, colour); k.block(xm + frame, y1 - frame, z, xp - frame, y1, z + depth, colour);
  for (let i = 1; i < cols; i++) { const xx = xm + (w * i) / cols; k.block(xx - bar / 2, y0 + frame, z, xx + bar / 2, y1 - frame, z + depth * 0.8, colour); }
  for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; k.block(xm + frame, yy - bar / 2, z, xp - frame, yy + bar / 2, z + depth * 0.8, colour); }
  k.mat('glas').add([[xm + frame, y0 + frame, z + 0.01], [xp - frame, y0 + frame, z + 0.01], [xp - frame, y1 - frame, z + 0.01], [xm + frame, y1 - frame, z + 0.01]], [[0, 1, 2, 3]], glass);
  k.mat(prev); return k;
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const serif = await loadBakeFont('playfair');
await loadMerkFonts();

// Kleuren (baksteen-hex = kleur overdag, compensatie oude shader teruggedraaid, herkleur 2026-12-25)
const C = {
  schoolBrick: '5d3d31', schoolRed: '923f2c', yellow: '97803a', stone: 'a89f88', white: 'cfcbbd', glass: '1f2a30', roof: '2a2d33',
  b83: '4b3931', b83y: '8a7440', teal: '2f7f80', conc: 'b4b4ac', brick21: '9b4c34', band21: 'a38a45',
  navy: '1f2635', navy2: '262b45', grey: '8a8e90', door: '1c1814', plint: '3a3632',
  aBrick: '81402e', aTile: '1e3a30', aGold: 'c8b58a', nBrick: '8b4c37', nRed: '5a1f1d', awnRed: '9a2a2e', awnCream: 'd9d0b8',
};

/** Zadeldak met nok evenwijdig aan de gevel: voorvlak van de goot (y0) naar de nok (y1) op diepte `ridge`, achtervlak terug tot `diep`. */
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.3, flankL = true, flankR = true } = {}) {
  const f = WALL + uit;
  const faces = [[0, 1, 2, 3], [3, 2, 5, 4]]; if (flankL) faces.push([0, 3, 4]); if (flankR) faces.push([1, 5, 2]);
  k.mat('dak').add([[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]], faces, col);
}
/** Dakvlak als gevelbekroning: driehoeksgevel (nok loodrecht op de gevel): topgevel van baksteen + dakvlakken achter de gevel. */
function topgevel(x0, x1, y0, top, col, { holes = [], z1 = WALL } = {}) {
  const cx = (x0 + x1) / 2;
  k.mat('baksteen').slab([[x0, y0], [x1, y0], [cx, top]], 0, z1, col, { holes });
}
/** Roofvlakken voor een nok loodrecht op de gevel: twee vlakken van de gootlijnen naar de nok (diepte `d`). */
function kapLoodrecht(x0, x1, y0, top, d, col, { uit = 0.2 } = {}) {
  const cx = (x0 + x1) / 2, f = WALL + uit;
  k.mat('dak').add([[x0 - uit, y0 - 0.05, f], [cx, top + 0.1, f], [cx, top + 0.1, -d], [x0 - uit, y0 - 0.05, -d]], [[0, 1, 2, 3]], col);
  k.mat('dak').add([[x1 + uit, y0 - 0.05, f], [x1 + uit, y0 - 0.05, -d], [cx, top + 0.1, -d], [cx, top + 0.1, f]], [[0, 1, 2, 3]], col);
}
/** Omlijsting (lateien/dorpels) om een gat; opening blijft vrij. */
function rim(x0, y0, x1, y1, band, z1, col, sill = band) {
  k.block(x0 - band, y0 - sill, 0, x0, y1 + band, z1, col);
  k.block(x1, y0 - sill, 0, x1 + band, y1 + band, z1, col);
  k.block(x0, y1, 0, x1, y1 + band, z1, col);
  k.block(x0 - band * 0.5, y0 - sill, 0, x1 + band * 0.5, y0, z1 + 0.05, col);
}
/** Halfrond balkon (grondvlak half schijf, uitkragend) met dikte `t`. */
function halfDisc(cx, y, z0, r, t, col, { n = 8 } = {}) {
  const top = [[cx - r, y + t, z0]], bot = [[cx - r, y, z0]];
  for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n); top.push([cx + Math.cos(Math.PI - a) * r, y + t, z0 + Math.sin(a) * r]); bot.push([cx + Math.cos(Math.PI - a) * r, y, z0 + Math.sin(a) * r]); }
  k.mat('natuursteen');
  k.add(top.slice().reverse(), [top.map((_, i) => i)], col);
  for (let i = 0; i < top.length - 1; i++) k.add([bot[i], bot[i + 1], top[i + 1], top[i]], [[0, 1, 2, 3]], col);
}

const G = {
  sOost: gevel('0014100010908685', [-627.7, 118.9], [-619.8, 150.9]),
  sZuid: gevel('0014100010908685', [-619.8, 150.9], [-633, 154.5]),
  sNoord: gevel('0014100010908685', [-643.4, 123.1], [-627.7, 118.9]),
  w83a: gevel('0014100010956370', [-604.7, 160.2], [-610.5, 146.6]),
  w83b: gevel('0014100010956370', [-610.5, 146.6], [-614.3, 135.6]),
  w23: gevel('0014100010928050', [-569.9, 231.8], [-572.3, 226.4]),
  w21: gevel('0014100010920969', [-567, 238.4], [-569.9, 231.8]),
  w19: gevel('0014100010929764', [-564.1, 244.8], [-567, 238.4]),
  w11: gevel('0014100010942151', [-556.2, 268.7], [-557.9, 263.3]),
  a13z: gevel('0014100010942043', [-554.8, 307], [-563.8, 310.6]),
  a13o: gevel('0014100010942043', [-558.9, 292.6], [-554.5, 306.3]),
  n1w: gevel('0014100010949237', [-544.5, 306.5], [-547.8, 295.5]),
  n1z: gevel('0014100010949237', [-534.8, 303.7], [-544.5, 306.5]),
};

// ───────────────────────── Westelijke Bewaarschool (Westerbinnensingel 48) ─────────────────────────
// Oostgevel: links = zuid, rechts = noord (33 m). 5 traveeën + ingangsrisaliet + hoekrisaliet met topgevel (RCE 486693; Mapillary 2021-12).
{
  k.node('s48-oost');
  const W = G.sOost.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 4.9, TOP = 8.6;
  const win = [];
  const wide = [5.0, 6.9, 8.8], long = [11.2, 13.1, 15.0, 16.9, 18.8], tail = [24.2, 26.0]; // as van elk raam (m vanaf zuid)
  for (const c of wide) win.push([c, 1.3, 3.9, 1.0]);
  for (const c of long) win.push([c, 1.3, 3.9, 0.9]);
  for (const c of tail) win.push([c, 1.3, 3.9, 0.9]);
  const holes = win.map(([c, a, b, w]) => rect(s(c) - w / 2, a, s(c) + w / 2, b));
  holes.push(rect(s(21.4) - 0.8, 0.5, s(21.4) + 0.8, 3.0)); // ingang
  k.mat('baksteen').slab(rect(L, 0.5, R, EAVE), 0, WALL, C.schoolBrick, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.05, C.plint);
  // gele banden en rode lijsten
  k.mat('baksteen');
  for (const y of [1.2, 4.0]) k.block(L, y, 0, R, y + 0.1, WALL + 0.04, C.yellow);
  k.block(L, EAVE - 0.55, 0, R, EAVE - 0.2, WALL + 0.07, C.schoolRed); // fries onder de goot
  for (const [c, a, b, w] of win) { // natuurstenen dorpel + rode rollaag
    k.mat('natuursteen').block(s(c) - w / 2 - 0.08, a - 0.1, 0, s(c) + w / 2 + 0.08, a, WALL + 0.07, C.stone);
    k.mat('baksteen').block(s(c) - w / 2 - 0.08, b, 0, s(c) + w / 2 + 0.08, b + 0.22, WALL + 0.05, C.schoolRed);
    k.mat('baksteen').block(s(c) - w / 2 - 0.1, a, 0, s(c) - w / 2, b, WALL + 0.04, C.schoolRed); k.block(s(c) + w / 2, a, 0, s(c) + w / 2 + 0.1, b, WALL + 0.04, C.schoolRed);
  }
  k.mat('schrijnwerk');
  for (const [c, a, b, w] of win) k.pane(s(c), a, b, w, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 4, frame: 0.05, bar: 0.03 });
  // ingang
  k.mat('schrijnwerk').pane(s(21.4), 0.5, 3.0, 1.5, { z: WALL - 0.12, colour: C.door, glass: '1c1612', cols: 2, rows: 1, panel: 1.2, panelColour: C.door, frame: 0.08 });
  k.mat('natuursteen').block(s(21.4) - 1.0, 3.0, 0, s(21.4) + 1.0, 3.25, WALL + 0.1, C.stone);
  k.block(s(21.4) - 0.9, 0.5, 0, s(21.4) + 0.9, 0.65, WALL + 0.6, C.stone);
  // ingangsrisaliet met topgeveltje
  k.mat('baksteen').slab([[s(19.6), EAVE], [s(23.2), EAVE], [s(21.4), 6.9]], 0, WALL + 0.12, C.schoolBrick);
  k.mat('dak').add([[s(19.6) - 0.1, EAVE, WALL + 0.3], [s(21.4), 6.95, WALL + 0.3], [s(21.4), 6.95, -1.5], [s(19.6) - 0.1, EAVE, -1.5]], [[0, 1, 2, 3]], C.roof);
  k.mat('dak').add([[s(23.2) + 0.1, EAVE, WALL + 0.3], [s(23.2) + 0.1, EAVE, -1.5], [s(21.4), 6.95, -1.5], [s(21.4), 6.95, WALL + 0.3]], [[0, 1, 2, 3]], C.roof);
  // zuidelijk deel (gevel van de school): laag stuk met platdak en deur, zuidgevel in eigen knoop
  // hoekrisaliet (noord): breed driedelig venster + topgevel met rond venster
  const rx0 = s(25.3), rx1 = R;
  k.mat('baksteen').block(rx0, 0.5, 0, rx1, EAVE + 0.0, WALL + 0.12, C.schoolBrick); // risaliet iets vóór de muur
  k.mat('schrijnwerk').pane((rx0 + rx1) / 2, 1.3, 4.0, 5.0, { z: WALL + 0.02, colour: C.white, glass: C.glass, cols: 3, rows: 4, frame: 0.07, depth: 0.08 });
  k.mat('natuursteen').block(rx0 + 0.9, 4.0, 0, rx1 - 0.9, 4.25, WALL + 0.2, C.stone);
  k.mat('baksteen').slab([[rx0, EAVE], [rx1, EAVE], [(rx0 + rx1) / 2, TOP + 0.3]], 0, WALL + 0.12, C.schoolBrick);
  k.mat('baksteen').block(rx0, EAVE - 0.55, 0, rx1, EAVE - 0.2, WALL + 0.19, C.schoolRed);
  for (let i = 0; i < 2; i++) { // kleine vensters in de topgevel
    const cx = (rx0 + rx1) / 2 + (i ? 0.5 : -0.5);
    k.mat('schrijnwerk').pane(cx, 5.4, 6.7, 0.6, { z: WALL + 0.1, colour: C.white, glass: C.glass, cols: 1, rows: 3, frame: 0.05 });
  }
  k.mat('dak').add([[rx0 - 0.2, EAVE - 0.05, WALL + 0.35], [(rx0 + rx1) / 2, TOP + 0.4, WALL + 0.35], [(rx0 + rx1) / 2, TOP + 0.4, -8], [rx0 - 0.2, EAVE - 0.05, -8]], [[0, 1, 2, 3]], C.roof);
  k.mat('dak').add([[rx1 + 0.2, EAVE - 0.05, WALL + 0.35], [rx1 + 0.2, EAVE - 0.05, -8], [(rx0 + rx1) / 2, TOP + 0.4, -8], [(rx0 + rx1) / 2, TOP + 0.4, WALL + 0.35]], [[0, 1, 2, 3]], C.roof);
  // zadeldak over de lange zijde (nok evenwijdig aan de gevel), van zuidstuk tot hoekrisaliet
  saddle(L, rx0 + 0.1, EAVE - 0.05, 8.2, 4.5, 11, C.roof, { flankL: false, flankR: false });
  k.block(L - 0.05, EAVE - 0.2, 0, rx0, EAVE, WALL + 0.3, C.schoolRed);
}

// Zuidgevel (topgevel met waaiervenster): links = west, rechts = oost (13,7 m); Mapillary 2021-12 en 2024.
{
  k.node('s48-zuid');
  const W = G.sZuid.breedte, L = -W / 2, R = W / 2, cx = 0;
  const EAVE = 4.9, TOP = 9.8;
  // het onderste deel is gedeeltelijk vrij: ramen links en rechts, midden het waaiervenster
  const holes = [rect(L + 1.0, 1.3, L + 2.0, 3.9), rect(L + 2.6, 1.3, L + 3.6, 3.9), rect(R - 3.6, 1.3, R - 2.6, 3.9), rect(R - 2.0, 1.3, R - 1.0, 3.9)];
  k.mat('baksteen').slab(rect(L, 0.5, R, EAVE), 0, WALL, C.schoolBrick, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.05, C.plint);
  k.mat('baksteen').block(L, 1.2, 0, R, 1.3, WALL + 0.04, C.yellow); k.block(L, 4.0, 0, R, 4.1, WALL + 0.04, C.yellow);
  k.mat('schrijnwerk');
  for (const h of holes) k.pane((h[0][0] + h[1][0]) / 2, 1.3, 3.9, h[1][0] - h[0][0], { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 4, frame: 0.05 });
  // topgevel: driehoek, met groot waaiervenster (halve schijf) en rode boog
  k.mat('baksteen').slab([[L - 0.1, EAVE], [R + 0.1, EAVE], [cx, TOP]], 0, WALL, C.schoolBrick);
  k.mat('baksteen'); // rode boog
  const arc = (r0, r1, n = 12) => { const o = [], i = []; for (let q = 0; q <= n; q++) { const a = Math.PI * (q / n); o.push([cx + r1 * Math.cos(a), 4.2 + r1 * Math.sin(a)]); i.push([cx + r0 * Math.cos(a), 4.2 + r0 * Math.sin(a)]); } return [...o, ...i.reverse()]; };
  k.slab(arc(2.35, 2.75), 0, WALL + 0.07, C.schoolRed);
  k.mat('glas').add([[cx - 2.3, 4.2, WALL + 0.02], ...Array.from({ length: 13 }, (_, q) => [cx + 2.3 * Math.cos(Math.PI * (1 - q / 12)), 4.2 + 2.3 * Math.sin(Math.PI * (1 - q / 12)), WALL + 0.02])], [Array.from({ length: 14 }, (_, i) => i)], C.glass);
  k.mat('schrijnwerk'); // waaierroeden
  for (let q = 1; q < 6; q++) { const a = Math.PI * (q / 6); k.rod([cx, 4.2, WALL + 0.04], [cx + 2.3 * Math.cos(a), 4.2 + 2.3 * Math.sin(a), WALL + 0.04], 0.025, C.white, { n: 4, caps: false }); }
  k.block(cx - 2.3, 4.15, WALL, cx + 2.3, 4.3, WALL + 0.07, C.white);
  k.mat('natuursteen').block(cx - 3.0, EAVE - 0.7, WALL, cx + 3.0, EAVE - 0.5, WALL + 0.06, C.stone);
  // dak achter de topgevel: twee vlakken
  kapLoodrecht(L, R, EAVE, TOP, 11, C.roof);
}

// Noordgevel (Verlengde Visserstraat): links = oost, rechts = west (16,2 m), drie traveeën met rondboog onder topgevel.
{
  k.node('s48-noord');
  const W = G.sNoord.breedte, L = -W / 2, R = W / 2, cx = 0;
  const EAVE = 4.9, TOP = 10.2;
  const holes = [rect(-1.8, 1.3, -0.7, 3.9), rect(0.7, 1.3, 1.8, 3.9), rect(-5.9, 1.3, -4.7, 3.9), rect(4.7, 1.3, 5.9, 3.9)];
  k.mat('baksteen').slab(rect(L, 0.5, R, EAVE), 0, WALL, C.schoolBrick, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.05, C.plint);
  k.mat('baksteen').block(L, 1.2, 0, R, 1.3, WALL + 0.04, C.yellow); k.block(L, 4.0, 0, R, 4.1, WALL + 0.04, C.yellow);
  k.mat('schrijnwerk');
  for (const h of holes) k.pane((h[0][0] + h[1][0]) / 2, 1.3, 3.9, h[1][0] - h[0][0], { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 4, frame: 0.05 });
  // middelste risaliet (topgevel), 6 m breed
  k.mat('baksteen').slab([[-3.6, EAVE], [3.6, EAVE], [0, TOP]], 0, WALL + 0.1, C.schoolBrick);
  k.mat('baksteen').block(-3.6, 0.5, 0, 3.6, EAVE, WALL + 0.1, C.schoolBrick);
  k.mat('schrijnwerk').pane(0, 1.3, 4.0, 4.6, { z: WALL + 0.02, colour: C.white, glass: C.glass, cols: 3, rows: 4, frame: 0.07, depth: 0.08 });
  k.mat('baksteen'); const bw = []; for (let q = 0; q <= 12; q++) { const a = Math.PI * (q / 12); bw.push([2.6 * Math.cos(a), 5.2 + 1.35 * Math.sin(a)]); }
  { const ib = []; for (let q = 0; q <= 12; q++) { const a = Math.PI * (q / 12); ib.push([2.15 * Math.cos(a), 5.2 + 1.0 * Math.sin(a)]); } k.slab([...bw, ...ib.reverse()], 0, WALL + 0.16, C.schoolRed); k.mat('glas').add([[-2.1, 5.2, WALL + 0.12], ...ib.slice().reverse().map(([x, y]) => [x, y, WALL + 0.12])], [Array.from({ length: 14 }, (_, i) => i)], C.glass); }
  k.mat('natuursteen').block(-3.7, 4.0, 0, 3.7, 4.25, WALL + 0.2, C.stone);
  k.mat('baksteen').block(-3.7, EAVE - 0.5, 0, 3.7, EAVE - 0.2, WALL + 0.2, C.schoolRed);
  k.mat('dak').add([[-3.9, EAVE - 0.05, WALL + 0.35], [0, TOP + 0.1, WALL + 0.35], [0, TOP + 0.1, -10], [-3.9, EAVE - 0.05, -10]], [[0, 1, 2, 3]], C.roof);
  k.mat('dak').add([[3.9, EAVE - 0.05, WALL + 0.35], [3.9, EAVE - 0.05, -10], [0, TOP + 0.1, -10], [0, TOP + 0.1, WALL + 0.35]], [[0, 1, 2, 3]], C.roof);
  saddle(L, -3.5, EAVE - 0.05, 8.0, 4.5, 9, C.roof, { flankL: false, flankR: false }); saddle(3.5, R, EAVE - 0.05, 8.0, 4.5, 9, C.roof, { flankL: false, flankR: false });
}

// ───────────────────────── Westerbinnensingel 83-99 (1987): westgevel in twee vlakken ─────────────────────────
function blok83(name, g, { balkon = null, deurX = null } = {}) {
  k.node(name);
  const W = g.breedte, L = -W / 2, R = W / 2;
  const EAVE = 8.6, rows = [[0.9, 2.5], [3.9, 5.5], [6.9, 8.2]];
  const n = Math.round(W / 3.7), step = W / n, cols = Array.from({ length: n }, (_, i) => L + step * (i + 0.5));
  const holes = [], wins = [];
  rows.forEach(([a, b], r) => cols.forEach((c, i) => {
    if (deurX != null && r === 0 && Math.abs(c - deurX) < 1.0) return;
    if (balkon != null && r > 0 && Math.abs(c - balkon) < 0.2) return;
    holes.push(rect(c - 0.65, a, c + 0.65, b)); wins.push([c, a, b]);
  }));
  if (deurX != null) holes.push(rect(deurX - 1.0, 0.0, deurX + 1.0, 2.7));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.b83, { holes });
  k.mat('baksteen').block(L, 0, 0, R, 0.6, WALL + 0.03, '33272a');
  k.block(L, EAVE - 0.35, 0, R, EAVE, WALL + 0.08, '4a3a32');
  for (const [c, a, b] of wins) k.mat('natuursteen').block(c - 0.7, a - 0.08, 0, c + 0.7, a, WALL + 0.06, C.white);
  k.mat('schrijnwerk');
  for (const [c, a, b] of wins) k.pane(c, a, b, 1.3, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
  if (deurX != null) { // entree met turquoise kozijn
    k.mat('schrijnwerk').pane(deurX, 0.0, 2.7, 2.0, { z: WALL - 0.14, colour: C.teal, glass: '202e30', cols: 2, rows: 3, frame: 0.09, depth: 0.09 });
    k.mat('natuursteen').block(deurX - 1.1, 0, 0, deurX + 1.1, 0.12, WALL + 0.3, C.conc);
    halfDisc(deurX + 0.2, 5.3, WALL, 1.6, 0.18, C.conc); halfDisc(deurX + 0.2, 8.5, WALL, 1.6, 0.18, C.conc); // ronde balkons boven de entree
    k.mat('schrijnwerk'); for (const y of [5.5, 8.7]) k.rod([deurX - 1.4, y + 0.5, WALL + 0.1], [deurX + 1.8, y + 0.5, WALL + 0.1], 0.025, C.white, { n: 4, caps: false });
  }
  if (balkon != null) {
    k.mat('baksteen').block(balkon - 0.9, 3.5, 0, balkon + 0.9, EAVE, WALL + 0.02, C.b83);
    for (const y of [3.4, 6.4]) halfDisc(balkon, y, WALL, 1.3, 0.16, C.conc);
  }
  // plat dak met opstaande rand
  k.mat('dak').block(L, EAVE, -6, R, EAVE + 0.15, WALL + 0.1, '3a3d42');
}
blok83('w83-zuid', G.w83a, { deurX: -1.2 });
blok83('w83-noord', G.w83b, { balkon: -3.8 });

// ───────────────────────── Woonhuizen ─────────────────────────
// 23: garage met kunststof/grijze band, verdiepingen met lintvenster; 1915 (geschat uit Mapillary 2021-12)
{
  k.node('w23');
  const W = G.w23.breedte, L = -W / 2, R = W / 2, EAVE = 9.0;
  const holes = [rect(L + 0.4, 0, L + 3.2, 2.8), rect(R - 1.3, 0, R - 0.5, 2.5), rect(L + 0.5, 3.9, R - 0.5, 5.6), rect(L + 0.8, 7.0, L + 1.8, 8.4), rect(R - 1.9, 7.0, R - 0.9, 8.4)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick21, { holes });
  k.mat('pleister').block(L, 3.2, 0, R, 6.2, WALL + 0.04, C.grey); // grijze beplating eerste verdieping
  k.slab(rect(L + 0.5, 3.9, R - 0.5, 5.6), 0, WALL + 0.04, C.grey, { sides: false }); // (gat afdekken niet nodig: ruiten)
  k.mat('schrijnwerk').pane(L + 1.8, 0, 2.8, 2.8, { z: WALL - 0.1, colour: '3a3c3e', glass: '2a2c2e', cols: 1, rows: 6, frame: 0.06, panel: 2.8, panelColour: '3a3c3e' });
  k.pane(R - 0.9, 0, 2.5, 0.8, { z: WALL - 0.1, colour: C.door, glass: '1c1612', panel: 1.6, panelColour: C.door, frame: 0.07 });
  for (let i = 0; i < 4; i++) k.pane(L + 0.5 + (W - 1.0) * (i + 0.5) / 4, 3.9, 5.6, (W - 1.0) / 4 - 0.04, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 1, rows: 3, frame: 0.06 });
  for (const c of [L + 1.3, R - 1.4]) k.pane(c, 7.0, 8.4, 1.0, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  k.mat('natuursteen'); k.block(L - 0.05, EAVE - 0.3, 0, R + 0.05, EAVE + 0.1, WALL + 0.2, C.white);
  k.mat('dak').block(L, EAVE + 0.1, -6, R, EAVE + 0.25, WALL + 0.2, '3a3d42');
}
// 21, 21a, 21b: rode baksteen, gele banden en bogen, witte schuiframen, deur met waaier (foto 'nr. 21')
{
  k.node('w21');
  const W = G.w21.breedte, L = -W / 2, R = W / 2, EAVE = 10.2;
  const gx = [L + 0.7, L + 1.9, L + 3.5]; // begane grond: smal, middel, breed (met deur rechts)
  const holes = [rect(gx[0] - 0.4, 0.9, gx[0] + 0.4, 3.0), rect(gx[1] - 0.5, 0.9, gx[1] + 0.5, 3.0), rect(gx[2] - 0.65, 0.9, gx[2] + 0.65, 3.0), rect(R - 1.3, 0.0, R - 0.3, 3.1)];
  const rowsU = [[4.0, 6.0], [7.2, 9.0]], colsU = [L + 1.0, L + 2.9, L + 4.8], cu = [];
  for (const [a, b] of rowsU) for (const c of colsU) { holes.push(rect(c - 0.5, a, c + 0.5, b)); cu.push([c, a, b]); }
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick21, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.04, C.plint);
  k.mat('baksteen'); for (const y of [3.35, 6.6, 9.4]) k.block(L, y, 0, R, y + 0.14, WALL + 0.03, C.band21);
  for (const c of [gx[0], gx[1], gx[2]]) k.mat('natuursteen').block(c - 0.7, 0.8, 0, c + 0.7, 0.9, WALL + 0.07, C.white);
  for (const [c, a, b] of cu) { k.mat('natuursteen').block(c - 0.58, a - 0.08, 0, c + 0.58, a, WALL + 0.07, C.white); k.mat('baksteen').arch(c, b, 1.0, 0.18, 0.12, 0, WALL + 0.04, C.band21); }
  k.mat('schrijnwerk');
  k.pane(gx[0], 0.9, 3.0, 0.8, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 1, rows: 3, frame: 0.06 });
  k.pane(gx[1], 0.9, 3.0, 1.0, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  k.pane(gx[2], 0.9, 3.0, 1.3, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
  k.pane(R - 0.8, 0.0, 3.1, 1.0, { z: WALL - 0.1, colour: C.white, glass: '1c1612', panel: 2.0, panelColour: '1f2a22', frame: 0.08 });
  for (const [c, a, b] of cu) k.pane(c, a, b, 1.0, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  k.mat('natuursteen').block(L - 0.05, EAVE - 0.45, 0, R + 0.05, EAVE, WALL + 0.25, C.white);
  saddle(L - 0.05, R + 0.05, EAVE, 12.6, 4.5, 9.5, C.roof, { flankL: true, flankR: true });
}
// 19, 19a-19d: donkerblauw gepleisterd, witte kozijnen, garage met roedeverdeling
{
  k.node('w19');
  const W = G.w19.breedte, L = -W / 2, R = W / 2, EAVE = 9.6;
  const holes = [rect(L + 1.0, 0.0, L + 3.6, 3.0), rect(R - 2.3, 0.0, R - 1.3, 2.7), rect(R - 0.9, 0.9, R - 0.3, 2.4),
    rect(L + 0.6, 4.2, L + 1.6, 6.5), rect(L + 2.3, 4.2, L + 3.3, 6.5), rect(R - 1.8, 4.2, R - 0.8, 6.5),
    rect(L + 0.6, 7.4, L + 1.6, 9.0), rect(L + 2.3, 7.4, L + 3.3, 9.0), rect(R - 1.8, 7.4, R - 0.8, 9.0)];
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C.navy, { holes });
  k.mat('pleister').block(L, 0, 0, R, 0.4, WALL + 0.03, '14171f');
  k.mat('schrijnwerk');
  k.pane(L + 2.3, 0.0, 3.0, 2.6, { z: WALL - 0.12, colour: C.white, glass: '15181c', cols: 1, rows: 1, panel: 2.0, panelColour: '1b1e24', frame: 0.07 }); // garagedeur
  k.pane(L + 2.3, 3.1, 3.7, 2.6, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 6, rows: 2, frame: 0.05 }); // roedeverdeling boven de garagedeur: bovenlicht
  k.pane(R - 1.8, 0.0, 2.7, 1.0, { z: WALL - 0.1, colour: C.white, glass: '15181c', panel: 1.9, panelColour: C.door, frame: 0.06 });
  k.pane(R - 0.6, 0.9, 2.4, 0.6, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 1, rows: 3, frame: 0.05 });
  for (const [c, a, b] of [[L + 1.1, 4.2, 6.5], [L + 2.8, 4.2, 6.5], [R - 1.3, 4.2, 6.5], [L + 1.1, 7.4, 9.0], [L + 2.8, 7.4, 9.0], [R - 1.3, 7.4, 9.0]]) {
    k.mat('natuursteen').block(c - 0.58, a - 0.07, 0, c + 0.58, a, WALL + 0.06, C.white);
    k.mat('schrijnwerk').pane(c, a, b, 1.0, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  }
  k.mat('natuursteen').block(L - 0.05, EAVE - 0.4, 0, R + 0.05, EAVE, WALL + 0.25, C.white);
  saddle(L - 0.05, R + 0.05, EAVE, 12.2, 4.5, 9, C.roof);
}
// 11, 11a: donkerblauw gepleisterd, witte deurkozijnen, grote glasdeuren, grijze erker
{
  k.node('w11');
  const W = G.w11.breedte, L = -W / 2, R = W / 2, EAVE = 7.4;
  const holes = [rect(L + 0.4, 0.0, L + 1.4, 2.8), rect(L + 1.8, 0.9, L + 2.5, 2.2), rect(R - 2.2, 0.0, R - 0.4, 2.9), rect(L + 0.5, 4.2, L + 1.5, 6.4)];
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C.navy2, { holes });
  k.mat('schrijnwerk');
  k.pane(L + 0.9, 0.0, 2.8, 1.0, { z: WALL - 0.1, colour: C.white, glass: '15181c', panel: 2.4, panelColour: C.door, frame: 0.07 });
  k.pane(L + 2.15, 0.9, 2.2, 0.7, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 1, rows: 2, frame: 0.05 });
  k.pane(R - 1.3, 0.0, 2.9, 1.8, { z: WALL - 0.12, colour: C.grey, glass: '202428', cols: 2, rows: 1, frame: 0.07 });
  k.pane(L + 1.0, 4.2, 6.4, 1.0, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  k.mat('pleister').block(R - 2.6, 3.4, 0, R - 0.1, 6.8, WALL + 0.5, '8d93a3'); // lichtgrijze erker
  k.mat('schrijnwerk').pane(R - 1.35, 3.8, 6.4, 2.0, { z: WALL + 0.5, colour: C.white, glass: C.glass, cols: 3, rows: 3, frame: 0.05 });
  k.mat('natuursteen').block(L - 0.05, EAVE - 0.35, 0, R + 0.05, EAVE, WALL + 0.25, C.white);
  saddle(L - 0.05, R + 0.05, EAVE, 10.4, 3.6, 8, C.roof);
}

// ───────────────────────── Astraat 13 (Barista Cafe) ─────────────────────────
// zuidgevel (Astraat): links = west (9,7 m): groene tegelpui met winkelruiten, fascia, bakstenen verdiepingen
{
  k.node('a13-zuid');
  const W = G.a13z.breedte, L = -W / 2, R = W / 2, EAVE = 11.2, PUI = 3.6;
  const cols = [L + 1.6, L + 4.85, R - 1.6];
  const holes = [];
  for (const [a, b] of [[4.4, 6.5], [7.8, 9.9]]) for (const c of cols) holes.push(rect(c - 0.6, a, c + 0.6, b));
  k.mat('baksteen').slab(rect(L, PUI, R, EAVE), 0, WALL, C.aBrick, { holes });
  k.mat('natuursteen'); k.block(L, 3.6, 0, R, 4.0, WALL + 0.12, C.white); k.block(L, 7.2, 0, R, 7.35, WALL + 0.05, C.white);
  k.block(L - 0.05, EAVE - 0.5, 0, R + 0.05, EAVE, WALL + 0.3, C.white);
  for (const [a, b] of [[4.4, 6.5], [7.8, 9.9]]) for (const c of cols) { k.mat('natuursteen').block(c - 0.72, a - 0.1, 0, c + 0.72, a, WALL + 0.07, C.white); k.block(c - 0.72, b, 0, c + 0.72, b + 0.2, WALL + 0.07, C.white); }
  k.mat('schrijnwerk');
  for (const [a, b] of [[4.4, 6.5], [7.8, 9.9]]) for (const c of cols) k.pane(c, a, b, 1.2, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  // groene tegelpui: pilasters + donker houten etalagekozijn + fascia
  k.mat('baksteen').block(L, 0, 0, L + 0.6, PUI, WALL + 0.12, C.aTile); k.block(R - 0.6, 0, 0, R, PUI, WALL + 0.12, C.aTile);
  k.block(L, 0, 0, R, 0.7, WALL + 0.06, C.aTile);
  k.mat('schrijnwerk').pane(-0.9, 0.7, 2.9, 7.2, { z: WALL - 0.04, colour: '2d241b', glass: '2b3a3a', cols: 4, rows: 1, frame: 0.1, depth: 0.1, transom: 2.5, top: { cols: 4, rows: 1 } });
  k.mat('schrijnwerk').pane(R - 1.2, 0.0, 3.0, 1.1, { z: WALL - 0.04, colour: '2d241b', glass: '2b3a3a', panel: 0.9, panelColour: '2d241b', frame: 0.08 });
  k.mat('pleister').block(L + 0.6, 2.95, 0, R - 0.6, PUI, WALL + 0.1, '1a2e26'); // fascia
  k.sign('BARISTA CAFE', 0, 3.08, WALL + 0.1, { font: serif, size: 0.3, depth: 0.025, colour: C.aGold, width: 6.5, curveSegments: 1 });
  saddle(L - 0.05, R + 0.05, EAVE, 13.4, 4, 9, C.roof);
}
// oostgevel (Westerbinnensingel): links = zuid (14,4 m): winkelpui (glas) beneden, bakstenen verdiepingen
{
  k.node('a13-oost');
  const W = G.a13o.breedte, L = -W / 2, R = W / 2, EAVE = 11.2, PUI = 3.6;
  const cols = [L + 2.2, L + 5.2, L + 8.2, L + 11.2], holes = [];
  for (const [a, b] of [[4.4, 6.5], [7.8, 9.9]]) for (const c of cols) holes.push(rect(c - 0.6, a, c + 0.6, b));
  k.mat('baksteen').slab(rect(L, PUI, R, EAVE), 0, WALL, C.aBrick, { holes });
  k.block(L, 0, 0, L + 0.6, PUI, WALL + 0.12, C.aTile); k.block(R - 0.6, 0, 0, R, PUI, WALL + 0.12, C.aBrick); k.block(L, 0, 0, R, 0.7, WALL + 0.06, C.aTile);
  k.mat('natuursteen'); k.block(L, 3.6, 0, R, 4.0, WALL + 0.12, C.white); k.block(L - 0.05, EAVE - 0.5, 0, R + 0.05, EAVE, WALL + 0.3, C.white);
  for (const [a, b] of [[4.4, 6.5], [7.8, 9.9]]) for (const c of cols) { k.mat('natuursteen').block(c - 0.72, a - 0.1, 0, c + 0.72, a, WALL + 0.07, C.white); k.block(c - 0.72, b, 0, c + 0.72, b + 0.2, WALL + 0.07, C.white); }
  k.mat('schrijnwerk');
  for (const [a, b] of [[4.4, 6.5], [7.8, 9.9]]) for (const c of cols) k.pane(c, a, b, 1.2, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  k.pane((L + 0.6 + R - 0.6) / 2, 0.7, 3.4, W - 1.2, { z: WALL - 0.04, colour: '2d241b', glass: '2b3a3a', cols: 6, rows: 1, frame: 0.1, depth: 0.1 });
  saddle(L - 0.05, R + 0.05, EAVE, 13.4, 4, 9, C.roof);
}

// ───────────────────────── Westerbinnensingel 1 / Astraat 9-11 (Napoli) ─────────────────────────
function napoliGevel(name, g, { zuid = false } = {}) {
  k.node(name);
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 13.0, PUI = 3.7;
  const n = Math.max(2, Math.round((W - 0.8) / 2.5)), st = (W - 0.8) / n, cols = Array.from({ length: n }, (_, i) => L + 0.4 + st * (i + 0.5));
  const rows = [[4.5, 6.8], [7.8, 10.1], [10.9, 12.2]];
  const holes = [];
  rows.forEach(([a, b]) => cols.forEach((c) => holes.push(rect(c - 0.6, a, c + 0.6, b))));
  k.mat('baksteen').slab(rect(L, PUI, R, EAVE), 0, WALL, C.nBrick, { holes });
  k.mat('natuursteen');
  rows.forEach(([a, b]) => cols.forEach((c) => { k.block(c - 0.75, a - 0.1, 0, c + 0.75, a, WALL + 0.07, C.white); k.block(c - 0.72, b, 0, c + 0.72, b + 0.25, WALL + 0.07, C.white); }));
  k.block(L, PUI, 0, R, PUI + 0.4, WALL + 0.14, C.white); k.block(L - 0.05, EAVE - 0.5, 0, R + 0.05, EAVE, WALL + 0.35, C.white);
  k.mat('schrijnwerk');
  rows.forEach(([a, b]) => cols.forEach((c) => k.pane(c, a, b, 1.2, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 })));
  // pui: donkerrode kozijnen met ronde bovenlichten
  k.mat('baksteen').block(L, 0, 0, L + 0.4, PUI, WALL + 0.1, C.nRed); k.block(R - 0.4, 0, 0, R, PUI, WALL + 0.1, C.nRed);
  k.block(L, 0, 0, R, 0.6, WALL + 0.06, C.nRed);
  const pw = (W - 0.8 - 1.2) / 2;
  k.mat('schrijnwerk').pane(L + 0.4 + pw / 2, 0.6, 3.4, pw, { z: WALL - 0.04, colour: C.nRed, glass: '2a1a1a', cols: 2, rows: 1, frame: 0.1, depth: 0.1, arched: 0.5 });
  k.pane(R - 0.4 - pw / 2, 0.6, 3.4, pw, { z: WALL - 0.04, colour: C.nRed, glass: '2a1a1a', cols: 2, rows: 1, frame: 0.1, depth: 0.1, arched: 0.5 });
  k.pane(0, 0.0, 3.4, 1.2, { z: WALL - 0.04, colour: C.nRed, glass: '2a1a1a', panel: 1.0, panelColour: C.nRed, frame: 0.08 });
  // zonnescherm rood-crème gestreept (gevel(zuid): Napoli)
  if (zuid) {
    for (let i = 0; i < 9; i++) { const x0 = L + 0.3 + ((W - 0.6) * i) / 9, x1 = L + 0.3 + ((W - 0.6) * (i + 1)) / 9; k.mat('schrijnwerk').add([[x0, 3.5, WALL + 0.05], [x1, 3.5, WALL + 0.05], [x1, 2.75, WALL + 2.2], [x0, 2.75, WALL + 2.2]], [[0, 1, 2, 3]], i % 2 ? C.awnCream : C.awnRed); }
    k.mat('schrijnwerk').block(L + 0.3, 2.5, WALL + 2.15, R - 0.3, 2.75, WALL + 2.2, C.awnRed);
    ovaal(k, 0, 2.55, WALL + 2.24, 1.15, 0.2, 'e6dcc0', 0.02);
    letters(k, 'Napoli', 0, 2.58, WALL + 2.27, 1.7, 0.26, { font: 'pacifico', colour: '6a1c1c', depth: 0.015 });
  }
  k.mat('dak').block(L, EAVE, -6, R, EAVE + 0.2, WALL + 0.35, C.roof);
  k.mat('dak').add([[L - 0.1, EAVE + 0.2, WALL + 0.4], [R + 0.1, EAVE + 0.2, WALL + 0.4], [R + 0.1, 15.4, -3], [L - 0.1, 15.4, -3]], [[0, 1, 2, 3]], C.roof);
}
napoliGevel('n1-west', G.n1w);
napoliGevel('n1-zuid', G.n1z, { zuid: true });

const delen = [
  ['s48-oost', '0014100010908685', G.sOost], ['s48-zuid', '0014100010908685', G.sZuid], ['s48-noord', '0014100010908685', G.sNoord],
  ['w83-zuid', '0014100010956370', G.w83a], ['w83-noord', '0014100010956370', G.w83b],
  ['w23', '0014100010928050', G.w23], ['w21', '0014100010920969', G.w21], ['w19', '0014100010929764', G.w19], ['w11', '0014100010942151', G.w11],
  ['a13-zuid', '0014100010942043', G.a13z], ['a13-oost', '0014100010942043', G.a13o],
  ['n1-west', '0014100010949237', G.n1w], ['n1-zuid', '0014100010949237', G.n1z],
].map(([knoop, bag, gevel]) => ({ knoop, bag, gevel }));
save('westerbinnensingel-1', k, delen, { bron: 'docs/panden/westerbinnensingel-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
