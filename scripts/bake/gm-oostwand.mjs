// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oostwand van de Grote Markt (nieuwbouw 2014–2021 tussen Martinikerk en de Forum-kant). Bakken: node scripts/bake/gm-oostwand.mjs
// → public/models/gm-oostwand.glb + regels in public/models/placements.json. Bronnen en maten: docs/panden/gm-oostwand.md.
// Assen per knoop (gevel): x rechts gezien vanaf de markt (0 = midden van de BAG-gevel), y omhoog vanaf de stoep,
// z naar buiten (0 = gevellijn). De BAG-schil blijft erachter staan (fitShells, src/lib/panden.js).
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, schild } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const archivoBlack = await loadBakeFont('archivoBlack');
await loadMerkFonts();
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

const MUTUA = '0014100022188032';
const BLOK = '0014100022192356';
const MERCKT = '0014100022191743';

// ───────────────────────── Mutua Fides / Hooghoudt (2014), westgevel ─────────────────────────
// Gele-grijsbruine baksteen met donkerbruine rollagen-pijlers, zwart balkon op de eerste verdieping, loggia's links
// op verdieping 2–3, witte band onder de terugliggende bovenste laag, glazen balustrade, groene Hooghoudt-letters op
// het dak. Maten uit Mapillary 167440175304580 (2018-09-04, kijkrichting oost, 28 m afstand) en 315263453454192 (2020).
const gM = gevel(MUTUA, [117, 36.3], [128.2, 59.7]);
{
  k.node('mutua-west');
  const W = gM.breedte, X = (u) => u - W / 2;
  const C = { brick: '796857', pier: '4f3f33', band: 'e6e3da', frame: 'dfe1de', glass: '33434f', black: '25262a', timber: '6a4a30', roof: '4a4c50', sign: 'e8e5dc' };
  const WALL = 0.2;
  const G1 = 4.2, L1 = 8.0, L2 = 11.6, L3 = 15.2, BAND = 16.0, TOP = 19.2;
  console.log(`mutua-west: breedte ${W.toFixed(2)}`);

  // gaten: begane grond (rij vensters in baksteenomlijsting), eerste verdieping (openslaande deuren), loggia's, hoge ramen, kleine ramen
  const holes = [];
  const gx = [];
  const gnd = [1.6, 4.2, 6.8, 9.4, 12.0, 14.6, 17.0]; // begane grond: smalle ramen + etalage
  for (const u of gnd) holes.push(rect(X(u - 0.85), 0.9, X(u + 0.85), 3.3));
  const l1 = [1.6, 4.0, 6.4, 8.8, 11.2, 13.6]; // openslaande deuren (1,3 m breed)
  for (const u of l1) holes.push(rect(X(u - 0.65), G1 + 0.35, X(u + 0.65), L1 - 0.75));
  const loggia = [1.6, 4.4, 7.2]; // diepe loggia's over twee lagen (boven balkon)
  for (const u of loggia) holes.push(rect(X(u - 0.75), L1 + 0.5, X(u + 0.75), L3 - 0.4));
  const tall = [10.6, 13.4]; // hoge ramen over twee lagen
  for (const u of tall) holes.push(rect(X(u - 0.7), L1 + 0.5, X(u + 0.7), L3 - 0.4));
  const small = [16.6, 19.2, 21.8, 24.4]; // rechter deel: witte omlijste ramen, drie lagen
  const smallRows = [[G1 + 0.4, G1 + 2.6], [L1 + 0.5, L1 + 2.6], [L2 + 0.5, L2 + 2.6]];
  for (const u of small) for (const [a, b] of smallRows) holes.push(rect(X(u - 0.6), a, X(u + 0.6), b));
  const attic = []; for (let u = 1.0; u < W - 0.6; u += 1.9) attic.push(u);
  for (const u of attic) holes.push(rect(X(u - 0.5), BAND + 0.7, X(u + 0.5), TOP - 0.6));
  k.mat('baksteen').slab(rect(X(0), 0, X(W), TOP), 0, WALL, C.brick, { holes });
  gx.push(gnd);

  // donkere pijlers (rollaag) tussen de vensters op de bovenverdiepingen links
  k.mat('baksteen');
  for (const u of [0.15, 3.0, 5.8, 8.6, 9.1, 12.0, 14.9]) k.block(X(u - 0.3), L1, 0, X(u + 0.3), L3, WALL + 0.07, C.pier);
  for (let u = 0; u < 15.5; u += 2.8) k.block(X(u + 0.06), 0.0, 0, X(u + 0.34), G1, WALL + 0.05, C.pier);

  // glas en kozijnen
  for (const u of gnd) k.pane(X(u), 0.9, 3.3, 1.7, { cols: 1, rows: 2, transom: 2.7, colour: '3a3c40', frame: 0.06, glass: C.glass, z: 0.05 });
  for (const u of l1) k.pane(X(u), G1 + 0.35, L1 - 0.75, 1.3, { cols: 2, rows: 3, colour: C.frame, frame: 0.06, glass: C.glass, z: 0.05 });
  // loggia's: bruin houten achterwand diep achter het gat
  k.mat('schrijnwerk');
  for (const u of loggia) {
    k.block(X(u - 0.75), L1 + 0.5, -0.1, X(u + 0.75), L3 - 0.4, -0.04, C.timber);
    k.pane(X(u), L1 + 0.6, L2 + 0.6, 1.2, { cols: 2, rows: 3, colour: '3a3a3c', frame: 0.05, glass: C.glass, z: -0.02 });
    k.rod([X(u - 0.7), L2 + 1.0, WALL - 0.02], [X(u + 0.7), L2 + 1.0, WALL - 0.02], 0.02, C.black, { n: 5 });
  }
  for (const u of tall) k.pane(X(u), L1 + 0.5, L3 - 0.4, 1.4, { cols: 2, rows: 5, transom: L3 - 1.3, colour: C.frame, frame: 0.07, glass: C.glass, z: 0.06 });
  for (const u of small) for (const [a, b] of smallRows) {
    k.pane(X(u), a, b, 1.2, { cols: 1, rows: 3, colour: C.frame, frame: 0.06, glass: C.glass, z: 0.06 });
    k.mat('natuursteen');
    k.block(X(u - 0.78), a - 0.2, 0, X(u - 0.6), b + 0.2, WALL + 0.06, C.frame);
    k.block(X(u + 0.6), a - 0.2, 0, X(u + 0.78), b + 0.2, WALL + 0.06, C.frame);
    k.block(X(u - 0.78), b, 0, X(u + 0.78), b + 0.2, WALL + 0.06, C.frame);
    k.block(X(u - 0.78), a - 0.2, 0, X(u + 0.78), a, WALL + 0.08, C.frame);
  }
  for (const u of attic) k.pane(X(u), BAND + 0.7, TOP - 0.6, 1.0, { cols: 1, rows: 2, colour: C.frame, frame: 0.05, glass: C.glass, z: 0.06 });

  // zwart balkon op eerste verdieping (hele breedte op ~1,9 m uitkraging) met leuning, kleine kraagstukken
  k.mat('ijzer');
  k.block(X(0.5), G1 - 0.1, 0, X(W - 0.4), G1 + 0.2, 1.9, C.black);
  k.block(X(-0.2), G1 - 0.1, 0, X(1.4), G1 + 0.2, 1.4, C.black); // balkon om de noordhoek
  for (let u = 1.0; u < W - 0.4; u += 2.4) k.block(X(u), G1 - 0.35, 0.2, X(u + 0.16), G1 - 0.1, 1.7, C.black);
  const rail = (u0, u1, z) => {
    k.rod([X(u0), G1 + 1.2, z], [X(u1), G1 + 1.2, z], 0.02, C.black, { n: 5 });
    k.rod([X(u0), G1 + 0.2, z], [X(u1), G1 + 0.2, z], 0.015, C.black, { n: 4 });
    for (let u = u0; u <= u1 + 0.01; u += 0.22) k.rod([X(u), G1 + 0.2, z], [X(u), G1 + 1.2, z], 0.008, C.black, { n: 4, caps: false });
  };
  rail(0.55, W - 0.45, 1.86);
  k.rod([X(W - 0.45), G1 + 1.2, 0.05], [X(W - 0.45), G1 + 1.2, 1.86], 0.02, C.black, { n: 5 });

  // witte band onder de terugliggende bovenlaag + glazen balustrade + dakrand
  k.mat('natuursteen');
  k.block(X(0), L3 - 0.1, 0, X(W), BAND, 0.55, C.band);
  k.ledge(X(-0.05), X(W + 0.05), TOP, steppedProfile([[0.25, 0.14]], -0.05), C.band);
  k.mat('glas');
  k.add([[X(0.2), BAND, 0.5], [X(W - 0.2), BAND, 0.5], [X(W - 0.2), BAND + 1.1, 0.5], [X(0.2), BAND + 1.1, 0.5]], [[0, 1, 2, 3], [3, 2, 1, 0]], '8fa7b0');
  // plint: witte "MVTVA FIDES"-wand rechts met ingang
  k.mat('natuursteen');
  k.block(X(17.2), 0.1, 0, X(W - 0.5), 3.9, WALL + 0.12, C.sign);
  k.mat('schrijnwerk');
  k.sign('MVTVA FIDES', X(21.5), 1.95, WALL + 0.12, { font: archivo, size: 0.8, depth: 0.03, colour: '4a4c50', width: 6.4, tracking: 0.12 });
  k.pane(X(23.7), 0.1, 2.3, 1.6, { cols: 2, rows: 2, colour: '3a3c40', frame: 0.06, glass: C.glass, z: 0.3, panel: 0.9 });
  k.mat('natuursteen');
  k.block(X(0), 0.0, 0, X(17.2), 1.05, WALL + 0.08, 'dcd9d0'); // witte plint met ornament (Mapillary 2020, Martinikerkhof-kant)
  for (let u = 0.5; u < 16.8; u += 1.3) k.block(X(u), 0.18, WALL + 0.08, X(u + 0.9), 0.9, WALL + 0.11, 'c9c6bc');
  k.block(X(0), 1.05, 0, X(17.2), 1.15, WALL + 0.1, 'dcd9d0');

  // Hooghoudt-dakletters (groen), kroontje met schild, kleine tekst erboven
  k.mat('schrijnwerk');
  const z0 = 0.25;
  // Mapillary 167440175304580 (2021): zware groene letters met witte rand (rand als iets grotere witte letters erachter),
  // koperrode regel FAMILIE-DISTILLEERDERIJ SINDS 1888, links een wit schild met koperen H onder een kantelenkroon
  k.sign('HOOGHOUDT', X(18.2), TOP + 0.97, z0 - 0.03, { font: archivoBlack, size: 2.26, depth: 0.25, colour: 'eef2ee', width: 12.25, tracking: 0.02 });
  k.mat('neon').sign('HOOGHOUDT', X(18.2), TOP + 1.0, z0 + 0.0, { font: archivoBlack, size: 2.2, depth: 0.25, colour: '5aa886', width: 12.0, tracking: 0.02 });
  k.mat('schrijnwerk').sign('FAMILIE-DISTILLEERDERIJ SINDS 1888', X(17.0), TOP + 3.7, z0, { font: archivo, size: 0.32, depth: 0.1, colour: 'b0603e', width: 9.8 });
  const sx = X(10.8), sy = TOP + 2.0;
  schild(k, sx, sy, z0, 1.1, 1.9, 'c97a55', 0.22); // koperen rand
  schild(k, sx, sy + 0.02, z0 + 0.22, 0.92, 1.7, 'f2ece2', 0.03); // wit vlak
  k.mat('neon'); letters(k, 'H', sx, sy + 0.1, z0 + 0.25, 0.7, 1.05, { font: 'alfaslab', colour: 'c97a55', depth: 0.03 });
  k.mat('schrijnwerk');
  k.block(sx - 0.55, sy + 0.95, z0, sx + 0.55, sy + 1.25, z0 + 0.22, 'c97a55'); // kroon: band met drie kantelen
  for (const d of [-0.42, 0, 0.42]) k.block(sx + d - 0.13, sy + 1.25, z0, sx + d + 0.13, sy + 1.55, z0 + 0.22, 'c97a55');
}

