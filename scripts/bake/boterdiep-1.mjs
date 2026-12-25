// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Boterdiep, plak 1 (docs/panden/boterdiep-1.md):
//  · Boterdiep 2, 2a, 4 (BAG 0014100010953933): rode baksteen met witte erkerhoek en slagerij De Groene Weg (Mapillary 2020/2021);
//  · Boterdiep 6, 6a (BAG 0014100010939634): laag donkerbruin baksteenhuis onder grijs pannendak;
//  · Boterdiep 8, 8a (BAG 0014100010946900): wit gepleisterd huis met drie boogvensters en rood pannendak;
//  · Nieuwe Ebbingestraat 5 (BAG 0014100010960038): UNO (puntgevel, Commons 2023) met de fotowinkel (pasfoto's) ernaast.
// Niet gebakken (geen foto): Boterdiep 14-9, 14-6, 14-8, 14 (BAG 933651/933653/933652/926611).
// Bakken: node scripts/bake/boterdiep-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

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
await loadMerkFonts();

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
    [[0, 1, 2, 3], [3, 2, 1, 0], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
/** Hoogte van het dakvlak op diepte z (voor dakkapellen). */
const roofY = (y0, y1, ridge, z, uit = 0.35) => y0 + ((WALL + uit - z) / (WALL + uit + ridge)) * (y1 - y0);
/** Dakkapel (wit gepleisterd, plat dak) op het voorvlak van een zadeldak, venster in de voorwand. */
function dormer(x, y0, y1, ridge, w, h, o) {
  const zf = 0.0, base = roofY(y0, y1, ridge, zf) - 0.05;
  k.mat('pleister').block(x - w / 2, base, -1.0, x + w / 2, base + h, zf, o.wit);
  k.mat('dak').block(x - w / 2 - 0.08, base + h, -1.0, x + w / 2 + 0.08, base + h + 0.07, zf + 0.12, o.dak);
  k.pane(x, base + 0.2, base + h - 0.12, w - 0.3, { z: zf - 0.02, colour: o.kozijn, glass: o.glas, cols: 2, rows: 2, frame: 0.05 });
}

// ── Kleuren (herkleur 2026-12-24: baksteen ×1,4 lineair lichter dan de oude, tegen de ~1,6×-shader gekozen waarden; hex = muurkleur overdag) ──
const C = {
  brick24: '8e4530', brick6: '48291f', brickU: '5b3429', brickN: '653932', white: 'b4b0a2', frame: 'cfcab8', glass: '1f2a30',
  roof: '2c3038', tile: '7a3b22', plinth: '2c2f33', dark: '1f2226', sill: '8a8a84',
};

// ═══ Boterdiep 2, 2a, 4 ═══
const g24 = gevel('0014100010953933', [-32, -361.1], [-38.7, -369.5]); // links = zuidoost (hoek 2b), rechts = noordwest (nr. 6)
{
  k.node('b2-4-voor');
  const W = g24.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BR = Math.min(7.7, W - 2.6); // bakstenen deel; rechts de witte erkerhoek
  const Y = { shop: 3.3, fasc: 4.0, e1: [4.7, 6.4], e2: [7.3, 8.9], eave: 9.3, ridge: 11.8 };
  const winX = [s(3.35), s(6.0)];
  // baksteen: boven de pui, gaten voor de vensters
  k.mat('baksteen').slab(rect(L, Y.fasc, s(BR), Y.eave), 0, WALL, C.brick24, {
    holes: [
      rect(s(0.85) - 0.3, Y.e1[0], s(0.85) + 0.3, Y.e1[1] + 0.15),
      ...winX.flatMap((c) => [rect(c - 0.6, Y.e1[0], c + 0.6, Y.e1[1]), rect(c - 0.6, Y.e2[0], c + 0.6, Y.e2[1])]),
    ],
  });
  // witte hoek (gepleisterd) met erker op de eerste verdieping
  const wx = s(BR + (W - BR) / 2);
  k.mat('pleister').slab(rect(s(BR), Y.fasc, R, Y.eave), 0, WALL, C.white, { holes: [rect(wx - 0.6, Y.e2[0], wx + 0.6, Y.e2[1])] });
  k.block(s(BR) + 0.15, Y.e1[0] - 0.25, WALL, R - 0.1, Y.e1[1] + 0.35, WALL + 0.5, C.white); // erker
  k.mat('schrijnwerk');
  k.pane(wx, Y.e1[0], Y.e1[1], W - BR - 0.5, { z: WALL + 0.5, colour: C.frame, glass: C.glass, cols: 3, rows: 2, frame: 0.05 });
  k.pane(s(0.85), Y.e1[0], Y.e1[1] + 0.15, 0.6, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 1, rows: 3, frame: 0.05, arched: 0.25 });
  for (const c of winX) {
    k.pane(c, Y.e1[0], Y.e1[1], 1.2, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
    k.pane(c, Y.e2[0], Y.e2[1], 1.2, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
  }
  k.pane(wx, Y.e2[0], Y.e2[1], 1.2, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
  k.mat('natuursteen');
  for (const c of winX) { k.block(c - 0.7, Y.e1[0] - 0.08, 0, c + 0.7, Y.e1[0], WALL + 0.08, C.sill); k.block(c - 0.7, Y.e2[0] - 0.08, 0, c + 0.7, Y.e2[0], WALL + 0.08, C.sill); }
  // witte kroonlijst
  k.mat('pleister').ledge(L - 0.08, R + 0.08, Y.eave - 0.35, prof([[0.1, 0.1], [0.2, 0.12], [0.35, 0.15]]), C.white, { ends: true });
  // pui: donkere biologische slagerij (De Groene Weg), fascia met groene letters, etalageruiten
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.06, C.plinth);
  k.mat('schrijnwerk');
  const pL = L + 2.0; // links een nis met toegang
  k.pane((pL + R - 0.3) / 2, 0.45, Y.shop, R - 0.3 - pL, { z: WALL - 0.25, colour: C.dark, glass: '2a3a2c', cols: 5, rows: 1, frame: 0.1 });
  k.pane(L + 1.1, 0.0, Y.shop, 1.0, { z: WALL - 0.25, colour: C.dark, glass: '23282a', cols: 1, rows: 1, frame: 0.08, panel: 1.0 });
  k.block(L, Y.shop, 0, R, Y.fasc, WALL + 0.5, C.dark); // diepe donkere fascia
  k.mat('neon');
  letters(k, 'BIOLOGISCHE SLAGERIJ', s(4.6), Y.fasc - 0.38, WALL + 0.5, 5.9, 0.34, { font: 'archivo', colour: '2fa05a', depth: 0.03 });
  letters(k, 'DE GROENE WEG', s(8.6), Y.fasc - 0.38, WALL + 0.5, 2.2, 0.26, { font: 'archivo', colour: 'e6efe2', depth: 0.03 });
  // dak: grijze pannen met twee dakkapellen boven de grote vensters
  saddle(L - 0.1, R + 0.1, Y.eave, Y.ridge, 2.6, 4.6, C.roof, { uit: 0.35 });
  for (const c of winX) dormer(c, Y.eave, Y.ridge, 2.6, 1.3, 1.4, { wit: C.white, dak: C.roof, kozijn: C.frame, glas: C.glass });
}

// ═══ Boterdiep 6, 6a ═══
const g6 = gevel('0014100010939634', [-38.7, -369.5], [-42.3, -373.8]);
{
  k.node('b6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const Y = { e0: [0.5, 2.05], e1: [3.0, 4.55], eave: 5.5, ridge: 7.3 };
  const up = [0.6, 1.95, 3.3, 4.65].map((v) => s(v * W / 5.6));
  k.mat('baksteen').slab(rect(L, 0, R, Y.eave), 0, WALL, C.brick6, {
    holes: [
      rect(up[0] - 0.45, Y.e0[0], up[0] + 0.45, Y.e0[1]), rect(up[1] - 0.4, Y.e0[0] + 0.3, up[1] + 0.4, Y.e0[1]),
      rect(s(4.25 * W / 5.6) - 0.1, 0, s(4.25 * W / 5.6) + 0.9, 2.2),
      ...up.map((c) => rect(c - 0.45, Y.e1[0], c + 0.45, Y.e1[1])),
    ],
  });
  k.mat('schrijnwerk');
  k.pane(up[0], Y.e0[0], Y.e0[1], 0.9, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.05 });
  k.pane(up[1], Y.e0[0] + 0.3, Y.e0[1], 0.8, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.05 });
  k.pane(s(4.25 * W / 5.6) + 0.4, 0, 2.2, 0.8, { z: WALL - 0.05, colour: C.dark, glass: C.glass, panel: 1.0, panelColour: C.dark, frame: 0.07 });
  for (const c of up) k.pane(c, Y.e1[0], Y.e1[1], 0.9, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.05 });
  k.mat('pleister');
  for (const c of up) rim(c - 0.45, Y.e1[0], c + 0.45, Y.e1[1], 0.06, WALL + 0.03, C.white, 0.09);
  rim(up[0] - 0.45, Y.e0[0], up[0] + 0.45, Y.e0[1], 0.06, WALL + 0.03, C.white, 0.09);
  rim(up[1] - 0.4, Y.e0[0] + 0.3, up[1] + 0.4, Y.e0[1], 0.06, WALL + 0.03, C.white, 0.09);
  k.ledge(L - 0.06, R + 0.06, Y.eave - 0.5, prof([[0.08, 0.1], [0.18, 0.18], [0.28, 0.5]]), C.white, { ends: true }); // witte kroonlijst
  k.ledge(L - 0.03, R + 0.03, 2.55, prof([[0.05, 0.12]]), C.white, { ends: true }); // waterlijst tussen de lagen
  // De Groene Weg: twee groene uithangborden naast de deur (foto 2020: groen/wit)
  k.mat('schrijnwerk');
  for (const dx of [2.35, 3.0]) k.block(s(dx * W / 5.6), 0.8, WALL, s(dx * W / 5.6) + 0.55, 1.7, WALL + 0.04, '2f7a45');
  saddle(L - 0.1, R + 0.1, Y.eave, Y.ridge, 2.3, 4.4, C.roof, { uit: 0.3 });
}

