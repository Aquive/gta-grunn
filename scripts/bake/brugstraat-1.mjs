// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Brugstraat, plak 1 (oostelijk deel, Martinikerkhof → richting A-brug). Noordwand (oneven, gevels kijken naar het
// zuiden): 3 (hoek Lutkenieuwstraat, wit gepleisterd), 5 (laag, pui met rode/gele kozijnen), 7 (kledingmagazijn 1904-05,
// Art Nouveau, crème verblendsteen met twee geveltoppen en tegeltableaus; rijksmonument 485452) en 9 (rode baksteen met
// bakkerij 'Broodje van Eigen Deeg'). Zuidwand (even, kijken naar het noorden): 2 (wit gepleisterd), 6 (donkerbruin, Doppio)
// en 8 (donkerbruin monument 18432 met balkon en opgang).
// Zie docs/panden/brugstraat-1.md. Bakken: node scripts/bake/brugstraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';
import { bagPand } from './pandData.mjs';

const k = createKit();
// Zuinige ramen (kit `lean`): alleen zichtbare vlakken, roeden plat. Schrijnwerk 11,3k → minder driehoeken, zelfde aanblik.
{ const pane = k.pane; k.pane = (x, y0, y1, w, o = {}) => pane(x, y0, y1, w, { lean: true, ...o }); }
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3, inset = 0 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Deel van een gevellijn (s0..s1 vanaf de linkerhoek) met dezelfde uitstek als `g`. */
const sub = (g, bag, s0, s1) => {
  const L = g.breedte, e = [(g.rechtsHoek[0] - g.links[0]) / L, (g.rechtsHoek[1] - g.links[1]) / L];
  const P = (s) => [g.links[0] + e[0] * s, g.links[1] + e[1] * s];
  const pl = edgePlacement(P(s0), P(s1), bagPand(bag).footprint);
  const anker = [+(pl.anker[0] + pl.normaal[0] * g.uit).toFixed(3), +(pl.anker[1] + pl.normaal[1] * g.uit).toFixed(3)];
  return { ...pl, anker, uit: g.uit, links: P(s0), rechtsHoek: P(s1) };
};
/** Gevel van een BAG-pand met een eigen uitstek (voor panden met een BAG-voorbouw die de rechte lijn verstoort). */
const gevelUit = (bag, a, b, uit) => {
  const g = gevel(bag, a, b);
  const d = g.uit - uit;
  return { ...g, uit, anker: [+(g.anker[0] - g.normaal[0] * d).toFixed(3), +(g.anker[1] - g.normaal[1] * d).toFixed(3)] };
};
const awning = (x0, x1, y, drop, out, c1, c2, n = 6) => {
  k.mat('schrijnwerk');
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, c = i % 2 ? c2 : c1;
    k.add([[a, y, WALL + 0.02], [b, y, WALL + 0.02], [b, y - drop, WALL + out], [a, y - drop, WALL + out]], [[0, 1, 2, 3], [0, 3, 2, 1]], c);
  }
  k.block(x0, y - drop - 0.14, WALL + out - 0.01, x1, y - drop, WALL + out + 0.01, c1);
};

// ═══════════════ Brugstraat 3 (BAG 0014100010942194): hoekpand met de Lutkenieuwstraat, wit gepleisterd, twee lagen
//   onder een kroonlijst, drie zwartgekozijnde ramen, zwarte pui. Opschrift SUITABLE (OSM 2025; op de foto's van 2020 stond hier
//   nog CAVALLARO): bordvorm van de foto, kleur en letter geschat. Gezien: Mapillary 1879287252233653, 463594431401677 (2020). ═══
const g3 = gevel('0014100010942194', [-346.4, 300.5], [-350.5, 301.4]);
{
  k.node('bs3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e9e5d9', frame: '202225', glass: '2a3236', black: '1c1d20', cornice: 'f1eee6', roof: '3a3d42', sill: 'c9c5b9' };
  const WX = [[0.3, 1.15], [1.7, 2.55], [3.05, 3.9]]; // x van de drie ramen
  const WY = [4.85, 7.05];
  k.mat('pleister').slab(rect(L, 0, R, 8.55), 0, WALL, C.wall, { holes: WX.map(([a, b]) => rect(s(a), WY[0], s(b), WY[1])) });
  for (const [a, b] of WX) {
    k.pane((s(a) + s(b)) / 2, WY[0], WY[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: 6.4, frame: 0.05, bar: 0.025 });
    k.mat('natuursteen').block(s(a) - 0.06, WY[0] - 0.08, 0, s(b) + 0.06, WY[0], WALL + 0.06, C.sill);
  }
  // pui: zwart kader met glas, deur links
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.45, WALL + 0.04, C.black);
  k.pane(s(1.55), 0.45, 3.85, 2.3, { z: WALL - 0.1, colour: C.black, glass: '22292c', cols: 2, frame: 0.07 });
  k.pane(s(3.4), 0.0, 3.85, 1.2, { z: WALL - 0.1, colour: C.black, glass: '22292c', panel: 0.9, panelColour: C.black, frame: 0.07 });
  k.pane(s(0.45), 0.45, 3.85, 0.7, { z: WALL - 0.1, colour: C.black, glass: '22292c', frame: 0.07 });
  k.mat('schrijnwerk').block(L, 3.95, 0, R, 4.65, WALL + 0.1, C.black);
  merkBord(k, 'Suitable', { x: 0, y: 4.05, z: WALL + 0.1, w: W - 0.5, h: 0.5, tekst: 'SUITABLE', bg: C.black, fg: 'f1eee6', font: 'playfair', frac: 0.72, bord: false });
  k.mat('pleister').ledge(L - 0.03, R + 0.03, 8.55, prof([[0.06, 0.08], [0.16, 0.14], [0.3, 0.16], [0.4, 0.1]]), C.cornice, { ends: true });
  roofBack(L, R, 9.3, 11.17, 5.0, C.roof, { uit: 0.3 });
}

