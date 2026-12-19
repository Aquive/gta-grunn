// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Poeleplein, plak 1 (verbrede Poelestraat tussen Peperstraat en Achter de Muur). Noordwand: Poelestraat 28 (smalle
// grijsbeige lijstgevel met crèmekleurige pilasterpui "De Groninger Stadskrant"), de strook in het BAG-gat 28|30,
// 34 (wit gepleisterd, twee assen, donkere pui met bierreclame), 38 (oranjerode baksteen met witte lijsten, drie assen)
// en Schoolstraat 1 / Poelestraat 38-1 (rode baksteen met wit overstek en de winkelpui "Bouwman", voor- en
// Schoolstraatgevel). Zuidkant: Poelestraat 37 (rijksmonument 454134: oker gepleisterd blokvormig pand met schilddak,
// vijf assen, omlijste ingang met snijraam, kelderhek) met voor- en zijgevel aan Achter de Muur.
// Projectregel (2026-12): echte zaaknamen zoals op de foto, in huiskleur; logo's als eenvoudige vorm.
// Bakken: node scripts/bake/poeleplein-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/poeleplein-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat, y = hoogte.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const playfair = await loadBakeFont('playfair');
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Schijnvoegen in pleisterwerk: dunne terugliggende lijnen (horizontaal om de `step` m) tussen y0 en y1. */
const voegen = (x0, x1, y0, y1, col, step = 0.42) => {
  for (let y = y0 + step; y < y1 - 0.05; y += step) k.block(x0, y - 0.012, WALL, x1, y + 0.012, WALL + 0.006, col);
};
/** Gevel tussen twee punten (BAG-gat of deel van een BAG-zijde): a = linkerhoek, b = rechterhoek gezien vanaf de straat,
 *  `ref` = gevel van een buur (normaal naar buiten). Zelfde 12 cm uitschuiving als `gevel()`. */
const lineGevel = (a, b, ref) => {
  let pl = edgePlacement(a, b, null);
  if (pl.normaal[0] * ref.normaal[0] + pl.normaal[1] * ref.normaal[1] < 0) pl = edgePlacement(b, a, null);
  const off = 0.12;
  return { ...pl, links: a, rechtsHoek: b, anker: [+(pl.anker[0] + pl.normaal[0] * off).toFixed(3), +(pl.anker[1] + pl.normaal[1] * off).toFixed(3)], uit: off };
};

// ════════════════════════════ noordwand ════════════════════════════

