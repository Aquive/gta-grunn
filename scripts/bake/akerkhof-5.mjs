// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkhof, plak 5, docs/panden/akerkhof-5.md. Oosthoek van het plein (gevels kijken naar het NNW), van west naar oost: 16, 14, 12, 10 (met het
// Poortje van 1683 ernaast), 8 (Hanx) en 6 (Capricio).
// Bakken: node scripts/bake/akerkhof-5.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Gezien: alleen de begane grond, schuin (53° ± 7°) op Mapillary-straatbeelden 2018-09-04 en 2020-05-05 (461588831612860 voor 16, 1057461544742335
// voor 10, 287451776425146 / 198565158800015 / 525495421939268 voor 8 en het poortje, 149500120414645 voor 6); geen foto van 14 en 12. De
// verdiepingen, daken en de verdeling van de traveeën zijn **geschat** (BAG-hoogtes), kleuren van de witte/zwarte delen zijn schaduwmetingen.
import { createKit } from './kit.mjs';
import { gevel, save, bagPand } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';
import { loadMerkFonts, merkBord, merkUithang, schijfUithang } from './merk.mjs';
import { fixBlocks, roofBack, hek, treden } from './gevelFoto.mjs';
import { WALL, rect, prof, meters, helpers, raamGat, raamDelen } from './akerkhofKit.mjs';

const k = fixBlocks(createKit());
await loadMerkFonts();
const { muur, band, rij } = helpers(k);
const bouwRamen = (M, W) => { for (const w of W) raamDelen(k, M, w); };
const C = { white: 'efece4', glass: '2f363a', zwart: '262929', frame: '1d2124' };

/** Eén gevel: muur van de grond tot de goot met gaten, ramen, plint en goot; `o.begane(M, L, R, w)` geeft { parts, holes } voor de begane grond. */
function pand(naam, g, o) {
  k.node(naam);
  const M = meters(g), L = M.L, R = M.R, w = R - L;
  const GND = o.gnd ?? 4.0, EAVE = o.eave;
  const xs = Array.from({ length: o.travee }, (_, i) => L + (w * (i + 0.5)) / o.travee);
  const Wn = [];
  for (const [y0, y1, extra] of o.rijen) Wn.push(...rij(M, xs.filter((_, i) => !(extra?.skip ?? []).includes(i)), y0, y1, o.breed, { cols: o.cols ?? 2, rows: o.rows ?? 2, kozijn: o.kozijn ?? C.white, glas: C.glass, sill: o.sill ?? C.white, omlijst: o.omlijst ?? { col: C.white, b: 0.1 }, ...(o.raam ?? {}) }));
  muur(o.mat ?? 'baksteen', o.wall, rect(L, GND, R, EAVE), Wn.map((q) => raamGat(M, q)));
  bouwRamen(M, Wn);
  const gw = o.begane(M, L, R, w);
  muur(o.matGnd ?? o.mat ?? 'baksteen', o.wallGnd ?? o.wall, rect(L, 0, R, GND), gw.holes);
  bouwRamen(M, gw.parts);
  if (o.plint !== 0) band('natuursteen', L, R, 0, o.plint ?? 0.45, o.plintKleur ?? '3d3d42', 0.05);
  band('pleister', L, R, GND, GND + 0.18, o.band ?? C.white, 0.05);
  band('pleister', L, R, EAVE - 0.35, EAVE, o.band ?? C.white, 0.06);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, EAVE, prof([[0.1, 0.08], [0.22, 0.14], [0.34, 0.2]]), o.band ?? C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.35, EAVE + (o.nok ?? 2.4), 8, o.roof ?? '5a5f62', { uit: 0.3 });
  return { M, L, R, w, GND, EAVE };
}