// ═══════════════ Brugstraat 5 (BAG 0014100010930454): laag pand van twee lagen, pui met gele en rode kozijnen onder een
//   zwart opschrift CAVALLARO napoli (OSM 2026-07; op de foto's van 2020 stond op 5 een gele ZIENGS-pui, CAVALLARO hing op 3).
//   Gezien: Mapillary 1879287252233653, 463594431401677 (2020); lagen en bovenverdieping geschat. ═══
const g5 = gevel('0014100010930454', [-350.5, 301.4], [-354.6, 302.3]);
{
  k.node('bs5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e2d8bd', frame: 'c99a2b', red: 'b3281f', black: '1c1d20', glass: '24302f', cornice: 'efe9d6', roof: '4a3a34' };
  const WX = [[0.55, 1.65], [2.55, 3.65]];
  k.mat('pleister').slab(rect(L, 0, R, 5.9), 0, WALL, C.wall, { holes: WX.map(([a, b]) => rect(s(a), 4.4, s(b), 5.55)) });
  for (const [a, b] of WX) k.pane((s(a) + s(b)) / 2, 4.4, 5.55, b - a, { colour: 'efe9d6', glass: C.glass, cols: 2, transom: 5.0, frame: 0.05 });
  // pui: gele stijlen, rode binnenkozijnen, etalage links en deur rechts
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.4, WALL + 0.04, C.frame);
  k.pane(s(1.45), 0.4, 3.35, 2.4, { z: WALL - 0.1, colour: C.red, glass: C.glass, cols: 2, transom: 2.7, frame: 0.07 });
  k.pane(s(3.35), 0.0, 3.35, 1.0, { z: WALL - 0.1, colour: C.red, glass: C.glass, panel: 0.9, panelColour: C.red, transom: 2.7, frame: 0.07 });
  k.block(L, 0, 0, L + 0.12, 3.5, WALL + 0.1, C.frame); k.block(R - 0.12, 0, 0, R, 3.5, WALL + 0.1, C.frame); k.block(s(2.4), 0, 0, s(2.55), 3.5, WALL + 0.1, C.frame);
  k.block(L, 3.45, 0, R, 4.2, WALL + 0.1, C.black);
  merkBord(k, 'Cavallaro Napoli', { x: 0, y: 3.55, z: WALL + 0.1, w: W - 0.5, h: 0.5, tekst: 'CAVALLARO napoli', bg: C.black, fg: 'f4f1ea', font: 'playfair', frac: 0.55, bord: false });
  k.mat('pleister').ledge(L - 0.03, R + 0.03, 5.9, prof([[0.06, 0.07], [0.14, 0.12], [0.26, 0.14], [0.34, 0.08]]), C.cornice, { ends: true });
  roofBack(L, R, 6.4, 7.9, 4.0, C.roof, { uit: 0.28 });
}

