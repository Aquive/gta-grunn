// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gelkingestraat, plak 1: oostwand (kant Grote Markt → zuid): Grote Markt 39 (zijgevel), 933649 en 941751 (samen één
// gepilasterde gevel met bakstenen penanten en witte panelen), 941750 (crème) en Gelkingestraat 10 (The End Karaoke);
// westwand: Gelkingestraat 1 (Kokomo; granieten pui, luifel met balustrade, donkere wand) en het noordelijke deel
// met leisteen bekleding en neon-opschrift. Bakken: node scripts/bake/gelkingestraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (oostwand: noordkant; westwand: zuidkant).
// Maten: alleen schuine Mapillary-beelden (2020-06, 4-10 m); breedtes uit de BAG, hoogtes en assen geschat (± 0,3 m).
// Zie docs/panden/gelkingestraat-1.md.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, schijf } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Etalageruit met kozijn (glas iets terug). */
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null, frame = 0.06, glass = '22282b', top = null } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass, cols, frame, ...(transom != null ? { transom, top: top ?? { cols } } : {}) });
/** Affiche (dun vlak op de gevel). */
const poster = (x, y0, y1, w, col, band = null) => {
  k.mat('schrijnwerk').block(x - w / 2, y0, WALL - 0.02, x + w / 2, y1, WALL + 0.03, col);
  if (band) k.block(x - w / 2 + 0.03, y0 + 0.04, WALL + 0.03, x + w / 2 - 0.03, y0 + (y1 - y0) * 0.35, WALL + 0.045, band);
};

// ── Grote Markt 39, zijgevel Gelkingestraat (BAG 0014100010955989, 1350, rijksmonument 18472): lichtgrijs gepleisterde
//    gevel met drie assen hoge schuifvensters (witte kozijnen), op de begane grond een zwarte fries boven twee winkelpuien
//    met witte kozijnen en rode bakstenen penanten (nu leeg, met affiches). Mapillary 490975978857682 en 371671917614019 (2020-06). ──
const g39 = gevel('0014100010955989', [100, 140.1], [102, 146.5]);
{
  k.node('gk39-voor');
  const W = g39.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { grey: 'a3a8ad', brick: '6e3a2f', black: '1b1b1e', white: 'e4e2da', frame: 'ece9dd', glass: '262d32', plinth: '1c1c1f', cream: 'cfc9b0' };
  const G1 = 3.3, FR = 4.5, F1 = [5.2, 7.7], F2 = [8.4, 10.5], COR = 11.0;
  const AX = [1.05, 3.35, 5.65], WW = 1.15;
  const holes = AX.flatMap((x) => [rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1]), rect(s(x) - WW / 2, F2[0], s(x) + WW / 2, F2[1])]);
  k.mat('pleister').slab(rect(L, FR, R, COR), 0, WALL, C.grey, { holes });
  // begane grond: plint, penanten, puien
  const piers = [[0, 0.55], [3.0, 3.45], [6.15, 6.71]];
  k.mat('natuursteen').block(L, 0, 0, R, 0.7, WALL + 0.02, C.plinth);
  k.mat('baksteen');
  for (const [a, b] of piers) k.block(s(a), 0.7, 0, s(b), G1 + 0.2, WALL + 0.05, C.brick);
  k.mat('pleister').block(L, 0.7, 0, R, G1 + 0.2, WALL - 0.02, C.white);
  // zwarte fries over de volle breedte (Mapillary: dikke zwarte band met lichte rand)
  k.mat('schrijnwerk').block(L - 0.02, G1 + 0.2, 0, R + 0.02, FR, WALL + 0.13, C.black);
  // puien: onder affiches in witte kozijnen, boven een rij kleine ruiten
  shopGlass(s(0.55), s(3.0), 2.55, G1 + 0.15, C.frame, { cols: 4, glass: C.glass, frame: 0.07 });
  shopGlass(s(3.45), s(6.15), 2.55, G1 + 0.15, C.frame, { cols: 4, glass: C.glass, frame: 0.07 });
  k.mat('schrijnwerk');
  for (const x of [0.9, 1.5]) poster(s(x), 0.95, 2.45, 0.5, 'f1f1ee', 'e0728a');
  k.pane(s(2.5), 0.7, 2.5, 0.8, { z: WALL - 0.02, colour: C.black, glass: C.glass, cols: 1, frame: 0.06 }); // zwarte deur
  for (const [x, c, b] of [[3.8, 'f1f1ee', 'e0728a'], [4.45, '2a2a2c', 'e8c13a'], [5.1, '2a52a6', null], [5.75, 'f1f1ee', 'e0728a']]) poster(s(x), 0.95, 2.45, 0.5, c, b);
  for (const [a, b] of [[0.55, 3.0], [3.45, 6.15]]) {
    k.mat('schrijnwerk').block(s(a), 0.7, WALL - 0.04, s(b), 0.78, WALL + 0.05, C.frame);
    k.block(s(a), 2.45, WALL - 0.04, s(b), 2.55, WALL + 0.05, C.frame);
  }
  // bovenverdiepingen
  for (const x of AX) {
    for (const [a, b] of [F1, F2]) {
      k.mat('pleister').block(s(x) - WW / 2 - 0.06, a - 0.1, 0, s(x) + WW / 2 + 0.06, a, WALL + 0.06, C.white);
      k.pane(s(x), a, b, WW, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
    }
  }
  k.mat('pleister').ledge(L - 0.05, R + 0.05, COR - 0.1, prof([[0.08, 0.1], [0.2, 0.2]]), C.white, { ends: true });
  roofBack(L, R, COR + 0.1, 12.24, 5, '3d3f43', { uit: 0.08 });
}

