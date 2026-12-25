// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 12 (docs/panden/gedempte-zuiderdiep-12.md). Noordwand (kijkt naar het zuiden), van oost naar west:
// 73, 75, 77, 79, 81, 83, 85. Bakken: node scripts/bake/gedempte-zuiderdiep-12.mjs. Assen per knoop: x rechts gezien
// vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkUithang, merkVerticaal, letters, ovaal } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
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
const archHole = (xc, y0, w, spring, rise) => [[xc - w / 2, y0], [xc + w / 2, y0], ...k.roundTop(xc, spring, w, { rise, n: 6 }).reverse()];
/** Dak achter de gevel: voorvlak van de dakrand (y0) naar de nok (y1) op `diep` achter de gevel. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const win = (x, y0, y1, w, o = {}) => k.pane(x, y0, y1, w, { z: WALL - 0.06, frame: 0.07, ...o });
const sill = (x, y, w, col, mat = 'natuursteen') => k.mat(mat).block(x - w / 2 - 0.06, y - 0.09, 0, x + w / 2 + 0.06, y, WALL + 0.07, col);
const cornice = (L, R, y, col, big = 1, mat = 'pleister') => k.mat(mat).ledge(L - 0.08, R + 0.08, y, prof([[0.08 * big, 0.06], [0.2 * big, 0.14], [0.34 * big, 0.26]]), col, { ends: true });
/** Steen-/stucomlijsting van een boogvenster: twee stijlen + segmentboog. */
const surround = (xc, y0, w, spring, rise, band, col, mat, z1 = WALL + 0.06) => {
  k.mat(mat);
  k.block(xc - w / 2 - band, y0, 0, xc - w / 2, spring, z1, col); k.block(xc + w / 2, y0, 0, xc + w / 2 + band, spring, z1, col);
  k.arch(xc, spring, w, rise, band, 0, z1, col, { n: 8 });
};
/** Doekluifel (schuin) met rechte voorrand. */
const awning = (x0, x1, y0, y1, uit, col) => {
  k.mat('schrijnwerk').add([[x0, y0, WALL], [x1, y0, WALL], [x1, y1, WALL + uit], [x0, y1, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y1 - 0.2, WALL + uit - 0.04, x1, y1, WALL + uit, col);
};

// Kleuren: hex = kleur overdag (compensatie oude shader voor baksteen teruggedraaid, herkleur 2026-12-25; doek ongemoeid).
const C = { black: '18181a', glass: '1f282c', glassD: '12161a', white: 'e9e4d6', roof: '2c2f33' };


const GLAS_LICHT = '5b6b70';

// ── Gedempte Zuiderdiep 73 (BAG 0014100010944535, 5,2 m; 1898): Chaplin's Pub. Zwart/donkergroen houten pui met crème-gele
//    kozijnen, grote ruiten (rooster), deur met stoep; erboven donkerbruine baksteen met twee verdiepingsvensters in
//    crèmegele omlijsting en crème kroonlijst. GEZIEN: Mapillary 2018 (1253964378370054, 1698026303717792, grazend vanaf
//    de pui); verdiepingshoogtes, dak en bovenste verdieping GESCHAT. ──
const g73 = gevel('0014100010944535', [-37.1, 531.5], [-32.0, 530.6]);
{
  k.node('zd73-voor');
  const W = g73.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 5.2);
  const BR = '473229', CREAM = 'c9b46a', EAVE = 6.6;
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.3), rect(s(0.6), 3.9, s(2.0), 5.7), rect(s(3.2), 3.9, s(4.6), 5.7)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  k.mat('schrijnwerk').block(L, 0, 0, R, 3.3, WALL - 0.1, '1a2a24'); // achterwand pui
  // pui: zwarte plint, grote ruit links, deur rechts, bovenlicht
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.55, WALL + 0.06, '15181a');
  k.pane(s(1.55), 0.55, 3.0, 2.8, { z: WALL - 0.06, colour: '1a2a24', glass: '12161a', cols: 3, rows: 2, frame: 0.1, depth: 0.1, transom: 2.3, top: { cols: 3, rows: 1 } });
  k.pane(s(4.15), 0.15, 3.0, 1.15, { z: WALL - 0.06, colour: '1a2a24', glass: '12161a', cols: 1, rows: 2, panel: 1.0, panelColour: '1a2a24', frame: 0.1, depth: 0.1, transom: 2.3, top: { cols: 1, rows: 1 } });
  k.mat('natuursteen').block(s(3.4), 0, WALL, s(4.9), 0.15, WALL + 0.45, '3a3a3a'); // stoepje
  k.mat('schrijnwerk').block(L, 3.0, 0, R, 3.35, WALL + 0.1, CREAM); // fries boven de pui
  for (const c of [1.3, 3.9]) {
    win(s(c), 3.9, 5.7, 1.4, { colour: CREAM, glass: C.glass, cols: 2, rows: 3, transom: 5.0, top: { cols: 2, rows: 1 }, frame: 0.09 });
    sill(s(c), 3.9, 1.4, 'a89a68', 'pleister');
  }
  k.mat('pleister').ledge(L, R, 3.35, prof([[0.05, 0.1], [0.1, 0.16]]), 'b9ac86');
  cornice(L, R, EAVE - 0.4, 'b9ac86', 1.3);
  merkUithang(k, "Chaplin's Pub", { x: s(0.25), y: 3.5, z: WALL, w: 0.9, h: 0.5, tekst: "CHAPLIN'S\nPUB", fg: 'ece6d4', bg: '1a1d1c', font: 'archivoBlack', frac: 0.55 });
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 8.2, 4, C.roof, { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 75 (BAG 0014100010937387, 5,4 m; 1915): Eetcafé d'Ouwe Brandweer (OSM). Begane grond: witte
//    paneelwand links, rode dubbele remisedeur rechts; erboven crème gepleisterde verdiepingen met donkere kozijnen en kroonlijst.
//    GEZIEN: Mapillary 1698026303717792, 486692765717193 (2018, grazend). Verdiepingen en dak GESCHAT (geen opschrift gezien). ──
const g75 = gevel('0014100010937387', [-44.1, 531.7], [-38.7, 531.8]);
{
  k.node('zd75-voor');
  const W = g75.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 5.4);
  const CR = 'c9c0a0', RED = '8a1a14', EAVE = 8.2, DK = '2a221e';
  const FL = [[3.9, 5.6], [6.3, 8.0]];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.4)];
  for (const [y0, y1] of FL) for (const c of [1.35, 4.05]) holes.push(rect(s(c - 0.5), y0, s(c + 0.5), y1));
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, CR, { holes });
  k.mat('pleister').block(L, 0, 0, R, 3.4, WALL - 0.1, '9d9680');
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.4, WALL + 0.05, '3a3834');
  k.pane(s(1.1), 0.9, 2.5, 1.2, { z: WALL - 0.06, colour: 'd9d4c4', glass: '1b1f21', cols: 2, rows: 2, frame: 0.08, depth: 0.08 });
  k.pane(s(3.7), 0.1, 3.3, 2.1, { z: WALL - 0.06, colour: RED, glass: '2a1a18', cols: 2, rows: 3, panel: 1.5, panelColour: RED, frame: 0.12, depth: 0.1, transom: 2.55, top: { cols: 2, rows: 1 } });
  k.mat('natuursteen').block(s(2.5), 0, WALL, s(4.9), 0.12, WALL + 0.3, '4a4a48');
  k.mat('pleister').block(L, 3.4, 0, R, 3.6, WALL + 0.08, 'd8d0b6');
  for (const [y0, y1] of FL) for (const c of [1.35, 4.05]) { win(s(c), y0, y1, 1.0, { colour: DK, glass: C.glass, cols: 2, rows: 3, transom: y1 - 0.6, top: { cols: 2, rows: 1 } }); sill(s(c), y0, 1.0, 'd8d0b6', 'pleister'); }
  cornice(L, R, EAVE - 0.4, 'd8d0b6', 1.2);
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 10.0, 4.5, C.roof, { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 77 (BAG 0014100010913508, 5,5 m; 1900): rood geschilderde winkelpui (houten borstwering, grote ruit,
//    rode deur met stoep), erboven crème gepleisterde gevel, drie verdiepingen met donkerbruine kozijnen. GEZIEN: Mapillary
//    486692765717193 (2018, grazend); aantal en maat van de vensters GESCHAT. ──
const g77 = gevel('0014100010913508', [-49.6, 531.7], [-44.1, 531.7]);
{
  k.node('zd77-voor');
  const W = g77.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 5.5);
  const CR = 'cbc2a2', RED = '8e1712', EAVE = 10.2, DK = '2e231d';
  const FL = [[3.8, 5.6], [6.2, 8.0], [8.5, 9.9]];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.2)];
  for (const [y0, y1] of FL) for (const c of [1.5, 4.0]) holes.push(rect(s(c - 0.55), y0, s(c + 0.55), y1));
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, CR, { holes });
  k.mat('schrijnwerk').block(L, 0, 0, R, 3.2, WALL - 0.1, '2a1412');
  k.mat('schrijnwerk').block(L, 0, 0, R, 1.0, WALL + 0.06, RED);
  k.pane(s(1.7), 1.0, 2.85, 3.1, { z: WALL - 0.06, colour: RED, glass: '1c1614', cols: 3, rows: 1, frame: 0.1, depth: 0.1 });
  k.pane(s(4.35), 0.5, 2.85, 1.0, { z: WALL - 0.06, colour: RED, glass: '2a1a18', cols: 1, rows: 2, panel: 1.3, panelColour: RED, frame: 0.1, depth: 0.1 });
  k.mat('natuursteen').block(s(3.7), 0, WALL, s(5.1), 0.5, WALL + 0.5, '4a4a48');
  k.mat('schrijnwerk').block(L, 2.85, 0, R, 3.3, WALL + 0.12, RED);
  for (const [y0, y1] of FL) for (const c of [1.5, 4.0]) { win(s(c), y0, y1, 1.1, { colour: DK, glass: C.glass, cols: 2, rows: 3, transom: y1 - 0.6, top: { cols: 2, rows: 1 } }); sill(s(c), y0, 1.1, 'd8d0b6', 'pleister'); }
  k.mat('pleister').ledge(L, R, 3.3, prof([[0.05, 0.1], [0.1, 0.16]]), 'd8d0b6');
  cornice(L, R, EAVE - 0.4, 'd8d0b6', 1.3);
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 11.9, 5, C.roof, { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 79 en 81 (BAG 0014100010934670, 4,6 m en 0014100010937347, 4,6 m; 1910 en 1905): beige/gele baksteenblok
//    met witte kozijnen. 79: brede boogvormige winkelruit (Kapsoones colorbar) met wit omlijste boog en bank, ingang rechts met
//    huisnummer; 81: roze doekluifel (kapsalon Kapsoones 2), gele erker op de eerste verdieping, gele kozijnen, gele
//    consolefries onder de kroonlijst. GEZIEN: Mapillary 372539040802204, 2947345272177130 (2018), 1099729850536133,
//    4214555158589883 (2020), Commons 14985203 (2011, rechterstrook). Verdiepingshoogtes uit Commons; dakvorm GESCHAT. ──
const g79 = gevel('0014100010934670', [-55.2, 531.6], [-50.6, 531.7]);
{
  k.node('zd79-voor');
  const W = g79.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 4.6);
  const BEIGE = 'b3a67c', WHITE = 'e9e4d6', EAVE = 10.2;
  const FL = [[4.4, 6.7], [7.7, 9.9]];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.3)];
  for (const [y0, y1] of FL) for (const c of [1.2, 3.4]) holes.push(rect(s(c - 0.5), y0, s(c + 0.5), y1));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BEIGE, { holes });
  k.mat('schrijnwerk').block(L, 0, 0, R, 3.3, WALL - 0.1, '2a2a2a');
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.5, WALL + 0.05, 'cfd0c6');
  // brede boogruit, wit omlijst
  const wx = s(1.85), ww = 3.0;
  k.pane(wx, 0.5, 2.5, ww, { z: WALL - 0.06, arched: 0.6, colour: WHITE, glass: '25302f', cols: 3, rows: 1, frame: 0.09, depth: 0.1 });
  surround(wx, 0.5, ww, 2.5, 0.6, 0.14, WHITE, 'pleister');
  letters(k, 'kapsoones', wx, 1.55, WALL + 0.03, 2.2, 0.5, { font: 'archivoBlack', colour: 'd8318a', depth: 0.015 });
  k.mat('schrijnwerk').block(wx - 1.3, 0.26, WALL, wx + 1.3, 0.42, WALL + 0.35, 'e9e4d6'); // witte bank
  k.mat('schrijnwerk').block(wx - 1.3, 0.42, WALL, wx + 1.3, 0.5, WALL + 0.35, '7aa05a'); // groen kussen
  // ingang rechts (beige pijler met nummer)
  k.pane(s(4.0), 0.1, 2.5, 0.8, { z: WALL - 0.06, colour: WHITE, glass: '25302f', cols: 1, rows: 1, panel: 1.0, panelColour: WHITE, frame: 0.08, depth: 0.1 });
  k.mat('pleister').block(L, 3.3, 0, R, 3.55, WALL + 0.08, 'd6ccae');
  for (const [y0, y1] of FL) for (const c of [1.2, 3.4]) { win(s(c), y0, y1, 1.0, { colour: WHITE, glass: C.glass, cols: 2, rows: 3, transom: y1 - 0.65, top: { cols: 2, rows: 1 } }); sill(s(c), y0, 1.0, WHITE, 'pleister'); }
  k.mat('ijzer').block(s(2.3) - 1.4, 7.1, WALL, s(2.3) + 1.4, 7.15, WALL + 0.55, '1c1c1e'); // balkon 2e verdieping
  k.mat('ijzer').block(s(2.3) - 1.4, 7.1, WALL + 0.5, s(2.3) + 1.4, 8.0, WALL + 0.55, '1c1c1e');
  cornice(L, R, EAVE - 0.4, 'd6ccae', 1.2);
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 11.6, 4.5, C.roof, { uit: 0.3 });
}