// ── Akerkhof 16 (BAG 0014100010927650, 1650, gemeentelijk monument, 6,3 m, BAG 9,4 m): witgeverfde baksteen over alle lagen, begane grond met een
//    hoog boogvenster (modern, zwart kozijn) boven een paneel van zwarte tegels, rechts een glazen deur tussen witte penanten; op de foto
//    Mapillary 461588831612860 (2018-09-04, 54°, 7 m). Verdiepingen geschat. ──
const g16 = gevel('0014100010927650', [-235.1, 336.2], [-229.9, 332.7]);
pand('ak16-voor', g16, {
  wall: 'd6d3cc', eave: 9.0, gnd: 4.2, travee: 2, breed: 1.25, rijen: [[4.9, 7.0], [7.6, 8.5]], cols: 2, rows: 2, kozijn: C.frame, sill: 'c8c4bb', omlijst: null, band: 'cfccc4', plint: 0.5, plintKleur: '2b2d2e', roof: '4f5558', nok: 2.8,
  begane: (M, L, R) => {
    const parts = [
      { x0: L + 0.45, x1: L + 3.0, yBot: 2.2, yTop: 4.0, boog: 1.0, cols: 2, rows: 2, kozijn: C.frame, glas: '263033', frame: 0.07, depth: 0.1, sill: null },
      { x0: R - 1.9, x1: R - 0.7, yBot: 0.15, yTop: 3.3, cols: 1, rows: 1, panel: 1.0, panelKleur: C.frame, transom: 2.6, tcols: 1, trows: 1, kozijn: C.frame, glas: '1c2124', frame: 0.07, sill: null },
    ];
    return { parts, holes: parts.map((p) => raamGat(M, p)) };
  },
});
{
  // paneel van zwarte tegels onder het boogvenster
  const L = -g16.breedte / 2;
  k.mat('natuursteen').block(L + 0.45, 0.5, WALL, L + 3.0, 2.2, WALL + 0.04, '303236', { skip: ['back'] });
}

// ── Akerkhof 14 (BAG 0014100010913491, 1850, gemeentelijk monument, 7,0 m, 5,5 m hoog; Gombert, kleding; Sint Walburgstraat 9-29): geen foto,
//    **geschat**: laag pand van twee lagen met een donker winkelfront en gepleisterde verdieping. ──
const g14 = gevel('0014100010913491', [-229.9, 332.7], [-223.9, 329.0]);
pand('ak14-voor', g14, {
  wall: 'cfc9bd', eave: 5.2, gnd: 3.1, travee: 3, breed: 1.1, rijen: [[3.6, 4.9]], cols: 2, rows: 2, kozijn: C.white, plint: 0.4, nok: 1.6, mat: 'pleister', roof: '5a5f62',
  begane: (M, L, R, w) => {
    const parts = [{ x0: L + 0.5, x1: R - 0.5, yBot: 0.5, yTop: 2.8, cols: 3, rows: 1, transom: 2.2, tcols: 3, trows: 1, kozijn: C.zwart, glas: '1c2124', frame: 0.08, depth: 0.1, sill: null }];
    return { parts, holes: parts.map((p) => raamGat(M, p)) };
  },
  wallGnd: '2e302d', matGnd: 'schrijnwerk',
});
merkBord(k, 'GOMBERT', { x: 0, y: 3.15, z: WALL + 0.03, w: 3.2, h: 0.42, tekst: 'GOMBERT', bg: '1a1a1a', fg: 'f2f2f2', font: 'archivoBlack' });