// ───────────────────────── Blok 2020 (BAG 0014100022192356), twee gevelstukken ─────────────────────────
// Geen foto van de volledige marktgevel; wel Mapillary 861239108071313 / 315263453454192 (2020-07, bouwhek):
// bruin-grijze baksteen met verticale pijlers en brede lichte dorpels, zwart balkon, wit ornament in de plint.
function bayFacade(name, g, P) {
  k.node(name);
  const W = g.breedte, X = (u) => u - W / 2;
  const { top, ground, floors, pitch, brick, pier, glass = '34454f', band = 'dcd8cd', frame = 'cfd2cf', winW = 1.25, balconyAt = null, sillH = 0.9, cap = 'cfcbc0', parapet = 0.9 } = P;
  const WALL = 0.2;
  const nBay = Math.max(2, Math.round((W - 0.6) / pitch));
  const bw = (W - 0.6) / nBay;
  const centers = Array.from({ length: nBay }, (_, i) => 0.3 + bw * (i + 0.5));
  const ys = [ground, ...floors];
  console.log(`${name}: breedte ${W.toFixed(2)}, ${nBay} vakken`);
  const holes = [];
  // begane grond: grote glasvakken
  for (const u of centers) holes.push(rect(X(u - bw / 2 + 0.2), 0.9, X(u + bw / 2 - 0.2), ground - 0.6));
  for (let f = 0; f < floors.length - 1; f++) for (const u of centers) holes.push(rect(X(u - winW / 2), ys[f] + sillH * 0.5 + 0.2, X(u + winW / 2), ys[f + 1] - 0.45));
  k.mat('baksteen').slab(rect(X(0), 0, X(W), top), 0, WALL, brick, { holes });
  // pijlers
  for (let i = 0; i <= nBay; i++) {
    const u = 0.3 + bw * i;
    k.block(X(u - 0.22), 0, 0, X(u + 0.22), top - parapet, WALL + 0.09, pier);
  }
  // glas en kozijnen
  for (const u of centers) k.pane(X(u), 0.9, ground - 0.6, bw - 0.4, { cols: Math.max(1, Math.round((bw - 0.4) / 1.3)), rows: 2, transom: ground - 1.5, colour: '3a3c40', frame: 0.06, glass, z: 0.08 });
  for (let f = 0; f < floors.length - 1; f++) for (const u of centers) {
    k.pane(X(u), ys[f] + sillH * 0.5 + 0.2, ys[f + 1] - 0.45, winW, { cols: 2, rows: 3, colour: frame, frame: 0.06, glass, z: 0.08 });
    k.mat('natuursteen').block(X(u - winW / 2 - 0.1), ys[f] + sillH * 0.5 + 0.08, 0, X(u + winW / 2 + 0.1), ys[f] + sillH * 0.5 + 0.2, WALL + 0.1, band);
    k.block(X(u - winW / 2 - 0.1), ys[f + 1] - 0.45, 0, X(u + winW / 2 + 0.1), ys[f + 1] - 0.3, WALL + 0.08, band);
  }
  // horizontale banden op vloerhoogte (lichte natuursteen), dakrand
  k.mat('natuursteen');
  for (const y of ys.slice(1, -1)) k.block(X(0), y - 0.1, 0, X(W), y + 0.1, WALL + 0.04, band);
  k.block(X(0), 0.0, 0, X(W), 0.55, WALL + 0.07, '77736b'); // plint
  k.ledge(X(-0.05), X(W + 0.05), top - parapet, steppedProfile([[0.22, 0.12], [0.34, 0.14]]), cap);
  k.block(X(0), top - parapet + 0.26, 0, X(W), top, WALL, brick === pier ? brick : brick);
  if (balconyAt != null) {
    k.mat('ijzer');
    const y = balconyAt.y, u0 = balconyAt.u0, u1 = balconyAt.u1;
    k.block(X(u0), y - 0.05, 0, X(u1), y + 0.2, 1.3, '25262a');
    k.rod([X(u0), y + 1.15, 1.27], [X(u1), y + 1.15, 1.27], 0.02, '25262a', { n: 5 });
    for (let u = u0; u <= u1 + 0.01; u += 0.22) k.rod([X(u), y + 0.2, 1.27], [X(u), y + 1.15, 1.27], 0.008, '25262a', { n: 4, caps: false });
  }
}