// ── Poelestraat 28, 28a (BAG 0014100010925594, gemeentelijk monument): grijsbeige gepleisterde lijstgevel van 3,8 m met
//    schijnvoegen, twee assen, twee verdiepingen, kroonlijst. Crèmekleurige houten pui met vier pilasters, hoofdgestel met
//    "DE GRONINGER STADSKRANT", etalages links en rechts van een deur met ruitjesrooster, hardstenen plint met paneel.
//    De pui loopt door over het BAG-gat 28|30 (smalle donkere deur met huisnummer). Maten: Commons 'LG-Groningen-
//    Poelestraat 28.JPG' (Effeietsanders 2013) gerectificeerd op de pui (4,9 m breed, 28 + gat) met de puihoogte 4,9 m;
//    de kroonlijst komt dan op 11,2 m (3D BAG: 50p 10,2, nok 12,3). ──
const g28 = gevel('0014100010925594', [260.5, 111.5], [264.2, 110.6]);
{
  k.node('p28-voor');
  const W = g28.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'a9a08d', voeg: '948b79', trim: 'ddd3b6', frame: 'e2d9bd', sash: '3f3029', glass: '2b3236', pui: 'e3d7b0', puiD: 'cbbd92', plint: '85878a', door: '2b2a2a', text: '2a2622', roof: '3f4144', hood: '2f3a3a' };
  const AX = [1.3, 2.9].map(s), WW = 1.02, F1 = [5.4, 7.86], F2 = [8.82, 10.05], PUI = 4.9, CB = 10.35, TOP = 11.15;
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]) });
  voegen(L, R, PUI, CB, C.voeg);
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.sash, glass: C.glass, cols: 2, transom: 7.15, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.sash, glass: C.glass, cols: 2, frame: 0.08 });
    k.mat('pleister');
    for (const [y0, y1] of [F1, F2]) {
      k.block(x - WW / 2 - 0.1, y0 - 0.08, 0, x + WW / 2 + 0.1, y0, WALL + 0.07, C.trim);
      for (const sx of [-1, 1]) k.block(x + sx * (WW / 2 + 0.05) - 0.05, y0, WALL, x + sx * (WW / 2 + 0.05) + 0.05, y1 + 0.08, WALL + 0.035, C.trim);
      k.block(x - WW / 2 - 0.1, y1, 0, x + WW / 2 + 0.1, y1 + 0.1, WALL + 0.05, C.trim);
    }
    // uitvalscherm boven de bovenste ramen (opgerold, donker)
    k.mat('schrijnwerk').block(x - WW / 2, F2[1] - 0.02, WALL + 0.05, x + WW / 2, F2[1] + 0.1, WALL + 0.2, C.hood);
  }
  // kroonlijst
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.35, WALL + 0.06, C.trim);
  k.ledge(L - 0.02, R + 0.02, CB + 0.35, prof([[0.06, 0.06], [0.16, 0.1], [0.3, 0.2], [0.4, 0.45]]), C.trim);
  roofBack(L, R, TOP, 12.3, 3.0, C.roof, { uit: 0.42 });
  // pui: plint, pilasters met kapiteel, hoofdgestel met opschrift (loopt door over het gat: rechts tot R + 1,1)
  const PR = R; // het hoofdgestel loopt door in p28-strook
  k.mat('natuursteen').block(L, 0, 0, s(2.1), 0.8, WALL + 0.12, C.plint);
  k.block(s(2.9), 0, 0, s(3.62), 0.8, WALL + 0.12, C.plint);
  k.block(s(0.95), 0.2, WALL + 0.12, s(1.75), 0.62, WALL + 0.14, '7a7c7f');
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.0, 0.46], [1.47, 1.83], [2.56, 2.9], [3.62, 4.0]]) {
    k.block(s(a), 0.8, 0, s(b), 4.1, WALL + 0.16, C.pui);
    k.block(s(a) - 0.04, 0.8, 0, s(b) + 0.04, 1.0, WALL + 0.2, C.puiD);
    k.block(s(a) - 0.04, 3.95, 0, s(b) + 0.04, 4.2, WALL + 0.21, C.puiD);
  }
  k.block(L - 0.05, 4.2, 0, PR, 4.75, WALL + 0.22, C.pui);
  k.ledge(L - 0.1, PR, 4.75, prof([[0.26, 0.06], [0.34, 0.15]]), C.pui);
  k.mat('neon').sign('DE GRONINGER STADSKRANT', s(2.25), 4.38, WALL + 0.22, { font: archivo, size: 0.2, depth: 0.01, colour: C.text, fit: 3.6, curveSegments: 1 });
  // etalages en deur
  k.pane(s(1.0), 0.8, 4.1, 1.0, { z: WALL - 0.02, colour: C.pui, glass: '3a3c3d', frame: 0.06, transom: 3.2 });
  k.pane(s(3.25), 0.8, 4.1, 0.72, { z: WALL - 0.02, colour: C.pui, glass: '3a3c3d', frame: 0.06, transom: 3.2 });
  k.pane(s(2.2), 0.05, 4.1, 0.73, { z: WALL - 0.06, colour: C.door, glass: '2c2e2f', frame: 0.07, panel: 0.6, panelColour: C.door, transom: 3.1 });
  k.mat('ijzer');
  for (let i = -3; i <= 3; i++) {
    k.block(s(2.2) + i * 0.08 - 0.008, 0.65, WALL - 0.01, s(2.2) + i * 0.08 + 0.008, 3.0, WALL, '1e1f20');
  }
  // lantaarns
  for (const x of [s(0.23), s(3.81)]) { k.block(x - 0.08, 2.75, WALL + 0.2, x + 0.08, 3.15, WALL + 0.36, '23272a'); k.block(x - 0.06, 2.8, WALL + 0.22, x + 0.06, 3.08, WALL + 0.34, 'e9d9a0'); }
}

