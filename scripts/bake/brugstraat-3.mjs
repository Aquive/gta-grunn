// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Brugstraat, plak 3 (westelijk van de Muntstraat-kruising, richting Hoge der A). Noordwand (oneven, gevels kijken naar het
// zuiden): 15 (baksteen met stenen portaal), 17 (baksteen, Cave Oporto) en de winkelgalerij Huurman 1909 (19 en 21: pilaren van
// roodbruin graniet onder baksteenverdiepingen). Zuidwand (even, kijkt naar het noorden): 22 (Roka: witte pui onder bruine baksteen).
// Niet gebakken: 18/18a-e en 20a/b (geen bruikbare foto: de Mapillary-opnamen volgen de straat en zien deze gevels alleen aan de
// rand van het beeld), zie docs/panden/brugstraat-3.md. Bakken: node scripts/bake/brugstraat-3.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';
import { gevel, save, bagPand } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
/** Zuinig raam (alleen zichtbare vlakken): kozijn + roeden + glas; grote ruiten (etalage), bogen en deuren gaan naar k.pane. */
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => {
  if (o.arched || o.panel != null || w > 1.7 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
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
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Gevel van een BAG-pand met een eigen uitstek (voor de galerij: bovenmuur op de pilaarlijn, vóór de BAG-lijn). */
const gevelUit = (bag, a, b, uit) => {
  const g = gevel(bag, a, b);
  const d = g.uit - uit;
  return { ...g, uit, anker: [+(g.anker[0] - g.normaal[0] * d).toFixed(3), +(g.anker[1] - g.normaal[1] * d).toFixed(3)] };
};
/** Rechte vervolg-gevel op dezelfde lijn als `g` (s0..s1 vanaf de linkerhoek van g), hoort bij BAG-pand `bag`. */
const along = (g, bag, s0, s1) => {
  const L = g.breedte, e = [(g.rechtsHoek[0] - g.links[0]) / L, (g.rechtsHoek[1] - g.links[1]) / L];
  const P = (s) => [g.links[0] + e[0] * s, g.links[1] + e[1] * s];
  const pl = edgePlacement(P(s0), P(s1), bagPand(bag).footprint);
  const anker = [+(pl.anker[0] + pl.normaal[0] * g.uit).toFixed(3), +(pl.anker[1] + pl.normaal[1] * g.uit).toFixed(3)];
  return { ...pl, anker, uit: g.uit, links: P(s0), rechtsHoek: P(s1) };
};

// Kleuren: hex = kleur overdag (compensatie oude shader teruggedraaid, herkleur 2026-12-25; baksteen ×1,4, graniet ×1,4)
const C = {
  brick: '71342a', brickD: '5e2b24', brickBr: '5a3026', cream: 'b0a070', creamD: '8f825c', white: 'cfcab8', glass: '1f2a30', frame: 'cdc8b6',
  granite: '77433d', cap: '77736b', plinth: '6f6b64', wood: '7a4a22', woodD: '3b2a1c', roof: '2c3038', cornice: '4a4a48',
  black: '1c1d20', stone: 'a29d92', stoneL: 'b7b2a6', ochre: '9a7a34',
};

// ── Winkelgalerij Huurman 1909 (Brugstraat 19 en 21): gedeelde opbouw ──
const BAND = [3.65, 4.6];       // gele geglazuurde band boven de pilaren
const AF = [[5.3, 7.7], [8.6, 11.0], [11.9, 13.9]]; // vensterhoogtes van de drie verdiepingen
const AGOOT = 14.5;
function galerij(naam, g, { eersteKolom, laatsteKolom = true, vensters, bays }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BACK = -g.uit + 0.06; // achterwand van de galerij (op de BAG-lijn, 6 cm ervoor)
  const holes = [];
  for (const c of vensters) for (const f of AF) holes.push(rect(s(c - 0.6), f[0], s(c + 0.6), f[1]));
  k.mat('baksteen').slab(rect(L, BAND[1], R, AGOOT), 0, WALL, C.brick, { holes });
  // gele band: voorvlak en onderzijde (plafond van de galerij)
  k.mat('pleister').slab(rect(L, BAND[0], R, BAND[1]), 0, WALL, C.cream);
  k.add([[L, BAND[0], WALL], [R, BAND[0], WALL], [R, BAND[0], BACK], [L, BAND[0], BACK]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.creamD);
  k.mat('natuursteen').ledge(L - 0.0, R + 0.0, AGOOT - 0.0, prof([[0.04, 0.08], [0.12, 0.16], [0.26, 0.18], [0.36, 0.1]]), C.cornice, { ends: true });
  k.ledge(L, R, BAND[1], prof([[0.03, 0.05], [0.1, 0.09]]), C.cornice, { ends: true });
  // ramen met witte kozijnen en natuurstenen dorpels
  for (const c of vensters) for (const f of AF) {
    k.pane(s(c), f[0], f[1], 1.2, { colour: C.frame, glass: C.glass, cols: 2, rows: 4, frame: 0.06, bar: 0.03, z: 0.04 });
    k.mat('natuursteen').block(s(c) - 0.7, f[0] - 0.09, WALL - 0.02, s(c) + 0.7, f[0], WALL + 0.07, C.stone);
  }
  // pilaren: roodbruin graniet met grijs kapiteel en voetblok; boven elke pilaar een gele pijler tot de band
  bays.forEach((cx, i) => {
    const first = i === 0, last = i === bays.length - 1;
    if ((first && !eersteKolom) || (last && !laatsteKolom)) return;
    const x = s(cx), z = 0.0;
    k.mat('natuursteen').block(x - 0.27, 0, z - 0.27, x + 0.27, 0.5, z + 0.27, C.plinth, { skip: ['bottom'] });
    k.turned(x, 0.5, z, [[0, 0.24], [2.45, 0.21], [2.5, 0.22], [2.6, 0.27], [2.8, 0.31], [3.0, 0.3], [3.15, 0.34]], C.granite, { n: 12 });
    k.block(x - 0.3, 3.5, z - 0.3, x + 0.3, 3.65, z + 0.3, C.cap);
    k.mat('pleister').block(x - 0.28, BAND[0], z - 0.28, x + 0.28, BAND[1], z + 0.28, C.cream);
  });
  // achterwand: houten kozijnen met etalageruiten per travee, donker plint
  k.mat('schrijnwerk').block(L, 0, BACK - 0.05, R, BAND[0], BACK, C.woodD);
  const edges = bays.map((b) => s(b));
  for (let i = 0; i < edges.length - 1; i++) {
    const x0 = edges[i] + 0.35, x1 = edges[i + 1] - 0.35;
    k.pane((x0 + x1) / 2, 0.45, 3.4, x1 - x0, { z: BACK + 0.0, colour: C.wood, glass: '2c2a26', frame: 0.1, depth: 0.1, transom: 2.7 });
  }
  return { W, L, R, s, BACK };
}

// ═══════════════ Brugstraat 21 (BAG 0014100010956477, hoek Hoge der A 2-6): linkerhelft van de galerij, SLA; Gezien:
//   Mapillary 521192452391788, 912469409320437 (2020-07-08). Bovenmuur op de pilaarlijn (1,15 m voor de BAG-lijn). ═══
const g21 = gevelUit('0014100010956477', [-421, 307.3], [-415.4, 307.2], 1.15);
{
  const { W, L, s } = galerij('bs21-voor', g21, { eersteKolom: true, vensters: [1.4, 4.2], bays: [0, 2.8, 5.6] });
  merkBord(k, 'SLA', { x: s(2.8), y: 3.05, z: -1.0, w: 1.5, h: 0.32, tekst: 'SLA', bg: '2b4a2a', fg: 'f3efe2', font: 'archivo', frac: 0.7, bord: false });
  roofBack(L, L + W, AGOOT + 0.6, 15.1, 6.0, C.roof, { uit: 0.3 });
}

// ═══════════════ Brugstraat 19 (BAG 0014100010928110): rechterhelft van de galerij, Ace & Tate (optiek, OSM 2026). ═══
const g19 = along(g21, '0014100010928110', g21.breedte, g21.breedte + 5.7);
{
  const { W, L, s } = galerij('bs19-voor', g19, { eersteKolom: false, vensters: [1.5, 4.2], bays: [0, 2.85, 5.7] });
  merkBord(k, 'Ace & Tate', { x: s(2.85), y: 3.05, z: -1.0, w: 1.7, h: 0.32, tekst: 'ACE & TATE', bg: '1c1d20', fg: 'f3efe2', font: 'archivo', frac: 0.6, bord: false });
  roofBack(L, L + W, AGOOT + 0.6, 15.1, 6.0, C.roof, { uit: 0.3 });
}

// ═══════════════ Brugstraat 17 (BAG 0014100010935114, hoek Cave Oporto): baksteen met drie traveeën, grote witte kozijnen,
//   pui met houten deur en kleine luifel; bord CAVE OPORTO. Gezien: Mapillary 158373682902300, 282038530334231 (2020). ═══
const g17 = gevel('0014100010935114', [-409.2, 308.9], [-400.9, 308.5]);
{
  k.node('bs17-voor');
  const W = g17.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const WX = [1.35, 4.15, 6.95]; // middelpunten van de drie traveeën
  const F1 = [4.75, 7.05], F2 = [8.0, 10.1];
  const holes = [];
  for (const c of WX) holes.push(rect(s(c - 0.8), F1[0], s(c + 0.8), F1[1]), rect(s(c - 0.7), F2[0], s(c + 0.7), F2[1]));
  k.mat('baksteen').slab(rect(L, 3.9, R, 10.6), 0, WALL, C.brick, { holes });
  for (const c of WX) {
    k.pane(s(c), F1[0], F1[1], 1.6, { colour: C.frame, glass: C.glass, cols: 2, rows: 4, frame: 0.07, bar: 0.032, z: 0.04 });
    k.pane(s(c), F2[0], F2[1], 1.4, { colour: C.frame, glass: C.glass, cols: 2, rows: 4, frame: 0.06, bar: 0.03, z: 0.04 });
    k.mat('natuursteen').block(s(c) - 0.95, F1[0] - 0.1, WALL - 0.02, s(c) + 0.95, F1[0], WALL + 0.08, C.stoneL);
    k.block(s(c) - 0.85, F2[0] - 0.09, WALL - 0.02, s(c) + 0.85, F2[0], WALL + 0.07, C.stone);
    k.block(s(c) - 0.95, F1[1], WALL - 0.02, s(c) + 0.95, F1[1] + 0.14, WALL + 0.05, C.stoneL);
  }
  k.mat('natuursteen').ledge(L - 0.03, R + 0.03, 10.6, prof([[0.05, 0.08], [0.14, 0.14], [0.28, 0.16], [0.38, 0.1]]), C.stoneL, { ends: true });
  roofBack(L, R, 11.2, 12.6, 5.0, C.roof, { uit: 0.3 });
  // pui: bruine plint en houten kozijnen, deur rechts met luifel; de gevel heeft hier geen arcade
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.5, WALL + 0.05, C.woodD);
  k.block(L, 3.3, 0, R, 3.9, WALL + 0.06, C.woodD);
  k.pane(s(2.0), 0.5, 3.3, 3.3, { z: WALL - 0.1, colour: C.wood, glass: '2a2723', cols: 2, frame: 0.09, transom: 2.55 });
  k.pane(s(5.35), 0.5, 3.3, 1.9, { z: WALL - 0.1, colour: C.wood, glass: '2a2723', cols: 2, frame: 0.09, transom: 2.55 });
  k.pane(s(7.4), 0.0, 3.3, 1.1, { z: WALL - 0.1, colour: '5a2220', glass: '2a2723', panel: 1.1, panelColour: '5a2220', frame: 0.08, transom: 2.55 });
  k.mat('natuursteen').block(s(6.7), 3.35, WALL, s(8.1), 3.55, WALL + 0.75, C.stoneL); // luifel boven de deur
  merkBord(k, 'Cave Oporto', { x: s(6.0), y: 3.4, z: WALL + 0.06, w: 1.05, h: 0.42, tekst: 'CAVE OPORTO', bg: 'e6dcc0', fg: '2a2a40', font: 'playfair', frac: 0.5, bord: false });
}

// ═══════════════ Brugstraat 15 (BAG 0014100010913987): baksteen, twee verdiepingen met twee grote witte ramen, onderaan een
//   witte gebeeldhouwde rondboogpoort (rechts) en een zwarte pui (Suitsupply, OSM 2026). Gezien: Mapillary 491627168944933,
//   158373682902300 (2020): de pui zelf is er niet op te zien (2020: andere zaak), poort en bovenverdiepingen wel. ═══
const g15 = gevel('0014100010913987', [-400.7, 308.5], [-393.8, 308.1]);
{
  k.node('bs15-voor');
  const W = g15.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const WX = [1.5, 4.0]; // twee grote ramen
  const F1 = [4.65, 7.1], F2 = [8.0, 10.2];
  const holes = [];
  for (const c of WX) holes.push(rect(s(c - 0.75), F1[0], s(c + 0.75), F1[1]), rect(s(c - 0.7), F2[0], s(c + 0.7), F2[1]));
  holes.push(rect(s(5.55), F1[0], s(6.55), F1[1]), rect(s(5.6), F2[0], s(6.5), F2[1]));
  k.mat('baksteen').slab(rect(L, 3.9, R, 10.7), 0, WALL, C.brick, { holes });
  for (const c of WX) {
    k.pane(s(c), F1[0], F1[1], 1.5, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07, bar: 0.032, z: 0.04 });
    k.pane(s(c), F2[0], F2[1], 1.4, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.06, bar: 0.03, z: 0.04 });
  }
  k.pane(s(6.05), F1[0], F1[1], 1.0, { colour: C.frame, glass: C.glass, cols: 1, rows: 3, frame: 0.06, z: 0.04 });
  k.pane(s(6.05), F2[0], F2[1], 0.9, { colour: C.frame, glass: C.glass, cols: 1, rows: 3, frame: 0.06, z: 0.04 });
  for (const c of [...WX, 6.05]) {
    k.mat('natuursteen').block(s(c) - 0.85, F1[0] - 0.1, WALL - 0.02, s(c) + 0.85, F1[0], WALL + 0.08, C.stoneL);
    k.block(s(c) - 0.8, F2[0] - 0.09, WALL - 0.02, s(c) + 0.8, F2[0], WALL + 0.07, C.stone);
  }
  k.mat('natuursteen').ledge(L - 0.03, R + 0.03, 10.7, prof([[0.05, 0.08], [0.14, 0.14], [0.28, 0.16], [0.38, 0.1]]), C.stoneL, { ends: true });
  roofBack(L, R, 11.3, 12.0, 5.0, C.roof, { uit: 0.3 });
  // pui links (zwart, Suitsupply), poort rechts
  k.mat('schrijnwerk').block(L, 0, 0, s(5.0), 0.45, WALL + 0.05, C.black);
  k.pane(s(2.5), 0.45, 3.35, 4.7, { z: WALL - 0.1, colour: C.black, glass: '20262a', cols: 3, frame: 0.07 });
  k.block(L, 3.35, 0, s(5.0), 3.95, WALL + 0.08, C.black);
  merkBord(k, 'Suitsupply', { x: s(2.5), y: 3.45, z: WALL + 0.08, w: 3.4, h: 0.4, tekst: 'SUITSUPPLY', bg: C.black, fg: 'f1eee6', font: 'archivo', frac: 0.5, bord: false });
  // poort: twee pilasters + rondboog van witte steen, donkere opening
  const px = s(5.95), pw = 1.5;
  k.mat('natuursteen');
  k.block(px - pw / 2 - 0.3, 0, 0, px - pw / 2, 3.3, WALL + 0.14, C.stoneL);
  k.block(px + pw / 2, 0, 0, px + pw / 2 + 0.3, 3.3, WALL + 0.14, C.stoneL);
  k.arch(px, 3.3, pw, 0.55, 0.3, 0, WALL + 0.14, C.stoneL);
  k.block(px - pw / 2 - 0.4, 3.35 + 0.55 + 0.3, 0, px + pw / 2 + 0.4, 3.9, WALL + 0.18, C.stone);
  k.mat('schrijnwerk').block(px - pw / 2, 0, WALL - 0.02, px + pw / 2, 3.3, WALL, '2a1f1a');
}

