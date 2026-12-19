// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Poelestraat, plak 4: noordwand Poelestraat 26a (beige gepleisterd pand met schijnvoegen en een crème pilasterpui),
// 40 (hoekpand Schoolstraat, gemeentelijk monument: crème gepleisterde hoek- en eindrisaliet met okergele winkelpui,
// baksteen middendeel van vier assen met stucen kappen en een consolefries, zwarte dakopbouw) en 44 (gemeentelijk
// monument: grijze neorenaissance halsgevel met donkere sierstukken en rode kozijnen, witte pui); zuidwand 39 (wit
// gepleisterd laag pand met dakkapel en groene luifel), 41 (gemeentelijk monument, functionalisme: rode baksteen met
// twee erkers en een glazen bovenverdieping) en 43 (paarsbruine baksteen met rondgesloten vensters, witte omlijstingen
// met kuiven en een witte pui; de oostelijke helft van hetzelfde blok is Poelestraat 45 en hoort niet bij deze plak).
// Opschriften: echte namen zoals op de foto's (DE GRONINGER STADSKRANT, mascoto, Fuji-Tei in rode neon met Heineken en
// Bar & Restaurant op de luifel), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/poelestraat-4.mjs. Bronnen, maten en gezien/geschat: docs/panden/poelestraat-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: camerapose per foto opgelost uit gevelhoeken (BAG-breedte, 3D BAG-goot), daarna kenmerken teruggeprojecteerd
// op het gevelvlak (s = afstand vanaf de linkerhoek gezien vanaf de straat, y = hoogte). 44: perspectiefgecorrigeerde
// frontale foto, rechtstreeks geschaald op de BAG-breedte.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord, letters, ster } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const plint = (L, R, col = '5f5d5a', d = WALL + 0.1) => k.mat('natuursteen').block(L, 0, 0, R, 0.05, d, col);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Schijnvoegen in stucwerk: horizontale groefjes, onderbroken door de vensters. */
const joints = (L, R, y0, y1, step, wins, col) => {
  for (let y = y0 + step; y < y1 - 0.15; y += step) {
    const cuts = wins.filter(([, a, , b]) => y > a - 0.05 && y < b + 0.05).map(([xa, , xb]) => [xa - 0.08, xb + 0.08]).sort((p, q) => p[0] - q[0]);
    let x0 = L;
    for (const [a, b] of cuts) { if (a > x0 + 0.05) k.block(x0, y - 0.01, WALL, a, y + 0.01, WALL + 0.004, col); x0 = Math.max(x0, b); }
    if (R > x0 + 0.05) k.block(x0, y - 0.01, WALL, R, y + 0.01, WALL + 0.004, col);
  }
};
/** Omlijsting rond een venster: dorpel, latei en twee neggen (materiaal van de aanroeper). */
const surround = (x, y0, y1, w, col, { t = 0.1, d = 0.04, sill = 0.06 } = {}) => {
  k.block(x - w / 2 - t, y0 - t, 0, x + w / 2 + t, y0, WALL + d + sill, col);
  k.block(x - w / 2 - t, y1, 0, x + w / 2 + t, y1 + t, WALL + d, col);
  for (const sx of [-1, 1]) k.block(x + sx * (w / 2 + t / 2) - t / 2, y0, WALL, x + sx * (w / 2 + t / 2) + t / 2, y1, WALL + d, col);
};

// ── Poelestraat 26a (BAG 0014100010938855, ook 28-2 en Nieuwe Markt 15c–f): beige gepleisterde lijstgevel met
//    schijnvoegen, twee assen, twee verdiepingen met donkere kozijnen, crème kroonlijst. Crème houten pilasterpui met
//    fries en opschrift (DE GRONINGER STADSKRANT), hardstenen plint, middendeur met rooster en rechts de deur van nr. 28 (onder een
//    smalle baksteenstrook). Maten: Commons 'LG-Groningen- Poelestraat 28.JPG' (Effeietsanders 2013, schuin van
//    zuidwest); pose opgelost uit gevelhoeken en puilijst met goot 11,0 m (3D BAG), restfout 6 px. ──
const g26 = gevel('0014100010938855', [253.3, 111.0], [259.6, 111.0]);
{
  k.node('p26a-voor');
  const W = g26.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'b2aa9b', joint: '9d9586', trim: 'ece5cc', frame: '34373a', glass: '2b3236', pui: 'ebe3bf', stone: '7d8186', brick: '7a3a2c', roof: '55504c', door: '25282b', text: '1d1e20' };
  const BE = s(5.4), PUI = 4.23, CB = 10.35, GOOT = 11.0;
  const AX = [1.44, 3.68].map(s), WW = 1.45, F1 = [4.85, 7.45], F2 = [8.45, 9.95];
  const wins = AX.flatMap((x) => [[x - WW / 2, F1[0], x + WW / 2, F1[1]], [x - WW / 2, F2[0], x + WW / 2, F2[1]]]);
  k.mat('pleister').slab(rect(L, PUI, BE, CB), 0, WALL, C.wall, { holes: wins.map(([a, b, c, d]) => rect(a, b, c, d)) });
  joints(L, BE, PUI, CB, 0.45, wins, C.joint);
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.75, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 9.45, frame: 0.07 });
    k.mat('pleister');
    surround(x, F1[0], F1[1], WW, C.trim, { t: 0.08, d: 0.03 });
    surround(x, F2[0], F2[1], WW, C.trim, { t: 0.08, d: 0.03 });
  }
  // kroonlijst (crème) over de hele breedte, baksteenstrook rechts (zijmuur van de buur, boven de deur van nr. 28)
  k.mat('baksteen').block(BE, PUI, 0, R, GOOT, WALL - 0.04, C.brick);
  k.mat('pleister');
  k.block(L, CB, 0, BE, CB + 0.25, WALL + 0.04, C.trim);
  k.ledge(L - 0.05, BE + 0.05, CB + 0.25, prof([[0.08, 0.06], [0.2, 0.14], [0.34, 0.24], [0.4, 0.4]]), C.trim);
  roofBack(L, BE, GOOT, 13.5, 4.0, C.roof, { uit: 0.2 });
  // pilasterpui: plint, pilasters, fries met opschrift, kroonlijst
  k.mat('schrijnwerk');
  k.block(L, 3.72, 0, R, PUI, WALL + 0.16, C.pui);
  k.ledge(L - 0.04, R + 0.02, PUI, prof([[0.18, 0.06], [0.26, 0.14], [0.3, 0.22]]), C.pui);
  merkBord(k, 'De Groninger Stadskrant', { x: s(2.7), y: 3.8, z: WALL + 0.16, w: 3.6, h: 0.26, tekst: 'DE GRONINGER STADSKRANT', bord: false, fg: C.text, font: 'archivo', depth: 0.015 });
  for (const v of [0.28, 2.03, 3.4, 4.77]) {
    k.mat('natuursteen').block(s(v) - 0.18, 0, 0, s(v) + 0.18, 0.57, WALL + 0.24, C.stone);
    k.mat('schrijnwerk').block(s(v) - 0.14, 0.57, 0, s(v) + 0.14, 3.55, WALL + 0.2, C.pui);
    k.block(s(v) - 0.17, 3.5, 0, s(v) + 0.17, 3.72, WALL + 0.23, C.pui); // kapiteel
  }
  // etalages (borstwering steen), middendeur met rooster, deur nr. 28
  for (const [a, b] of [[0.42, 1.89], [3.54, 4.63]]) {
    k.mat('natuursteen').block(s(a), 0, 0, s(b), 0.57, WALL + 0.1, C.stone);
    k.pane((s(a) + s(b)) / 2, 0.57, 3.65, s(b) - s(a), { z: 0.03, colour: C.pui, glass: '3a3f42', transom: 2.75, frame: 0.07 });
  }
  k.pane(s(2.72), 0.05, 2.66, 0.92, { z: -0.05, colour: C.pui, glass: '262a2d', frame: 0.08, panel: 2.6, panelColour: C.door });
  k.mat('schrijnwerk');
  for (let y = 0.4; y < 2.5; y += 0.2) k.block(s(2.35), y, 0, s(3.09), y + 0.03, 0.01, '4a4d50'); // rooster
  k.pane(s(2.72), 2.72, 3.65, 0.92, { z: -0.05, colour: C.pui, glass: '3a3f42', frame: 0.06 });
  k.pane(s(5.85), 0.05, 2.66, 0.75, { z: -0.08, colour: C.pui, glass: '262a2d', frame: 0.07, panel: 2.6, panelColour: C.door });
  k.pane(s(5.85), 2.72, 3.65, 0.75, { z: -0.08, colour: C.pui, glass: '3a3f42', frame: 0.06 });
  k.mat('schrijnwerk');
  for (const [a, b] of [[L, s(0.1)], [s(1.89), s(2.26)], [s(3.18), s(3.22)], [s(4.63), s(5.47)], [s(6.24), R]]) if (b > a) k.block(a, 0, 0, b, 3.72, WALL, C.pui);
  plint(L, R, '4a4c4f');
}