// ── Gelkingestraat, gepilasterde gevel over twee BAG-panden (933649: 12,6 m en de eerste 6,5 m van 941751): begane grond
//    met crème pilasters en kapitelen, witte kozijnen/panelen met affiches en een lichtgrijs luikenfries; erboven een
//    crème kroonlijst en twee verdiepingen donkerrode penanten met witte lekdorpels en hoge witte (dichtgezette) panelen,
//    onder een zwart dakgoot. Mapillary 244445970730153, 324125339221500, 371671917614019 (2020-06): schuin gezien. ──
const C2 = { brick: '5a3a30', white: 'ddd9cc', cream: 'd9d2bd', creamHi: 'e0dac6', plinth: 'b4afa2', shutter: 'b3b3ab', frame: 'e8e5d6', glass: '262d32', black: '1b1b1e', door: 'e0ddd0' };
const PIL = 0.44;
/** Gepilasterde begane grond + bakstenen verdiepingen voor één BAG-gevel. */
function pilastered({ L, R, s }, { pil, bays, doorBay = -1, posters, y1, ridge }) {
  const G1 = 3.55, COR0 = 3.7, COR1 = 4.5;
  const FL = 4.5;
  // muurvlak boven de kroonlijst: baksteen met grote gaten (witte panelen komen als plaat ervoor)
  const bayX = []; // [x0, x1] van de panelen boven
  const pXs = pil.map((p) => [s(p), s(p + PIL)]);
  for (let i = 0; i < pil.length - 1; i++) bayX.push([s(pil[i] + PIL), s(pil[i + 1])]);
  const last = bayX.length;
  if (R - pXs[pXs.length - 1][1] > 0.3) bayX.push([pXs[pXs.length - 1][1], R]);
  k.mat('baksteen').slab(rect(L, FL, R, y1), 0, WALL, C2.brick);
  // ruimte tussen de pilasters op de begane grond: wit paneel + luik
  k.mat('pleister').block(L, 0.7, 0, R, G1, WALL - 0.03, C2.white);
  k.mat('natuursteen').block(L, 0, 0, R, 0.7, WALL + 0.03, C2.plinth);
  // pilasters
  for (const [a, b] of pXs) {
    k.mat('pleister').block(a, 0.6, 0, b, G1, WALL + 0.14, C2.cream);
    k.block(a - 0.04, 0.55, 0, b + 0.04, 0.8, WALL + 0.16, C2.creamHi); // basis
    k.block(a - 0.07, G1 - 0.25, 0, b + 0.07, G1, WALL + 0.19, C2.creamHi); // kapiteel
  }
  // etalages per travee
  bayX.forEach(([a, b], i) => {
    if (b - a < 0.4) return;
    const w = b - a;
    if (i === doorBay) {
      k.mat('schrijnwerk').block(a + 0.08, 0.7, WALL - 0.02, b - 0.08, G1 - 0.45, WALL + 0.05, C2.door);
      for (const sg of [-1, 1]) k.block((a + b) / 2 + sg * w * 0.24 - w * 0.17, 0.95, WALL + 0.05, (a + b) / 2 + sg * w * 0.24 + w * 0.17, 2.0, WALL + 0.07, 'd2cfc0');
    } else {
      // witgeschilderde beplating in een wit kozijn met roeden (geen glas: de ramen zijn dichtgezet)
      k.mat('pleister').block(a + 0.06, 0.8, WALL - 0.03, b - 0.06, 2.8, WALL + 0.0, 'e6e2d6');
      k.mat('schrijnwerk');
      for (const y of [0.8, 1.45, 2.8]) k.block(a + 0.04, y - 0.03, WALL - 0.03, b - 0.04, y + 0.05, WALL + 0.05, C2.frame);
      const n = Math.max(2, Math.round(w / 0.8));
      for (let i = 0; i <= n; i++) { const xx = a + 0.04 + ((w - 0.08) * i) / n; k.block(xx - 0.035, 0.8, WALL - 0.03, xx + 0.035, 2.8, WALL + 0.05, C2.frame); }
    }
    // luik boven de etalage (grijs, in omlijsting)
    k.mat('schrijnwerk').block(a + 0.1, 2.9, WALL - 0.02, b - 0.1, G1 - 0.3, WALL + 0.04, C2.shutter);
  });
  // affiches (roze, groen, blauw)
  posters.forEach(([bi, off, col]) => {
    const [a, b] = bayX[bi];
    poster((a + b) / 2 + off, 0.95, 2.1, 0.5, col);
  });
  // kroonlijst boven de begane grond (crème, brede lijst)
  k.mat('pleister').block(L - 0.02, COR0 - 0.05, 0, R + 0.02, COR0 + 0.3, WALL + 0.04, C2.cream);
  k.ledge(L - 0.04, R + 0.04, COR0 + 0.3, prof([[0.06, 0.05], [0.12, 0.09], [0.18, 0.14]]), C2.cream, { ends: true });
  // donkere dakgoot/lijst boven de verdieping
  k.mat('schrijnwerk').block(L - 0.05, y1 - 0.25, 0, R + 0.05, y1 + 0.05, WALL + 0.22, '202023');
  // bakstenen penanten met witte panelen ertussen, twee verdiepingen hoog
  const P0 = FL + 0.35, P1 = y1 - 0.5;
  for (let i = 0; i < bayX.length; i++) {
    const [a, b] = bayX[i];
    if (b - a < 0.6) continue;
    const m = 0.12;
    k.mat('pleister').block(a + m, P0, WALL - 0.03, b - m, P1, WALL + 0.045, C2.white);
    // dichtgezette ramen: smalle donkere sleuven (rij per verdieping)
    for (const [ya, yb] of [[P0 + 0.5, P0 + 2.0], [P0 + 2.9, P1 - 0.5]]) {
      k.pane((a + b) / 2, ya, yb, Math.min(1.0, b - a - 0.9), { z: WALL + 0.0, colour: C2.frame, glass: '8d9496', cols: 2, frame: 0.05, rows: 1 });
    }
  }
  // witte dorpelblokken op de penanten (op verdiepingshoogte)
  for (const [a, b] of pXs) {
    for (const yy of [P0 + 2.35, P0 + 4.75]) k.mat('pleister').block(a - 0.02, yy, WALL, b + 0.02, yy + 0.22, WALL + 0.06, C2.white);
  }
  // penanten zelf: bakstenen blokken rond de panelen
  for (const [a, b] of pXs) k.mat('baksteen').block(a + 0.05, FL, 0, b - 0.05, y1 - 0.25, WALL + 0.035, C2.brick);
  roofBack(L, R, y1 + 0.05, ridge, 5, '3d3f43', { uit: 0.12 });
}