// ═══════════════ Brugstraat 22 (BAG 0014100010923251): Roka. Witte pui met zwart opschrift onder twee verdiepingen donkerbruine
//   baksteen met grote witte ramen en okergele lateien. Zuidwand, de gevel kijkt naar het noorden. Gezien: Mapillary
//   3943462555766823, 491554388702131, 282038530334231 (2020-03/07, schuin, ± 60°). ═══
const g22 = gevel('0014100010923251', [-408.7, 320.2], [-415.9, 319.7]);
{
  k.node('bs22-voor');
  const W = g22.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const WX = [1.6, 5.2];
  const F1 = [5.4, 7.6], F2 = [8.4, 10.1];
  const holes = [];
  for (const c of WX) holes.push(rect(s(c - 0.8), F1[0], s(c + 0.8), F1[1]), rect(s(c - 0.8), F2[0], s(c + 0.8), F2[1]));
  k.mat('baksteen').slab(rect(L, 4.7, R, 10.4), 0, WALL, C.brickBr, { holes });
  for (const c of WX) {
    k.pane(s(c), F1[0], F1[1], 1.6, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07, bar: 0.032, z: 0.04 });
    k.pane(s(c), F2[0], F2[1], 1.6, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07, bar: 0.032, z: 0.04 });
    k.mat('natuursteen').block(s(c) - 0.95, F1[1], WALL - 0.02, s(c) + 0.95, F1[1] + 0.16, WALL + 0.06, C.ochre);
    k.block(s(c) - 0.95, F2[1], WALL - 0.02, s(c) + 0.95, F2[1] + 0.16, WALL + 0.06, C.ochre);
    k.block(s(c) - 0.95, F1[0] - 0.1, WALL - 0.02, s(c) + 0.95, F1[0], WALL + 0.07, C.stone);
    k.block(s(c) - 0.95, F2[0] - 0.1, WALL - 0.02, s(c) + 0.95, F2[0], WALL + 0.07, C.stone);
  }
  k.mat('natuursteen').ledge(L - 0.03, R + 0.03, 10.4, prof([[0.05, 0.08], [0.14, 0.14], [0.28, 0.16], [0.38, 0.1]]), C.ochre, { ends: true });
  roofBack(L, R, 11.0, 12.3, 5.0, C.roof, { uit: 0.3 });
  // pui: grote etalageruit, witte pijler rechts (en smalle stijl links), zwarte fries met ROKA
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.4, WALL + 0.04, C.black);
  k.pane(s(2.6), 0.4, 3.75, 4.9, { z: WALL - 0.1, colour: 'dcd8cc', glass: '4a5558', cols: 3, frame: 0.06 });
  k.mat('pleister').block(s(5.1), 0.4, 0, R, 3.75, WALL + 0.06, 'cdc9bf');
  k.block(L, 0.4, 0, s(0.12), 3.75, WALL + 0.06, 'cdc9bf');
  k.mat('schrijnwerk').block(L, 3.75, 0, R, 4.7, WALL + 0.06, C.black);
  merkBord(k, 'Roka', { x: s(2.6), y: 3.95, z: WALL + 0.06, w: 2.4, h: 0.5, tekst: 'ROKA', bg: C.black, fg: 'f1eee6', font: 'archivo', frac: 0.7, bord: false });
  for (const sg of [-1, 1]) k.mat('natuursteen').block(sg < 0 ? L : R - 0.4, 4.3, 0, sg < 0 ? L + 0.4 : R, 4.7, WALL + 0.14, C.ochre);
}

save('brugstraat-3', k, [
  { knoop: 'bs21-voor', bag: '0014100010956477', gevel: g21 },
  { knoop: 'bs19-voor', bag: '0014100010928110', gevel: g19 },
  { knoop: 'bs17-voor', bag: '0014100010935114', gevel: g17 },
  { knoop: 'bs15-voor', bag: '0014100010913987', gevel: g15 },
  { knoop: 'bs22-voor', bag: '0014100010923251', gevel: g22 },
], { bron: 'docs/panden/brugstraat-3.md', append: true });
for (const [n, g] of Object.entries({ g21, g19, g17, g15, g22 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