// ═══ Boterdiep 8, 8a ═══
const g8 = gevel('0014100010946900', [-42.4, -374], [-46.1, -378.6]);
{
  k.node('b8-voor');
  const W = g8.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const Y = { shop: 2.9, fasc: 3.7, w: [4.2, 6.5], eave: 7.9, ridge: 10.4 };
  const wc = [0.95, 2.95, 4.95].map((v) => s(v * W / 5.9));
  const ww = 1.05, rise = 0.45;
  k.mat('pleister').slab(rect(L, Y.fasc, R, Y.eave), 0, WALL, C.white, {
    holes: wc.map((c) => [[c - ww / 2, Y.w[0]], [c + ww / 2, Y.w[0]], ...k.roundTop(c, Y.w[1] - rise, ww, { n: 6, rise }).reverse()]),
  });
  k.mat('schrijnwerk');
  for (const c of wc) k.pane(c, Y.w[0], Y.w[1], ww, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.05, arched: rise });
  k.mat('pleister');
  for (const c of wc) { // omlijsting: stijlen + boogslag met sluitsteen
    k.block(c - ww / 2 - 0.1, Y.w[0] - 0.1, 0, c - ww / 2, Y.w[1] - rise, WALL + 0.04, C.white);
    k.block(c + ww / 2, Y.w[0] - 0.1, 0, c + ww / 2 + 0.1, Y.w[1] - rise, WALL + 0.04, C.white);
    k.arch(c, Y.w[1] - rise, ww, rise, 0.1, 0, WALL + 0.04, C.white, { n: 6 });
    k.block(c - 0.09, Y.w[1] + 0.02, 0, c + 0.09, Y.w[1] + 0.22, WALL + 0.07, C.frame);
    k.block(c - ww / 2 - 0.14, Y.w[0] - 0.14, 0, c + ww / 2 + 0.14, Y.w[0], WALL + 0.1, C.white);
  }
  k.ledge(L - 0.1, R + 0.1, Y.eave - 0.65, prof([[0.1, 0.1], [0.22, 0.14], [0.34, 0.2], [0.42, 0.3]]), C.white, { ends: true });
  // pui: donkere fascia (zwart), etalage + deur links
  k.mat('natuursteen').block(L + 0.2, 0, 0, R - 0.2, 0.4, WALL + 0.04, C.plinth);
  k.mat('schrijnwerk');
  k.block(L + 0.1, Y.shop, 0, R - 0.1, Y.fasc, WALL + 0.12, C.dark);
  k.pane(L + 0.95, 0.0, Y.shop, 0.95, { z: WALL - 0.05, colour: C.dark, glass: '23282a', panel: 1.1, panelColour: C.dark, frame: 0.07 });
  k.pane((L + 1.55 + R - 0.3) / 2, 0.4, Y.shop, R - 0.3 - (L + 1.55), { z: WALL - 0.12, colour: C.white, glass: '2b3a40', cols: 3, rows: 2, frame: 0.07 });
  k.block(L, 0, 0, L + 0.25, Y.shop, WALL + 0.06, C.white); k.block(R - 0.25, 0, 0, R, Y.shop, WALL + 0.06, C.white); // pilasters
  // rood pannendak met dakkapel
  saddle(L - 0.1, R + 0.1, Y.eave, Y.ridge, 2.4, 4.4, C.tile, { uit: 0.42 });
  dormer(s(2.5 * W / 5.9), Y.eave, Y.ridge, 2.4, 1.3, 1.5, { wit: C.white, dak: C.roof, kozijn: C.frame, glas: C.glass });
}

