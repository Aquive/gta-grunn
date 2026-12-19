// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Spilsluizen, plak 1. Noordwand (kijkt naar het ZZO): nr. 1 en nr. 3 (het 1631-blok met schelpen, zie RCE 18686) en,
// zuidwand (kijkt naar het NNW): Oude Ebbingestraat 86 (Art Deco-hoek met toren) en Spilsluizen 2 (houten erker).
// Spilsluizen 4 en 4a/4b: geen bruikbare foto (alleen strijklicht): niet gebakken. Zie docs/panden/spilsluizen-1.md.
// Bakken: node scripts/bake/spilsluizen-1.mjs
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, schijf } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const dak = (L, R, CB, top, col = '3a3a3d') => k.mat('dak').add([[L, CB + 0.4, WALL + 0.3], [R, CB + 0.4, WALL + 0.3], [R, top, WALL - 1.0], [L, top, WALL - 1.0], [L, CB + 0.4, -3.5], [R, CB + 0.4, -3.5]],
  [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const holes = (axes, [y0, y1], w) => axes.map((x) => rect(x - w / 2, y0, x + w / 2, y1));
/** Witte (zandsteen) bandjes op de penanten: alleen tussen de vensters, nooit erover. */
function banden(L, R, ys, axes, w, col, th = 0.07) {
  const edges = [L, ...axes.flatMap((x) => [x - w / 2 - 0.04, x + w / 2 + 0.04]), R];
  k.mat('pleister');
  for (const y of ys) for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.1) k.block(edges[i], y, 0, edges[i + 1], y + th, WALL + 0.03, col);
}
/** Halfronde schelp (lunet) boven een raam, wit, met twee ijzeren sieranker-kruisjes ertussen. */
function schelp(x, y, r, col) {
  k.mat('pleister').slab([[x - r, y], [x + r, y], ...Array.from({ length: 7 }, (_, i) => { const a = (Math.PI * (i + 1)) / 8; return [x + r * Math.cos(a), y + r * 0.8 * Math.sin(a)]; }).reverse()], WALL, WALL + 0.05, col);
}
function ankers(xs, y) { k.mat('ijzer'); for (const x of xs) { k.block(x - 0.02, y, WALL, x + 0.02, y + 0.34, WALL + 0.05, '1a1a1a'); k.block(x - 0.08, y + 0.18, WALL, x + 0.08, y + 0.22, WALL + 0.05, '1a1a1a'); } }
const WIT = 'dcd8cb', BRICK = '5e2a20';

/** Het 1631-blok (RCE 18686): rode baksteen met witte banden, schelpen boven elk venster, drie lagen, kroonlijst. */
function blok(naam, g, { deur, vensters, gevel3 = false, kap = [] }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const CB = 9.6, G = [0.95, 3.2], F = [5.3, 8.0], D = [0.5, 3.05];
  const axes = vensters.map((v) => v * W), da = deur * W;
  const all = [...axes, da].sort((a, b) => a - b);
  const gat = [...holes(axes.map(s), G, 1.2), rect(s(da) - 0.5, D[0], s(da) + 0.5, D[1] + 0.55), ...holes(all.map(s), F, 1.05)];
  k.mat('baksteen').slab(rect(L, 0.5, R, CB), 0, WALL, BRICK, { holes: gat });
  for (const x of axes) k.mat('schrijnwerk').pane(s(x), G[0], G[1], 1.2, { colour: 'ece8dc', glass: '2b3438', cols: 2, rows: 3, frame: 0.08 });
  // deur met witte omlijsting, waaierlicht
  k.mat('schrijnwerk').pane(s(da), D[0] + 0.05, D[1] + 0.55, 1.0, { z: WALL - 0.04, colour: '1f3a30', glass: '2b3438', panel: 2.0, panelColour: '1f3a30', transom: 3.05, frame: 0.07 });
  k.mat('pleister');
  k.block(s(da) - 0.72, 0, 0, s(da) - 0.5, D[1] + 0.8, WALL + 0.1, WIT); k.block(s(da) + 0.5, 0, 0, s(da) + 0.72, D[1] + 0.8, WALL + 0.1, WIT);
  k.block(s(da) - 0.8, D[1] + 0.55, 0, s(da) + 0.8, D[1] + 0.85, WALL + 0.16, WIT);
  for (const x of all) { // eerste verdieping: witte dagkanten en sneeuwwitte lateien
    k.mat('schrijnwerk').pane(s(x), F[0], F[1], 1.05, { colour: 'ece8dc', glass: '2b3438', cols: 2, rows: 3, frame: 0.07 });
    k.mat('pleister'); k.block(s(x) - 0.62, F[1], 0, s(x) + 0.62, F[1] + 0.12, WALL + 0.05, WIT); k.block(s(x) - 0.6, F[0] - 0.1, 0, s(x) + 0.6, F[0], WALL + 0.07, WIT);
    schelp(s(x), F[1] + 0.2, 0.42, WIT);
  }
  for (const x of axes) { k.mat('pleister'); k.block(s(x) - 0.62, G[1], 0, s(x) + 0.62, G[1] + 0.12, WALL + 0.05, WIT); k.block(s(x) - 0.62, G[0] - 0.1, 0, s(x) + 0.62, G[0], WALL + 0.07, WIT); schelp(s(x), G[1] + 0.22, 0.42, WIT); }
  schelp(s(da), D[1] + 1.1, 0.42, WIT);
  const mids = []; for (let i = 0; i < all.length - 1; i++) mids.push((all[i] + all[i + 1]) / 2);
  ankers(mids.map(s), 3.6); ankers(mids.map(s), 8.2);
  banden(L, R, [5.9, 6.7, 7.5], all.map(s), 1.05, WIT);
  banden(L, R, [1.6, 2.4], axes.map(s), 1.2, WIT);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, 4.15, prof([[0.08, 0.1], [0.2, 0.2]]), WIT); // tussenlijst boven de benedenramen
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.1], [0.3, 0.22], [0.5, 0.3]]), WIT);
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.07, '5a5750');
  // rode valuiken (2020) boven de verdiepingsvensters
  k.mat('schrijnwerk'); for (const x of all) k.block(s(x) - 0.5, F[1] - 0.45, WALL + 0.05, s(x) + 0.5, F[1] - 0.15, WALL + 0.2, '7a2028');
  for (const f of kap) { // dakkapel: wit kader met raam, plat dak
    const x = s(W * f);
    k.mat('pleister').block(x - 0.75, CB + 0.9, -0.4, x + 0.75, CB + 2.5, WALL + 0.15, WIT);
    k.mat('schrijnwerk').pane(x, CB + 1.1, CB + 2.3, 0.9, { z: WALL + 0.1, colour: 'ece8dc', glass: '2b3438', rows: 2, frame: 0.06 });
    k.mat('dak').block(x - 0.85, CB + 2.5, -0.5, x + 0.85, CB + 2.65, WALL + 0.25, '2e3135');
  }
  if (gevel3) { // Vlaamse trapgevel in het midden (zie RCE: boven de middelste drie traveeën), met twee vensters en een oog
    const xm = R - 1.5, x0 = xm - 2.4, x1 = xm + 2.4; // op de grens met nr. 1 (±1 m over de rand, BAG-grens maximaal)
    const out = gableOutline('trap', { x0, x1, y0: CB, top: CB + 5.3, neck: 0.8, steps: 4 });
    k.mat('baksteen').slab(out, 0, WALL, BRICK, { holes: [...holes([xm - 0.8, xm + 0.8], [CB + 1.5, CB + 2.7], 0.6), ...holes([xm], [CB + 3.3, CB + 4.1], 0.5)] });
    k.mat('schrijnwerk'); for (const x of [xm - 0.8, xm + 0.8]) k.pane(x, CB + 1.5, CB + 2.7, 0.6, { colour: 'ece8dc', glass: '2b3438', rows: 2, frame: 0.06 });
    k.pane(xm, CB + 3.3, CB + 4.1, 0.5, { colour: 'ece8dc', glass: '2b3438', frame: 0.06 });
    k.mat('pleister'); for (const [a, y] of [[2.4, CB + 0.02], [2.0, CB + 1.2], [1.6, CB + 2.2], [1.2, CB + 3.0], [0.8, CB + 4.2]]) k.block(xm - a, y, 0, xm + a, y + 0.1, WALL + 0.05, WIT);
    dak(L, R, CB + 0.5, CB + 3.6, '3f4549');
  } else dak(L, R, CB + 0.5, CB + 3.6, '3f4549');
}