// ── Akerkhof 12 (BAG 0014100010906541, 1926, gemeentelijk monument, 8,8 m, BAG 15,6 m; Noorderlicht; Praediniussingel 3b): hoog pand van vijf
//    lagen in rode baksteen met een witte balkonplaat en grote ramen; alleen het rode metselwerk met balkon rechts op Mapillary 461588831612860
//    (de buur van 16) gezien; verdelingen **geschat**. ──
const g12 = gevel('0014100010906541', [-223.1, 328.6], [-215.7, 323.9]);
const w12 = pand('ak12-voor', g12, {
  wall: '5a403d', eave: 15.0, gnd: 4.2, travee: 3, breed: 1.5, rijen: [[5.0, 7.2], [8.0, 10.2], [11.0, 13.2]], cols: 2, rows: 2, kozijn: C.white, sill: 'd8d5cc', omlijst: null, plint: 0.5, nok: 2.6, roof: '4f5558',
  begane: (M, L, R, w) => {
    const parts = [
      { x0: L + 0.5, x1: L + 3.2, yBot: 0.5, yTop: 3.4, cols: 2, rows: 1, transom: 2.7, tcols: 2, trows: 1, kozijn: C.frame, glas: '1c2124', frame: 0.08, depth: 0.1, sill: null },
      { x0: L + 3.8, x1: L + 5.0, yBot: 0.15, yTop: 3.4, cols: 1, rows: 1, panel: 1.0, panelKleur: C.frame, transom: 2.7, tcols: 1, trows: 1, kozijn: C.frame, glas: '1c2124', frame: 0.07, sill: null },
      { x0: L + 5.7, x1: R - 0.5, yBot: 0.5, yTop: 3.4, cols: 2, rows: 1, transom: 2.7, tcols: 2, trows: 1, kozijn: C.frame, glas: '1c2124', frame: 0.08, depth: 0.1, sill: null },
    ];
    return { parts, holes: parts.map((p) => raamGat(M, p)) };
  },
});
{
  // witte balkonplaat (vierde laag) met hekwerk, rechts van het midden
  const x0 = w12.R - 3.8, x1 = w12.R - 0.4;
  k.mat('pleister').block(x0, 10.6, WALL, x1, 10.82, WALL + 1.2, 'e4e2dc', { skip: ['back'] });
  hek(k, x0, x1, 10.82, 11.7, WALL + 1.15, '1d2124', { gap: 0.15, w: 0.03 });
}

// ── Akerkhof 10 (BAG 0014100010906576, 1350, 8,2 m, BAG 14,2 m; Marktkantoor): zwart geschilderd, horizontaal geblokt (rustica) pand met hoge
//    donkere ramen en een zwarte begane grond met hoge glazen deuren (Mapillary 1057461544742335, 2018-09-04); rechts ernaast het Poortje
//    van 1683 (RCE 18425, rood gepleisterde boog met schelpornament en een groene poortdeur; Mapillary 287451776425146). ──
const g10 = gevel('0014100010906576', [-215.7, 323.9], [-208.6, 319.8]);
const w10 = pand('ak10-voor', g10, {
  wall: '494f57', eave: 13.6, gnd: 4.6, travee: 3, breed: 1.3, rijen: [[5.3, 7.7], [8.7, 11.1]], cols: 1, rows: 2, kozijn: '2b2f33', sill: '3a3f45', omlijst: null, band: '3a3f45', plint: 0.5, plintKleur: '1d2124', nok: 2.4, roof: '4a5053', mat: 'schrijnwerk',
  begane: (M, L, R) => {
    const parts = [
      { x0: L + 0.4, x1: L + 3.2, yBot: 0.5, yTop: 4.2, cols: 2, rows: 1, transom: 3.4, tcols: 2, trows: 1, kozijn: C.frame, glas: '1c2124', frame: 0.09, depth: 0.1, sill: null },
      { x0: L + 3.6, x1: R - 0.4, yBot: 0.15, yTop: 4.2, cols: 2, rows: 1, panel: 0.9, panelKleur: C.frame, transom: 3.4, tcols: 2, trows: 1, kozijn: C.frame, glas: '1c2124', frame: 0.09, depth: 0.1, sill: null },
    ];
    return { parts, holes: parts.map((p) => raamGat(M, p)) };
  },
});
{
  // rustica: horizontale voegen als dunne banden over de zwarte gevel
  for (let y = 5.0; y < 13.2; y += 0.42) band('schrijnwerk', w10.L, w10.R, y, y + 0.05, '30353b', 0.015);
}
// Poortje (gang tussen 10 en 8, 2,26 m breed, geen eigen BAG-pand): eigen knoop op de lijn van 10, links van 10 gezien vanaf de straat, bij BAG 10
const poortGevel = (() => {
  const a = [-215.7, 323.9], b = [-208.6, 319.8], len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const s = [b[0] + u[0] * 0.04, b[1] + u[1] * 0.04], t = [b[0] + u[0] * 2.3, b[1] + u[1] * 2.3];
  const pl = edgePlacement(s, t, bagPand('0014100010906576').footprint);
  return { ...pl, anker: [pl.anker[0] + pl.normaal[0] * g10.uit, pl.anker[1] + pl.normaal[1] * g10.uit], uit: g10.uit };
})();
{
  k.node('ak10-poort');
  const W = poortGevel.breedte, px0 = -W / 2, px1 = W / 2;
  const O = [[px0, 0], [px1, 0], [px1, 5.0], [px0, 5.0]];
  const gat = (() => { const pts = [[px0 + 0.3, 0], [px1 - 0.3, 0]]; const n = 10; for (let i = 0; i <= n; i++) { const t = 1 - i / n, x = px0 + 0.3 + (px1 - px0 - 0.6) * t, u = (2 * (x - px0 - 0.3)) / (px1 - px0 - 0.6) - 1; pts.push([x, 2.55 + 0.6 * (1 - u * u)]); } return pts; })();
  k.mat('pleister').slab(O, 0, WALL, '7a4e46', { holes: [gat] });
  k.mat('schrijnwerk').block(px0 + 0.35, 0.02, WALL - 0.1, px1 - 0.9, 2.5, WALL - 0.04, '24432f'); // groene poortdeur, iets terug
  k.mat('schrijnwerk').block(px1 - 0.88, 0.02, WALL - 0.3, px1 - 0.32, 2.5, WALL - 0.24, '3a2a26'); // donker open deel
  k.mat('natuursteen').block(px0 + 0.9, 3.35, WALL, px0 + 1.4, 3.8, WALL + 0.06, 'cdbfae', { skip: ['back'] }); // schelp/sluitsteen
  k.mat('pleister').block(px0 - 0.02, 5.0, WALL, px1 + 0.02, 5.2, WALL + 0.12, 'b8a99a', { skip: ['back'] });
}