// ═══════════════ Brugstraat 7 (BAG 0014100010910134, rijksmonument 485452): kledingmagazijn L. de Vries Hzn., 1904-05 naar
//   ontwerp van K. & G. Hoekzema. Crème verblendsteen, zes traveeën (twee erkers over twee lagen met geveltoppen en loggia's),
//   drie tegeltableaus (bijenkorf, pauwen, Mercuriusstaf; Rozenburg), afgeknot schilddak met zwarte kruispan. Pui 1956 met gele
//   kozijnen en luifel, uiterst links het ingangsportiek met gouden hek. Bovenste helft gezien op Commons 17607378 (Crcd, 2011,
//   CC BY-SA 3.0, frontaal); pui en portiek uit Mapillary 317038203290352, 3057185337851989, 463594431401677 (2020). ═══
const g7 = gevel('0014100010910134', [-354.6, 302.3], [-369.5, 305.5]);
{
  k.node('bs7-voor');
  const W = g7.breedte, L = -W / 2, R = W / 2;
  const C = { brick: 'e3d8bb', brickD: 'd2c4a1', ochre: 'c98f3e', orange: 'd3873a', tile: 'e6b45a', green: '33473b', frame: '2f4a3c', glass: '27302f',
    stone: 'a9a79f', stoneD: '8d8b85', roof: '2b2c30', gate: 'c8a23a', pui: 'd9a82a', puiG: '2a3332', canopy: '30343a' };
  const FL1 = [5.15, 7.7], FL2 = [8.75, 10.95]; // vensterhoogten verdieping 1 en 2 (dagmaat)
  const TOPW = 12.5; // onderkant bakgoot
  // traveeën: [middelpunt, breedte raam, erker?]; symmetrisch om 0 (Commons-foto: A, B erker, C | D, E erker, F)
  const BAY = [[-6.2, 1.1, false], [-3.55, 1.1, true], [-1.1, 1.15, false], [1.1, 1.15, false], [3.55, 1.1, true], [6.2, 1.1, false]];
  const holes = [];
  for (const [cx, w, erker] of BAY) {
    if (erker) continue; // erkers staan los voor de gevel
    holes.push(rect(cx - w / 2, FL1[0], cx + w / 2, FL1[1]), rect(cx - w / 2, FL2[0], cx + w / 2, FL2[1]));
  }
  // erkerzijden: gat voor de erkerkamer
  for (const [cx, w, erker] of BAY) if (erker) holes.push(rect(cx - 1.0, FL1[0], cx + 1.0, FL1[1]), rect(cx - 1.0, FL2[0], cx + 1.0, FL2[1]));
  // hoofdmuur boven de pui (4,5 m) tot de goot
  k.mat('baksteen').slab(rect(L, 4.5, R, TOPW), 0, WALL, C.brick, { holes });
  // pui-muur (witte muurdelen onder de luifel)
  k.mat('pleister').slab(rect(L, 0, R, 4.5), 0, WALL, 'e8e2d2');
  // gele verblendbanden (rollagen) en banden boven de ramen
  k.mat('baksteen');
  for (const [cx, w, erker] of BAY) {
    const hw = erker ? 1.0 : w / 2;
    for (const F of [FL1, FL2]) {
      k.block(cx - hw - 0.08, F[1], WALL, cx + hw + 0.08, F[1] + 0.2, WALL + 0.025, C.ochre);
      k.mat('natuursteen').block(cx - hw - 0.1, F[0] - 0.1, WALL, cx + hw + 0.1, F[0], WALL + 0.07, C.stone);
      k.mat('baksteen');
    }
  }
  // ramen (groen kader, twee rijen roeden)
  for (const [cx, w, erker] of BAY) {
    for (const F of [FL1, FL2]) {
      if (!erker) k.pane(cx, F[0], F[1], w, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: F[1] - 0.55, top: { cols: 2, rows: 1 }, frame: 0.06, bar: 0.03 });
    }
  }
  // erkers: schuin driedelig voorbouwsel over twee verdiepingen (x ± 1,15), pijlers van witte steen
  for (const [cx, , erker] of BAY) {
    if (!erker) continue;
    const e = 0.38;
    k.mat('baksteen');
    // voorvlak en schuine zijden van de erker, over beide verdiepingen
    k.block(cx - 0.62, 4.7, WALL, cx + 0.62, TOPW - 0.15, WALL + e, C.brick);
    for (const sg of [-1, 1]) {
      k.add([[cx + sg * 0.62, 4.7, WALL + e], [cx + sg * 1.15, 4.7, WALL], [cx + sg * 1.15, TOPW - 0.15, WALL], [cx + sg * 0.62, TOPW - 0.15, WALL + e]], [[0, 1, 2, 3], [0, 3, 2, 1]], C.brickD);
    }
    for (const F of [FL1, FL2]) {
      k.pane(cx, F[0], F[1], 1.2, { z: WALL + e - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: F[1] - 0.55, frame: 0.06, bar: 0.03 });
      for (const sg of [-1, 1]) k.pane(cx + sg * 0.88, F[0], F[1], 0.5, { z: WALL + 0.13, colour: C.frame, glass: C.glass, cols: 1, rows: 3, transom: F[1] - 0.55, frame: 0.05, bar: 0.03 });
    }
    k.mat('natuursteen');
    for (const F of [FL1, FL2]) k.block(cx - 1.3, F[0] - 0.12, WALL, cx + 1.3, F[0], WALL + e + 0.08, C.stone);
    k.block(cx - 1.3, 4.5, WALL, cx + 1.3, 4.72, WALL + e + 0.08, C.stoneD); // kraagband boven de pui
    k.block(cx - 1.3, TOPW - 0.2, WALL, cx + 1.3, TOPW, WALL + e + 0.12, C.stone);
  }
  // cordonband boven de pui, bovendorpelbanden op de tweede verdieping
  k.mat('natuursteen');
  k.block(L - 0.04, 4.45, 0, R + 0.04, 4.7, WALL + 0.07, C.stoneD);
  k.block(L - 0.02, FL2[1] + 0.2, WALL, R + 0.02, FL2[1] + 0.34, WALL + 0.05, C.stone);
  // fries met drie tegeltableaus (tussen de geveltoppen), oranje met donkere figuren
  const FR = [11.45, 12.35];
  k.mat('schrijnwerk');
  const tableau = (cx, w) => {
    k.block(cx - w / 2, FR[0], WALL, cx + w / 2, FR[1], WALL + 0.04, C.tile);
    k.block(cx - w / 2 + 0.06, FR[0] + 0.06, WALL + 0.04, cx + w / 2 - 0.06, FR[1] - 0.06, WALL + 0.055, C.orange);
  };
  tableau(-6.0, 1.7); tableau(0, 3.0); tableau(6.0, 1.7);
  // figuren: bijenkorf (links), twee pauwen met lelie (midden), Mercuriusstaf (rechts) als platte vormen
  k.block(-6.25, 11.6, WALL + 0.055, -5.75, 12.0, WALL + 0.07, 'f1e6c8'); k.block(-6.1, 12.0, WALL + 0.055, -5.9, 12.15, WALL + 0.07, 'f1e6c8');
  for (const sg of [-1, 1]) k.block(sg * 0.95 - 0.45, 11.65, WALL + 0.055, sg * 0.95 + 0.45, 11.95, WALL + 0.07, '6a7a5a');
  k.block(-0.04, 11.55, WALL + 0.055, 0.04, 12.25, WALL + 0.07, '4d6a45');
  k.block(5.97, 11.55, WALL + 0.055, 6.03, 12.2, WALL + 0.07, '5a3a22'); k.block(5.7, 11.95, WALL + 0.055, 6.3, 12.05, WALL + 0.07, '5a3a22');
  // bakgoot (donkergroen, met klossen) en smeedijzeren gootankers
  k.mat('schrijnwerk');
  k.block(L - 0.1, TOPW, 0, R + 0.1, TOPW + 0.42, WALL + 0.38, C.green);
  for (let x = L + 0.4; x < R; x += 0.9) k.block(x - 0.05, TOPW - 0.35, WALL, x + 0.05, TOPW, WALL + 0.3, C.green);
  // geveltoppen boven de erkers: gemetselde trap met loggia (twee boogjes op een zuiltje) en balkon
  for (const [cx, , erker] of BAY) {
    if (!erker) continue;
    const gw = 2.6;
    const out = [[cx - gw / 2, TOPW + 0.42], [cx + gw / 2, TOPW + 0.42], [cx + gw / 2, TOPW + 1.6], [cx + 0.55, TOPW + 3.35], [cx, TOPW + 3.75], [cx - 0.55, TOPW + 3.35], [cx - gw / 2, TOPW + 1.6]];
    const hole = [[cx - 0.85, TOPW + 0.95], [cx + 0.85, TOPW + 0.95], [cx + 0.85, TOPW + 2.1], [cx + 0.45, TOPW + 2.45], [cx, TOPW + 2.55], [cx - 0.45, TOPW + 2.45], [cx - 0.85, TOPW + 2.1]];
    k.mat('baksteen').slab(out, 0.0, WALL + 0.1, C.brick, { holes: [hole] });
    // boogband van oranje/gele steen
    k.arch(cx, TOPW + 2.1, 1.7, 0.45, 0.12, WALL + 0.1, WALL + 0.14, C.ochre);
    // loggia: donkere diepte, zuiltje, balkonhek
    k.mat('schrijnwerk').block(cx - 0.85, TOPW + 0.95, -0.3, cx + 0.85, TOPW + 2.55, 0.04, '2a2420');
    k.mat('natuursteen').block(cx - 0.05, TOPW + 0.95, 0.0, cx + 0.05, TOPW + 2.15, WALL + 0.06, C.stone);
    k.mat('ijzer').block(cx - 0.9, TOPW + 0.95, WALL + 0.05, cx + 0.9, TOPW + 1.45, WALL + 0.09, '2b2d30');
    for (let i = -4; i <= 4; i++) k.block(cx + i * 0.2 - 0.01, TOPW + 0.45, WALL + 0.07, cx + i * 0.2 + 0.01, TOPW + 1.35, WALL + 0.09, '2b2d30');
    // natuurstenen afdekplaten en spits met pinakel
    k.mat('natuursteen').ledgeAlong(cx - gw / 2 - 0.05, TOPW + 1.6, cx - 0.55, TOPW + 3.35, prof([[0.04, 0.06], [0.12, 0.1]]), C.stone);
    k.ledgeAlong(cx + 0.55, TOPW + 3.35, cx + gw / 2 + 0.05, TOPW + 1.6, prof([[0.04, 0.06], [0.12, 0.1]]), C.stone);
    k.mat('natuursteen').turned(cx, TOPW + 3.55, WALL + 0.05, [[0, 0.1], [0.25, 0.07], [0.5, 0.0]], C.stoneD, { n: 6 });
  }
  // afgeknot schilddak met zwarte kruispan en een dakkapel in het midden
  roofBack(L, R, TOPW + 0.42, TOPW + 2.7, 6.0, C.roof, { uit: 0.38, inset: 1.2 });
  k.mat('schrijnwerk').block(-1.7, TOPW + 0.85, WALL, 1.7, TOPW + 2.2, WALL + 0.5, C.green);
  k.pane(0, TOPW + 1.0, TOPW + 2.05, 2.7, { z: WALL + 0.5, colour: 'dfe3dc', glass: C.glass, cols: 3, frame: 0.05, bar: 0.03 });
  // pui 1956: gele stijlen en kaders, ruime etalageruiten, luifel (staal/glas) op 4,0 m
  k.mat('schrijnwerk').block(L, 0, 0, R, 0.4, WALL + 0.05, C.stoneD);
  const PU = [[-5.4, -2.2], [-2.0, 1.0], [1.2, 4.2], [4.4, 7.6]];
  for (const [a, b] of PU) {
    k.pane((a + b) / 2, 0.4, 3.6, b - a, { z: WALL - 0.08, colour: C.pui, glass: C.puiG, cols: 2, transom: 2.75, frame: 0.1, bar: 0.05 });
  }
  k.block(-5.6, 0, 0, -5.4, 3.7, WALL + 0.1, C.pui);
  k.block(-2.2, 0, 0, -2.0, 3.7, WALL + 0.1, C.pui); k.block(1.0, 0, 0, 1.2, 3.7, WALL + 0.1, C.pui); k.block(4.2, 0, 0, 4.4, 3.7, WALL + 0.1, C.pui);
  k.block(7.6, 0, 0, 7.8, 3.7, WALL + 0.1, C.pui);
  // luifel boven de pui
  k.block(-5.6, 3.7, 0, R, 3.95, 1.25, C.canopy);
  k.block(-5.6, 3.95, 0.05, R, 4.05, 1.3, '3a3f46');
  // portiek: segmentboog, donkere nis met trap en gouden smeedijzeren hek
  k.mat('natuursteen').slab([[-7.6, 0], [-5.7, 0], [-5.7, 3.35], [-6.0, 3.45], [-6.65, 3.62], [-7.3, 3.45], [-7.6, 3.35]], WALL, WALL + 0.05, C.stoneD, { holes: [] });
  k.mat('schrijnwerk').block(-7.4, 0, -0.5, -5.9, 3.1, -0.1, '1c1a18');
  k.mat('ijzer');
  for (let i = 0; i <= 12; i++) k.block(-7.4 + i * 0.125 - 0.012, 0.15, WALL + 0.01, -7.4 + i * 0.125 + 0.012, 3.2, WALL + 0.04, C.gate);
  k.block(-7.4, 0.15, WALL + 0.01, -5.9, 0.22, WALL + 0.045, C.gate); k.block(-7.4, 1.6, WALL + 0.01, -5.9, 1.66, WALL + 0.045, C.gate); k.block(-7.4, 3.15, WALL + 0.01, -5.9, 3.22, WALL + 0.045, C.gate);
  // opschriften: ANDROESJA (zwart bord met witte schreefletters, hangend onder de luifel) en SETPOINT (wit bord, zwarte letters)
  k.mat('schrijnwerk').block(-2.0, 3.45, 1.15, 1.2, 3.7, 1.2, '17181a');
  letters(k, 'ANDROESJA', -0.4, 3.575, 1.205, 2.6, 0.17, { font: 'playfair', colour: 'f2eee6', depth: 0.012 });
  k.mat('schrijnwerk').block(4.55, 2.55, WALL + 0.06, 7.45, 3.05, WALL + 0.1, 'eeeeea');
  letters(k, 'SETPOINT', 6.0, 2.8, WALL + 0.1, 2.5, 0.3, { font: 'archivo', colour: '1c1d20', depth: 0.012 });
}