// ── Gat 28|30 (geen BAG-pand, 1,1 m): onder de doorlopende pui van 28 een smalle donkere deur met huisnummer en
//    pilaster; erboven de donkere baksteen van de zijmuur (0,5 m) en de wit gepleisterde hoekstrook van 30 (0,6 m) tot
//    de kroonlijst van 30 (~11,6 m). Commons 'LG-Groningen- Poelestraat 28.JPG' (gerectificeerd). ──
const g30 = gevel('0014100010934632', [265.3, 110.4], [273.8, 108.2]);
const gGap = lineGevel([264.2, 110.6], [265.3, 110.4], g28);
{
  k.node('p28-strook');
  const W = gGap.breedte, L = -W / 2, R = W / 2;
  k.mat('schrijnwerk').block(L, 0, -0.02, R, 4.2, WALL - 0.02, 'e3d7b0');
  k.pane(L + 0.5, 0.05, 3.15, 0.5, { z: WALL - 0.04, colour: '2b2a2a', glass: '2b2a2a', frame: 0.05, panel: 3.15, panelColour: '262626' });
  k.block(R - 0.22, 0.8, -0.02, R, 4.2, WALL + 0.14, 'e3d7b0');
  k.block(L, 4.2, 0, R + 0.05, 4.75, WALL + 0.22, 'e3d7b0');
  k.ledge(L, R + 0.1, 4.75, steppedProfile([[0.26, 0.06], [0.34, 0.15]], WALL), 'e3d7b0', { ends: false });
  k.mat('baksteen').block(L, 4.75, -0.04, L + 0.5, 11.0, WALL - 0.04, '3e2722');
  k.mat('pleister').block(L + 0.5, 4.75, 0, R, 11.2, WALL, 'eeece6');
  voegen(L + 0.5, R, 4.75, 11.2, 'dcd9d0', 0.36);
  k.block(L + 0.5, 11.2, 0, R, 11.65, WALL + 0.35, 'eeece6');
  k.mat('dak').add([[L, 11.0, WALL], [R, 11.0, WALL], [R, 12.6, -2.0], [L, 12.6, -2.0]], [[0, 1, 2, 3]], '3f4144');
}

// ── Poelestraat 34 (BAG 0014100010930263): wit gepleisterd, twee assen, twee verdiepingen, witte kroonlijst, donker
//    pannendak. Pui (2018): donkergroene/zwarte fries met "Heineken" in groen met rode ster, donkergroene luifel,
//    donkere stijlen en glas. Maten grotendeels geschat: alleen schuin en half achter parasols gezien (Mapillary
//    2861324880773367 en 484445919471286, 2018-09-04); BAG-zijden passen op de randen met La Brasse (gat 937252) en
//    het rode bakstenen pand 920520. 3D BAG: goot 7,2, 50p 10,2, nok 12,4. ──
const g34 = gevel('0014100010930263', [281.4, 106.6], [286.5, 105.3]);
{
  k.node('p34-voor');
  const W = g34.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'eceae3', trim: 'f4f3ee', frame: 'f2f1ec', glass: '2b3236', fascia: '1d2826', green: '2d9a4b', red: 'd12b2b', awn: '1f3a32', post: '202424', roof: '3a3c40' };
  const AX = [1.45, 3.85].map(s), WW = 1.15, F1 = [4.35, 6.1], F2 = [6.85, 8.25], PUI = 3.75, CB = 8.75, TOP = 9.3;
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]) });
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.45, frame: 0.08 });
    k.mat('pleister').block(x - WW / 2 - 0.06, y0 - 0.07, 0, x + WW / 2 + 0.06, y0, WALL + 0.06, C.trim);
  }
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.2, WALL + 0.05, C.trim);
  k.ledge(L - 0.03, R + 0.03, CB + 0.2, prof([[0.1, 0.06], [0.25, 0.14], [0.35, 0.35]]), C.trim);
  roofBack(L, R, TOP, 11.4, 3.2, C.roof, { uit: 0.36 });
  // pui
  k.mat('schrijnwerk');
  k.block(L, 3.0, 0, R, PUI, WALL + 0.16, C.fascia);
  k.block(L, 0, 0, s(0.3), 3.0, WALL + 0.1, C.post);
  k.block(s(5.0), 0, 0, R, 3.0, WALL + 0.1, C.post);
  k.pane(s(1.9), 0.45, 2.75, 3.1, { z: WALL - 0.02, colour: C.post, glass: '34312d', frame: 0.07, cols: 3 });
  k.pane(s(4.15), 0.05, 2.75, 1.0, { z: WALL - 0.04, colour: C.post, glass: '2c2a28', frame: 0.07, panel: 0.5, panelColour: C.post });
  k.block(s(0.3), 0.05, 0, s(3.45), 0.45, WALL + 0.04, C.post);
  k.mat('neon').sign('Heineken', s(2.35), 3.17, WALL + 0.16, { font: archivo, size: 0.42, depth: 0.02, colour: C.green, fit: 3.0, curveSegments: 1 });
  // rode ster (vijfpuntig, eenvoudige vorm)
  {
    const cx = s(4.25), cy = 3.36, ro = 0.19, ri = 0.08, pts = [];
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? ri : ro; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    k.mat('neon').slab(pts, WALL + 0.16, WALL + 0.18, C.red);
  }
  // luifel (opgerold, donkergroen)
  k.mat('schrijnwerk').add([[L + 0.1, 2.98, WALL + 0.17], [R - 0.1, 2.98, WALL + 0.17], [R - 0.1, 2.6, WALL + 0.9], [L + 0.1, 2.6, WALL + 0.9]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.awn);
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.12, '4f5052');
}