const gB1 = gevel(BLOK, [128.6, 60], [138.2, 79.3]);
bayFacade('blok-west1', gB1, {
  top: 24.4, ground: 4.6, floors: [8.2, 11.8, 15.4, 19.0, 22.6], pitch: 2.6,
  brick: '75655a', pier: '4b3d34', balconyAt: { y: 8.2, u0: 4.0, u1: gB1.breedte - 1.0 },
});
const gB2 = gevel(BLOK, [138.2, 79.3], [142.2, 89.1]);
bayFacade('blok-west2', gB2, {
  top: 24.4, ground: 4.6, floors: [8.2, 11.8, 15.4, 19.0, 22.6], pitch: 2.6,
  brick: '75655a', pier: '4b3d34',
});

// ───────────────────────── Merckt (2021) ─────────────────────────
// Geen eigen foto's van de marktgevel; geschat als zusterblok: warm bruine baksteen, regelmatige ramen, lichte band
// onder de gouden dakrand (zichtbaar in het spel als lichte kop). Zie docs/panden/gm-oostwand.md.
const gM1 = gevel(MERCKT, [144.8, 95.1], [148.2, 103.8]);
bayFacade('merckt-west1', gM1, {
  top: 25.3, ground: 4.8, floors: [8.6, 12.2, 15.8, 19.4, 23.0], pitch: 2.4,
  brick: '82624d', pier: '574035', cap: 'cdb78c',
});
const gM2 = gevel(MERCKT, [148.2, 103.8], [160, 110.3]);
bayFacade('merckt-west2', gM2, {
  top: 25.3, ground: 4.8, floors: [8.6, 12.2, 15.8, 19.4, 23.0], pitch: 2.4,
  brick: '82624d', pier: '574035', cap: 'cdb78c',
});

const delen = [
  { knoop: 'mutua-west', bag: MUTUA, gevel: gM },
  { knoop: 'blok-west1', bag: BLOK, gevel: gB1 },
  { knoop: 'blok-west2', bag: BLOK, gevel: gB2 },
  { knoop: 'merckt-west1', bag: MERCKT, gevel: gM1 },
  { knoop: 'merckt-west2', bag: MERCKT, gevel: gM2 },
];
save('gm-oostwand', k, delen, { bron: 'docs/panden/gm-oostwand.md' });