// ═══════════════ Brugstraat 9 (BAG 0014100010909329): rode baksteen, twee verdiepingen met drie grote zwartgekozijnde
//   ramen met grijze natuurstenen omlijsting, onder een kroonlijst; pui van donker leisteen met zwart zonnescherm:
//   BROODJE VAN EIGEN DEEG (witte kapitalen). OSM noemt hier nog Setpoint (BAG-bron); foto 2020-05 is recenter in beeld
//   maar OSM-check 2023: de foto is leidend voor de pui. Gezien: Mapillary 883202448892269, 803540390276859 (2020-05-29). ═══
const g9 = gevel('0014100010909329', [-371.9, 306], [-377.6, 306.9]);
{
  k.node('bs9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '98493a', brickD: '85402f', stone: '9b978f', frame: '1b1c1f', glass: '1e2328', slate: '3a3e43', slateD: '2f3236', awn: '1d1e21', white: 'f1efe9', cornice: 'd9d3c5' };
  const WIN = [1.6, 3.3, 5.0]; // middelpunten (vanaf de linkerrand); breedte 1,0
  const F1 = [5.35, 7.75], F2 = [8.4, 9.55];
  const holes = [];
  for (const c of WIN) holes.push(rect(s(c - 0.5), F1[0], s(c + 0.5), F1[1]), rect(s(c - 0.5), F2[0], s(c + 0.5), F2[1]));
  k.mat('baksteen').slab(rect(L, 3.9, R, 9.85), 0, WALL, C.brick, { holes });
  // ramen met omlijsting (strek + zijstijlen) van grijze natuursteen en witte dorpel
  for (const c of WIN) {
    for (const F of [F1, F2]) {
      k.pane(s(c), F[0], F[1], 1.0, { colour: C.frame, glass: C.glass, cols: 2, rows: F === F1 ? 3 : 2, transom: F[1] - 0.5, frame: 0.06, bar: 0.03, z: 0.05 });
      k.mat('natuursteen');
      k.block(s(c) - 0.62, F[1], WALL - 0.02, s(c) + 0.62, F[1] + 0.2, WALL + 0.05, C.stone);
      k.block(s(c) - 0.62, F[0] - 0.18, WALL - 0.02, s(c) - 0.5, F[1] + 0.2, WALL + 0.05, C.stone);
      k.block(s(c) + 0.5, F[0] - 0.18, WALL - 0.02, s(c) + 0.62, F[1] + 0.2, WALL + 0.05, C.stone);
      k.block(s(c) - 0.66, F[0] - 0.18, WALL - 0.02, s(c) + 0.66, F[0] - 0.05, WALL + 0.07, C.white);
    }
  }
  // kroonlijst
  k.mat('pleister').ledge(L - 0.03, R + 0.03, 9.85, prof([[0.06, 0.08], [0.14, 0.12], [0.26, 0.14], [0.34, 0.08]]), C.cornice, { ends: true });
  roofBack(L, R, 10.4, 12.0, 5.0, '3d3f44', { uit: 0.28 });
  // pui: leisteen fries met witte kapitalen, zonnescherm, glazen pui met deur links
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.04, C.slateD);
  k.block(L, 3.9, 0, R, 5.2, WALL + 0.06, C.slate);
  k.mat('schrijnwerk').block(L, 0.5, 0, R, 3.9, WALL - 0.02, C.slateD);
  k.pane(s(0.75), 0.0, 3.0, 0.95, { z: WALL - 0.12, colour: '1a3a2e', glass: C.glass, panel: 1.0, panelColour: '1a3a2e', transom: 2.4, frame: 0.07 });
  k.pane(s(3.0), 0.5, 3.1, 3.4, { z: WALL - 0.12, colour: C.frame, glass: '2b2a28', cols: 3, transom: 2.5, frame: 0.07 });
  letters(k, 'BROODJE VAN EIGEN DEEG', s(3.25), 4.55, WALL + 0.06, W - 1.0, 0.3, { font: 'archivo', colour: C.white, depth: 0.02 });
  // zonnescherm (zwart doek op frame), PÂTISSERIE op de valance
  k.mat('schrijnwerk');
  k.add([[L + 0.2, 3.75, WALL + 0.05], [R + 0.1, 3.75, WALL + 0.05], [R + 0.1, 3.05, WALL + 1.35], [L + 0.2, 3.05, WALL + 1.35]], [[0, 1, 2, 3], [0, 3, 2, 1]], C.awn);
  k.block(L + 0.2, 2.82, WALL + 1.33, R + 0.1, 3.05, WALL + 1.37, C.awn);
  letters(k, 'PATISSERIE', s(3.4), 2.93, WALL + 1.375, 2.4, 0.11, { font: 'archivo', colour: '9a9893', depth: 0.008 });
  // uithangbordje met een B (crème vierkant)
  k.mat('schrijnwerk').block(R - 0.06, 3.1, WALL + 0.1, R + 0.04, 3.7, WALL + 0.7, 'efe8d6');
  k.mat('neon'); k.block(R - 0.07, 3.28, WALL + 0.26, R - 0.06, 3.52, WALL + 0.5, '3a3d42');
}