// ── Poelestraat 38, 38b … 38g (BAG 0014100010916153, gemeentelijk monument): oranjerode baksteen, drie assen, twee
//    verdiepingen met witte vensters (beige jaloezieën), witte banden op dorpelhoogte, witte kroonlijst, plat dak.
//    Pui (Turkse bakkerij, 2018): donkergroene luifel en glas (alleen schuin gezien). Loopt 0,4 m door over het BAG-gat
//    38|953134. Maten: rand van Commons 'Groningen Poelestraat 38.JPG' (CWKramer 2010, toont de hoek Schoolstraat
//    953134) geschaald op de goot van 953134 (3D BAG 10,0 m), Mapillary 2861324880773367 (2018). Pui grotendeels geschat. ──
const g38 = gevel('0014100010916153', [294.2, 103.6], [299.9, 102.5]);
{
  k.node('p38-voor');
  const W = g38.breedte, L = -W / 2, R = W / 2 + 0.4, s = (v) => L + v;
  const C = { brick: '8c4532', trim: 'f1efe9', frame: 'f2f1ec', glass: '3a3a36', blind: 'd8c79a', fascia: '213a2f', awn: '24513c', post: '2a2d2c', roof: '3b3d40' };
  const AX = [1.15, 3.1, 5.05].map(s), WW = 1.12, F1 = [4.9, 6.85], F2 = [7.75, 9.45], PUI = 4.35, CB = 9.9, TOP = 10.6;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]) });
  for (const x of AX) for (const [y0, y1] of [F1, F2]) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.5, frame: 0.08, panel: y0 + 0.02 });
    k.mat('schrijnwerk').block(x - WW / 2 + 0.08, y1 - 0.9, 0.03, x + WW / 2 - 0.08, y1 - 0.08, 0.035, C.blind);
    k.mat('pleister').block(x - WW / 2 - 0.08, y1, 0, x + WW / 2 + 0.08, y1 + 0.18, WALL + 0.04, C.trim);
  }
  k.mat('pleister');
  for (const y of [F1[0], F2[0]]) k.block(L, y - 0.14, 0, R, y, WALL + 0.06, C.trim);
  k.block(L, CB, 0, R, CB + 0.25, WALL + 0.05, C.trim);
  k.ledge(L - 0.03, R + 0.03, CB + 0.25, prof([[0.1, 0.06], [0.22, 0.14], [0.3, 0.25]]), C.trim);
  k.block(L, TOP - 0.1, -0.2, R, TOP, WALL, C.trim);
  // balkonhekje bij de middelste as (wit)
  k.mat('ijzer').block(AX[1] - 0.6, F1[0], WALL + 0.25, AX[1] + 0.6, F1[0] + 0.55, WALL + 0.29, 'e9e9e4');
  // pui
  k.mat('schrijnwerk');
  k.block(L, 3.3, 0, R, PUI, WALL + 0.14, C.fascia);
  k.block(L, 0, 0, s(0.25), 3.3, WALL + 0.08, C.post);
  k.block(R - 0.25, 0, 0, R, 3.3, WALL + 0.08, C.post);
  k.pane(s(2.15), 0.5, 3.25, 3.7, { z: WALL - 0.02, colour: C.post, glass: '3a3531', frame: 0.07, cols: 3 });
  k.pane(s(4.85), 0.05, 3.25, 1.1, { z: WALL - 0.04, colour: C.post, glass: '2e2b29', frame: 0.07, panel: 0.45, panelColour: C.post });
  k.block(s(0.25), 0.05, 0, s(4.0), 0.5, WALL + 0.04, C.post);
  k.add([[L + 0.1, 3.28, WALL + 0.15], [R - 0.1, 3.28, WALL + 0.15], [R - 0.1, 2.75, WALL + 1.1], [L + 0.1, 2.75, WALL + 1.1]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.awn);
  k.block(L + 0.1, 2.55, WALL + 1.05, R - 0.1, 2.77, WALL + 1.12, C.awn);
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.12, '4f5052');
}

