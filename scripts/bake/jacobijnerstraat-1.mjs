// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Jacobijnerstraat, plak 1 (docs/panden/jacobijnerstraat-1.md):
//  · Oude Ebbingestraat 39 / Jacobijnerstraat 2-4b (BAG 0014100010927614): hoekpand 1661 met klokgevel aan de Oude Ebbingestraat
//    (Commons LG-Groningen 161/162, 2013) en de lange zuidgevel aan de Jacobijnerstraat (hoekpand + lager stuk, geschat);
//  · Jacobijnerstraat 3, 5 (BAG 0014100010953390): kantoorblok 1962 met open pijlergalerij (Mapillary 2020, schuin);
//  · Jacobijnerstraat 12 (BAG 0014100010913465): Spaarbank-Leesbibliotheek 1863, blokvormig onder schilddak (Mapillary 2020).
// Bakken: node scripts/bake/jacobijnerstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, gableOutline, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadBakeFont } from './ttf.mjs';

const k = createKit();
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
const serif = await loadBakeFont('playfair');
const sans = await loadBakeFont('archivo');

/** Omlijsting (vier stroken) om een gat; opening blijft vrij. */
function rim(x0, y0, x1, y1, band, z1, col, sill = band) {
  k.block(x0 - band, y0 - sill, 0, x0, y1 + band, z1, col);
  k.block(x1, y0 - sill, 0, x1 + band, y1 + band, z1, col);
  k.block(x0, y1, 0, x1, y1 + band, z1, col);
  k.block(x0 - band * 0.5, y0 - sill, 0, x1 + band * 0.5, y0, z1 + 0.05, col);
}
/** Zadeldak met nok evenwijdig aan de gevel: voorvlak van de goot (y0) naar de nok (y1) op diepte `ridge`, achtervlak terug tot `diep`. */
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.35 } = {}) {
  const f = WALL + uit;
  k.mat('dak').add([[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
/** Zonnescherm: schuin doek van de gevel (y1) naar de rand (y0, uit). */
function awning(x0, x1, y1, y0, uit, col, zs = WALL) {
  k.mat('schrijnwerk').add([[x0, y1, zs], [x1, y1, zs], [x1, y0, zs + uit], [x0, y0, zs + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y0 - 0.22, zs + uit - 0.03, x1, y0, zs + uit, col); // valance
}

// ── Kleuren (hex = kleur overdag (compensatie oude shader teruggedraaid, herkleur 2026-12-25) ) ──
const C = { brick: '613427', brickD: '502b22', white: 'b9b5a6', glass: '1f2a30', frame: 'cfcab8', roof: '2c3038', plinth: '3a3532', gold: '6d5a2a', fascia: '8d835f', awn: 'cbc4ae' };
const oeb = gevel('0014100010927614', [4, -107], [6.9, -99.6]);   // links = noord, rechts = hoek
const jac = gevel('0014100010927614', [6.9, -99.6], [42.8, -112.6]); // links = hoek (west), rechts = oost

// ── Oude Ebbingestraat 39: klokgevel (west) ──
{
  k.node('e39-west');
  const W = oeb.breedte, L = -W / 2, R = W / 2;
  const s = (f) => L + f * W;
  const Y = { shop: 3.5, fasc: 4.6, f1: 8.5, f2: 11.5, top: 13.9 };
  const win1 = [0.2, 0.47, 0.775].map((f) => s(f)), win2 = s(0.47);
  const holes = [
    ...win1.map((c) => rect(c - 0.7, 5.5, c + 0.7, 8.0)),
    rect(win2 - 0.65, 9.0, win2 + 0.65, 11.0),
  ];
  // ondergevel: baksteenpijlers links en op de hoek; winkelpui ertussen
  k.mat('baksteen').slab(rect(L, Y.fasc, R, Y.f2), 0, WALL, C.brick, { holes });
  k.block(L, 0, 0, L + 0.55, Y.fasc, WALL, C.brick);
  k.block(R - 0.9, 0, 0, R, Y.fasc, WALL, C.brick);
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.05, C.plinth);
  // pui: etalageglas, drie leaded bovenlichten, fascia
  k.mat('schrijnwerk');
  const px0 = L + 0.55, px1 = R - 0.9;
  k.pane((px0 + px1) / 2, 0.5, Y.shop - 0.1, px1 - px0, { z: WALL - 0.3, colour: '3a2e22', glass: C.glass, cols: 3, rows: 1, frame: 0.1 });
  for (let i = 0; i < 3; i++) {
    const a = px0 + ((px1 - px0) * i) / 3, b = px0 + ((px1 - px0) * (i + 1)) / 3;
    k.pane((a + b) / 2, Y.shop, Y.fasc - 0.55, b - a - 0.05, { z: WALL - 0.12, colour: C.frame, glass: '2e3b40', cols: 3, rows: 1, frame: 0.05, bar: 0.03 });
  }
  k.mat('pleister').block(L, Y.fasc - 0.55, 0, R, Y.fasc, WALL + 0.06, C.fascia);
  k.sign('KLEEDING N.C.HENSEN NAAR MAAT', (L + R) / 2 - 0.2, Y.fasc - 0.45, WALL + 0.06, { font: serif, size: 0.3, depth: 0.025, colour: C.gold, width: W - 1.5, curveSegments: 1 });
  // zonneschermen (Coffee Company): crème doek, tekst op de valance
  for (let i = 0; i < 3; i++) {
    const a = px0 + 0.1 + ((px1 - px0 - 0.2) * i) / 3, b = px0 + 0.1 + ((px1 - px0 - 0.2) * (i + 1)) / 3 - 0.08;
    awning(a, b, 3.3, 2.65, 1.5, C.awn);
    if (i === 1) k.sign('Coffee Company', (a + b) / 2, 2.5, WALL + 1.53, { font: sans, size: 0.12, depth: 0.012, colour: '4a3a2a', width: b - a - 0.3, curveSegments: 1 });
  }
  // verdiepingen: witte omlijstingen, zandsteen-/stucbanden
  k.mat('pleister');
  for (const c of win1) rim(c - 0.7, 5.5, c + 0.7, 8.0, 0.14, WALL + 0.04, C.white, 0.2);
  rim(win2 - 0.65, 9.0, win2 + 0.65, 11.0, 0.14, WALL + 0.04, C.white, 0.2);
  for (const [y, h] of [[Y.fasc, 0.28], [Y.f1 - 0.25, 0.3]]) k.block(L - 0.04, y, 0, R + 0.04, y + h, WALL + 0.07, C.white);
  for (const c of win1) k.block(c - 0.85, 5.3, WALL, c + 0.85, 5.5, WALL + 0.1, C.white); // gestucte festoenen onder de vensters (vereenvoudigd)
  k.mat('schrijnwerk');
  for (const c of win1) k.pane(c, 5.5, 8.0, 1.4, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  k.pane(win2, 9.0, 11.0, 1.3, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  k.mat('pleister').ledge(L - 0.1, R + 0.1, Y.f2 - 0.3, prof([[0.1, 0.1], [0.22, 0.12], [0.32, 0.16]]), C.white, { ends: true });
  // klokgevel met witte rolwerkoren en rond venster
  const g = gableOutline('klok', { x0: L + 0.45, x1: R - 0.45, y0: Y.f2 - 0.12, top: Y.top, neck: 2.3, waist: 1.5, n: 8 });
  k.mat('baksteen').slab(g, 0, WALL, C.brick);
  k.mat('pleister');
  for (let i = 0; i < g.length; i++) { // witte rand op de klokvorm
    const a = g[i], b = g[(i + 1) % g.length];
    if (a[1] < Y.f2) continue;
    k.rod([a[0], a[1], WALL + 0.06], [b[0], b[1], WALL + 0.06], 0.1, C.white, { n: 4, caps: false });
  }
  const cx = (L + R) / 2;
  k.mat('schrijnwerk').pane(cx, 11.9, 13.0, 1.0, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
  k.mat('baksteen'); // het gat: venster staat in een baksteenvlak met witte omlijsting
  k.mat('pleister'); rim(cx - 0.5, 11.9, cx + 0.5, 13.0, 0.12, WALL + 0.04, C.white, 0.15);
  k.mat('glas').add(Array.from({ length: 10 }, (_, i) => [cx + 0.34 * Math.cos((i / 10) * 6.283), 13.1 + 0.34 * Math.sin((i / 10) * 6.283), WALL + 0.03]), [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]], C.glass);
  k.mat('pleister').block(cx - 0.6, Y.top - 0.05, 0, cx + 0.6, Y.top + 0.25, WALL + 0.1, C.white); // top
}

// ── Jacobijnerstraat 2-4b: lange zuidgevel ──
{
  k.node('j2-zuid');
  const W = jac.breedte, L = -W / 2, R = W / 2;
  const A = 19.5; // lengte hoekpand; daarna lager stuk (4a/4b), geschat
  const s = (v) => L + v;
  const EAVE_A = 9.0, EAVE_B = 7.8;
  // hoekpand
  const wa = Array.from({ length: 7 }, (_, i) => 2.1 + i * 2.6);
  const holesA = wa.map((c) => rect(s(c) - 0.6, 5.4, s(c) + 0.6, 8.0));
  k.mat('baksteen').slab(rect(L, 4.5, s(A), EAVE_A), 0, WALL, C.brick, { holes: holesA });
  k.block(L, 0, 0, L + 0.5, 4.5, WALL, C.brick);
  k.block(s(A) - 0.4, 0, 0, s(A), 4.5, WALL, C.brick);
  // lager stuk: baksteen donkerder, drie lagen
  const wb = Array.from({ length: 6 }, (_, i) => A + 1.8 + i * 2.7);
  const holesB = [];
  for (const c of wb) { holesB.push(rect(s(c) - 0.55, 5.0, s(c) + 0.55, 6.8)); }
  k.slab(rect(s(A), 3.8, R, EAVE_B), 0, WALL, C.brickD, { holes: holesB });
  k.block(s(A), 0, 0, R, 3.8, WALL, C.brickD);
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.05, C.plinth);
  // pui hoekpand
  k.mat('schrijnwerk');
  const px0 = L + 0.5, px1 = s(A) - 0.4;
  k.pane((px0 + px1) / 2, 0.5, 3.4, px1 - px0, { z: WALL - 0.3, colour: '3a2e22', glass: C.glass, cols: 6, rows: 1, frame: 0.1 });
  const n3 = 9, bw = (px1 - px0) / n3;
  for (let i = 0; i < n3; i++) k.pane(px0 + bw * (i + 0.5), 3.5, 3.95, bw - 0.05, { z: WALL - 0.12, colour: C.frame, glass: '2e3b40', cols: 2, rows: 1, frame: 0.04, bar: 0.025 });
  k.mat('pleister').block(L, 3.95, 0, s(A), 4.5, WALL + 0.06, C.fascia);
  for (let i = 0; i < 3; i++) {
    const a = px0 + 0.2 + ((px1 - px0 - 0.4) * i) / 3, b = px0 + 0.2 + ((px1 - px0 - 0.4) * (i + 1)) / 3 - 0.1;
    awning(a, b, 3.35, 2.7, 1.5, C.awn);
  }
  // vensters
  for (const c of wa) {
    k.mat('pleister'); rim(s(c) - 0.6, 5.4, s(c) + 0.6, 8.0, 0.12, WALL + 0.04, C.white, 0.16);
    k.mat('schrijnwerk').pane(s(c), 5.4, 8.0, 1.2, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
  }
  k.mat('pleister').block(L, 4.5, 0, s(A), 4.72, WALL + 0.06, C.white);
  for (const c of wb) {
    k.mat('pleister'); rim(s(c) - 0.55, 5.0, s(c) + 0.55, 6.8, 0.1, WALL + 0.03, C.frame, 0.12);
    k.mat('schrijnwerk').pane(s(c), 5.0, 6.8, 1.1, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.05 });
  }
  // lager stuk: bescheiden winkelpui met schermen
  k.mat('schrijnwerk').pane(s(A + 2.2 + (W - A - 2.4) / 2), 0.5, 3.1, W - A - 2.4, { z: WALL - 0.2, colour: '2f2a26', glass: C.glass, cols: 5, rows: 1, frame: 0.1 });
  // goten en daken
  k.mat('pleister').ledge(L - 0.1, s(A), EAVE_A - 0.3, prof([[0.12, 0.1], [0.3, 0.12], [0.42, 0.2]]), C.white, { ends: true });
  k.ledge(s(A), R + 0.05, EAVE_B - 0.2, prof([[0.1, 0.08], [0.22, 0.12]]), C.white, { ends: true });
  saddle(L - 0.1, s(A), EAVE_A + 0.1, 12.8, 4.0, 7.5, C.roof, { uit: 0.35 });
  saddle(s(A), R + 0.05, EAVE_B + 0.05, 11.0, 3.2, 6.4, '5a2c22', { uit: 0.25 });
  for (const c of [3.5, 14.5]) k.mat('baksteen').block(s(c) - 0.3, 10.0, -2.3, s(c) + 0.3, 12.8, -1.7, C.brickD); // schoorstenen
}

// ── Jacobijnerstraat 3, 5 (1962) ──
const jg = gevel('0014100010953390', [35, -103], [58, -111]);
{
  k.node('j3-noord');
  const W = jg.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BRICK = '843b2d', CON = '8e8c86';
  // open galerij: pijlers + dichte kaart; achterwand van glas
  const cols = []; for (let x = 1.8; x < W - 1; x += 3.7) cols.push(x);
  k.mat('natuursteen');
  for (const c of cols) k.block(s(c) - 0.25, 0, -0.1, s(c) + 0.25, 4.0, 0.5, CON); // pijlers voor de glaswand (de BAG-schil staat op de gevellijn)
  k.block(L, 3.7, -0.1, R, 4.4, 0.45, CON); // betonnen balk
  k.mat('schrijnwerk').pane((L + R) / 2, 0, 3.6, W - 0.2, { z: 0.0, colour: '23282b', glass: C.glass, cols: 8, rows: 1, frame: 0.1 });
  // verdiepingen: baksteen met doorlopende vensterbanden
  const holes = [];
  for (let fl = 0; fl < 3; fl++) for (let x = 0.7; x < W - 1.2; x += 2.45) holes.push(rect(s(x), 4.8 + fl * 2.7, s(x + 1.45), 6.5 + fl * 2.7));
  k.mat('baksteen').slab(rect(L, 4.4, R, 12.9), 0, WALL, BRICK, { holes });
  k.mat('natuursteen').block(L - 0.05, 12.6, 0, R + 0.05, 13.0, 0.4, CON);
  for (let fl = 0; fl < 3; fl++) for (let x = 0.7; x < W - 1.2; x += 2.45) {
    k.mat('schrijnwerk').pane(s(x + 0.725), 4.8 + fl * 2.7, 6.5 + fl * 2.7, 1.45, { z: WALL - 0.1, colour: '3b3f42', glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
  }
  k.mat('natuursteen'); for (let fl = 0; fl < 3; fl++) k.block(L, 4.4 + fl * 2.7 + 0.2, 0, R, 4.4 + fl * 2.7 + 0.3, 0.1, CON);
}
const jg2 = gevel('0014100010953390', [58, -111], [71, -115]);
{
  k.node('j5-noordoost');
  const W = jg2.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BRICK = '843b2d', CON = '8e8c86';
  k.mat('natuursteen'); for (const c of [1.2, 4.9, 8.6, 12.0]) k.block(s(c) - 0.25, 0, -0.1, s(c) + 0.25, 4.0, 0.5, CON);
  k.block(L, 3.7, -0.1, R, 4.4, 0.45, CON);
  k.mat('schrijnwerk').pane((L + R) / 2, 0, 3.6, W - 0.2, { z: 0.0, colour: '23282b', glass: C.glass, cols: 5, rows: 1, frame: 0.1 });
  const holes = [];
  for (let fl = 0; fl < 3; fl++) for (let x = 0.7; x < W - 1.2; x += 2.45) holes.push(rect(s(x), 4.8 + fl * 2.7, s(x + 1.45), 6.5 + fl * 2.7));
  k.mat('baksteen').slab(rect(L, 4.4, R, 12.9), 0, WALL, BRICK, { holes });
  k.mat('natuursteen').block(L - 0.05, 12.6, 0, R + 0.05, 13.0, 0.4, CON);
  for (let fl = 0; fl < 3; fl++) for (let x = 0.7; x < W - 1.2; x += 2.45)
    k.mat('schrijnwerk').pane(s(x + 0.725), 4.8 + fl * 2.7, 6.5 + fl * 2.7, 1.45, { z: WALL - 0.1, colour: '3b3f42', glass: C.glass, cols: 2, rows: 1, frame: 0.06 });
}

// hoek/oostvleugel van het blok (grote raam + mozaïek op de foto; geschat)
const jw = [gevel('0014100010953390', [71, -115], [72, -112]), gevel('0014100010953390', [72, -112], [76, -112]), gevel('0014100010953390', [76, -112], [76, -106])];
['j5-hoek', 'j5-noord2', 'j5-oost'].forEach((nm, i) => {
  k.node(nm);
  const W = jw[i].breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').slab(rect(L, 0.3, R, 12.9), 0, WALL, '843b2d', i === 2 ? { holes: [rect(-1.6, 4.9, 1.6, 8.0), rect(-1.6, 8.6, 1.6, 11.7)] } : {});
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.05, '8e8c86');
  k.block(L - 0.05, 12.6, 0, R + 0.05, 13.0, 0.4, '8e8c86');
  if (i === 2) for (const [a, b] of [[4.9, 8.0], [8.6, 11.7]]) k.mat('schrijnwerk').pane(0, a, b, 3.2, { z: WALL - 0.1, colour: '3b3f42', glass: C.glass, cols: 2, rows: 1, frame: 0.08 });
});

// ── Jacobijnerstraat 12 (Spaarbank-Leesbibliotheek, 1863) ──
const j12 = gevel('0014100010913465', [65.5, -120.3], [71.2, -122.1]);
{
  k.node('j12-zuid');
  const W = j12.breedte, L = -W / 2, R = W / 2;
  const EAVE = 8.2;
  const wc = -1.0;
  k.mat('baksteen').slab(rect(L, 0.5, R, EAVE), 0, WALL, '573129', { holes: [[[wc - 0.45, 1.4], [wc + 0.45, 1.4], ...k.roundTop(wc, 3.3, 0.9, { n: 6, rise: 0.25 })]] });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.3, WALL + 0.05, C.plinth);
  k.mat('pleister');
  k.block(L - 0.05, EAVE - 1.5, 0, R + 0.05, EAVE, WALL + 0.06, C.white); // brede lijstvlak
  // omlijste ingang/venster, brede kroonlijst met consoles
  k.block(wc - 0.6, 1.25, 0, wc + 0.6, 1.4, WALL + 0.12, C.white);
  k.ledge(L - 0.12, R + 0.12, EAVE - 0.1, prof([[0.12, 0.2], [0.3, 0.25], [0.5, 0.3], [0.62, 0.35]]), C.white, { ends: true });
  for (let x = L + 0.15; x < R; x += 0.7) k.block(x, EAVE - 0.55, WALL + 0.05, x + 0.14, EAVE - 0.1, WALL + 0.32, C.white);
  k.mat('schrijnwerk').pane(wc, 1.4, 3.3, 0.9, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 4, frame: 0.06, arched: 0.25 });
  // schilddak (grijsblauw)
  saddle(L - 0.12, R + 0.12, EAVE + 0.4, 11.3, 2.5, 5.0, '7d8590', { uit: 0.5 });
}

const delen = [
  { knoop: 'e39-west', bag: '0014100010927614', gevel: oeb },
  { knoop: 'j2-zuid', bag: '0014100010927614', gevel: jac },
  { knoop: 'j3-noord', bag: '0014100010953390', gevel: jg },
  { knoop: 'j5-noordoost', bag: '0014100010953390', gevel: jg2 },
  { knoop: 'j5-hoek', bag: '0014100010953390', gevel: jw[0] },
  { knoop: 'j5-noord2', bag: '0014100010953390', gevel: jw[1] },
  { knoop: 'j5-oost', bag: '0014100010953390', gevel: jw[2] },
  { knoop: 'j12-zuid', bag: '0014100010913465', gevel: j12 },
];
save('jacobijnerstraat-1', k, delen, { bron: 'docs/panden/jacobijnerstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