// ═══════════════ Brugstraat 2 (BAG 0014100010937296, geen adres in de spec: gevel aan de oostkant, hoek met het
//   Martinikerkhof): wit gepleisterd, drie lagen onder een kroonlijst en schilddak, ruime winkelpui. Gezien: Mapillary
//   3932002693587826 (rand), 463594431401677, 950886815661519 (2020). Alles behalve kleur en volume grotendeels geschat. ═══
const g2 = gevel('0014100010937296', [-349.3, 323.3], [-355.7, 323.4]);
{
  k.node('bs2-voor');
  const W = g2.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'eceae2', frame: 'f4f2ec', glass: '2a3034', cornice: 'f6f4ee', roof: '3b3e43', black: '1f2124', sill: 'c7c4ba' };
  const WN = [1.05, 3.2, 5.35]; // vensters (middelpunt vanaf links)
  const F1 = [4.95, 7.7], F2 = [8.2, 9.9];
  const holes = [];
  for (const c of WN) holes.push(rect(s(c - 0.62), F1[0], s(c + 0.62), F1[1]), rect(s(c - 0.62), F2[0], s(c + 0.62), F2[1]));
  k.mat('pleister').slab(rect(L, 0, R, 10.2), 0, WALL, C.wall, { holes });
  for (const c of WN) for (const F of [F1, F2]) {
    k.pane(s(c), F[0], F[1], 1.24, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: F[1] - 0.5, frame: 0.06, bar: 0.03 });
    k.mat('pleister').block(s(c) - 0.74, F[1], WALL - 0.02, s(c) + 0.74, F[1] + 0.2, WALL + 0.06, C.cornice);
    k.block(s(c) - 0.7, F[0] - 0.12, WALL - 0.02, s(c) + 0.7, F[0], WALL + 0.08, C.sill);
  }
  // pui: twee etalages met witte pilasters, deur rechts
  k.mat('schrijnwerk');
  k.block(L, 0, 0, R, 0.4, WALL + 0.05, C.wall);
  k.pane(s(1.45), 0.4, 3.5, 2.2, { z: WALL - 0.1, colour: C.frame, glass: '2c3236', cols: 2, frame: 0.07 });
  k.pane(s(4.0), 0.4, 3.5, 2.2, { z: WALL - 0.1, colour: C.frame, glass: '2c3236', cols: 2, frame: 0.07 });
  k.pane(s(5.65), 0.0, 3.5, 0.85, { z: WALL - 0.1, colour: C.frame, glass: '2c3236', panel: 0.9, panelColour: C.frame, frame: 0.06 });
  k.mat('pleister');
  for (const x of [0.3, 2.75, 5.1]) k.block(s(x) - 0.14, 0, 0, s(x) + 0.14, 4.2, WALL + 0.07, C.frame);
  k.ledge(L - 0.02, R + 0.02, 4.0, prof([[0.05, 0.06], [0.12, 0.12], [0.2, 0.14]]), C.cornice, { ends: true });
  k.ledge(L - 0.03, R + 0.03, 10.2, prof([[0.06, 0.08], [0.18, 0.14], [0.34, 0.16], [0.46, 0.1]]), C.cornice, { ends: true });
  roofBack(L, R, 10.9, 12.8, 5.0, C.roof, { uit: 0.3 });
}

