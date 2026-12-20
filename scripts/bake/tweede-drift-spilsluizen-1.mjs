// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Tweede Drift Spilsluizen, plak 1 (docs/panden/tweede-drift-spilsluizen-1.md): de twee hoekpanden aan de Hardewikerstraat
// (nr. 31 = rm 18494, puntgevel + zijgevel aan de TDS; nr. 29 = rm 18493, wit/baksteen met houten pui) en Tweede Drift
// Spilsluizen 2/2a (crème stuc met dakkapel). Overige adressen: geen foto, niet gebakken.
// Bakken: node scripts/bake/tweede-drift-spilsluizen-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden),
// y omhoog, z naar buiten. s(v) = afstand vanaf de linkerhoek. Maten: Commons 10415622/10425652 (2010), RCE 20093882-4 (1976),
// Mapillary 815461329079665/291295705936225 (2018) op de BAG-breedte geschaald.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const ID31 = '0014100010934580', ID29 = '0014100010944429', ID2 = '0014100010934579';

const C = {
  brick: '4e2b25', brickDark: '3c211c', cream: 'e0d9c4', creamDark: 'c9c2ac', wit: 'e9e4d4', plint: '1f1f21', olijf: '6b6a3d', oker: '7d5c24',
  glas: '27323a', deur: '16201a', dak31: '86452e', dak29: '35363a', groen: '2a3d30', steen: '8a877f',
};

/** Dakvlak vanaf de goot (y0) naar achteren/omhoog tot de nok (top), ≥ 2 m diep zodat fitShells de helling volgt. */
function dak(L, R, y0, top, col, diep) {
  k.mat('dak').add([[L - 0.1, y0, WALL + 0.3], [R + 0.1, y0, WALL + 0.3], [R + 0.1, top, WALL + 0.3 - diep], [L - 0.1, top, WALL + 0.3 - diep]], [[0, 1, 2, 3]], col);
}