// ── Spilsluizen 1 (BAG 0014100010959146): vijf traveeën, deur met waaier in het midden; Commons 11647376 (2010), Mapillary 491892362088051 (2020). ──
const g1 = gevel('0014100010959146', [-120.3, -307.3], [-111.7, -312.0]);
blok('s1-voor', g1, { deur: 0.5, vensters: [0.1, 0.3, 0.7, 0.9], kap: [0.62] });
// ── Spilsluizen 3 (BAG 0014100010937699): idem, deur aan de westzijde, trapgevel. Geschat: de indeling achter de hoek. ──
const g3 = gevel('0014100010937699', [-129.2, -302.5], [-120.3, -307.3]);
blok('s3-voor', g3, { deur: 0.5, vensters: [0.1, 0.3, 0.7, 0.9], gevel3: true, kap: [0.2] });

// ── Oude Ebbingestraat 86 (BAG 0014100010927587): Art Deco-hoek (donkerbruine baksteen), ronde hoektoren met schoorsteen
//    en neonletters ZAAL / leer- / suede, houten pui. OSM: Barista Cafe (voorheen Food Matterz Cafe, rond zwart bord). ──
const g86 = gevel('0014100010927587', [-75.5, -267.7], [-82.0, -264.3]);
{
  k.node('o86-voor');
  const W = g86.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4a2c25', wood: '7b4d28', glass: '3a4a52', wit: 'e8e4d8' };
  const CB = 10.2, G = [0.6, 3.5], F1 = [4.3, 6.4], F2 = [7.2, 9.3];
  const AX = [3.6, 5.6];
  k.mat('baksteen').slab(rect(L, 0.5, R, CB), 0, WALL, C.brick, { holes: [...holes(AX.map(s), F1, 1.1), ...holes(AX.map(s), F2, 1.1), ...holes([2.5, 4.2, 5.9].map(s), G, 1.4)] });
  k.mat('schrijnwerk');
  for (const x of [2.5, 4.2, 5.9]) k.pane(s(x), G[0], G[1], 1.4, { colour: C.wood, glass: C.glass, cols: 2, transom: 2.7, frame: 0.1 });
  for (const f of [F1, F2]) for (const x of AX) k.pane(s(x), f[0], f[1], 1.1, { colour: C.wit, glass: '2e383d', rows: 2, cols: 2, frame: 0.07 });
  k.mat('pleister');
  for (const f of [F1, F2]) for (const x of AX) { k.block(s(x) - 0.65, f[1], 0, s(x) + 0.65, f[1] + 0.12, WALL + 0.05, C.wit); k.block(s(x) - 0.64, f[0] - 0.09, 0, s(x) + 0.64, f[0], WALL + 0.07, C.wit); }
  k.block(L, 3.5, 0, R, 3.65, WALL + 0.14, '5a3a26'); // houten pui-lijst
  k.mat('natuursteen').block(L, 0, 0, R, 0.6, WALL + 0.07, '1d1d1e');
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.1], [0.3, 0.22], [0.5, 0.3]]), C.wit);
  // ronde hoektoren (oostelijke = linkse kant gezien vanaf de straat) en schoorsteen met neonletters
  const tx = s(0.85);
  k.mat('baksteen').turned(tx, 3.7, -0.35, [[0, 0.95], [6.4, 0.95], [6.4, 0.78]], C.brick, { n: 16 });
  k.mat('schrijnwerk').turned(tx, 3.55, -0.35, [[0, 0.98], [0.18, 0.98]], '1d1d1e', { n: 16 });
  k.mat('pleister').turned(tx, 7.0, -0.35, [[0, 1.02], [0.2, 1.02]], C.wit, { n: 16 }); // ronde lijst
  k.mat('schrijnwerk'); for (const y of [4.7, 7.6]) k.block(tx - 0.3, y, 0.55, tx + 0.3, y + 1.2, 0.62, '2a3338'); // vensters in de toren (plat benaderd)
  k.mat('baksteen').turned(tx, CB + 0.3, -0.35, [[0, 0.62], [3.6, 0.62], [3.6, 0.5]], C.brick, { n: 16 });
  k.mat('neon'); const lz = 0.5;
  for (const [t, y, h] of [['ZAAL', CB + 3.1, 0.55], ['leer-', CB + 2.3, 0.45], ['suede', CB + 1.6, 0.45]]) merkBord(k, t, { x: tx, y, z: lz, w: 1.15, h, tekst: t, bord: false, fg: 'efece0', font: t === 'ZAAL' ? 'archivoBlack' : 'pacifico', depth: 0.04 });
  // ronde zwarte uithang (Food Matterz Cafe op de foto's; OSM nu: Barista Cafe), aan de hoek onder de toren
  const bx = s(1.95), by = 3.1;
  k.mat('ijzer').block(bx - 0.02, by + 0.1, WALL, bx + 0.02, by + 0.14, WALL + 0.62, '2a2a2a');
  k.mat('schrijnwerk').at({ x: bx - 0.03, y: 0, z: WALL + 0.62, yaw: Math.PI / 2 }, () => schijf(k, 0, by, 0, 0.42, '151516', 0.06, 28));
  for (const side of [1, -1]) k.at({ x: bx + side * 0.03, y: 0, z: WALL + 0.62, yaw: side * Math.PI / 2 }, () => { k.mat('neon'); merkBord(k, 'BARISTA CAFE', { x: 0, y: by - 0.1, z: 0.006, w: 0.7, h: 0.2, tekst: 'BARISTA\nCAFE'.split('\n')[0], bord: false, fg: 'f4f1ea', font: 'archivoBlack', depth: 0.008 }); merkBord(k, 'CAFE', { x: 0, y: by - 0.32, z: 0.006, w: 0.4, h: 0.14, tekst: 'CAFE', bord: false, fg: 'f4f1ea', font: 'archivoBlack', depth: 0.008 }); });
  dak(L, R, CB + 0.3, CB + 1.4, '4a4a4c');
}