// 933649: 12,6 m, vier pilasters + travee-indeling
const g933 = gevel('0014100010933649', [102, 146.5], [105.6, 158.6]);
{
  k.node('gk933-voor');
  const W = g933.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  pilastered({ L, R, s }, {
    pil: [0, 3.34, 6.68, 9.3], doorBay: -1,
    posters: [[0, -0.5, 'e63e8c'], [0, 0.5, '3fae5a'], [1, -0.4, '2f7fd0'], [1, 0.5, 'e63e8c'], [3, -0.2, '2f7fd0']],
    y1: 10.6, ridge: 11.08,
  });
}
// 941751: 9,5 m: eerste 6,5 m dezelfde gevel, daarna een smal zwart stalen frame (afgebroken/leegstaand)
const g751 = gevel('0014100010941751', [105.6, 158.6], [108.7, 167.6]);
{
  k.node('gk751-voor');
  const W = g751.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  // tot s = 6,5: dezelfde gepilasterde gevel (hier een eigen vlak: knoop bevat alleen deze 9,5 m)
  const Lp = L, Rp = s(6.5);
  pilastered({ L: Lp, R: Rp, s }, {
    pil: [0, 2.7, 6.06], doorBay: 1,
    posters: [[0, -0.4, '2f7fd0'], [0, 0.3, 'e63e8c'], [0, 0.9, '3fae5a']],
    y1: 10.6, ridge: 11.08,
  });
  // zwart stalen frame (rechter 3 m): kolommen, regels, oude baksteenvelden, roestbruine deur
  const a = s(6.5), b = R;
  k.mat('baksteen').slab(rect(a, 0.3, b, 14.0), 0, WALL - 0.02, '3b2e29');
  k.mat('schrijnwerk').block(a, 0, 0, b, 0.3, WALL + 0.02, '25211f');
  k.mat('ijzer');
  for (const x of [a + 0.14, (a + b) / 2 + 0.2, b - 0.14]) k.block(x - 0.15, 0, WALL - 0.02, x + 0.15, 14.47, WALL + 0.14, '131315');
  for (const y of [3.6, 6.4, 9.2, 12.0, 14.2]) k.block(a, y, WALL, b, y + 0.3, WALL + 0.12, '131315');
  k.mat('schrijnwerk').block(a + 0.3, 0.3, WALL - 0.02, a + 1.4, 3.3, WALL + 0.05, '5b3a28'); // roestbruine deur
  k.block(a + 1.5, 0.3, WALL - 0.02, b - 0.35, 3.3, WALL + 0.05, '3a2a26');
  k.mat('baksteen');
  for (const [y0, y1, c] of [[3.8, 6.2, '6b5a50'], [6.6, 9.0, '5f4a42'], [9.4, 11.8, '6b5a50']]) k.block(a + 0.3, y0, WALL - 0.02, b - 0.3, y1, WALL + 0.02, c);
  roofBack(a, b, 14.2, 14.47, 4, '3d3f43', { uit: 0.12 });
}