const g81 = gevel('0014100010937347', [-59.8, 531.5], [-55.2, 531.6]);
{
  k.node('zd81-voor');
  const W = g81.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 4.6);
  const BEIGE = 'b3a67c', WHITE = 'e9e4d6', YEL = 'cfae52', PINK = '9a1650', EAVE = 10.2;
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.3), rect(s(0.35), 4.4, s(1.35), 6.7), rect(s(0.35), 7.7, s(1.35), 9.9), rect(s(3.3), 7.7, s(4.3), 9.9)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BEIGE, { holes });
  k.mat('schrijnwerk').block(L, 0, 0, R, 3.3, WALL - 0.1, '2a2a2a');
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.5, WALL + 0.05, 'cfd0c6');
  k.pane(s(2.1), 0.5, 2.7, 2.6, { z: WALL - 0.06, colour: WHITE, glass: '25302f', cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
  k.pane(s(4.0), 0.1, 2.7, 0.75, { z: WALL - 0.06, colour: WHITE, glass: '25302f', cols: 1, rows: 1, panel: 1.0, panelColour: WHITE, frame: 0.08, depth: 0.1 });
  // roze doekluifel met rechte voorrand en tekst
  k.mat('schrijnwerk').add([[L + 0.1, 3.15, WALL], [R - 0.1, 3.15, WALL], [R - 0.1, 2.75, WALL + 1.05], [L + 0.1, 2.75, WALL + 1.05]], [[0, 1, 2, 3], [3, 2, 1, 0]], PINK);
  k.block(L + 0.1, 2.55, WALL + 1.0, R - 0.1, 2.75, WALL + 1.05, PINK);
  letters(k, 'kapsalon kapsoones', s(2.3), 2.65, WALL + 1.06, 2.9, 0.16, { font: 'archivo', colour: 'f2d8e4', depth: 0.01 });
  k.mat('pleister').block(L, 3.3, 0, R, 3.55, WALL + 0.08, 'd6ccae');
  // erker (geel hout) op de eerste verdieping, rechts
  k.mat('schrijnwerk').block(s(2.4), 3.7, 0, s(4.2), 7.1, WALL + 0.5, YEL);
  k.mat('glas').add([[s(2.55), 4.6, WALL + 0.51], [s(4.05), 4.6, WALL + 0.51], [s(4.05), 6.7, WALL + 0.51], [s(2.55), 6.7, WALL + 0.51]], [[0, 1, 2, 3]], C.glass);
  for (const xx of [s(2.55), s(3.3), s(4.05)]) k.mat('schrijnwerk').block(xx - 0.04, 4.6, WALL + 0.5, xx + 0.04, 6.7, WALL + 0.57, 'efe6c4');
  k.pane(s(0.85), 4.4, 6.7, 1.0, { z: WALL - 0.06, colour: YEL, glass: C.glass, cols: 2, rows: 3, frame: 0.08, depth: 0.08, transom: 6.0, top: { cols: 2, rows: 1 } });
  for (const [x, w] of [[0.85, 1.0], [3.8, 1.0]]) win(s(x), 7.7, 9.9, w, { colour: YEL, glass: C.glass, cols: 2, rows: 3, transom: 9.2, top: { cols: 2, rows: 1 } });
  // gele consolefries
  k.mat('schrijnwerk').block(L - 0.03, EAVE - 0.55, 0, R + 0.03, EAVE - 0.12, WALL + 0.15, YEL);
  cornice(L, R, EAVE - 0.12, 'd6ccae', 1.0);
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 11.6, 4.5, C.roof, { uit: 0.3 });
}