// ═══ Hardewikerstraat 31, puntgevel (BAG 0014100010934580, rm 18494) ═══
// Foto 2010/1976: baksteen, paneeldeur met gesneden bovenlicht (links), hoog schuifraam met witte omlijsting, erboven een dichtgezet
// luik/venster; de gevel loopt als schuine puntgevel (vlechtingen, toppilaster) af naar de TDS-zijde.
const g31 = gevel(ID31, [-169, -192.8], [-165.5, -194.4]);
const EAVE31 = 3.75, TOP31 = 8.0;
{
  k.node('h31-voor');
  const W = g31.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const door = [0.12, 0.97], win = [1.45, 2.65], luik = [0.12, 0.97];
  const holes = [rect(s(door[0]), 0.1, s(door[1]), 2.95), rect(s(win[0]), 0.75, s(win[1]), 3.0), rect(s(luik[0]), 3.15, s(luik[1]), 6.0)];
  k.mat('baksteen').slab([[L, 0], [R, 0], [R, EAVE31], [s(0.55), TOP31], [s(0.55), TOP31 + 0.5], [L, TOP31 + 0.5]], 0, WALL, C.brick, { holes });
  // toppilaster met kroonblokje (consoles), witte dorpel onder het raam, ontlastingsboog boven de deur
  k.mat('natuursteen');
  k.block(L - 0.03, TOP31 + 0.5, WALL - 0.03, s(0.6), TOP31 + 0.62, WALL + 0.1, C.steen);
  k.block(L - 0.03, TOP31 - 0.55, WALL - 0.02, s(0.62), TOP31 - 0.4, WALL + 0.1, C.steen);
  k.block(s(win[0]) - 0.1, 0.65, WALL - 0.02, s(win[1]) + 0.1, 0.75, WALL + 0.12, C.wit);
  k.block(s(luik[0]) - 0.08, 6.0, WALL - 0.02, s(luik[1]) + 0.08, 6.1, WALL + 0.07, C.wit);
  k.arch(s((door[0] + door[1]) / 2), 3.05, 1.0, 0.18, 0.1, WALL - 0.02, WALL + 0.04, C.wit);
  // kozijnen: deur met gesneden bovenlicht, schuifraam 2×3 + 2×3, dichtgezet luik met ruit
  k.pane(s((door[0] + door[1]) / 2), 0.1, 2.95, door[1] - door[0], { z: WALL - 0.08, colour: C.wit, glass: C.glas, cols: 1, rows: 1, transom: 2.4, top: { cols: 3, rows: 1 }, frame: 0.09, panel: 2.5, panelColour: C.deur });
  k.pane(s((win[0] + win[1]) / 2), 0.75, 3.0, win[1] - win[0], { z: WALL - 0.08, colour: C.wit, glass: C.glas, cols: 2, rows: 3, transom: 1.9, top: { cols: 2, rows: 3 }, frame: 0.08 });
  k.pane(s((luik[0] + luik[1]) / 2), 3.15, 6.0, luik[1] - luik[0], { z: WALL - 0.08, colour: C.wit, glass: C.glas, cols: 2, rows: 2, transom: 4.6, panel: 4.5, panelColour: '5a4636', frame: 0.07 });
  k.mat('natuursteen').block(s(door[0]) - 0.12, 0, WALL - 0.02, s(door[1]) + 0.12, 0.1, WALL + 0.16, C.steen); // stoepje
}
// ═══ Hardewikerstraat 31, zijgevel aan de Tweede Drift (5,0 m): laag deel met witte kroonlijst, schuifraam, klein raam en deur ═══
const g31t = gevel(ID31, [-165.5, -194.4], [-167.7, -198.9]);
{
  k.node('h31-tds');
  const W = g31t.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const win = [0.35, 1.5], klein = [3.0, 3.55], deur = [4.15, 4.9];
  const holes = [rect(s(win[0]), 0.85, s(win[1]), 3.0), rect(s(klein[0]), 1.75, s(klein[1]), 2.4), rect(s(deur[0]), 0.1, s(deur[1]), 2.55)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE31), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(s(win[0]) - 0.1, 0.75, WALL - 0.02, s(win[1]) + 0.1, 0.85, WALL + 0.12, C.wit);
  k.pane(s((win[0] + win[1]) / 2), 0.85, 3.0, win[1] - win[0], { z: WALL - 0.08, colour: C.wit, glass: C.glas, cols: 2, rows: 3, transom: 1.95, top: { cols: 2, rows: 3 }, frame: 0.08 });
  k.pane(s((klein[0] + klein[1]) / 2), 1.75, 2.4, klein[1] - klein[0], { z: WALL - 0.08, colour: C.wit, glass: C.glas, cols: 1, rows: 1, frame: 0.06 });
  k.pane(s((deur[0] + deur[1]) / 2), 0.1, 2.55, deur[1] - deur[0], { z: WALL - 0.08, colour: C.cream, glass: C.glas, cols: 1, rows: 1, transom: 1.9, panel: 1.9, panelColour: C.deur, frame: 0.07 });
  k.mat('pleister').ledge(L - 0.1, R + 0.05, EAVE31 - 0.34, prof([[0.1, 0.08], [0.22, 0.14], [0.34, 0.2]]), C.wit);
  dak(L, R, EAVE31 + 0.0, TOP31, C.dak31, 3.5);
  // schoorsteen met stalen kap (foto: halfronde kap)
  k.mat('baksteen').block(s(0.4), 5.0, -1.8, s(1.1), 8.1, -1.1, C.brickDark);
  k.mat('ijzer').block(s(0.35), 8.1, -1.9, s(1.15), 8.45, -1.0, '6b7074');
}

