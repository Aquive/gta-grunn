// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoogstraatje, plak 1: alleen de gevels waarvoor een bruikbare foto bestaat (zie docs/panden/hoogstraatje-1.md):
//  · Gelkingestraat 21 (BAG 0014100010937328, De Betere Tijden): hoekpand, noordgevel (aan het Hoogstraatje) en oostgevel
//    (aan de Gelkingestraat) met witte pilasters, ornament en kroonlijst op donkere baksteen;
//  · Gelkingestraat 15-17 / Hoogstraatje 12-14 (BAG 0014100010955995, 1974): lange oostwand met glazen plint,
//    café (Sisling; op de foto van 2020 nog New Orleans Jazz Café) en bruin bakstenen verdiepingen met crèmekleurige
//    balkons en erkers met blauwe kozijnen.
// Bakken: node scripts/bake/hoogstraatje-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden),
// y omhoog, z naar buiten; s = afstand vanaf de linkerhoek gezien vanaf de straat.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkUithang } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

// ── Gelkingestraat 21, hoekpand (rijksmonument 18457: drie traveeën, vensters met stucwerk, forse lijst). Kleuren uit de
//    Mapillary-foto's 2020 (2903905329824956, 300326308228134, 809108179732780): donkere baksteen, wit stuc. ──
const CA = { brick: '6a3a2c', white: 'e6e3d9', whiteLo: 'cfcbbf', dark: '15130f', glass: '262d32', frame: 'ece9dd', slate: '3e3b3a', green: '1f6b3a' };

/** Venster met stuc-omlijsting (wit), sluitsteen en dorpel; gat moet in de baksteenplaat zitten. */
function surround(x, y0, y1, w, { ornament = true, band = 0.19, cols = 1, rows = 2, glass = CA.glass } = {}) {
  k.mat('pleister');
  k.block(x - w / 2 - band, y0 - 0.12, 0, x - w / 2, y1 + band, WALL + 0.07, CA.white);
  k.block(x + w / 2, y0 - 0.12, 0, x + w / 2 + band, y1 + band, WALL + 0.07, CA.white);
  k.block(x - w / 2 - band, y1, 0, x + w / 2 + band, y1 + band, WALL + 0.07, CA.white);
  k.block(x - w / 2 - band - 0.04, y0 - 0.16, 0, x + w / 2 + band + 0.04, y0, WALL + 0.1, CA.whiteLo);
  if (ornament) {
    k.block(x - 0.14, y1 + band, 0, x + 0.14, y1 + band + 0.22, WALL + 0.1, CA.white);
    k.block(x - 0.07, y1 + band + 0.22, 0, x + 0.07, y1 + band + 0.34, WALL + 0.1, CA.white);
  }
  k.pane(x, y0, y1, w, { z: WALL - 0.08, colour: 'e9e6d9', glass, cols, rows, frame: 0.07 });
}

/** Pilaster met voet en kapiteel (stuc). */
function pilaster(a, b, y1) {
  k.mat('pleister');
  k.block(a, 0.45, 0, b, y1, WALL + 0.16, CA.white);
  k.block(a - 0.05, 0.4, 0, b + 0.05, 0.75, WALL + 0.2, CA.whiteLo);
  k.block(a - 0.06, y1 - 0.32, 0, b + 0.06, y1, WALL + 0.22, CA.whiteLo);
  // ovaal paneel (ellips) in de schacht
  k.block((a + b) / 2 - 0.12, 1.7, WALL + 0.16, (a + b) / 2 + 0.12, 2.6, WALL + 0.19, CA.whiteLo);
}