// ── Akerkhof 8 (BAG 0014100010951608, 1580, gemeentelijk monument, 6,2 m, BAG 10,5 m; Hanx / Average Joe's Barbershop): witte jugendstilpui
//    met reliëfornament, zwarte plint en een hoog etalageraam; bord HANX (teal met oranje letters, hartvormig bord op de foto). Mapillary
//    287451776425146, 198565158800015 (2018-09-04, 30°-38°). Verdiepingen geschat. ──
const g8 = gevel('0014100010951608', [-206.4, 318.6], [-200.8, 316.0]);
const w8 = pand('ak8-voor', g8, {
  wall: '7a4a42', eave: 9.6, gnd: 4.2, travee: 2, breed: 1.3, rijen: [[4.8, 7.0], [7.4, 9.0]], cols: 2, rows: 2, kozijn: C.white, sill: 'd8d5cc', omlijst: { col: 'd8d5cc', b: 0.1 }, plint: 0.8, plintKleur: '1a1a1a', roof: '4f5558', nok: 2.4,
  begane: (M, L, R) => {
    const parts = [
      { x0: L + 0.75, x1: R - 1.55, yBot: 0.95, yTop: 3.5, cols: 2, rows: 1, transom: 2.7, tcols: 4, trows: 2, kozijn: 'e6e2d4', glas: '2a3035', frame: 0.06, depth: 0.1, sill: 'e6e2d4' },
      { x0: R - 1.45, x1: R - 0.45, yBot: 0.2, yTop: 3.4, cols: 1, rows: 1, panel: 1.0, panelKleur: C.frame, transom: 2.7, tcols: 1, trows: 1, kozijn: C.frame, glas: '1c2124', frame: 0.06, sill: null },
    ];
    return { parts, holes: parts.map((p) => raamGat(M, p)) };
  },
});
{
  // witte pui: penanten met reliëf, lijst boven het raam, zwarte plint
  const L = w8.L, R = w8.R;
  k.mat('pleister').block(L, 0.8, WALL, L + 0.7, 4.3, WALL + 0.07, 'e6e2d4', { skip: ['back'] });
  k.mat('pleister').block(R - 0.5, 0.8, WALL, R, 4.3, WALL + 0.07, 'e6e2d4', { skip: ['back'] });
  k.mat('pleister').block(L + 0.7, 3.5, WALL, R - 0.5, 4.3, WALL + 0.1, 'e6e2d4', { skip: ['back'] });
  merkBord(k, 'HANX', { x: -0.3, y: 3.6, z: WALL + 0.11, w: 2.0, h: 0.42, tekst: 'HANX', bg: '1d7f86', fg: 'f0a030', font: 'archivoBlack' });
}