// ── Schoolstraat 1, 1a / Poelestraat 38-1 (BAG 0014100010906523): rode baksteen, twee bouwlagen onder een pannendak met
//    een diep wit houten overstek; grote witte vensters met glas-in-lood bovenlichten; winkelpui om de hoek met donkere
//    houten fries en witte letters "BOUWMAN" (met een rood-wit beeldmerk). Schoolstraatgevel 13,2 m: noordelijk deel met
//    gewone vensters, zuidelijk deel winkelpui. Voorgevel: alleen 316,9–320,8 zichtbaar, de rest ligt achter het hoekstuk
//    van 40 (933685). Maten: Commons RCE 20414074/20414073 (Kris Roderburg 2008, perspectiefgecorrigeerd): camera met de
//    hand uit het verdwijnpunt en de grondlijn (f = 1010 px op 800 breed, ooghoogte 1,5 m, overstek op ~8,4 m). ──
const g906w = gevel('0014100010906523', [313.2, 90.5], [316.9, 103.2]);
const g906f = lineGevel([316.9, 103.2], [320.8, 102.2], g28);
{
  k.node('s1-west');
  const W = g906w.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7a3a2c', frame: 'f3f2ee', glass: '323a3e', lead: '5c6064', soffit: 'f2f1ec', fascia: '3b2b22', wood: '4a3426', text: 'f4f2ec', roof: '8a4632' };
  const EAVE = 8.35;
  const up = [[2.0, 1.0, 5.9, 7.7], [3.7, 1.0, 5.9, 7.7], [9.5, 1.55, 5.55, 8.0], [12.05, 2.0, 5.55, 8.1]];
  const gf = [[1.6, 0.95, 1.2, 2.9], [3.9, 0.95, 1.2, 2.9]];
  const holes = [...up, ...gf].map(([c, w, y0, y1]) => rect(s(c) - w / 2, y0, s(c) + w / 2, y1));
  k.mat('baksteen').slab([[L, 0], [s(5.2), 0], [s(5.2), 3.3], [R, 3.3], [R, EAVE], [L, EAVE]], 0, WALL, C.brick, { holes });
  for (const [c, w, y0, y1] of up) {
    k.pane(s(c), y0, y1, w, { colour: C.frame, glass: C.glass, cols: w > 1.2 ? 2 : 1, transom: y1 - 0.75, top: { cols: w > 1.2 ? 4 : 2, rows: 2 }, frame: 0.09 });
    k.mat('natuursteen').block(s(c) - w / 2 - 0.04, y0 - 0.08, 0, s(c) + w / 2 + 0.04, y0, WALL + 0.06, 'b9b2a6');
  }
  for (const [c, w, y0, y1] of gf) k.pane(s(c), y0, y1, w, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.5, frame: 0.08 });
  // overstek (wit, diep) en dak
  k.mat('schrijnwerk');
  k.block(L - 0.1, EAVE, -0.1, R + 0.1, EAVE + 0.08, WALL + 0.62, C.soffit);
  k.block(L - 0.1, EAVE + 0.08, WALL + 0.5, R + 0.1, EAVE + 0.32, WALL + 0.66, C.soffit);
  roofBack(L - 0.1, R + 0.1, EAVE + 0.32, 12.6, 4.5, C.roof, { uit: 0.5 });
  // winkelpui s 5,2–13,2: donkere houten fries 3,3–4,4, etalages
  k.mat('schrijnwerk');
  k.block(s(5.2), 3.3, 0, R, 4.4, WALL + 0.3, C.fascia);
  k.block(s(5.2), 0, 0, s(5.45), 3.3, WALL + 0.1, C.wood);
  k.pane(s(7.4), 0.45, 3.25, 3.9, { z: WALL - 0.02, colour: C.wood, glass: '3d3a37', frame: 0.08, cols: 3, transom: 2.75 });
  k.pane(s(11.0), 0.45, 3.25, 3.9, { z: WALL - 0.02, colour: C.wood, glass: '3d3a37', frame: 0.08, cols: 3, transom: 2.75 });
  k.block(s(5.45), 0.0, 0, R, 0.45, WALL + 0.04, '5a3f30');
  k.mat('neon').sign('BOUWMAN', s(10.4), 3.55, WALL + 0.3, { font: archivo, size: 0.6, depth: 0.03, colour: C.text, fit: 4.2, curveSegments: 1 });
  // beeldmerk: wit vlak met rode boog (eenvoudige vorm)
  k.mat('neon').block(s(7.75), 3.5, WALL + 0.3, s(8.3), 4.05, WALL + 0.32, C.text);
  k.mat('neon').block(s(7.82), 3.72, WALL + 0.32, s(8.23), 3.84, WALL + 0.34, 'c8282c');
  k.mat('natuursteen').block(L, 0, 0, s(5.2), 0.3, WALL + 0.05, '5f5d5a');
}
{
  k.node('s1-voor');
  const W = g906f.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '7a3a2c', frame: 'f3f2ee', glass: '323a3e', soffit: 'f2f1ec', fascia: '3b2b22', wood: '4a3426', text: 'f4f2ec', roof: '8a4632' };
  const EAVE = 8.35;
  k.mat('baksteen').slab(rect(L, 3.3, R, EAVE), 0, WALL, C.brick, { holes: [rect(s(0.7), 5.55, s(3.2), 8.0)] });
  k.pane(s(1.95), 5.55, 8.0, 2.5, { colour: C.frame, glass: C.glass, cols: 2, transom: 7.3, top: { cols: 4, rows: 1 }, frame: 0.09 });
  k.mat('natuursteen').block(s(0.66), 5.47, 0, s(3.24), 5.55, WALL + 0.06, 'b9b2a6');
  k.mat('schrijnwerk');
  k.block(L - 0.1, EAVE, -0.1, R, EAVE + 0.08, WALL + 0.62, C.soffit);
  k.block(L - 0.1, EAVE + 0.08, WALL + 0.5, R, EAVE + 0.32, WALL + 0.66, C.soffit);
  roofBack(L - 0.1, R, EAVE + 0.32, 13.0, 5.0, C.roof, { uit: 0.5 });
  k.block(L, 3.3, 0, R, 4.4, WALL + 0.3, C.fascia);
  k.pane(s(2.0), 0.45, 3.25, 3.6, { z: WALL - 0.02, colour: C.wood, glass: '3d3a37', frame: 0.08, cols: 2, transom: 2.75 });
  k.block(s(3.8), 0, 0, R, 3.3, WALL + 0.1, C.wood);
  k.block(L, 0, 0, s(0.2), 3.3, WALL + 0.1, C.wood);
  k.block(s(0.2), 0, 0, s(3.8), 0.45, WALL + 0.04, '5a3f30');
  k.mat('neon').sign('BOUWMAN', s(2.0), 3.55, WALL + 0.3, { font: archivo, size: 0.5, depth: 0.03, colour: C.text, fit: 3.2, curveSegments: 1 });
}