// ── Poelestraat 40 (BAG 0014100010933685, gemeentelijk monument, ca. 1863/1900): hoekpand Poelestraat/Schoolstraat.
//    Crème gepleisterde hoekrisaliet met afgeronde hoek, een eindrisaliet aan de oostkant, daartussen rode baksteen van
//    vier assen met crème segmentkappen, een fries met hangende consoles en een kroonlijst; zwarte dakopbouw. Beide
//    risalieten hebben een hoge okergele winkelpui met roedenbovenlichten op een grijze plint; op de hoek een rood
//    uithangbord (mascoto). Maten: Commons 'LG-Groningen- Poelestraat 40.JPG' (Effeietsanders 2013, schuin van
//    zuidwest); pose opgelost uit de hoek, het oosteinde en de westgevel met kroonlijst 9,8 m (3D BAG), restfout 19 px.
//    Details: '40 - 1', '40 - 2' (hoek), '40 - 3' (baksteendeel frontaal). ──
const g40 = gevel('0014100010933685', [322.2, 106.1], [338.3, 102.7]);
const g40w = gevel('0014100010933685', [320.8, 102.2], [322.2, 106.1]);
const C40 = { wall: 'd8cfb4', pil: 'e3dcc6', trim: 'cfc5aa', brick: '5e2c20', ochre: 'd39a1c', red: 'c4202c', stone: '8c9196', frame: 'efe9d8', brown: '5a2e22', wood: '9c4f22', glass: '2b3236', roof: '4a4d50', dormer: '2a2c2f' };
/** Okergele winkelpui tussen x0 en x1: plint, etalage, bovenlichten met roeden, puilijst (bovenkant 5,05 m). */
const ochrePui = (x0, x1, { door = null } = {}) => {
  k.mat('natuursteen').block(x0, 0, 0, x1, 0.75, WALL + 0.12, C40.stone);
  k.mat('schrijnwerk');
  k.block(x0, 4.45, 0, x1, 5.05, WALL + 0.16, C40.ochre);
  k.ledge(x0 - 0.03, x1 + 0.03, 4.85, prof([[0.18, 0.06], [0.26, 0.14], [0.3, 0.2]]), C40.ochre);
  k.block(x0, 0.75, 0, x0 + 0.22, 4.45, WALL + 0.12, C40.ochre);
  k.block(x1 - 0.22, 0.75, 0, x1, 4.45, WALL + 0.12, C40.ochre);
  const a = x0 + 0.22, b = x1 - 0.22;
  if (door) {
    const [d0, d1] = door;
    k.pane((d0 + d1) / 2, 0.15, 3.7, d1 - d0, { z: 0.02, colour: C40.ochre, glass: '30363a', frame: 0.08, panel: 1.0, panelColour: C40.ochre });
    if (d0 > a + 0.05) k.pane((a + d0) / 2, 0.75, 3.7, d0 - a, { z: 0.02, colour: C40.ochre, glass: '323a3e', frame: 0.07 });
    if (b > d1 + 0.05) k.pane((d1 + b) / 2, 0.75, 3.7, b - d1, { z: 0.02, colour: C40.ochre, glass: '323a3e', frame: 0.07 });
  } else k.pane((a + b) / 2, 0.75, 3.7, b - a, { z: 0.02, colour: C40.ochre, glass: '323a3e', frame: 0.08 });
  k.pane((a + b) / 2, 3.7, 4.45, b - a, { z: 0.02, colour: C40.ochre, glass: '3a4246', cols: Math.max(2, Math.round((b - a) / 0.6)), frame: 0.07, bar: 0.05 });
  k.mat('schrijnwerk').block(x0, 4.3, WALL + 0.16, x1, 4.45, WALL + 0.3, 'e8e6e0'); // zonneschermkast
};
/** Crème risaliet-bovenbouw: pleister met hoekpilasters, venster(s) met kap, fries en kroonlijst. */
const creamTop = (x0, x1, wins, { pilL = true, pilR = true } = {}) => {
  const holes = wins.map(([x, w]) => rect(x - w / 2, 5.3, x + w / 2, 7.65));
  k.mat('pleister').slab(rect(x0, 5.05, x1, 8.45), 0, WALL, C40.wall, { holes });
  for (const [x, w, dbl] of wins) {
    k.pane(x, 5.3, 7.65, w, { colour: C40.frame, glass: C40.glass, cols: dbl ? 2 : 1, transom: 6.95, rows: 1, top: { cols: dbl ? 4 : 2, rows: 2 }, frame: 0.08, bar: 0.03 });
    k.mat('pleister');
    surround(x, 5.3, 7.65, w, C40.pil, { t: 0.1, d: 0.05 });
    k.block(x - w / 2 - 0.2, 7.75, 0, x + w / 2 + 0.2, 7.95, WALL + 0.12, C40.trim); // kap
    k.ledge(x - w / 2 - 0.25, x + w / 2 + 0.25, 7.95, prof([[0.14, 0.05], [0.2, 0.1]]), C40.trim);
    k.box(x, 8.12, WALL + 0.06, 0.35, 0.22, 0.06, C40.trim, { roll: Math.PI / 4 }); // ornament
  }
  k.mat('pleister');
  if (pilL) k.block(x0, 5.05, 0, x0 + 0.3, 8.45, WALL + 0.06, C40.pil);
  if (pilR) k.block(x1 - 0.3, 5.05, 0, x1, 8.45, WALL + 0.06, C40.pil);
  // fries met consoles en kroonlijst
  k.block(x0, 8.45, 0, x1, 9.2, WALL + 0.04, C40.wall);
  for (let x = x0 + 0.25; x < x1 - 0.1; x += 0.5) k.block(x - 0.07, 8.75, 0, x + 0.07, 9.2, WALL + 0.16, C40.pil);
  k.block(x0, 9.2, 0, x1, 9.35, WALL + 0.2, C40.trim);
  k.ledge(x0 - 0.05, x1 + 0.05, 9.35, prof([[0.24, 0.08], [0.4, 0.2], [0.5, 0.36], [0.5, 0.45]]), C40.pil);
};
{
  k.node('p40-voor');
  const W = g40.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const B0 = s(4.5), B1 = s(13.0);
  // hoekrisaliet (west) en eindrisaliet (oost)
  creamTop(L, B0, [[s(2.25), 1.35, true]], { pilL: false });
  creamTop(B1, R, [[s(14.95), 1.4, true]]);
  ochrePui(L + 0.35, B0);
  ochrePui(B1, R, { door: [s(13.45), s(15.6)] });
  // afgeronde hoek: kolom boven de pui, hardstenen hoekpijler met okergele pilaster en rood uithangbord eronder
  k.mat('pleister').rod([L, 5.05, WALL - 0.1], [L, 8.45, WALL - 0.1], 0.36, C40.pil, { n: 12 });
  k.mat('natuursteen').block(L - 0.1, 0, -0.2, L + 0.45, 1.4, WALL + 0.24, C40.stone);
  k.mat('schrijnwerk').block(L - 0.05, 1.4, -0.2, L + 0.4, 4.45, WALL + 0.14, C40.ochre);
  k.block(L - 0.12, 1.55, WALL + 0.14, L + 0.47, 4.35, WALL + 0.2, C40.red);
  // mascoto: witte letters van onder naar boven op het rode bord (Commons 2013)
  k.at({ x: L + 0.17, y: 1.85, z: WALL + 0.2, roll: Math.PI / 2 }, () => { k.mat('neon'); letters(k, 'mascoto', 1.15, 0, 0, 2.3, 0.4, { font: 'archivoBlack', colour: 'ffffff', depth: 0.015 }); });
  k.mat('pleister').block(L - 0.1, 4.45, -0.2, L + 0.4, 5.05, WALL + 0.16, C40.ochre);
  // baksteen middendeel: vier assen (deur, twee vensters, dubbele deur)
  const AX = [5.25, 7.45, 9.6, 11.5].map(s), UW = 1.15;
  const holes = [
    ...AX.map((x) => rect(x - UW / 2, 5.3, x + UW / 2, 7.8)),
    rect(AX[0] - 0.52, 0.15, AX[0] + 0.52, 3.85),
    rect(AX[1] - 0.6, 1.1, AX[1] + 0.6, 3.85), rect(AX[2] - 0.6, 1.1, AX[2] + 0.6, 3.85),
    rect(AX[3] - 0.85, 0.15, AX[3] + 0.85, 3.85),
    rect(AX[1] - 0.45, 0.25, AX[1] + 0.45, 0.8), rect(AX[2] - 0.45, 0.25, AX[2] + 0.45, 0.8),
  ];
  k.mat('baksteen').slab(rect(B0, 0, B1, 8.45), 0, WALL, C40.brick, { holes });
  for (const x of AX) {
    k.pane(x, 5.3, 7.8, UW, { colour: C40.brown, glass: C40.glass, cols: 2, rail: 6.55, frame: 0.08 });
    k.mat('pleister');
    surround(x, 5.3, 7.8, UW, C40.frame, { t: 0.06, d: 0.02 });
    k.arch(x, 7.88, UW + 0.3, 0.18, 0.22, 0, WALL + 0.08, C40.trim);
    k.arch(x, 3.93, (x === AX[3] ? 1.7 : x === AX[0] ? 1.04 : 1.2) + 0.3, 0.18, 0.22, 0, WALL + 0.08, C40.trim);
  }
  // deur (hout) met okergeel bovenlicht, twee vensters met glas-in-lood bovenlicht, dubbele deur
  k.pane(AX[0], 0.15, 2.75, 1.04, { colour: C40.wood, glass: '30363a', frame: 0.1, panel: 1.1, panelColour: C40.wood });
  k.pane(AX[0], 2.75, 3.85, 1.04, { colour: C40.ochre, glass: '3a4246', cols: 3, frame: 0.08, bar: 0.05 });
  for (const x of [AX[1], AX[2]]) {
    k.pane(x, 1.1, 3.85, 1.2, { colour: C40.brown, glass: C40.glass, transom: 3.05, top: { cols: 2, rows: 1 }, frame: 0.08 });
    k.mat('glas').block(x - 0.5, 3.1, 0.035, x + 0.5, 3.78, 0.04, '9fb39a');
    k.mat('schrijnwerk').block(x - 0.55, 1.2, 0.05, x + 0.55, 2.95, 0.06, 'cfcfc8'); // rolgordijn
    k.pane(x, 0.25, 0.8, 0.9, { z: 0.0, colour: '3a3632', glass: '25282a', frame: 0.05, cols: 3 });
    k.mat('natuursteen').block(x - 0.7, 1.0, 0, x + 0.7, 1.1, WALL + 0.06, C40.frame);
  }
  k.pane(AX[3], 0.15, 2.85, 1.7, { colour: C40.brown, glass: '30363a', cols: 2, frame: 0.1, panel: 2.7, panelColour: '5a2a1e' });
  k.pane(AX[3], 2.85, 3.85, 1.7, { colour: C40.frame, glass: '3a4246', cols: 2, frame: 0.08 });
  // fries met hangende consoles en kroonlijst
  k.mat('pleister');
  for (let x = B0 + 0.3; x < B1 - 0.1; x += 0.56) {
    k.block(x - 0.05, 8.62, 0, x + 0.05, 8.95, WALL + 0.12, C40.pil);
    k.box(x, 8.58, WALL + 0.09, 0.09, 0.1, 0.09, C40.pil);
  }
  k.mat('baksteen').block(B0, 8.45, 0, B1, 8.95, WALL, C40.brick);
  k.mat('pleister');
  k.block(B0, 8.95, 0, B1, 9.05, WALL + 0.16, C40.trim);
  k.ledge(B0, B1, 9.05, prof([[0.24, 0.08], [0.4, 0.2], [0.5, 0.36], [0.5, 0.45]]), C40.pil);
  k.mat('natuursteen').block(B0, 0, 0, B1, 0.15, WALL + 0.06, C40.stone);
  // zwarte dakopbouw boven het middendeel, dakvlakken
  roofBack(L, B0, 9.8, 11.4, 4.0, C40.roof, { uit: 0.25 });
  roofBack(B0, B1, 9.45, 11.4, 4.0, C40.roof, { uit: 0.25 });
  roofBack(B1, R, 9.8, 11.4, 4.0, C40.roof, { uit: 0.25 });
  k.mat('dak').block(s(5.0), 9.4, -1.6, s(10.8), 12.0, -0.45, '222426');
  for (let x = s(5.4); x < s(10.6); x += 0.72) k.mat('glas').block(x, 10.3, -0.44, x + 0.5, 11.4, -0.43, '30363a');
  k.mat('baksteen').block(s(2.6), 10.6, -2.6, s(3.2), 12.2, -2.0, '8a4632'); // schoorsteen
  plint(L, R, '4d5054');
}
{
  // westgevel (Schoolstraat-kant, 4,1 m): twee vensters, okergele pui; de afgeronde hoek zit in p40-voor
  k.node('p40-west');
  const W = g40w.breedte, L = -W / 2, R = W / 2;
  creamTop(L, R - 0.35, [[R - 2.64, 0.95, false], [R - 1.13, 0.95, false]], { pilR: false });
  ochrePui(L, R - 0.35);
  roofBack(L, R - 0.2, 9.8, 11.4, 3.5, C40.roof, { uit: 0.25 });
  plint(L, R, '4d5054');
}