// ═══════════════ Brugstraat 6 (BAG 0014100010920609): donkerbruine baksteen, vier lagen onder een witte kroonlijst, ramen met
//   witte kozijnen; begane grond met de zwarte pui van Doppio Espresso (oranje opschrift 'doppio'). Het terras met zwarte
//   parasols staat buiten het model. Gezien: Mapillary 3932002693587826 (rectificatie), 806621600041483, 463594431401677. ═══
const g6 = gevel('0014100010920609', [-355.7, 323.4], [-362, 323.5]);
{
  k.node('bs6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4d3b36', brickD: '43332e', frame: 'f1eee6', glass: '262c30', cornice: 'efe9dc', black: '18191b', roof: '34383d', stone: 'bdb9ae' };
  const WX = [[0.5, 1.45], [2.15, 2.8], [3.55, 4.85], [5.45, 5.95]]; // x van de vier raamassen
  const F1 = [5.3, 8.0], F2 = [8.85, 11.35];
  const holes = [];
  for (const [a, b] of WX) holes.push(rect(s(a), F1[0], s(b), F1[1]), rect(s(a), F2[0], s(b), F2[1]));
  k.mat('baksteen').slab(rect(L, 4.4, R, 12.3), 0, WALL, C.brick, { holes });
  for (const [a, b] of WX) for (const F of [F1, F2]) {
    k.pane((s(a) + s(b)) / 2, F[0], F[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: F[1] - 0.55, frame: 0.06, bar: 0.03 });
    k.mat('natuursteen').block(s(a) - 0.08, F[1], WALL - 0.02, s(b) + 0.08, F[1] + 0.16, WALL + 0.05, C.stone);
    k.block(s(a) - 0.1, F[0] - 0.12, WALL - 0.02, s(b) + 0.1, F[0], WALL + 0.07, C.stone);
  }
  // kroonlijst (wit, met klossen) en schilddak
  k.mat('pleister').ledge(L - 0.03, R + 0.03, 12.3, prof([[0.06, 0.08], [0.18, 0.14], [0.34, 0.16], [0.5, 0.1]]), C.cornice, { ends: true });
  for (let x = L + 0.3; x < R; x += 0.55) k.block(x - 0.06, 12.0, WALL, x + 0.06, 12.3, WALL + 0.25, C.cornice);
  roofBack(L, R, 13.0, 14.6, 6.0, C.roof, { uit: 0.32 });
  // begane grond: donkere pui (Doppio Espresso)
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.05, '3a3c3f');
  k.mat('schrijnwerk');
  k.block(L, 0.45, 0, R, 4.4, WALL - 0.02, C.black);
  k.pane(s(1.7), 0.45, 3.5, 2.7, { z: WALL - 0.1, colour: C.black, glass: '2a2523', cols: 3, frame: 0.07 });
  k.pane(s(4.35), 0.0, 3.5, 1.1, { z: WALL - 0.1, colour: C.black, glass: '2a2523', panel: 0.9, panelColour: C.black, frame: 0.07 });
  k.pane(s(5.8), 0.45, 3.5, 0.9, { z: WALL - 0.1, colour: C.black, glass: '2a2523', frame: 0.07 });
  k.block(L, 3.6, 0, R, 4.4, WALL + 0.1, C.black);
  merkBord(k, 'Doppio Espresso', { x: 0, y: 3.7, z: WALL + 0.1, w: W - 0.6, h: 0.6, tekst: 'doppio', bg: C.black, fg: 'e3571f', font: 'varela', frac: 0.75, bord: false });
}