// ── Gedempte Zuiderdiep 83, 83a (BAG 0014100010948934, 5,7 m; art deco, 1940): rode baksteen met crème middenband van pijlers
//    en bakstenen visgraatvelden, vier ronde ramen met baksteenrand, groot venster per verdieping, bovenste verdieping met vijf
//    smalle ramen onder een groenkoperen tentdak. Begane grond: crème pui; 2011 Smart Makelaardij, 2020 rode ijswinkel (GINO,
//    OSM: De IJscobar). GEZIEN: Commons 14985203 (2011, frontaal, ~86 px/m op de breedte) en Mapillary 1099729850536133 (2020). ──
const g83 = gevel('0014100010948934', [-65.5, 531.1], [-59.8, 531.5]);
{
  k.node('zd83-voor');
  const W = g83.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 5.7);
  const BR = '5c3227', BR2 = '4e2920', CREAM = 'c9bd96', EAVE = 12.15, GREENR = '6f9c88', RED = '9a1a14';
  const FL = [[3.85, 5.35], [6.4, 7.9]];
  const holes = [rect(L + 0.01, 0, R - 0.01, 2.75)];
  holes.push(rect(s(1.3), 3.85, s(4.3), 5.35)); // groot raam 1e verdieping (liggend)
  holes.push(rect(s(1.3), 6.4, s(4.3), 7.9));
  for (const x of [1.4, 1.95, 3.0, 3.55]) { /* bovenverdieping: vijf smalle ramen, hieronder */ }
  holes.push(rect(s(1.3), 8.8, s(4.4), 11.2));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, BR, { holes });
  k.mat('pleister').block(L, 0, 0, R, 2.8, WALL - 0.1, '8a8264');
  k.mat('pleister').block(s(1.3), 8.8, 0, s(4.4), 11.2, WALL - 0.08, 'b9ad88'); // achterwand bovenvensters
  // visgraatvelden (iets lichter) tussen de grote ramen
  k.mat('baksteen').block(s(1.3), 5.4, WALL - 0.01, s(4.3), 6.35, WALL + 0.02, BR2);
  k.mat('baksteen').block(s(1.3), 7.95, WALL - 0.01, s(4.3), 8.75, WALL + 0.02, BR2);
  k.mat('baksteen').block(s(1.3), 2.8, WALL - 0.01, s(4.3), 3.8, WALL + 0.02, BR2);
  // crème pijlers over de volle hoogte (dicht om het middenveld) en kroonband
  k.mat('pleister');
  k.block(s(1.15), 2.8, 0, s(1.3), 11.5, WALL + 0.08, CREAM); k.block(s(4.3), 2.8, 0, s(4.45), 11.5, WALL + 0.08, CREAM);
  k.block(s(1.15), 11.45, 0, s(4.45), 11.55, WALL + 0.08, CREAM);
  // ronde ramen met baksteenrand (1e en 2e verdieping, links en rechts)
  const circ = (cx, cy, r, n = 12) => Array.from({ length: n }, (_, q) => [cx + r * Math.cos((q * 2 * Math.PI) / n), cy + r * Math.sin((q * 2 * Math.PI) / n)]);
  for (const [cx, cy] of [[0.5, 4.2], [5.2, 4.2], [0.5, 7.15], [5.2, 7.15]]) {
    k.mat('baksteen').slab(circ(s(cx), cy, 0.4), WALL - 0.02, WALL + 0.04, BR2);
    k.mat('glas').slab(circ(s(cx), cy, 0.3), WALL + 0.0, WALL + 0.05, C.glass, { sides: false });
  }
  // ramen
  k.pane(s(2.8), 3.85, 5.35, 3.0 - 0.1, { z: WALL - 0.06, colour: C.white, glass: '7d8a8e', cols: 1, rows: 1, frame: 0.07, depth: 0.08 });
  k.pane(s(2.8), 6.4, 7.9, 3.0 - 0.1, { z: WALL - 0.06, colour: C.white, glass: '5a6a70', cols: 1, rows: 1, frame: 0.07, depth: 0.08 });
  k.mat('schrijnwerk').block(s(0.35), 3.85, WALL - 0.02, s(0.8), 4.15, WALL + 0.05, '2a1c18'); // klein venster 1e verdieping links (schematisch)
  for (const [x, c] of [[1.55, '4f8a6a'], [2.5, 'efe6d0'], [3.1, 'efe6d0'], [4.05, '4f8a6a']]) {
    k.pane(s(x), 8.9, 11.1, 0.4 + (c === '4f8a6a' ? 0.1 : 0), { z: WALL - 0.04, colour: c, glass: '8a9aa0', cols: 1, rows: 1, frame: 0.06, depth: 0.08 });
  }
  // begane grond: crème pui met drie delen
  k.mat('pleister').block(L, 0, 0, R, 0.4, WALL + 0.05, 'a89f80');
  k.mat('schrijnwerk').block(L, 2.2, 0, R, 2.75, WALL + 0.1, RED);
  letters(k, 'GINO', s(2.85), 2.48, WALL + 0.11, 1.3, 0.32, { font: 'archivoBlack', colour: 'f0ece2', depth: 0.02 });
  k.pane(s(0.6), 0.4, 2.2, 0.95, { z: WALL - 0.06, colour: RED, glass: '1e1a18', cols: 1, rows: 1, panel: 1.0, panelColour: RED, frame: 0.08, depth: 0.1 });
  k.pane(s(2.85), 0.4, 2.2, 2.4, { z: WALL - 0.06, colour: RED, glass: '1e1a18', cols: 2, rows: 1, frame: 0.1, depth: 0.1 });
  k.pane(s(5.1), 0.4, 2.2, 0.85, { z: WALL - 0.06, colour: '6aa28a', glass: '1e1a18', cols: 1, rows: 1, panel: 1.0, panelColour: '6aa28a', frame: 0.08, depth: 0.1 });
  k.mat('pleister').block(L, 2.75, 0, R, 2.85, WALL + 0.1, 'a89f80'); // luifelrand
  // tentdak groenkoper
  k.mat('dak').add([[s(0.75), EAVE + 0.05, WALL], [s(4.95), EAVE + 0.05, WALL], [s(4.55), 13.7, WALL - 0.9], [s(1.15), 13.7, WALL - 0.9]], [[0, 1, 2, 3]], GREENR);
  k.mat('dak').add([[s(1.15), 13.7, WALL - 0.9], [s(4.55), 13.7, WALL - 0.9], [s(4.55), 12.2, -3.0], [s(1.15), 12.2, -3.0]], [[0, 1, 2, 3]], GREENR);
  k.mat('dak').add([[s(0.75), EAVE + 0.05, WALL], [s(1.15), 13.7, WALL - 0.9], [s(1.15), 12.2, -3.0], [s(0.75), EAVE + 0.05, -3.0]], [[0, 1, 2, 3]], GREENR);
  k.mat('dak').add([[s(4.95), EAVE + 0.05, WALL], [s(4.95), EAVE + 0.05, -3.0], [s(4.55), 12.2, -3.0], [s(4.55), 13.7, WALL - 0.9]], [[0, 1, 2, 3]], GREENR);
  roofBack(L + 0.05, R - 0.05, EAVE - 0.5, EAVE + 0.3, 4.5, C.roof, { uit: 0.05 });
}