// ── Poelestraat 39 (BAG 0014100010958768, ook Achter de Muur 10-30): wit gepleisterd laag pand, één verdieping
//    met drie vensters, crème kroonlijst, rood pannendak met een witte dakkapel van drie lichten. Pui met witte
//    kozijnen en een donkergroene luifel (2013; Fuji-Tei). Gezien als rand op 'LG-Groningen- Poelestraat 41.JPG'
//    (2013) en 'Groningen Poelestraat 37.JPG' (CWKramer 2010); assen en hoogtes geschat (3D BAG: goot 6,5–6,9 m,
//    dakkapel 9,0 m). ──
const g39 = gevel('0014100010958768', [337.9, 113.6], [332.8, 114.1]);
{
  k.node('p39-voor');
  const W = g39.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ebe7da', trim: 'f4f1e8', frame: 'dcd8cc', glass: '2b3236', green: '26352c', roof: '9c5238', pui: 'f0ede4' };
  const AX = [1.1, 2.6, 4.1].map(s), WW = 0.98, F1 = [3.95, 5.85], PUI = 3.4, CB = 6.2, GOOT = 6.65;
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: AX.map((x) => rect(x - WW / 2, F1[0], x + WW / 2, F1[1])) });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, rail: 4.95, frame: 0.07 });
    k.mat('pleister');
    surround(x, F1[0], F1[1], WW, C.trim, { t: 0.08, d: 0.03 });
  }
  k.mat('pleister');
  k.block(L, PUI, 0, R, PUI + 0.15, WALL + 0.05, C.trim);
  k.block(L, CB, 0, R, CB + 0.2, WALL + 0.05, C.trim);
  k.ledge(L - 0.03, R + 0.03, CB + 0.2, prof([[0.1, 0.06], [0.24, 0.14], [0.3, 0.25]]), C.trim);
  roofBack(L, R, GOOT, 9.0, 3.2, C.roof, { uit: 0.35 });
  // dakkapel (wit, drie lichten, plat dak)
  const D0 = s(1.2), D1 = s(4.0), DZ = -0.75, DY0 = 7.35, DY1 = 8.75;
  k.mat('pleister');
  k.block(D0, DY0, DZ - 1.6, D1, DY0 + 0.15, DZ, C.trim);
  k.block(D0, DY0 + 0.15, DZ - 1.6, D0 + 0.12, DY1, DZ, C.trim);
  k.block(D1 - 0.12, DY0 + 0.15, DZ - 1.6, D1, DY1, DZ, C.trim);
  k.block(D0 - 0.08, DY1, DZ - 1.7, D1 + 0.08, DY1 + 0.15, DZ + 0.1, C.trim);
  for (let i = 0; i < 3; i++) {
    const w = (D1 - D0 - 0.24) / 3, x = D0 + 0.12 + w * (i + 0.5);
    k.pane(x, DY0 + 0.15, DY1, w, { z: DZ - 0.05, colour: C.trim, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
  }
  // pui: witte kozijnen, deur links (oost), groene luifel met opschrift
  k.mat('schrijnwerk');
  k.block(L, 0, 0, s(0.2), PUI, WALL + 0.04, C.pui);
  k.block(R - 0.2, 0, 0, R, PUI, WALL + 0.04, C.pui);
  k.pane(s(0.65), 0.05, 2.6, 0.85, { z: 0.02, colour: C.pui, glass: '30363a', frame: 0.08, panel: 1.0, panelColour: C.pui });
  k.pane((s(1.1) + R - 0.2) / 2, 0.55, 2.6, R - 0.2 - s(1.1), { z: 0.02, colour: C.pui, glass: '323a3e', cols: 3, frame: 0.08 });
  k.mat('schrijnwerk').block(s(1.1), 0, 0, R - 0.2, 0.55, WALL + 0.04, C.pui);
  k.block(s(0.2), 2.6, 0, R - 0.2, PUI, WALL, C.pui);
  k.add([[L, 3.4, WALL + 0.05], [R, 3.4, WALL + 0.05], [R, 2.7, WALL + 1.0], [L, 2.7, WALL + 1.0]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.green);
  k.block(L, 2.48, WALL + 0.97, R, 2.72, WALL + 1.02, C.green);
  merkBord(k, 'Fuji-Tei', { x: 0, y: 2.5, z: WALL + 1.02, w: 1.4, h: 0.2, tekst: 'Fuji-Tei', bord: false, fg: 'f4f2ec', font: 'archivo', depth: 0.01 });
  plint(L, R, '55575a');
}

// ── Poelestraat 41 (BAG 0014100010941775, gemeentelijk monument, functionalisme): rode baksteen, twee verdiepingen
//    met een driezijdige erker en een los venster, een glazen bovenverdieping (5 × 3 ruiten) en een lagere schouder
//    links (oost). Pui: donkergroene luifel (Heineken, Bar & Restaurant), rode neonletters op de gevel (Fuji-Tei),
//    witte baksteen borstwering. Maten: Commons 'LG-Groningen- Poelestraat 41.JPG' (Effeietsanders 2013, frontaal van
//    onder); de pose was niet eenduidig, dus hoogtes via een projectieve schaal op de gevelas (grond 0, schouder 12,1 m
//    uit 3D BAG, puilijst 3,7 m geschat) en breedtes per hoogte lineair tussen de gevelranden. ──
const g41 = gevel('0014100010941775', [344.6, 113.2], [337.9, 113.6]);
{
  k.node('p41-voor');
  const W = g41.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'a04634', frame: 'efe9d6', glass: '2b3236', green: '24332b', base: 'e5e1d8', neon: 'e2261e', sill: 'c9c3b4' };
  const PUI = 3.7, SH = 1.3;
  const E1 = [0.92, 4.14, 4.7, 7.0], E2 = [0.99, 4.24, 8.1, 10.7], W1 = [4.73, 5.88, 5.2, 7.25], W2 = [4.67, 5.72, 8.75, 10.95], T = [1.53, 4.5, 11.0, 14.1];
  const hole = ([a, b, y0, y1]) => rect(s(a), y0, s(b), y1);
  k.mat('baksteen').slab([[L, PUI], [R, PUI], [R, 15.3], [s(SH), 15.3], [s(SH), 12.1], [L, 12.1]], 0, WALL, C.brick, { holes: [E1, E2, W1, W2, T].map(hole) });
  // erkers: voorvlak 0,45 m vóór de gevel, schuine zijlichten, betonnen voet en dakje
  for (const [a, b, y0, y1] of [E1, E2]) {
    const x0 = s(a), x1 = s(b), d = 0.45;
    k.pane((x0 + x1) / 2, y0, y1, x1 - x0 - 2 * d, { z: WALL + d, colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.45, frame: 0.08 });
    for (const [xa, sgn] of [[x0, 1], [x1, -1]]) {
      const len = Math.hypot(d, d);
      k.at({ x: xa, z: WALL, yaw: sgn > 0 ? -Math.PI / 4 : Math.PI / 4 }, () => k.pane((sgn * len) / 2, y0, y1, len, { z: 0, colour: C.frame, glass: C.glass, frame: 0.07 }));
    }
    k.mat('natuursteen');
    k.add([[x0, y0 - 0.12, WALL], [x1, y0 - 0.12, WALL], [x1 - d, y0 - 0.12, WALL + d + 0.05], [x0 + d, y0 - 0.12, WALL + d + 0.05], [x0, y0, WALL], [x1, y0, WALL], [x1 - d, y0, WALL + d + 0.05], [x0 + d, y0, WALL + d + 0.05]],
      [[0, 3, 2, 1], [4, 5, 6, 7], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]], C.sill);
    k.add([[x0, y1, WALL], [x1, y1, WALL], [x1 - d, y1, WALL + d + 0.08], [x0 + d, y1, WALL + d + 0.08], [x0, y1 + 0.1, WALL], [x1, y1 + 0.1, WALL], [x1 - d, y1 + 0.1, WALL + d + 0.08], [x0 + d, y1 + 0.1, WALL + d + 0.08]],
      [[0, 3, 2, 1], [4, 5, 6, 7], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]], C.sill);
  }
  for (const [a, b, y0, y1] of [W1, W2]) {
    k.pane((s(a) + s(b)) / 2, y0, y1, s(b) - s(a), { colour: C.frame, glass: C.glass, transom: y1 - 0.5, frame: 0.08 });
    k.mat('natuursteen').block(s(a) - 0.05, y0 - 0.08, 0, s(b) + 0.05, y0, WALL + 0.06, C.sill);
  }
  k.pane((s(T[0]) + s(T[1])) / 2, T[2], T[3], s(T[1]) - s(T[0]), { colour: C.frame, glass: C.glass, cols: 5, rows: 3, frame: 0.08, bar: 0.05 });
  k.mat('natuursteen').block(s(T[0]) - 0.05, T[2] - 0.08, 0, s(T[1]) + 0.05, T[2], WALL + 0.06, C.sill);
  k.block(L, 12.1, 0, s(SH), 12.2, WALL + 0.04, C.sill); // afdekking schouder
  k.block(s(SH), 15.3, 0, R, 15.4, WALL + 0.04, C.sill);
  merkBord(k, 'Fuji-Tei', { x: s(1.8), y: 3.72, z: WALL, w: 1.5, h: 0.5, tekst: 'Fuji-Tei', bord: false, fg: C.neon, font: 'pacifico', depth: 0.04 });
  // pui: borstwering witte baksteen, etalage, terugliggende ingang rechts (west), groene luifel
  k.mat('baksteen').block(L, 0, 0, s(4.95), 0.75, WALL + 0.02, C.base);
  k.pane((L + s(4.95)) / 2, 0.75, 2.7, s(4.95) - L, { z: 0.02, colour: '2e3133', glass: '2f3538', cols: 3, frame: 0.07 });
  k.mat('schrijnwerk').block(L, 2.7, 0, R, PUI, WALL, '2e3133');
  k.block(s(4.95), 0, 0, s(5.05), 2.7, WALL + 0.02, '2e3133');
  k.pane(s(5.75), 0.05, 2.6, 1.3, { z: -0.07, colour: '2e3133', glass: '262a2d', frame: 0.08, cols: 2 });
  k.mat('schrijnwerk').block(R - 0.12, 0, -0.09, R, 2.7, WALL, '2e3133');
  k.mat('natuursteen').block(s(5.05), 0, -0.09, R - 0.12, 0.04, WALL, '5a5c5e');
  k.mat('schrijnwerk');
  k.add([[L, 3.76, WALL + 0.05], [R, 3.76, WALL + 0.05], [R, 2.95, WALL + 1.05], [L, 2.95, WALL + 1.05]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.green);
  k.block(L, 2.72, WALL + 1.02, R, 2.96, WALL + 1.07, C.green);
  merkBord(k, 'Fuji-Tei', { x: s(4.2), y: 2.75, z: WALL + 1.07, w: 1.9, h: 0.2, tekst: 'Bar & Restaurant', bord: false, fg: 'f4f2ec', font: 'archivo', depth: 0.01 });
  // Heineken met ster links op de luifelrand
  k.mat('neon');
  ster(k, L + 0.3, 2.84, WALL + 1.07, 0.05, 'd8262f', 0.01);
  letters(k, 'Heineken', L + 0.85, 2.84, WALL + 1.07, 0.85, 0.14, { font: 'archivo', colour: 'f4f2ec', depth: 0.01 });
  plint(L, R, '55575a');
}