// ── Akerkhof 6 (BAG 0014100010948940, 1904, 7,3 m, BAG 9,0 m; Capricio; Westerhaven 48): begane grond in wit geglazuurde tegels met een grijs
//    rolluik, een ingang met trap en lantaarns; boven de ingang een uitkragend balkon met ijzeren hekwerk; oranje uithangbord CAPRICIO en
//    een Heineken-schijf (Mapillary 149500120414645, 2020-05-05, 53°). Verdiepingen geschat. ──
const g6 = gevel('0014100010948940', [-200.8, 316.0], [-194.2, 312.9]);
const w6 = pand('ak6-voor', g6, {
  wall: '7e4a3e', eave: 8.6, gnd: 4.3, travee: 3, breed: 1.1, rijen: [[5.4, 7.6]], cols: 2, rows: 2, kozijn: C.white, sill: 'd8d5cc', omlijst: null, wallGnd: 'dcdcd8', matGnd: 'pleister', plint: 0, roof: '4f5558', nok: 2.2, band: 'd9d6cd',
  begane: (M, L, R, w) => {
    const parts = [
      { x0: L + 0.4, x1: L + 1.5, yBot: 1.3, yTop: 2.8, cols: 1, rows: 1, kozijn: '2a2f2c', glas: '3f8a58', frame: 0.06, depth: 0.08, sill: null },
      { x0: L + 2.2, x1: L + 3.2, yBot: 0.9, yTop: 3.4, cols: 1, rows: 1, panel: 1.0, panelKleur: '23282c', transom: 2.7, tcols: 1, trows: 1, kozijn: '23282c', glas: '1c2124', frame: 0.07, sill: null },
      { x0: R - 2.5, x1: R - 0.5, yBot: 0.5, yTop: 3.6, cols: 1, rows: 1, kozijn: '2c3033', glas: '7d7f82', frame: 0.1, depth: 0.08, sill: null },
    ];
    return { parts, holes: parts.map((p) => raamGat(M, p)) };
  },
});
{
  const L = w6.L, R = w6.R;
  band('natuursteen', L, L + 2.0, 0, 0.9, '6b6e6a', 0.05);
  band('natuursteen', L + 3.4, R, 0, 0.9, '6b6e6a', 0.05);
  treden(k, L + 2.0, L + 3.4, 0.9, { depth: 1.0, steps: 4, tread: 0.22, col: '3d3f42' });
  // uitkragend balkon boven de begane grond met ijzeren hekwerk
  k.mat('pleister').block(L + 1.4, 4.0, WALL, R - 0.3, 4.3, WALL + 1.1, 'e0ddd5', { skip: ['back'] });
  hek(k, L + 1.4, R - 0.3, 4.3, 5.15, WALL + 1.05, '1d2124', { gap: 0.14, w: 0.03 });
  merkUithang(k, 'Capricio', { x: R - 0.15, y: 3.0, z: WALL + 0.02, w: 0.8, h: 0.62, d: 0.1, uit: 0.2, tekst: 'CAPRICIO', fg: 'b03a24', bg: 'f1b64d', font: 'archivoBlack', frac: 0.42 });
  schijfUithang(k, { x: R - 0.15, y: 3.9, z: WALL + 0.02, r: 0.33, uit: 0.25 });
}

save('akerkhof-5', k, [
  { knoop: 'ak16-voor', bag: '0014100010927650', gevel: g16 },
  { knoop: 'ak14-voor', bag: '0014100010913491', gevel: g14 },
  { knoop: 'ak12-voor', bag: '0014100010906541', gevel: g12 },
  { knoop: 'ak10-voor', bag: '0014100010906576', gevel: g10 },
  { knoop: 'ak10-poort', bag: '0014100010906576', gevel: poortGevel },
  { knoop: 'ak8-voor', bag: '0014100010951608', gevel: g8 },
  { knoop: 'ak6-voor', bag: '0014100010948940', gevel: g6 },
], { bron: 'docs/panden/akerkhof-5.md', append: true });