// ═══ Tweede Drift Spilsluizen 2/2a (BAG 0014100010934579): crème stuc, deur + twee ramen, dakkapel ═══
const g2 = gevel(ID2, [-167.7, -198.9], [-169.7, -203.2]);
{
  k.node('t2-voor');
  const W = g2.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 3.85, RIDGE = 7.2;
  const deur = [0.15, 1.05], w1 = [1.45, 2.6], w2 = [3.05, 4.2];
  const holes = [rect(s(deur[0]), 0.35, s(deur[1]), 2.85), rect(s(w1[0]), 0.85, s(w1[1]), 2.85), rect(s(w2[0]), 0.85, s(w2[1]), 2.85)];
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C.cream, { holes });
  k.block(L - 0.02, 0, WALL - 0.02, R + 0.02, 0.4, WALL + 0.04, C.creamDark); // plint
  k.pane(s((deur[0] + deur[1]) / 2), 0.35, 2.85, deur[1] - deur[0], { z: WALL - 0.08, colour: C.wit, glass: C.glas, cols: 1, rows: 1, transom: 2.2, top: { cols: 1, rows: 1 }, frame: 0.07, panel: 2.2, panelColour: 'd7c7a0' });
  for (const w of [w1, w2]) k.pane(s((w[0] + w[1]) / 2), 0.85, 2.85, w[1] - w[0], { z: WALL - 0.08, colour: C.wit, glass: C.glas, cols: 2, rows: 2, transom: 1.85, top: { cols: 2, rows: 1 }, frame: 0.07 });
  k.mat('pleister').ledge(L - 0.08, R + 0.08, EAVE - 0.32, prof([[0.1, 0.08], [0.2, 0.12], [0.3, 0.18]]), C.wit);
  dak(L, R, EAVE, RIDGE, '34353a', 3.2);
  // dakkapel: crème kast met plat dak en tweedelig venster
  const dx0 = s(1.25), dx1 = s(3.55), DZ = -0.1;
  k.mat('pleister').slab(rect(dx0, 4.45, dx1, 6.15), DZ - 0.1, DZ + 0.05, C.cream, { holes: [rect(dx0 + 0.3, 4.75, dx1 - 0.3, 5.85)] });
  k.pane((dx0 + dx1) / 2, 4.75, 5.85, dx1 - dx0 - 0.6, { z: DZ - 0.02, colour: C.wit, glass: C.glas, cols: 2, rows: 2, frame: 0.06 });
  k.block(dx0, 4.45, DZ - 1.0, dx1, 6.15, DZ - 0.1, C.cream);
  k.mat('dak').block(dx0 - 0.1, 6.15, DZ - 1.05, dx1 + 0.1, 6.25, DZ + 0.12, '3a3b3f');
}