// ── Spilsluizen 2, 2a (BAG 0014100010927586, gemeentelijk monument): donkere baksteen, houten pui, houten bandraam op de
//    eerste verdieping (Mapillary 290222306166367, 934432890691416), twee witte ramen op de tweede. Geschat: indeling. ──
const g2 = gevel('0014100010927586', [-82.0, -264.3], [-89.1, -260.7]);
{
  k.node('s2-voor');
  const W = g2.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '54322a', wood: '7b4d28', glass: '3a4a52', wit: 'e8e4d8' };
  const CB = 10.2, G = [0.6, 3.5], F1 = [4.2, 6.5], F2 = [7.2, 9.3];
  k.mat('baksteen').slab(rect(L, 0.5, R, CB), 0, WALL, C.brick, { holes: [rect(s(0.7), F1[0], s(W - 0.7), F1[1]), ...holes([2.3, 5.6].map(s), F2, 1.2), ...holes([1.9, 4.0, 6.1].map(s), G, 1.7)] });
  k.mat('schrijnwerk');
  for (const x of [1.9, 4.0, 6.1]) k.pane(s(x), G[0], G[1], 1.7, { colour: C.wood, glass: C.glass, cols: 2, transom: 2.7, frame: 0.1 });
  k.pane(s(W / 2), F1[0], F1[1], W - 1.4, { colour: C.wood, glass: '2e383d', cols: 6, rows: 3, transom: 5.3, frame: 0.1, top: { cols: 6, rows: 1 } }); // bandraam
  for (const x of [2.3, 5.6]) k.pane(s(x), F2[0], F2[1], 1.2, { colour: C.wit, glass: '2e383d', cols: 2, rows: 2, frame: 0.07 });
  k.mat('pleister');
  for (const x of [2.3, 5.6]) { k.block(s(x) - 0.7, F2[1], 0, s(x) + 0.7, F2[1] + 0.12, WALL + 0.05, C.wit); k.block(s(x) - 0.68, F2[0] - 0.09, 0, s(x) + 0.68, F2[0], WALL + 0.07, C.wit); }
  k.mat('schrijnwerk').block(L, 3.5, 0, R, 3.68, WALL + 0.14, '5a3a26');
  k.mat('natuursteen').block(L, 0, 0, R, 0.6, WALL + 0.07, '1d1d1e');
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.1], [0.3, 0.22], [0.5, 0.3]]), C.wit);
  dak(L, R, CB + 0.3, CB + 1.4, '4a4a4c');
}

save('spilsluizen-1', k, [
  { knoop: 's1-voor', bag: '0014100010959146', gevel: g1 },
  { knoop: 's3-voor', bag: '0014100010937699', gevel: g3 },
  { knoop: 'o86-voor', bag: '0014100010927587', gevel: g86 },
  { knoop: 's2-voor', bag: '0014100010927586', gevel: g2 },
], { bron: 'docs/panden/spilsluizen-1.md', append: true });
for (const [n, g] of Object.entries({ g1, g3, g86, g2 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