const gN = gevel('0014100010937328', [133, 249.3], [123.8, 253.3]); // noordgevel (links = oostelijke hoek)
{
  k.node('gk21-noord');
  const W = gN.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const G1 = 3.6, TOP = 10.3;
  // vlak met twee vensteropeningen boven de deurpartij, rest blinde baksteen
  const holes = [rect(s(0.6), 0.4, s(1.8), G1), rect(s(1.2) - 0.6, 4.4, s(1.2) + 0.6, 6.65), rect(s(1.2) - 0.52, 7.7, s(1.2) + 0.52, 9.3)];
  k.mat('baksteen').slab(rect(L, 0.4, R, TOP), 0, WALL, CA.brick, { holes });
  // begane grond: pilasterpaar rond een diepe donkere ingang, fries/kroonlijst erboven
  pilaster(s(0.0), s(0.6), G1);
  pilaster(s(1.8), s(2.4), G1);
  k.mat('schrijnwerk').block(s(0.6), 0.4, WALL - 0.3, s(1.8), G1, WALL - 0.12, CA.dark);
  k.mat('pleister').block(s(-0.05), G1, 0, s(2.5), G1 + 0.62, WALL + 0.3, CA.white);
  k.ledge(s(-0.1), s(2.55), G1 + 0.62, prof([[0.05, 0.05], [0.14, 0.1], [0.3, 0.16]]), CA.whiteLo, { ends: true });
  // vensters met stucomlijsting
  surround(s(1.2), 4.4, 6.65, 1.2, { rows: 3 });
  surround(s(1.2), 7.7, 9.3, 1.04, { rows: 2, band: 0.17 });
  // forse kroonlijst (RCE: voorbouw bekroond door forse lijst)
  k.mat('pleister').ledge(L - 0.12, R + 0.12, TOP - 0.1, prof([[0.1, 0.08], [0.24, 0.2], [0.4, 0.3], [0.52, 0.42], [0.6, 0.52]]), CA.white, { ends: true });
  roofBack(L, R, TOP + 0.35, 11.8, 5, '3a3532', { uit: 0.3 });
  // De Betere Tijden (OSM 2023, geschat: geen foto van het bord): kleine gouden letters op het fries
  k.mat('neon');
  letters(k, 'DE BETERE TIJDEN', s(1.2), G1 + 0.31, WALL + 0.3, 2.1, 0.26, { font: 'playfair', colour: 'c9a24a', depth: 0.015 });
  // Brand-bierschild (groen, gezien op de foto's) aan de hoekpilaster
  merkUithang(k, 'Brand', { x: s(0.0) - 0.0, y: 2.55, z: WALL + 0.2, w: 0.42, h: 0.42, bg: CA.green, fg: 'f1f1ea', tekst: 'Brand', uit: 0.05 });
}

const gO = gevel('0014100010937328', [136.5, 256.4], [133, 249.3]); // oostgevel (links = zuid)
{
  k.node('gk21-oost');
  const W = gO.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const G1 = 3.6, TOP = 10.3;
  const AX = [1.4, 3.8, 6.2];
  const holes = AX.flatMap((x) => [rect(s(x) - 0.5, 4.5, s(x) + 0.5, 6.55), rect(s(x) - 0.45, 7.75, s(x) + 0.45, 9.1)]);
  k.mat('baksteen').slab(rect(L, G1, R, TOP), 0, WALL, CA.brick, { holes });
  // pilasters en winkelvensters met kruisraam (lood-in-glas bovenlicht)
  for (const [a, b] of [[0, 0.4], [2.4, 2.8], [4.8, 5.2], [7.2, 7.9]]) pilaster(s(a), s(b), G1);
  k.mat('schrijnwerk').block(L, 0.4, WALL - 0.12, R, G1, WALL - 0.1, CA.dark);
  for (const x of AX) k.pane(s(x), 0.7, G1 - 0.1, 1.9, { z: WALL - 0.04, colour: 'ece9dd', glass: '2a3438', cols: 3, rows: 1, transom: 2.55, top: { cols: 6, rows: 2 }, frame: 0.07 });
  k.mat('pleister').block(L - 0.03, G1, 0, R + 0.03, G1 + 0.62, WALL + 0.3, CA.white);
  k.ledge(L - 0.06, R + 0.06, G1 + 0.62, prof([[0.05, 0.05], [0.14, 0.1], [0.3, 0.16]]), CA.whiteLo, { ends: true });
  for (const x of AX) {
    surround(s(x), 4.5, 6.55, 1.0, { rows: 3 });
    surround(s(x), 7.75, 9.1, 0.9, { rows: 2, band: 0.17, ornament: false });
  }
  k.mat('pleister').ledge(L - 0.12, R + 0.12, TOP - 0.1, prof([[0.1, 0.08], [0.24, 0.2], [0.4, 0.3], [0.52, 0.42], [0.6, 0.52]]), CA.white, { ends: true });
  roofBack(L, R, TOP + 0.35, 11.8, 5, '3a3532', { uit: 0.3 });
}