// ── Gelkingestraat 10 (BAG 0014100010916220, gemeentelijk monument, 1442, 5 m; OSM: The End Karaoke): lichte bakstenen
//    bovengevel met een brede blauwgrijze fries, daaronder een donkere pui met rood verlicht raam en een grijs betegelde pijler. ──
const g10 = gevel('0014100010916220', [110.4, 172.2], [112.1, 176.9]);
{
  k.node('gk10-voor');
  const W = g10.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { upper: 'bdbcb0', fascia: '97a8b1', dark: '1d1e22', tile: '8b908c', red: '9e1f24', glass: '2a1a1c', frame: '1d1e22' };
  const G1 = 3.2, FR1 = 4.6, COR = 6.7;
  k.mat('baksteen').slab(rect(L, FR1, R, COR), 0, WALL, C.upper, { holes: [rect(s(1.35), 5.0, s(2.45), 6.3), rect(s(3.2), 5.0, s(4.3), 6.3)] });
  for (const x of [1.9, 3.75]) k.pane(s(x), 5.0, 6.3, 1.1, { z: WALL - 0.08, colour: 'ecece4', glass: '2d3438', cols: 2, rows: 2, frame: 0.06 });
  k.mat('schrijnwerk').block(L, G1, 0, R, FR1, WALL + 0.05, C.fascia); // blauwgrijze fries (bord)
  k.mat('natuursteen').block(s(4.2), 0, 0, R, G1, WALL + 0.04, C.tile); // betegelde pijler
  k.mat('schrijnwerk').block(L, 0, 0, s(4.2), G1, WALL - 0.12, C.dark);
  shopGlass(s(0.25), s(3.9), 0.35, G1 - 0.2, C.frame, { cols: 3, glass: 'a3262c', frame: 0.07, z: WALL - 0.08 });
  // rood verlicht raam: neon-lichtvlak achter het glas
  k.mat('neon').block(s(0.4), 0.5, WALL - 0.11, s(3.75), G1 - 0.35, WALL - 0.1, '8c1a1f');
  // The End Karaoke: ronde rode badge met tekst op de pui
  k.mat('neon');
  schijf(k, s(0.95), 1.9, WALL + 0.04, 0.5, 'b3222a', 0.02);
  letters(k, 'THE END', s(0.95), 2.02, WALL + 0.07, 0.8, 0.17, { font: 'archivoBlack', colour: 'f4eedb', depth: 0.015 });
  letters(k, 'KARAOKE', s(0.95), 1.78, WALL + 0.07, 0.8, 0.17, { font: 'archivoBlack', colour: 'f2c53d', depth: 0.015 });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, COR - 0.1, prof([[0.08, 0.1], [0.18, 0.18]]), 'cfcaba', { ends: true });
  roofBack(L, R, COR + 0.1, 7.7, 4.5, '3d3f43', { uit: 0.1 });
}