// ═══════════════ Brugstraat 8 (BAG 0014100010944470, rijksmonument 18432): fors onderkelderd pand uit de 2e helft 19e eeuw,
//   donkerbruine baksteen, vijf traveeën (hoge verdieping, tweede verdieping en lage zolderverdieping), kroonlijst met
//   gesmede voluten, balkon met gesmeed hek op consoles boven de ingang, opgang met dubbele stoeptrap en smeedijzeren
//   hekken (BAG: voorbouw 2 m). Gezien: Mapillary 3932002693587826, 806621600041483, 318707842973912 (2020). ═══
const g8 = gevelUit('0014100010944470', [-362, 323.5], [-374.7, 322.9], 0.12);
{
  k.node('bs8-voor');
  const W = g8.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '563d36', brickD: '4a342e', frame: 'f2efe7', glass: '24292d', cornice: 'e9e3d3', iron: '1b1c1e', stone: '77716a', roof: '35393e', door: '2a2a2c' };
  const AX = [1.27, 3.8, 6.35, 8.9, 11.43]; // vijf traveeën (middelpunten vanaf links)
  const A1 = [3.5, 6.1], A2 = [7.2, 9.7], A3 = [10.7, 11.7];
  const holes = [];
  AX.forEach((c, i) => {
    holes.push(rect(s(c - 0.62), i === 2 ? 3.0 : A1[0], s(c + 0.62), A1[1]), rect(s(c - 0.62), A2[0], s(c + 0.62), A2[1]), rect(s(c - 0.55), A3[0], s(c + 0.55), A3[1]));
  });
  k.mat('baksteen').slab(rect(L, 1.9, R, 12.3), 0, WALL, C.brick, { holes });
  // kelderverdieping van gehouwen steen met keldervensters en hekken
  k.mat('natuursteen').block(L, 0, 0, R, 1.9, WALL + 0.05, C.stone);
  k.block(L - 0.04, 1.85, 0, R + 0.04, 2.0, WALL + 0.12, '8a847b');
  AX.forEach((c, i) => {
    if (i === 2) return;
    k.mat('schrijnwerk').block(s(c - 0.5), 0.35, WALL + 0.04, s(c + 0.5), 1.45, WALL + 0.06, '15171a');
    k.mat('ijzer');
    for (let j = 0; j <= 6; j++) k.block(s(c - 0.5 + j / 6) - 0.012, 0.3, WALL + 0.07, s(c - 0.5 + j / 6) + 0.012, 1.5, WALL + 0.09, C.iron);
  });
  AX.forEach((c, i) => {
    k.mat('schrijnwerk');
    k.pane(s(c), i === 2 ? 3.0 : A1[0], A1[1], 1.24, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: A1[1] - 0.6, frame: 0.06, bar: 0.03 });
    k.pane(s(c), A2[0], A2[1], 1.24, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: A2[1] - 0.6, frame: 0.06, bar: 0.03 });
    k.pane(s(c), A3[0], A3[1], 1.1, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.05, bar: 0.03 });
    k.mat('natuursteen');
    for (const F of [A1, A2]) {
      k.block(s(c) - 0.74, (i === 2 && F === A1 ? 3.0 : F[0]) - 0.1, WALL - 0.02, s(c) + 0.74, (i === 2 && F === A1 ? 3.0 : F[0]), WALL + 0.07, 'dcd6c8');
    }
  });
  // kroonlijst met voluten (gesmede krullen als kleine staafjes)
  k.mat('pleister').ledge(L - 0.04, R + 0.04, 12.0, prof([[0.06, 0.08], [0.18, 0.14], [0.36, 0.16], [0.55, 0.1]]), C.cornice, { ends: true });
  for (let x = L + 0.35; x < R; x += 0.7) k.block(x - 0.05, 11.55, WALL, x + 0.05, 12.0, WALL + 0.3, C.cornice);
  k.mat('pleister').block(L - 0.04, 11.7, 0, R + 0.04, 11.78, WALL + 0.04, C.cornice);
  roofBack(L, R, 12.8, 14.8, 6.0, C.roof, { uit: 0.35 });
  // opgang: gehouwen portaal (2 m diep) met dubbele stoeptrap, balkon met smeedijzeren hek op consoles
  const cx = s(6.35);
  k.mat('natuursteen');
  k.block(cx - 1.6, 0, WALL, cx + 1.6, 2.1, WALL + 1.8, C.stone);
  k.block(cx - 1.65, 2.05, WALL, cx + 1.65, 2.2, WALL + 1.85, '8a847b');
  // trap: vier treden aan weerszijden
  for (let t = 0; t < 4; t++) {
    k.block(cx - 2.6 + t * 0.2, 0, WALL + 0.1, cx - 1.6, 0.5 * (t + 1), WALL + 1.8 - 0.4 * t, '85807a');
    k.block(cx + 1.6, 0, WALL + 0.1, cx + 2.6 - t * 0.2, 0.5 * (t + 1), WALL + 1.8 - 0.4 * t, '85807a');
  }
  // hek langs de opgang en trap
  k.mat('ijzer');
  for (let i = 0; i <= 14; i++) { const x = cx - 1.6 + (3.2 * i) / 14; k.block(x - 0.012, 2.2, WALL + 1.78, x + 0.012, 3.1, WALL + 1.82, C.iron); }
  k.block(cx - 1.62, 3.05, WALL + 1.78, cx + 1.62, 3.12, WALL + 1.84, C.iron);
  for (const sg of [-1, 1]) for (let i = 0; i <= 5; i++) { const z = WALL + 0.2 + (1.5 * i) / 5; k.block(cx + sg * 1.6 - 0.012, 2.2, z, cx + sg * 1.6 + 0.012, 3.1, z + 0.024, C.iron); }
  k.block(cx - 1.62, 3.05, WALL, cx - 1.58, 3.12, WALL + 1.84, C.iron); k.block(cx + 1.58, 3.05, WALL, cx + 1.62, 3.12, WALL + 1.84, C.iron);
  // deur boven de trap (donkere deur in portaalwand) en balkon voor de hoge verdieping
  k.mat('schrijnwerk').block(cx - 0.55, 2.2, WALL + 0.0, cx + 0.55, 3.0, WALL + 0.06, C.door);
  k.mat('natuursteen');
  for (const sg of [-1, 1]) k.block(cx + sg * 0.95 - 0.1, 5.2, WALL, cx + sg * 0.95 + 0.1, 6.0, WALL + 0.7, C.stone); // consoles
  k.block(cx - 1.25, 6.1, WALL, cx + 1.25, 6.28, WALL + 0.8, '8a847b');
  k.mat('ijzer');
  for (let i = 0; i <= 18; i++) { const x = cx - 1.2 + (2.4 * i) / 18; k.block(x - 0.012, 6.28, WALL + 0.76, x + 0.012, 7.1, WALL + 0.79, C.iron); }
  k.block(cx - 1.22, 7.05, WALL + 0.75, cx + 1.22, 7.12, WALL + 0.8, C.iron);
  for (const sg of [-1, 1]) k.block(cx + sg * 1.2 - 0.02, 6.28, WALL, cx + sg * 1.2 + 0.02, 7.12, WALL + 0.8, C.iron);
  k.mat('schrijnwerk');
}