// ── Poelestraat 43 (BAG 0014100010958769, ook 43a en 45-5): westhelft van een dubbel winkel-woonhuis met 45
//    (BAG 0014100010923270, niet in deze plak). Paarsbruine baksteen, drie assen, eerste verdieping hoge vensters met
//    afgeronde bovenhoeken, tweede verdieping lagere; witte omlijstingen met stucen kuiven, witte kroonlijst met
//    tandlijst. Witte gepleisterde pui met rolluik (oost), grijze uithangplaat en een groot etalagevenster met rode
//    afgeronde lijst (2013). Maten: Commons 'LG-Groningen- Poelestraat 43-45.JPG' (Effeietsanders 2013, frontaal);
//    pose uit de gevelhoeken met goot 10,8 m (3D BAG), restfout 15 px. ──
const g43 = gevel('0014100010958769', [351.0, 112.1], [344.6, 113.0]);
{
  k.node('p43-voor');
  const W = g43.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5b3c35', trim: 'f3f1ec', frame: 'f6f5f1', glass: '2b3236', pui: 'efefec', shutter: 'dededa', red: 'cf2129', plate: 'a9aba9', roof: '4a4c50', base: '8f9294' };
  const AX = [1.12, 3.14, 5.1].map(s), WW = 1.4, F1 = [4.95, 7.75], F2 = [8.3, 9.4], PUI = 4.1, CB = 9.9, GOOT = 10.8;
  const top1 = (x) => [[x - WW / 2, F1[0]], [x + WW / 2, F1[0]], [x + WW / 2, F1[1] - 0.25], ...k.roundTop(x, F1[1] - 0.25, WW, { rise: 0.25, n: 8 }).slice(1, -1).reverse(), [x - WW / 2, F1[1] - 0.25]];
  const holes = AX.flatMap((x) => [top1(x), rect(x - 0.62, F2[0], x + 0.62, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1] - 0.25, WW, { colour: C.frame, glass: C.glass, transom: 6.95, cols: 1, frame: 0.1, arched: 0.25 });
    k.pane(x, F2[0], F2[1], 1.24, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.09 });
    k.mat('pleister');
    // witte omlijsting met kuif
    k.block(x - WW / 2 - 0.1, F1[0] - 0.1, 0, x + WW / 2 + 0.1, F1[0], WALL + 0.08, C.trim);
    for (const sx of [-1, 1]) k.block(x + sx * (WW / 2 + 0.05) - 0.05, F1[0], WALL, x + sx * (WW / 2 + 0.05) + 0.05, F1[1] - 0.2, WALL + 0.04, C.trim);
    k.arch(x, F1[1] - 0.25, WW, 0.25, 0.1, WALL, WALL + 0.04, C.trim, { n: 8 });
    k.box(x, F1[1] + 0.12, WALL + 0.05, 0.22, 0.26, 0.06, C.trim, { roll: Math.PI / 4 });
    k.block(x - 0.67, F2[0] - 0.08, 0, x + 0.67, F2[0], WALL + 0.06, C.trim);
    for (const sx of [-1, 1]) k.block(x + sx * 0.67 - 0.05, F2[0], WALL, x + sx * 0.67 + 0.05, F2[1], WALL + 0.04, C.trim);
    k.arch(x, F2[1], 1.34, 0.12, 0.08, WALL, WALL + 0.04, C.trim, { n: 6 });
    k.box(x, F2[1] + 0.16, WALL + 0.05, 0.18, 0.2, 0.06, C.trim, { roll: Math.PI / 4 });
  }
  // kroonlijst met tandlijst (wit)
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.35, WALL + 0.06, C.trim);
  for (let x = L + 0.08; x < R - 0.05; x += 0.2) k.block(x, CB + 0.35, 0, x + 0.1, CB + 0.5, WALL + 0.18, C.trim);
  k.ledge(L - 0.02, R + 0.02, CB + 0.5, prof([[0.22, 0.06], [0.38, 0.16], [0.48, 0.3], [0.5, 0.4]]), C.trim);
  roofBack(L, R, GOOT, 12.3, 3.0, C.roof, { uit: 0.3 });
  // witte pui: rolluik (oost), uithangplaat, etalage met rode afgeronde lijst
  k.mat('pleister');
  k.block(L, 0.3, 0, R, PUI, WALL, C.pui);
  k.mat('natuursteen').block(L, 0, 0, R, 0.3, WALL + 0.04, C.base);
  k.mat('schrijnwerk');
  k.block(s(0.45), 2.88, 0, s(2.3), 3.1, WALL + 0.12, C.trim);
  k.block(s(0.52), 0.05, WALL, s(2.26), 2.88, WALL + 0.03, C.shutter);
  for (let y = 0.2; y < 2.85; y += 0.11) k.block(s(0.52), y, WALL + 0.03, s(2.26), y + 0.02, WALL + 0.04, 'c8c8c4');
  k.add([[s(0.75), 3.2, WALL + 0.06], [s(1.63), 3.2, WALL + 0.06], [s(1.75), 4.3, WALL + 0.06], [s(0.63), 4.3, WALL + 0.06]], [[0, 1, 2, 3]], C.plate);
  const E0 = s(2.65), E1 = Math.min(s(6.5), R - 0.05);
  k.pane((E0 + E1) / 2, 0.5, 3.64, E1 - E0, { z: WALL + 0.02, colour: C.red, glass: '8c9094', frame: 0.1 });
  k.mat('glas').block(E0 + 0.1, 0.6, WALL + 0.005, E1 - 0.1, 3.54, WALL + 0.015, 'c9cdd0');
  plint(L, R, '55575a');
}