// ── 941750 (BAG 0014100010941750, 1450, 3,6 m): smalle crème gevel; roestbruin rolluik en een tegelplint, kroonlijst en twee
//    verdiepingen witte schuiframen. Mapillary 324125339221500 (2020-06): smal en schuin gezien. ──
const g750 = gevel('0014100010941750', [109.1, 168.8], [110.4, 172.2]);
{
  k.node('gk750-voor');
  const W = g750.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { cream: 'cfc8b0', white: 'e2decf', shutter: '4a3226', frame: 'ece9dd', glass: '262d32', plinth: '8c8a82' };
  const G1 = 3.4, F1 = [4.2, 6.0], COR = 8.3;
  k.mat('pleister').slab(rect(L, 0.6, R, COR), 0, WALL, C.cream, { holes: [rect(s(0.75), F1[0], s(2.9), F1[1]), rect(s(0.75), 6.5, s(2.9), 7.9)] });
  k.mat('natuursteen').block(L, 0, 0, R, 0.6, WALL + 0.03, C.plinth);
  k.mat('schrijnwerk').block(s(0.35), 0.6, WALL - 0.02, s(3.3), G1 - 0.3, WALL + 0.05, C.shutter);
  k.mat('pleister').block(L, G1 - 0.2, 0, R, G1 + 0.05, WALL + 0.07, C.white);
  for (const [a, b] of [F1, [6.5, 7.9]]) k.pane(s(1.82), a, b, 2.15, { z: WALL - 0.08, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07 });
  k.mat('pleister').ledge(L - 0.06, R + 0.06, COR - 0.1, prof([[0.1, 0.1], [0.22, 0.2], [0.34, 0.28]]), C.white, { ends: true });
  roofBack(L, R, COR + 0.15, 9.6, 4.5, '3d3f43', { uit: 0.12 });
}