// ═══════════════ Zijgevels ═══════════════
// Brugstraat 7, oostwand (BAG 0014100010910134, de rand (-354.6,302.3) → (-358,279) die achter 5 en 3 verdwijnt): blinde muur van
//   de hoogbouw boven de lage buren, crème verblend zoals de voorgevel, met de reclametekst 'HEREN-/KLEDING/L. de Vries Hzⁿ'
//   in zwarte schildersletters bij de voorhoek en drie schoorstenen op de muur. **Gezien**: RCE-beeldbank 20397164 (Commons,
//   'Zicht op de voorgevel en omliggende, gezien vanaf het A-kerkhof', RCE, CC BY-SA 4.0): tekst, schoorstenen, muurkleur;
//   Mapillary 774015426813257 (2020-03-20, kijkt W). **Geschat**: maten van de tekst en de schoorstenen (± 0,3 m), diepte van
//   het hoge deel (6,3 m, naar de afgeknotte schilddak-wang van de voorknoop); de onderkant is verstopt achter 5 en 3. ═══
const g7o = gevel('0014100010910134', [-354.6, 302.3], [-358, 279]);
{
  k.node('bs7-oost');
  const W = g7o.breedte, L = -W / 2, s = (v) => L + v;
  const C = { brick: 'e3d8bb', chim: 'a8978a', cap: 'cfc8b8', ink: '1c1a17' };
  const TOP = 12.92, S1 = 6.3;
  k.mat('baksteen').slab(rect(s(0), 5.6, s(S1), TOP), 0, WALL, C.brick);
  k.mat('natuursteen').block(s(0) - 0.02, 11.2, WALL - 0.02, s(S1), 11.34, WALL + 0.05, 'cdc2a4'); // doorlopende bovendorpelband (2e verdieping)
  // zwarte schildersletters in drie regels
  k.mat('schrijnwerk');
  letters(k, 'HEREN-', s(2.15), 12.2, WALL + 0.012, 2.3, 0.42, { font: 'archivo', colour: C.ink, depth: 0.012 });
  letters(k, 'KLEDING', s(2.2), 11.62, WALL + 0.012, 2.6, 0.42, { font: 'archivo', colour: C.ink, depth: 0.012 });
  letters(k, 'L. de Vries Hzⁿ', s(2.35), 11.0, WALL + 0.012, 2.3, 0.3, { font: 'archivo', colour: C.ink, depth: 0.012 });
  // drie schoorstenen op de muur
  k.mat('baksteen');
  for (const [cx, top] of [[3.6, 16.9], [4.5, 16.4], [5.5, 16.0]]) {
    k.block(s(cx) - 0.22, TOP - 0.05, -0.3, s(cx) + 0.22, top, 0.2, C.chim, { skip: ['bottom', 'back'] });
    k.mat('natuursteen').block(s(cx) - 0.28, top, -0.36, s(cx) + 0.28, top + 0.1, 0.26, C.cap, { skip: ['bottom'] });
    k.mat('baksteen');
  }
}

// ═══════════════ Brugstraat 3, Lutkenieuwstraat-zijde (BAG 0014100010942194, rand (-350.8,277.7) → (-346.4,300.5), 23 m): wit
//   gepleisterde zijgevel, bovenaan een puntgevel (nok parallel aan de straat, zoals het dak van de voorknoop), onder de
//   kroonlijst één rij vensters en op de begane grond kleinere vensters en een zijdeur (BAG: Lutkenieuwstraat 2f).
//   **Geschat**: er is voor het steegje geen enkel beeld (Mapillary heeft geen opname tussen 3 en 1, Commons geen zicht);
//   alleen kleur en kroonlijst volgen de voorgevel (Mapillary 1879287252233653, 463594431401677, 2020), de venstermaten zijn
//   uit de voorgevel overgenomen. ═══
const g3o = gevel('0014100010942194', [-350.8, 277.7], [-346.4, 300.5]);
{
  k.node('bs3-oost');
  const W = g3o.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e9e5d9', frame: '202225', glass: '2a3236', cornice: 'f1eee6', roof: '3a3d42', sill: 'c9c5b9', door: '3b3f44' };
  const UP = [2.4, 5.6, 9.0, 12.4, 15.8, 19.2], LO = [4.2, 8.2, 13.0, 17.4], DOOR = 1.3;
  const holes = [];
  for (const c of UP) holes.push(rect(s(c - 0.45), 4.85, s(c + 0.45), 7.05));
  for (const c of LO) holes.push(rect(s(c - 0.5), 1.0, s(c + 0.5), 2.6));
  holes.push(rect(s(DOOR - 0.5), 0, s(DOOR + 0.5), 2.3));
  k.mat('pleister').slab(rect(L, 0, R, 9.3), 0, WALL, C.wall, { holes });
  k.slab([[s(-0.1), 9.3], [s(10.5), 9.3], [s(5.2), 11.17]], 0, WALL, C.wall); // puntgevel (nok 5,2 m achter de voorgevel)
  for (const c of UP) {
    k.pane(s(c), 4.85, 7.05, 0.9, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: 6.4, frame: 0.05, bar: 0.025 });
    k.mat('natuursteen').block(s(c) - 0.51, 4.77, WALL - 0.02, s(c) + 0.51, 4.85, WALL + 0.06, C.sill);
  }
  for (const c of LO) {
    k.pane(s(c), 1.0, 2.6, 1.0, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.05, bar: 0.025 });
    k.mat('natuursteen').block(s(c) - 0.56, 0.92, WALL - 0.02, s(c) + 0.56, 1.0, WALL + 0.06, C.sill);
  }
  k.pane(s(DOOR), 0.0, 2.3, 1.0, { colour: C.frame, glass: C.glass, panel: 1.1, panelColour: C.door, frame: 0.06 });
  k.mat('pleister').ledge(L - 0.03, R + 0.03, 8.55, prof([[0.06, 0.08], [0.16, 0.14], [0.3, 0.16], [0.4, 0.1]]), C.cornice, { ends: true });
  // dakrand van de puntgevel (twee plankjes) en de rest van het dak: het schil-dak van het pand
  k.mat('dak');
  k.ledgeAlong(s(-0.1), 9.3, s(5.2), 11.17, prof([[0.05, 0.08]]), C.roof);
  k.ledgeAlong(s(5.2), 11.17, s(10.5), 9.3, prof([[0.05, 0.08]]), C.roof);
}

save('brugstraat-1', k, [
  { knoop: 'bs3-voor', bag: '0014100010942194', gevel: g3 },
  { knoop: 'bs5-voor', bag: '0014100010930454', gevel: g5 },
  { knoop: 'bs7-voor', bag: '0014100010910134', gevel: g7 },
  { knoop: 'bs9-voor', bag: '0014100010909329', gevel: g9 },
  { knoop: 'bs2-voor', bag: '0014100010937296', gevel: g2 },
  { knoop: 'bs6-voor', bag: '0014100010920609', gevel: g6 },
  { knoop: 'bs8-voor', bag: '0014100010944470', gevel: g8 },
  { knoop: 'bs7-oost', bag: '0014100010910134', gevel: g7o },
  { knoop: 'bs3-oost', bag: '0014100010942194', gevel: g3o },
], { bron: 'docs/panden/brugstraat-1.md', append: true });
for (const [n, g] of Object.entries({ g3, g5, g7, g9, g2, g6, g8, g7o, g3o })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