// ═══ Nieuwe Ebbingestraat 5: UNO en de fotowinkel ═══
const gU0 = gevel('0014100010960038', [-109.2, -350.2], [-98, -357.2]); // links = west (UNO), rechts = oost (pasfoto's)
// niet-convexe BAG-footprint: gevel() rekent 2,6 m uitsteek uit (zie docs/panden/poststraat-1.md); vaste 12 cm
const gU = { ...gU0, uit: 0.12, anker: [gU0.anker[0] - gU0.normaal[0] * (gU0.uit - 0.12), gU0.anker[1] - gU0.normaal[1] * (gU0.uit - 0.12)] };
{
  k.node('uno-voor');
  const W = gU.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const U = Math.min(7.0, W - 3); // breedte van het UNO-deel
  const Y = { fasc: 4.65, f1: [4.95, 7.6], f2: [8.85, 11.55], gable: 12.2, top: 15.0 };
  const winC = [1.15, 3.35, 5.5].map((v) => s(v * U / 7.0));
  // UNO: bakstenen puntgevel met zes vensters en rond zolderluik
  const holes = winC.flatMap((c) => [rect(c - 0.7, Y.f1[0], c + 0.7, Y.f1[1]), rect(c - 0.7, Y.f2[0], c + 0.7, Y.f2[1])]);
  k.mat('baksteen').slab(rect(L, Y.fasc, s(U), Y.gable), 0, WALL, C.brickU, { holes });
  const cx = s(U / 2);
  const oeil = Array.from({ length: 10 }, (_, i) => [cx + 0.5 * Math.cos((i / 10) * 6.283), Y.gable + 1.0 + 0.5 * Math.sin((i / 10) * 6.283)]);
  k.slab([[L, Y.gable - 0.01], [s(U), Y.gable - 0.01], [cx, Y.top]], 0, WALL, C.brickU, { holes: [oeil] });
  k.mat('schrijnwerk');
  k.pane(cx, Y.gable + 0.45, Y.gable + 1.55, 1.0, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.05 });
  for (const c of winC) {
    k.pane(c, Y.f1[0], Y.f1[1], 1.4, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
    k.pane(c, Y.f2[0], Y.f2[1], 1.4, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.07 });
  }
  k.mat('natuursteen');
  for (const c of winC) for (const y of [Y.f1[0], Y.f2[0]]) k.block(c - 0.85, y - 0.1, 0, c + 0.85, y, WALL + 0.1, C.sill);
  k.block(L, Y.fasc, 0, s(U), Y.fasc + 0.1, WALL + 0.08, C.sill);
  // gele/rode puntgevelrand: witte windborden langs de helling
  k.mat('pleister');
  k.rod([L, Y.gable, WALL + 0.05], [cx, Y.top, WALL + 0.05], 0.05, C.white, { n: 4, caps: false });
  k.rod([s(U), Y.gable, WALL + 0.05], [cx, Y.top, WALL + 0.05], 0.05, C.white, { n: 4, caps: false });
  // pui UNO: antraciet, vouwdeuren, rode letters op de fascia
  k.mat('schrijnwerk');
  k.block(L, 3.55, 0, s(U), Y.fasc, WALL + 0.1, C.dark); k.block(L, 0, 0, L + 0.8, 3.55, WALL + 0.1, C.dark); k.block(s(U) - 0.8, 0, 0, s(U), 3.55, WALL + 0.1, C.dark);
  k.pane(s(U / 2), 0.15, 3.55, U - 1.6, { z: WALL + 0.02, colour: '2a2e34', glass: '2d2a28', cols: 5, rows: 1, frame: 0.09 });
  for (const x0 of [L + 0.05, s(U) - 0.75]) k.block(x0, 0.9, WALL + 0.1, x0 + 0.7, 2.6, WALL + 0.13, 'a22a1c'); // posters
  k.mat('neon');
  letters(k, 'UNO', cx, 4.1, WALL + 0.1, 3.0, 1.05, { font: 'archivoBlack', colour: 'd23a22', depth: 0.06 });
  k.mat('schrijnwerk').block(L + 0.12, 5.2, WALL, L + 0.5, 6.4, WALL + 0.6, 'f0eee8'); // klein uithangbord UNO
  k.mat('neon'); letters(k, 'UNO', L + 0.31, 5.8, WALL + 0.6, 0.34, 0.3, { font: 'archivoBlack', colour: 'd23a22', depth: 0.01 });
  // buurman (pasfoto's, Foto Bouchier): lagere baksteengevel met erker, donkere fascia, pannendak met dakkapel
  const N0 = s(U), N1 = R, NW = N1 - N0;
  const YN = { fasc: 3.8, e1: [4.7, 6.8], e2: [8.0, 10.0], eave: 10.9, ridge: 13.8 };
  const nc = [0.9, 2.55, 4.2].map((v) => N0 + v * NW / 6.2);
  k.mat('baksteen').slab(rect(N0, YN.fasc, N1, YN.eave), 0, WALL, C.brickN, { holes: nc.map((c) => rect(c - 0.35, YN.e2[0], c + 0.35, YN.e2[1])) });
  k.mat('pleister').block(N0 + 0.3, YN.e1[0] - 0.1, WALL, N1 - 0.3, YN.e1[1] + 0.1, WALL + 0.45, C.white); // erker
  k.mat('schrijnwerk').pane((N0 + N1) / 2, YN.e1[0], YN.e1[1], NW - 0.8, { z: WALL + 0.45, colour: C.frame, glass: C.glass, cols: 3, rows: 2, frame: 0.05 });
  for (const c of nc) k.pane(c, YN.e2[0], YN.e2[1], 0.7, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.05 });
  k.mat('schrijnwerk').block(N0, 3.0, 0, N1, YN.fasc, WALL + 0.08, C.dark); k.block(N0, 0, 0, N0 + 0.3, 3.0, WALL + 0.08, C.dark); k.block(N1 - 0.3, 0, 0, N1, 3.0, WALL + 0.08, C.dark);
  k.pane((N0 + N1) / 2, 0.15, 3.0, NW - 0.5, { z: WALL + 0.02, colour: '23262a', glass: '33302c', cols: 3, rows: 1, frame: 0.08 });
  k.mat('neon');
  letters(k, "pasfoto's", (N0 + N1) / 2, 3.45, WALL + 0.08, NW - 0.8, 0.36, { font: 'archivoBlack', colour: 'e8c020', depth: 0.03 });
  k.mat('schrijnwerk').block(N0 + 0.25, 4.2, WALL, N0 + 0.25 + 0.15, 5.2, WALL + 0.95, '1f8a46'); // uithangbord FUJI PRINT
  k.mat('pleister').ledge(N0, N1 + 0.05, YN.eave - 0.45, prof([[0.08, 0.1], [0.2, 0.18], [0.32, 0.45]]), C.white, { ends: true });
  saddle(N0, N1 + 0.05, YN.eave, YN.ridge, 3.0, 5.6, C.roof, { uit: 0.35 });
  dormer((N0 + N1) / 2 + 0.6, YN.eave, YN.ridge, 3.0, 1.3, 1.4, { wit: C.white, dak: C.roof, kozijn: C.frame, glas: C.glass });
  k.mat('baksteen').block(N0 + 0.05, YN.eave + 0.5, -1.0, N0 + 0.75, YN.ridge + 1.3, -0.3, C.brickN); // schoorsteen op de scheidingsmuur
}

const delen = [
  { knoop: 'b2-4-voor', bag: '0014100010953933', gevel: g24 },
  { knoop: 'b6-voor', bag: '0014100010939634', gevel: g6 },
  { knoop: 'b8-voor', bag: '0014100010946900', gevel: g8 },
  { knoop: 'uno-voor', bag: '0014100010960038', gevel: gU },
];
save('boterdiep-1', k, delen, { bron: 'docs/panden/boterdiep-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