// ── Gelkingestraat 15-17 / Hoogstraatje 12-14 (BAG 0014100010955995, 1974): lange oostwand. Foto's 2020 (Mapillary
//    610769390318431, 478187310158238, 300326308228134): glazen plint met café aan het noordeinde, bruine baksteen met
//    crèmekleurige balkonplaten en erkers met blauwe kozijnen, aan het zuideinde witte lintramen. ──
const CB = { brick: '6e3d2b', cream: 'e0d08c', creamLo: 'c4b67a', blue: '1b2a66', glass: '8aa6ae', glassDk: '1e272b', white: 'ecebe4', maroon: '3a1a1d', gold: 'd1a84a' };
const gB = gevel('0014100010955995', [128.1, 244.2], [113.6, 210.1]); // links = zuid
{
  k.node('gk15-oost');
  const W = gB.breedte, L = -W / 2, R = W / 2, s = (v) => L + v; // s = afstand vanaf het zuideinde
  const G1 = 4.1, F1 = 7.2, TOP = 10.15;
  // ground floor: glazen plint over de volle breedte, caféfascia aan het noordeinde (laatste 14 m)
  const cafe0 = W - 8.5;
  k.mat('schrijnwerk').block(L, 0, 0, R, G1, WALL - 0.12, '1b1b1c');
  k.mat('natuursteen').block(L, 0, WALL - 0.14, R, 0.35, WALL + 0.02, '3b3b3d');
  // glasvakken (verspiegeld grijsblauw glas) met dunne stalen penanten
  const gb = Math.round(cafe0 / 2.9);
  const gw = cafe0 / gb;
  for (let i = 0; i < gb; i++) {
    const a = s(i * gw), b = s((i + 1) * gw);
    k.pane((a + b) / 2, 0.45, G1 - 0.45, gw - 0.12, { z: WALL - 0.1, colour: '3a3d40', glass: CB.glass, cols: 1, rows: 1, frame: 0.06, transom: 3.15, top: { cols: 1, rows: 1 } });
  }
  // café (noordeinde): donker bordeauxrood fries, houten pui met ruiten, deur
  const c0 = s(cafe0), c1 = R;
  k.mat('schrijnwerk').block(c0, 0.4, WALL - 0.3, c1, G1 - 0.55, WALL - 0.2, '1e1412');
  const cn = 3, cw = (c1 - c0) / cn;
  for (let i = 0; i < cn; i++) k.pane(c0 + cw * (i + 0.5), 0.55, G1 - 0.75, cw - 0.2, { z: WALL - 0.04, colour: '2a1416', glass: '2a2f30', cols: 2, rows: 2, frame: 0.07 });
  k.mat('schrijnwerk').block(c0, G1 - 0.6, WALL - 0.12, c1, G1 + 0.02, WALL + 0.12, CB.maroon); // fascia
  k.mat('neon');
  letters(k, 'Café Sisling', (c0 + c1) / 2, G1 - 0.3, WALL + 0.13, 5.4, 0.36, { font: 'playfair', colour: CB.gold, depth: 0.02 });
  // bovenverdiepingen: bruine baksteen, platen en erkers per vak van 4,6 m (vanaf het zuiden)
  k.mat('baksteen').slab(rect(L, G1, R, TOP), 0, WALL, CB.brick);
  k.mat('pleister').block(L - 0.02, G1 - 0.05, 0, R + 0.02, G1 + 0.3, WALL + 0.45, CB.cream); // plaat boven de plint
  const unit = W / 8;
  for (let u = 0; u < 8; u++) {
    const a = L + u * unit, b = a + unit, m = (a + b) / 2;
    const fromNorth = 7 - u;
    if (fromNorth === 0 || fromNorth === 4) {
      // balkon: crèmekleurige borstwering over twee verdiepingen, donkere nis erachter
      k.mat('schrijnwerk').block(a + 0.4, F1 - 0.1, WALL - 0.2, b - 0.4, TOP - 0.4, WALL - 0.17, '241a16');
      k.mat('pleister').block(a + 0.3, F1 + 0.0, WALL - 0.02, b - 0.3, F1 + 1.15, WALL + 0.95, CB.cream);
      k.block(a + 0.3, TOP - 1.2, WALL - 0.02, b - 0.3, TOP - 0.1, WALL + 0.95, CB.cream);
      k.pane(m, G1 + 0.55, F1 - 0.6, 2.4, { z: WALL - 0.02, colour: CB.blue, glass: '1e272b', cols: 2, rows: 2, frame: 0.07 });
    } else if (fromNorth === 1 || fromNorth === 2 || fromNorth === 5) {
      // erker met blauwe kozijnen, crème onderkant (afgeschuind)
      const ey = fromNorth === 2 ? F1 - 0.2 : G1 + 0.7;
      k.mat('schrijnwerk').block(m - 1.15, ey, WALL, m + 1.15, ey + 2.1, WALL + 0.8, CB.blue);
      k.pane(m, ey + 0.1, ey + 2.0, 2.0, { z: WALL + 0.8, colour: CB.blue, glass: '27343a', cols: 3, rows: 2, frame: 0.06, depth: 0.05 });
      k.mat('pleister').add([[m - 1.2, ey, WALL + 0.85], [m + 1.2, ey, WALL + 0.85], [m + 1.2, ey - 0.55, WALL + 0.1], [m - 1.2, ey - 0.55, WALL + 0.1]], [[0, 1, 2, 3]], CB.cream);
      k.block(m - 1.2, ey + 2.1, WALL, m + 1.2, ey + 2.28, WALL + 0.9, CB.cream);
    } else {
      // lintramen (wit kozijn) met crème borstwering, twee rijen
      for (const [y0, y1] of [[G1 + 0.75, F1 - 0.55], [F1 + 0.75, TOP - 0.7]]) {
        k.pane(m, y0, y1, unit - 0.7, { z: WALL - 0.04, colour: CB.white, glass: '27343a', cols: 4, rows: 1, frame: 0.06 });
        k.mat('pleister').block(a + 0.15, y0 - 0.45, WALL - 0.02, b - 0.15, y0 - 0.02, WALL + 0.04, CB.creamLo);
      }
    }
  }
  k.mat('pleister').block(L - 0.03, F1 - 0.25, 0, R + 0.03, F1 + 0.03, WALL + 0.3, CB.cream); // vloerband
  k.block(L - 0.03, TOP - 0.1, 0, R + 0.03, TOP + 0.25, WALL + 0.35, CB.cream); // dakrand
  k.mat('dak').block(L, TOP + 0.25, -6, R, TOP + 0.4, WALL + 0.3, '4a4846'); // plat dak
}

save('hoogstraatje-1', k, [
  { knoop: 'gk21-noord', bag: '0014100010937328', gevel: gN },
  { knoop: 'gk21-oost', bag: '0014100010937328', gevel: gO },
  { knoop: 'gk15-oost', bag: '0014100010955995', gevel: gB },
], { bron: 'docs/panden/hoogstraatje-1.md', append: true });
for (const [n, g] of Object.entries({ gN, gO, gB })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