// ═══ Hardewikerstraat 29, voorgevel (BAG 0014100010944429, rm 18493; 5,0 m): crème begane grond met houten pui, baksteen erboven ═══
const g29 = gevel(ID29, [-159.7, -197.1], [-155.2, -199.3]);
const EAVE29 = 6.3, RIDGE29 = 9.6;
{
  k.node('h29-voor');
  const W = g29.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const wl = [1.2, 2.65], dr = [2.85, 3.65], wr = [3.85, 4.85], GF = 4.0;
  const holesG = [rect(s(wl[0]), 0.75, s(wl[1]), 3.45), rect(s(dr[0]), 0.6, s(dr[1]), 3.45), rect(s(wr[0]), 0.75, s(wr[1]), 3.45)];
  k.mat('pleister').slab(rect(L, 0.6, R, GF), 0, WALL, C.cream, { holes: holesG });
  k.block(L - 0.02, 0, 0, R + 0.02, 0.6, WALL + 0.03, C.plint); // zwarte plint
  k.pane(s((wl[0] + wl[1]) / 2), 0.75, 3.45, wl[1] - wl[0], { z: WALL - 0.08, colour: C.olijf, glass: C.glas, cols: 2, rows: 4, transom: 2.6, frame: 0.1 });
  k.pane(s((wr[0] + wr[1]) / 2), 0.75, 3.45, wr[1] - wr[0], { z: WALL - 0.08, colour: C.olijf, glass: C.glas, cols: 2, rows: 4, transom: 2.6, frame: 0.1 });
  k.pane(s((dr[0] + dr[1]) / 2), 0.6, 3.45, dr[1] - dr[0], { z: WALL - 0.08, colour: C.olijf, glass: C.glas, cols: 1, rows: 1, transom: 2.5, top: { cols: 2, rows: 1 }, frame: 0.09, panel: 2.5, panelColour: C.groen });
  k.block(s(wl[0]) - 0.1, 0.65, WALL - 0.02, s(wl[1]) + 0.1, 0.75, WALL + 0.14, C.steen);
  k.block(s(wr[0]) - 0.1, 0.65, WALL - 0.02, s(wr[1]) + 0.1, 0.75, WALL + 0.14, C.steen);
  k.mat('pleister').block(L - 0.03, GF, WALL - 0.02, R + 0.03, GF + 0.15, WALL + 0.08, C.oker); // band tussen de verdiepingen
  // verdieping: baksteen met twee hoge vensters
  const v1 = [1.3, 2.4], v2 = [3.0, 3.95];
  k.mat('baksteen').slab(rect(L, GF + 0.15, R, EAVE29 - 0.3), 0, WALL, C.brick, { holes: [rect(s(v1[0]), 4.5, s(v1[1]), 5.8), rect(s(v2[0]), 4.5, s(v2[1]), 5.8)] });
  for (const v of [v1, v2]) k.pane(s((v[0] + v[1]) / 2), 4.5, 5.8, v[1] - v[0], { z: WALL - 0.08, colour: C.olijf, glass: C.glas, cols: 2, rows: 2, transom: 5.1, top: { cols: 2, rows: 1 }, frame: 0.08 });
  k.mat('natuursteen');
  for (const v of [v1, v2]) k.block(s(v[0]) - 0.08, 4.4, WALL - 0.02, s(v[1]) + 0.08, 4.5, WALL + 0.1, C.wit);
  k.mat('pleister').ledge(L - 0.1, R + 0.05, EAVE29 - 0.3, prof([[0.1, 0.07], [0.2, 0.1], [0.3, 0.14]]), C.oker);
  for (let x = L + 0.25; x < R; x += 0.55) k.block(x, EAVE29 - 0.5, WALL, x + 0.09, EAVE29 - 0.3, WALL + 0.08, C.oker); // klossen
  // dakkapel op het zuidschild (foto 2010: roodbruin gemetseld met houten raam), staat op het schilddak
  k.mat('baksteen').block(s(2.85), 6.75, -1.5, s(4.15), 8.25, -0.45, '5e2f26');
  k.pane(s(3.5), 7.0, 8.05, 0.8, { z: -0.45, colour: C.wit, glass: C.glas, cols: 1, rows: 2, frame: 0.06 });
  k.mat('dak').block(s(2.75), 8.25, -1.6, s(4.25), 8.35, -0.35, '2b2c30');
}
// ═══ Hardewikerstraat 29, zijgevel aan de Tweede Drift (6,5 m) + hoekdak ═══
const g29w = gevel(ID29, [-162.2, -203.1], [-159.7, -197.1]);
{
  k.node('h29-tds');
  const W = g29w.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const dr = [0.2, 0.95], wg = [4.7, 6.05], GF = 4.0;
  k.mat('pleister').slab(rect(L, 0.6, R, GF), 0, WALL, C.cream, { holes: [rect(s(dr[0]), 0.6, s(dr[1]), 2.5), rect(s(wg[0]), 0.9, s(wg[1]), 3.5)] });
  k.block(L - 0.02, 0, 0, R + 0.02, 0.6, WALL + 0.03, C.plint);
  k.pane(s((dr[0] + dr[1]) / 2), 0.6, 2.5, dr[1] - dr[0], { z: WALL - 0.08, colour: C.olijf, glass: C.glas, cols: 1, rows: 1, transom: 2.0, frame: 0.07, panel: 2.0, panelColour: C.deur });
  k.pane(s((wg[0] + wg[1]) / 2), 0.9, 3.5, wg[1] - wg[0], { z: WALL - 0.08, colour: C.olijf, glass: C.glas, cols: 2, rows: 4, transom: 2.7, frame: 0.1 });
  k.mat('natuursteen').block(s(wg[0]) - 0.1, 0.8, WALL - 0.02, s(wg[1]) + 0.1, 0.9, WALL + 0.14, C.steen);
  k.mat('pleister').block(L - 0.03, GF, WALL - 0.02, R + 0.03, GF + 0.15, WALL + 0.08, C.oker);
  const va = [0.35, 1.35], vb = [4.55, 6.1];
  k.mat('baksteen').slab(rect(L, GF + 0.15, R, EAVE29 - 0.3), 0, WALL, C.brick, { holes: [rect(s(va[0]), 4.4, s(va[1]), 5.8), rect(s(vb[0]), 4.4, s(vb[1]), 5.8)] });
  k.pane(s((va[0] + va[1]) / 2), 4.4, 5.8, va[1] - va[0], { z: WALL - 0.08, colour: C.olijf, glass: C.glas, cols: 2, rows: 3, transom: 5.1, frame: 0.07 });
  k.pane(s((vb[0] + vb[1]) / 2), 4.4, 5.8, vb[1] - vb[0], { z: WALL - 0.08, colour: C.olijf, glass: C.glas, cols: 2, rows: 2, transom: 5.0, top: { cols: 2, rows: 1 }, frame: 0.08 });
  k.mat('pleister').ledge(L - 0.1, R + 0.1, EAVE29 - 0.3, prof([[0.1, 0.07], [0.2, 0.1], [0.3, 0.14]]), C.oker);
  for (let x = L + 0.25; x < R; x += 0.55) k.block(x, EAVE29 - 0.5, WALL, x + 0.09, EAVE29 - 0.3, WALL + 0.08, C.oker);
  // hoekdak (schilddak): westvlak + zuidschild; nok loopt langs de zijgevel, 2,65 m achter de goot
  const f = WALL + 0.3, zr = f - 2.95, zE = f - 5.3, cx = R - 2.65;
  k.mat('dak').add([[L - 0.1, EAVE29, f], [R + 0.1, EAVE29, f], [cx, RIDGE29, zr], [L, RIDGE29, zr]], [[0, 1, 2, 3]], C.dak29);
  k.add([[R + 0.1, EAVE29, f], [R + 0.1, EAVE29, zE], [cx, RIDGE29, zr]], [[0, 1, 2]], C.dak29);
  // dakkapel (groen bekleed) op het westvlak
  const dx0 = s(2.3), dx1 = s(3.9), dz = f - 0.9;
  k.mat('schrijnwerk').block(dx0, 6.55, dz - 1.2, dx1, 7.9, dz, C.groen);
  k.pane((dx0 + dx1) / 2, 6.8, 7.7, 0.9, { z: dz, colour: C.wit, glass: '5a6670', cols: 1, rows: 2, frame: 0.06 });
  k.mat('dak').block(dx0 - 0.1, 7.9, dz - 1.3, dx1 + 0.1, 8.0, dz + 0.1, '2b2c30');
}

const delen = [
  { knoop: 'h31-voor', bag: ID31, gevel: g31 },
  { knoop: 'h31-tds', bag: ID31, gevel: g31t },
  { knoop: 't2-voor', bag: ID2, gevel: g2 },
  { knoop: 'h29-voor', bag: ID29, gevel: g29 },
  { knoop: 'h29-tds', bag: ID29, gevel: g29w },
];
save('tweede-drift-spilsluizen-1', k, delen, { bron: 'docs/panden/tweede-drift-spilsluizen-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