// ── Poelestraat 44 (BAG 0014100010958701, gemeentelijk monument): grijs gepleisterde neorenaissance halsgevel met
//    donkergrijze sierstukken (blokpilasters, kalven, voluten, pinakels), een bekroning met segmentkap en
//    pirondel, rode kozijnen (twee vensters op de verdieping, één in de hals); witte pui met een terugliggende
//    glazen winkelwand. Maten: Commons '20120414 Poelestraat 44 Groningen NL.jpg' (Wutsje 2012, frontaal,
//    perspectiefgecorrigeerd): rechtstreeks geschaald op de BAG-breedte (107 px/m); top 3D BAG 9,3 m. ──
const g44 = gevel('0014100010958701', [342.2, 102.5], [348.5, 100.9]);
{
  k.node('p44-voor');
  const W = g44.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { grey: '8e8f8b', dark: '3f403d', red: '8a1d2b', glass: '2b3236', pui: 'f2f2ef', black: '2f3133', roof: '4a4d52', gold: '8f7a3e' };
  const PUI = 3.27, CB0 = 5.6, CB1 = 6.03, XC = 0;
  const WIN = [[1.54, 2.76], [3.41, 4.67]].map(([a, b]) => [s(a), s(b)]), WY = [3.37, 5.33];
  k.mat('pleister').slab(rect(L, PUI, R, CB0), 0, WALL, C.grey, { holes: WIN.map(([a, b]) => rect(a, WY[0], b, WY[1])) });
  for (const [a, b] of WIN) {
    k.pane((a + b) / 2, WY[0], WY[1], b - a, { colour: C.red, glass: C.glass, cols: 2, transom: 4.67, frame: 0.08 });
    k.mat('pleister');
    k.block(a - 0.12, WY[0] - 0.08, 0, b + 0.12, WY[0], WALL + 0.08, C.dark);
    for (const x of [a - 0.06, b + 0.06]) k.block(x - 0.06, WY[0], WALL, x + 0.06, WY[1], WALL + 0.04, C.dark);
  }
  // donkere sierstukken: blokpilasters aan de randen, banden en blokjes naast de vensters
  k.mat('pleister');
  for (const [a, b] of [[s(0.33), s(0.61)], [s(5.84), s(6.17)]]) {
    k.block(a, PUI, 0, b, CB0, WALL + 0.06, C.dark);
    for (let y = PUI + 0.2; y < CB0 - 0.1; y += 0.28) k.block(a - 0.04, y, 0, b + 0.04, y + 0.14, WALL + 0.1, C.dark);
  }
  for (const [a, b] of [[s(0.75), s(1.35)], [s(2.95), s(3.25)], [s(4.85), s(5.6)]]) {
    for (const y of [4.12, 4.92]) k.block(a, y, 0, b, y + 0.07, WALL + 0.05, C.dark);
    k.block(a, PUI + 0.06, 0, a + 0.07, CB0 - 0.1, WALL + 0.04, C.dark);
    k.block(b - 0.07, PUI + 0.06, 0, b, CB0 - 0.1, WALL + 0.04, C.dark);
  }
  k.block(L, PUI, 0, R, PUI + 0.08, WALL + 0.05, C.dark);
  // kroonlijst
  k.block(L, CB0, 0, R, CB1, WALL + 0.08, C.dark);
  k.ledge(L - 0.04, R + 0.04, CB1 - 0.12, prof([[0.1, 0.04], [0.18, 0.1], [0.2, 0.12]]), C.dark);
  // halsgevel: voluten (getrapte benadering), hals met venster, bekroning met segmentkap en pirondel
  const half = (sx) => [
    [XC + sx * (W / 2 - 0.05), CB1], [XC + sx * (W / 2 - 0.05), 6.45], [XC + sx * 2.55, 6.45], [XC + sx * 2.3, 6.6], [XC + sx * 2.05, 6.78],
    [XC + sx * 1.85, 7.05], [XC + sx * 1.62, 7.45], [XC + sx * 1.38, 7.72], [XC + sx * 1.2, 7.9],
  ];
  const left = half(-1), right = half(1).reverse();
  k.mat('pleister').slab([...left, ...right], 0, WALL, C.grey, { holes: [rect(s(2.48), 6.08, s(3.64), 7.62)] });
  k.pane((s(2.48) + s(3.64)) / 2, 6.08, 7.62, s(3.64) - s(2.48), { colour: C.red, glass: C.glass, cols: 2, transom: 7.0, top: { cols: 3, rows: 1 }, frame: 0.08 });
  k.mat('pleister');
  for (let i = 1; i < left.length - 1; i++) {
    for (const pts of [left, half(1)]) {
      const [xa, ya] = pts[i], [xb, yb] = pts[i + 1];
      k.ledgeAlong(xa, ya, xb, yb, [[WALL - 0.02, 0], [WALL + 0.08, 0], [WALL + 0.08, 0.1], [WALL - 0.02, 0.1]], C.dark);
    }
  }
  for (const sx of [-1, 1]) {
    k.block(XC + sx * 1.25 - 0.1, CB1, 0, XC + sx * 1.25 + 0.1, 7.35, WALL + 0.08, C.dark); // strook
    for (const y of [6.55, 6.95]) k.block(XC + sx * 1.35 - 0.32, y, 0, XC + sx * 1.35 + 0.32, y + 0.07, WALL + 0.05, C.dark);
    // pinakels (obelisk) op de hoeken en trappen
    for (const [x, y] of [[W / 2 - 0.2, 6.45], [2.0, 6.8], [1.55, 7.45]]) {
      k.block(XC + sx * x - 0.1, y, 0.0, XC + sx * x + 0.1, y + 0.18, WALL + 0.12, C.dark);
      k.turned(XC + sx * x, y + 0.18, WALL / 2 + 0.02, [[0, 0.08], [0.35, 0.03], [0.4, 0.0]], C.dark, { n: 4 });
    }
    k.turned(XC + sx * 2.85, 6.45, WALL + 0.05, [[0, 0.14], [0.08, 0.16], [0.16, 0.12], [0.24, 0.0]], C.dark, { n: 8 }); // krul
  }
  // bekroning
  k.block(XC - 1.25, 7.85, 0, XC + 1.25, 8.0, WALL + 0.1, C.dark);
  k.mat('pleister').slab(rect(XC - 1.1, 8.0, XC + 1.1, 8.75), 0, WALL, C.grey);
  k.block(XC - 0.9, 8.2, WALL, XC + 0.9, 8.3, WALL + 0.04, C.dark);
  k.block(XC - 1.18, 8.7, 0, XC + 1.18, 8.83, WALL + 0.1, C.dark);
  k.arch(XC, 8.83, 2.0, 0.55, 0.16, -0.05, WALL + 0.08, C.dark, { n: 10 });
  k.mat('pleister').slab([[XC - 1.0, 8.83], [XC + 1.0, 8.83], ...k.roundTop(XC, 8.83, 2.0, { rise: 0.55, n: 10 }).reverse().slice(1, -1)].reverse(), 0, WALL - 0.02, C.grey);
  k.block(XC - 0.08, 8.83, WALL, XC + 0.08, 9.5, WALL + 0.06, C.dark);
  k.turned(XC, 9.45, WALL / 2, [[0, 0.07], [0.15, 0.08], [0.25, 0.04], [0.7, 0.0]], C.gold, { n: 6 }); // pirondel
  // zadeldak achter de halsgevel (nok haaks op de straat)
  k.mat('dak').add([[L + 0.1, CB1, -0.05], [XC, 8.75, -0.05], [XC, 8.75, -9.0], [L + 0.1, CB1, -9.0]], [[0, 3, 2, 1]], C.roof);
  k.mat('dak').add([[R - 0.1, CB1, -0.05], [XC, 8.75, -0.05], [XC, 8.75, -9.0], [R - 0.1, CB1, -9.0]], [[0, 1, 2, 3]], C.roof);
  // witte pui met terugliggende glazen winkelwand
  k.mat('pleister');
  k.block(L, 0, 0, s(1.0), PUI, WALL, C.pui);
  k.block(s(5.65), 0, 0, R, PUI, WALL, C.pui);
  k.block(s(1.0), 2.71, 0, s(5.65), PUI, WALL, C.pui);
  k.mat('schrijnwerk').block(s(1.0), 2.15, -0.08, s(5.65), 2.71, 0.0, C.black);
  for (const [a, b] of [[s(1.0), s(1.05)], [s(5.6), s(5.65)]]) k.block(a, 0, -0.08, b, 2.71, WALL, C.pui);
  const GC = [1.07, 1.6, 2.2, 2.85, 3.64, 4.2, 4.85, 5.6].map(s);
  for (let i = 0; i < GC.length - 1; i++) {
    const a = GC[i], b = GC[i + 1];
    if (i === 3) k.pane((a + b) / 2, 0.05, 2.15, b - a, { z: -0.06, colour: C.pui, glass: '262a2d', frame: 0.07, panel: 0.35, panelColour: C.pui });
    else k.pane((a + b) / 2, 0.05, 2.15, b - a, { z: -0.06, colour: C.pui, glass: '2c3236', frame: 0.05 });
  }
  k.mat('natuursteen').block(s(1.0), 0, -0.08, s(5.65), 0.04, 0.0, '6a6c6e');
  plint(L, R, '5a5c5e');
}

save('poelestraat-4', k, [
  { knoop: 'p26a-voor', bag: '0014100010938855', gevel: g26 },
  { knoop: 'p40-voor', bag: '0014100010933685', gevel: g40 },
  { knoop: 'p40-west', bag: '0014100010933685', gevel: g40w },
  { knoop: 'p39-voor', bag: '0014100010958768', gevel: g39 },
  { knoop: 'p41-voor', bag: '0014100010941775', gevel: g41 },
  { knoop: 'p43-voor', bag: '0014100010958769', gevel: g43 },
  { knoop: 'p44-voor', bag: '0014100010958701', gevel: g44 },
], { bron: 'docs/panden/poelestraat-4.md', append: true });
for (const [n, g] of Object.entries({ g26, g40, g40w, g39, g41, g43, g44 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