// ── Gelkingestraat 1 (BAG 0014100010916219, 1983; OSM: Palace, foto's 2020: Kokomo): 22,9 m brede donkere gevel. Begane
//    grond: granieten penanten (1 m) tussen groentint spiegelglas en deuren; een zwarte luifel (2,3 m uitkragend) met stalen
//    balustrade (kruisen) en schaarmasten; daarboven een donkergrijze wand met lichtere velden, onder een stalen
//    dakrand. Mapillary 490975978857682, 758536221480013, 942187569963526, 244445970730153 (2020-06). ──
const gKA = gevel('0014100010916219', [101.7, 173.7], [94.5, 152]);
{
  k.node('gkA-voor');
  const W = gKA.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: '35373b', wallHi: '3f4146', granite: '2c2d30', glass: '3d8176', frame: '17181a', steel: '151618', glowRed: '8f1d22' };
  const G1 = 3.9, TOP = 14.87, CAN = 1.7;
  // bovenwand met lichtere (verdiepte) velden
  k.mat('schrijnwerk').slab(rect(L, G1 + 0.3, R, TOP), 0, WALL, C.wall);
  const fields = [[0.8, 5.8], [6.4, 11.4], [12.0, 17.0], [17.6, 22.1]];
  for (const [a, b] of fields) k.block(s(a), G1 + 1.6, WALL, s(b), TOP - 1.2, WALL + 0.04, C.wallHi);
  // stalen dakrand met schaarmast-verticalen
  k.mat('ijzer').block(L, TOP - 0.25, 0, R, TOP + 0.1, WALL + 0.12, C.steel);
  for (const x of [0.9, 6.4, 11.9, 17.4, 22.4]) k.block(s(x) - 0.06, G1 + 0.3, WALL + 0.02, s(x) + 0.06, TOP, WALL + 0.12, C.steel);
  // begane grond: granieten penanten + glaspuien
  const piers = [0, 3.0, 7.9, 12.1, 16.2, 20.2, 21.9].map((x) => [x, Math.min(x + 1.0, W)]);
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.04, C.granite);
  for (const [a, b] of piers) k.block(s(a), 0.5, 0, s(b), G1 + 0.3, WALL + 0.08, C.granite);
  k.mat('schrijnwerk').block(L, 0.5, 0, R, G1 + 0.3, WALL - 0.04, '1d1f21');
  const bays = [[1.0, 3.0], [4.0, 7.9], [13.1, 16.2], [17.2, 20.2], [21.0, 21.9]];
  for (const [a, b] of bays) shopGlass(s(a), s(b), 0.5, G1 - 0.1, C.frame, { cols: Math.max(2, Math.round((b - a) / 0.95)), glass: C.glass, frame: 0.07, transom: 2.9, top: { cols: Math.max(2, Math.round((b - a) / 0.95)) } });
  // drie donkergrijze deuren (halve glasruit met affiche-kleuren) onder het OCC items-paneel, rode strook ernaast
  for (let i = 0; i < 3; i++) k.pane(s(9.4 + i * 1.05), 0.5, 3.1, 0.95, { z: WALL - 0.02, colour: '2d3033', glass: ['5a3a7a', '3a5f8a', '8a4a3a'][i], cols: 1, frame: 0.08, panel: 1.1, panelColour: '2d3033' });
  // deuren met rood kozijn (rode strook naast de deuren) en OCC items-paneel
  k.mat('neon').block(s(8.55), 0.7, WALL + 0.0, s(8.75), 3.4, WALL + 0.03, 'a8171f');
  k.mat('schrijnwerk');
  k.mat('neon');
  letters(k, 'OCC', s(10.5), 3.4, WALL + 0.07, 1.3, 0.34, { font: 'archivoBlack', colour: 'd7d9db', depth: 0.02 });
  letters(k, 'items', s(10.5), 3.12, WALL + 0.07, 1.3, 0.24, { font: 'archivo', colour: 'd7d9db', depth: 0.015 });
  // luifel: zwarte plaat (glas/staal) 2,3 m uitkragend met schuine ribben, balustrade met kruisen erop
  k.mat('ijzer').block(L, G1, 0, R, G1 + 0.28, CAN, C.steel);
  for (const x of [0.5, 4.5, 8.5, 12.5, 16.5, 20.5, 22.5]) k.block(s(x) - 0.05, G1 + 0.28, 0, s(x) + 0.05, G1 + 0.32, CAN, '0d0e10');
  // balustrade als staafwerk
  k.mat('ijzer');
  const bal = (x0, x1) => {
    k.block(s(x0), G1 + 1.25, (CAN - 0.16), s(x1), G1 + 1.32, CAN, '2b2f6b'); // blauwpaarse bovenleuning
    k.block(s(x0), G1 + 0.28, (CAN - 0.14), s(x1), G1 + 0.34, (CAN - 0.02), C.steel);
    const n = Math.floor((x1 - x0) / 0.9);
    for (let i = 0; i <= n; i++) {
      const xa = x0 + i * 0.9;
      k.block(s(xa) - 0.03, G1 + 0.3, (CAN - 0.12), s(xa) + 0.03, G1 + 1.27, (CAN - 0.04), C.steel);
      if (i < n) {
        k.rod([s(xa), G1 + 0.34, (CAN - 0.08)], [s(xa + 0.9), G1 + 1.25, (CAN - 0.08)], 0.025, C.steel, { n: 4 });
        k.rod([s(xa), G1 + 1.25, (CAN - 0.08)], [s(xa + 0.9), G1 + 0.34, (CAN - 0.08)], 0.025, C.steel, { n: 4 });
      }
    }
  };
  bal(0.4, W - 0.3);
  // neonopschrift KOKOMO (lila, ronde letters) schuin op de wand + de bovenste regel
  k.mat('neon');
  letters(k, 'KOKOMO', s(14.2), G1 + 5.2, WALL + 0.04, 4.6, 1.0, { font: 'varela', colour: 'c58ff0', depth: 0.05 });
  roofBack(L, R, TOP - 0.2, TOP + 0.2, 4, '3d3f43', { uit: 0.05 });
}
// noordelijk deel: 5 m, 1,3 m voor de rest: ingang met trap onder een leistenen volume met groot KOKOMO-neon
const gKB = gevel('0014100010916219', [95.7, 151.6], [94.1, 146.9]);
{
  k.node('gkB-voor');
  const W = gKB.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { slate: '3a3c41', granite: '2c2d30', door: '1b1c1f', steel: '151618', inside: 'cfcabb' };
  const G1 = 4.3, TOP = 14.87;
  // leistenen volume (verticale platen) boven een open ingang
  k.mat('schrijnwerk').slab(rect(L, G1, R, TOP), 0, WALL + 0.1, C.slate);
  for (let x = L + 0.55; x < R - 0.2; x += 0.55) k.block(x - 0.01, G1, WALL + 0.1, x + 0.01, TOP, WALL + 0.115, '24262a');
  k.mat('natuursteen').block(L, 0, 0, L + 1.0, G1, WALL + 0.1, C.granite); // pijler zuid
  k.block(R - 1.3, 0, 0, R, G1, WALL + 0.1, C.granite); // brede pijler noord
  // nis: crème binnenwand, glazen deuren; de trap loopt voor de nis langs naar boven
  k.mat('pleister').block(L + 1.0, 0.6, -0.7, R - 1.3, G1, -0.66, C.inside);
  k.mat('schrijnwerk').block(L + 1.6, 0.9, -0.66, L + 3.0, 3.1, -0.62, C.door);
  k.mat('natuursteen');
  for (let i = 0; i < 5; i++) k.block(L + 1.0, 0, -0.7, R - 1.3, 0.17 * (i + 1), WALL + 1.1 - 0.3 * i, '3c3d40');
  k.mat('ijzer');
  k.rod([L + 1.0, 0.95, WALL + 1.0], [L + 1.0, 1.9, -0.6], 0.03, C.steel, { n: 5 });
  k.rod([L + 1.0, 1.9, -0.6], [R - 1.3, 1.9, -0.6], 0.03, C.steel, { n: 5 });
  // groot KOKOMO-neon op het leistenen volume
  k.mat('neon');
  letters(k, 'KOKOMO', 0, 7.0, WALL + 0.14, W - 0.4, 1.3, { font: 'varela', colour: 'c58ff0', depth: 0.09 });
  roofBack(L, R, TOP - 0.2, TOP + 0.2, 4, '3d3f43', { uit: 0.12 });
}

save('gelkingestraat-1', k, [
  { knoop: 'gk39-voor', bag: '0014100010955989', gevel: g39 },
  { knoop: 'gk933-voor', bag: '0014100010933649', gevel: g933 },
  { knoop: 'gk751-voor', bag: '0014100010941751', gevel: g751 },
  { knoop: 'gk750-voor', bag: '0014100010941750', gevel: g750 },
  { knoop: 'gk10-voor', bag: '0014100010916220', gevel: g10 },
  { knoop: 'gkA-voor', bag: '0014100010916219', gevel: gKA },
  { knoop: 'gkB-voor', bag: '0014100010916219', gevel: gKB },
], { bron: 'docs/panden/gelkingestraat-1.md', append: true });
for (const [n, g] of Object.entries({ g39, g933, g751, g750, g10, gKA, gKB })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