// ════════════════════════════ zuidkant ════════════════════════════

// ── Poelestraat 37 / Achter de Muur 2, 4 (BAG 0014100010941774, rijksmonument 454134): blokvormig onderkelderd pand,
//    in de 19e eeuw bepleisterd (schijnvoegen), oker geschilderd met donkerrode kozijnen. Noordgevel 12 m: vijf assen
//    (ingang in de middelste, met omlijsting, snijraam en kroonlijstje), lisenen op de hoeken, band boven de begane grond,
//    gootlijst met fries, hoog schilddak (oranje pannen, twee dakramen). Kelderhek langs de straat (~1840).
//    Westgevel aan Achter de Muur 8,2 m: twee assen. Maten: Commons 'Groningen Poelestraat 37.JPG' (CWKramer 2010)
//    met de solver (gevelhoeken, goot 10,0 m uit de 3D BAG; restfout 20 px), asindeling ook uit RCE 20094242 (1966,
//    frontaal): assen symmetrisch om het BAG-midden, afstand ~2,2 m. ──
const g37n = gevel('0014100010941774', [331.6, 113.8], [319.9, 116.4]);
const g37w = gevel('0014100010941774', [319.9, 116.4], [321.6, 124.4]);
const C37 = { wall: 'c3913f', voeg: 'aa8034', trim: 'dcb056', frame: '6e2a22', glass: '2b3236', door: '4b2a20', roof: '93512f', rail: '1f2021', plint: '55524c' };
const window37 = (x, y0, y1, w) => {
  k.pane(x, y0, y1, w, { colour: C37.frame, glass: C37.glass, cols: 2, transom: y1 - 0.62, frame: 0.08 });
  k.mat('pleister');
  k.block(x - w / 2 - 0.12, y0 - 0.1, 0, x + w / 2 + 0.12, y0, WALL + 0.08, C37.trim);
  for (const sx of [-1, 1]) k.block(x + sx * (w / 2 + 0.06) - 0.06, y0, WALL, x + sx * (w / 2 + 0.06) + 0.06, y1, WALL + 0.04, C37.trim);
  k.block(x - w / 2 - 0.14, y1, 0, x + w / 2 + 0.14, y1 + 0.16, WALL + 0.06, C37.trim);
  k.ledge(x - w / 2 - 0.18, x + w / 2 + 0.18, y1 + 0.16, prof([[0.08, 0.04], [0.12, 0.08]]), C37.trim);
};
const body37 = (W, axes, { door = null } = {}) => {
  const L = -W / 2, R = W / 2, s = (v) => L + v;
  const GF = [1.0, 4.25], F1 = [5.75, 8.3], BAND = [4.7, 5.05], CB = 9.15, TOP = 10.0, WW = 1.15;
  const holes = [];
  for (const x of axes) {
    if (x === door) holes.push([[s(x) - 0.6, 0.65], [s(x) + 0.6, 0.65], [s(x) + 0.6, 3.55], ...k.roundTop(s(x), 3.55, 1.2, { n: 10 }).slice(1, -1).reverse(), [s(x) - 0.6, 3.55]]);
    else holes.push(rect(s(x) - WW / 2, GF[0], s(x) + WW / 2, GF[1]));
    holes.push(rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1]));
  }
  k.mat('pleister').slab(rect(L, 0.6, R, CB), 0, WALL, C37.wall, { holes });
  voegen(L, R, 0.6, CB, C37.voeg, 0.45);
  for (const x of axes) {
    window37(s(x), F1[0], F1[1], WW);
    if (x === door) continue;
    window37(s(x), GF[0], GF[1], WW);
  }
  // lisenen, band, fries met kroonlijst
  k.mat('pleister');
  for (const [a, b] of [[0, 0.55], [W - 0.55, W]]) k.block(s(a), 0.6, 0, s(b), CB, WALL + 0.06, C37.trim);
  k.block(L, BAND[0], 0, R, BAND[1], WALL + 0.1, C37.trim);
  k.block(L, CB, 0, R, CB + 0.4, WALL + 0.06, C37.trim);
  for (let x = L + 0.3; x < R - 0.2; x += 0.55) k.block(x - 0.06, CB + 0.12, WALL + 0.06, x + 0.06, CB + 0.4, WALL + 0.16, C37.trim);
  k.ledge(L - 0.03, R + 0.03, CB + 0.4, prof([[0.12, 0.06], [0.3, 0.16], [0.42, 0.45]]), C37.trim);
  // souterrain/plint
  k.mat('pleister').block(L, 0.15, 0, R, 0.6, WALL + 0.08, 'a8823a');
  k.mat('natuursteen').block(L, 0, 0, R, 0.15, WALL + 0.1, C37.plint);
  return { L, R, s, CB, TOP };
};
{
  k.node('p37-voor');
  const W = g37n.breedte;
  const AXN = [1.45, 3.65, 5.85, 8.1, 10.35];
  const { L, R, s, TOP } = body37(W, AXN, { door: 5.85 });
  // ingang: deur met paneel, snijraam (halfrond met waaier), omlijsting met consoles en kroonlijstje, stoep
  const dx = s(5.85);
  k.pane(dx, 0.65, 3.55, 1.2, { z: 0.02, colour: C37.door, glass: C37.door, frame: 0.08, panel: 3.4, panelColour: C37.door });
  k.mat('glas').slab([[dx - 0.6, 3.55], [dx + 0.6, 3.55], ...k.roundTop(dx, 3.55, 1.2, { n: 10 }).slice(1, -1).reverse()], 0.0, 0.01, '30363a', { sides: false });
  k.mat('schrijnwerk');
  for (const a of [-0.36, -0.12, 0.12, 0.36]) k.block(dx + a - 0.015, 3.55, 0.01, dx + a + 0.015, 3.55 + 0.6 * Math.cos(Math.asin(Math.min(0.99, Math.abs(a) / 0.6))), 0.03, C37.frame);
  k.mat('pleister');
  for (const sx of [-1, 1]) k.block(dx + sx * 0.72 - 0.12, 0.6, 0, dx + sx * 0.72 + 0.12, 4.2, WALL + 0.1, C37.trim);
  k.arch(dx, 3.55, 1.2, 0.6, 0.16, 0, WALL + 0.06, C37.trim, { n: 10 });
  k.block(dx - 0.95, 4.2, 0, dx + 0.95, 4.42, WALL + 0.2, C37.trim);
  k.ledge(dx - 1.0, dx + 1.0, 4.42, prof([[0.24, 0.05], [0.3, 0.1]]), C37.trim);
  for (const sx of [-1, 1]) k.block(dx + sx * 0.8 - 0.07, 3.8, WALL + 0.1, dx + sx * 0.8 + 0.07, 4.2, WALL + 0.24, C37.trim);
  k.mat('natuursteen').block(dx - 0.85, 0, 0.1, dx + 0.85, 0.32, WALL + 0.9, '6a6862');
  k.block(dx - 0.85, 0.32, 0.1, dx + 0.85, 0.62, WALL + 0.45, '6a6862');
  // kelderhek (ijzer) langs de gevel, onderbroken bij de stoep
  k.mat('ijzer');
  for (const [a, b] of [[L + 0.3, dx - 0.9], [dx + 0.9, R]]) {
    k.block(a, 0.95, WALL + 0.9, b, 1.0, WALL + 0.94, C37.rail);
    k.block(a, 0.08, WALL + 0.9, b, 0.13, WALL + 0.94, C37.rail);
    for (let x = a; x <= b; x += 0.14) k.block(x - 0.008, 0.1, WALL + 0.91, x + 0.008, 0.98, WALL + 0.93, C37.rail);
  }
  // schilddak: voorschild tot de nok (15,0 m) op ~5 m diepte, twee dakramen
  k.mat('dak').add([[L - 0.2, TOP, WALL + 0.5], [R + 0.2, TOP, WALL + 0.5], [s(7.4), 15.0, -4.6], [s(4.6), 15.0, -4.6], [L - 0.2, TOP, -4.6], [R + 0.2, TOP, -4.6]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C37.roof);
  for (const x of [s(3.6), s(7.6)]) k.mat('glas').add([[x - 0.35, 11.3, -0.98], [x + 0.35, 11.3, -0.98], [x + 0.35, 12.1, -1.88], [x - 0.35, 12.1, -1.88]], [[0, 1, 2, 3]], '3a4248');
  k.mat('baksteen').block(s(8.6), 13.6, -3.4, s(9.15), 15.6, -2.8, '7a4334');
}
{
  k.node('p37-west');
  const W = g37w.breedte;
  const { L, R, TOP } = body37(W, [2.1, 5.3]);
  k.mat('dak').add([[L - 0.2, TOP, WALL + 0.5], [R + 0.2, TOP, WALL + 0.5], [R - 4.5, 15.0, -4.6], [L + 4.0, 15.0, -4.6], [L - 0.2, TOP, -4.6], [R + 0.2, TOP, -4.6]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C37.roof);
}

save('poeleplein-1', k, [
  { knoop: 'p28-voor', bag: '0014100010925594', gevel: g28 },
  { knoop: 'p28-strook', bag: '0014100010925594', gevel: gGap },
  { knoop: 'p34-voor', bag: '0014100010930263', gevel: g34 },
  { knoop: 'p38-voor', bag: '0014100010916153', gevel: g38 },
  { knoop: 's1-west', bag: '0014100010906523', gevel: g906w },
  { knoop: 's1-voor', bag: '0014100010906523', gevel: g906f },
  { knoop: 'p37-voor', bag: '0014100010941774', gevel: g37n },
  { knoop: 'p37-west', bag: '0014100010941774', gevel: g37w },
], { bron: 'docs/panden/poeleplein-1.md', append: true });
for (const [n, g] of Object.entries({ g28, gGap, g30, g34, g38, g906w, g906f, g37n, g37w })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