// ── Gedempte Zuiderdiep 85 (BAG 0014100010955964, 8,8 m; 1915 hoekpand met Nieuwstad-steeg): crèmegeel gestuct (huidige verf),
//    vier boogvormige verdiepingsvensters met donkere omlijsting en krul, kroonlijst, donker pannendak met dakkapel; begane
//    grond: café Toet (zwart bord TOET boven de deur, ruiten met 'NATUURLIJK VERS & PUUR' en 'MET LIEFDE GEMAAKT'). GEZIEN:
//    Mapillary 307762684081587 (2020, frontaal, ~95 px/m) en Commons 27864799 (2013). Dak GESCHAT. ──
const g85 = gevel('0014100010955964', [-75.2, 530.7], [-66.4, 531.1]);
{
  k.node('zd85-voor');
  const W = g85.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 8.8);
  const CR = 'c8bf8e', DK = '2a342f', EAVE = 7.3;
  const up = [1.26, 3.1, 5.1, 7.15];
  const holes = [rect(L + 0.01, 0, R - 0.01, 3.6)];
  for (const c of up) holes.push(archHole(s(c), 3.9, 1.15, 5.8, 0.45));
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, CR, { holes });
  k.mat('pleister').block(L, 0, 0, R, 3.6, WALL - 0.1, '9c9468');
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.55, WALL + 0.05, '2a2a28');
  const gx = [[0.92, 1.0, 0.55], [2.5, 1.0, 0.55], [5.76, 1.1, 0.55], [7.58, 1.1, 0.55]];
  for (const [c, w, y0] of gx) k.pane(s(c), y0, 2.8, w, { z: WALL - 0.06, colour: DK, glass: '171c1e', cols: 2, rows: 2, frame: 0.07, depth: 0.08 });
  k.pane(s(4.0), 0.1, 2.9, 0.9, { z: WALL - 0.06, colour: DK, glass: '171c1e', cols: 1, rows: 1, panel: 1.0, panelColour: DK, frame: 0.07, depth: 0.08 });
  k.mat('schrijnwerk').block(s(3.5), 2.9, 0, s(4.5), 3.45, WALL + 0.1, '151515'); // zwart bord boven de deur
  letters(k, 'TOET', s(4.0), 3.18, WALL + 0.11, 0.8, 0.3, { font: 'archivoBlack', colour: 'f0ece2', depth: 0.02 });
  for (const [c, t] of [[5.76, 'NATUURLIJK\nVERS & PUUR'], [7.58, 'MET LIEFDE\nGEMAAKT']]) {
    const [a, b] = t.split('\n');
    letters(k, a, s(c), 2.55, WALL - 0.04, 0.95, 0.12, { font: 'archivo', colour: 'ece6d4', depth: 0.01 });
    letters(k, b, s(c), 2.35, WALL - 0.04, 0.95, 0.12, { font: 'archivo', colour: 'ece6d4', depth: 0.01 });
  }
  k.mat('pleister').block(L, 3.6, 0, R, 3.85, WALL + 0.07, '3e4a44'); // donkere cordonlijst
  for (const c of up) {
    k.pane(s(c), 3.9, 5.8, 1.15, { z: WALL - 0.06, arched: 0.45, colour: DK, glass: '1c2a26', cols: 2, rows: 3, frame: 0.07, depth: 0.08 });
    surround(s(c), 3.9, 1.15, 5.8, 0.45, 0.1, DK, 'pleister', WALL + 0.05);
  }
  cornice(L - 0.2, R + 0.2, EAVE - 0.45, 'd8d0a8', 1.5);
  // pannendak met dakkapel (links van het midden)
  roofBack(L + 0.05, R - 0.05, EAVE + 0.1, 9.0, 4.5, C.roof, { uit: 0.3 });
}

const delen = [
  { knoop: 'zd73-voor', bag: '0014100010944535', gevel: g73 },
  { knoop: 'zd75-voor', bag: '0014100010937387', gevel: g75 },
  { knoop: 'zd77-voor', bag: '0014100010913508', gevel: g77 },
  { knoop: 'zd79-voor', bag: '0014100010934670', gevel: g79 },
  { knoop: 'zd81-voor', bag: '0014100010937347', gevel: g81 },
  { knoop: 'zd83-voor', bag: '0014100010948934', gevel: g83 },
  { knoop: 'zd85-voor', bag: '0014100010955964', gevel: g85 },
];
save('gedempte-zuiderdiep-12', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-12.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
