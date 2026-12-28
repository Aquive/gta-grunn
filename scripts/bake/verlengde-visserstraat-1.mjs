// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Verlengde Visserstraat, plak 1 (noordzijde, gevels kijken naar het zuiden; links = west): nr. 13 (BAG 0014100010925146),
// 11 (0014100010949359), 9 (0014100010913963), 7 (0014100010939272). Nr. 3 (0014100010935093) niet gebakken: geen frontale foto.
// Bakken: node scripts/bake/verlengde-visserstraat-1.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/verlengde-visserstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { zuinigePane } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

const B13 = '0014100010925146', B11 = '0014100010949359', B9 = '0014100010913963', B7 = '0014100010939272';
const g13 = gevel(B13, [-657.7, 91.9], [-651.5, 90.4]); // 6,38 m
const g11 = gevel(B11, [-651.2, 90.4], [-643.5, 88.6]); // 7,91 m
const g9 = gevel(B9, [-643.5, 88.6], [-637, 87.2]);     // 6,65 m
const g7 = gevel(B7, [-637, 87.2], [-629, 85.4]);       // 8,20 m

const GLAS = '2b3338', KOZ = 'e8e6dd', DAK = '4a4a4e';
const BAKS = '654c46'; // gemeten: Mapillary 186728706651278 (2020-03-20, bewolkt), oostrand van nr. 7, vak 52,250,26,140 --bewolkt --wb 26,330,9,100; zie doc (voor 9/11/13 geschat)
const CREME = 'd9d2bd';  // geschat (arceringen/accent nr. 13)
const HOUT = '9a5f2e', GROEN = '2f3d36', WITDEUR = 'ece9df'; // deurkleuren: geschat (zonfoto's overbelicht)

/** Gevelmuur met gaten: ground = [[v, w, y0, y1]], upper = idem; v = afstand van de westrand (m). */
function muur(W, eave, ground, upper, { arch = 0 } = {}) {
  const L = -W / 2, s = (v) => L + v, holes = [];
  const mk = (v, w, y0, y1, a = 0) => {
    if (a) holes.push([[s(v) - w / 2, y0], [s(v) + w / 2, y0], ...k.roundTop(s(v), y1 - a, w, { rise: a, n: 6 }).reverse()]);
    else holes.push(rect(s(v) - w / 2, y0, s(v) + w / 2, y1));
  };
  for (const [v, w, y0, y1] of ground) mk(v, w, y0, y1, arch);
  for (const [v, w, y0, y1] of upper) mk(v, w, y0, y1, arch);
  k.mat('baksteen').slab(rect(L, 0, L + W, eave), 0, WALL, BAKS, { holes });
  return { L, R: L + W, s };
}
const deur = (x, w, y0, y1, panelCol, o = {}) =>
  k.pane(x, y0, y1, w, { colour: KOZ, glass: GLAS, cols: 1, rows: 1, frame: 0.07, transom: y1 - 0.65, panel: y1 - 0.65, panelColour: panelCol, ...o });
const raam = (x, w, y0, y1, o = {}) => k.pane(x, y0, y1, w, { colour: KOZ, glass: GLAS, cols: 1, rows: 2, frame: 0.07, bar: 0.04, ...o });

// ═══ Nr. 7 (8,20 m; BAG h 10,14; 1890): baksteen met witte band tussen de lagen, vier hoge ramen boven, begane grond met vijf
//   openingen (witte deur met bovenlicht, raam, groene deur, brede witte deur, groene deur), witte sluitstenen, witte kroonlijst, brede
//   witte dakkapel. Gezien: Mapillary 481906069933063 (2021-12-08, 23 m, 14°), 259770879474205 (30 m, frontaal), Mapillary 186728706651278 (2020, oostrand). ═══
{
  k.node('vv7-voor');
  const W = g7.breedte, EAVE = 7.2;
  const ground = [[1.05, 1.1, 0.1, 3.1], [2.8, 1.1, 1.0, 3.1], [4.3, 1.1, 0.1, 3.1], [5.8, 1.3, 0.1, 3.1], [7.2, 1.1, 0.1, 3.1]];
  const upper = [1.45, 3.3, 5.1, 6.9].map((v) => [v, 1.2, 4.1, 6.5]);
  const { L, R, s } = muur(W, EAVE, ground, upper);
  deur(s(1.05), 1.1, 0.1, 3.1, WITDEUR); raam(s(2.8), 1.1, 1.0, 3.1, { transom: 2.45, rows: 1 });
  deur(s(4.3), 1.1, 0.1, 3.1, GROEN); deur(s(5.8), 1.3, 0.1, 3.1, WITDEUR); deur(s(7.2), 1.1, 0.1, 3.1, GROEN);
  for (const [v] of upper) k.pane(s(v), 4.1, 6.5, 1.2, { colour: KOZ, glass: GLAS, cols: 2, rows: 3, frame: 0.08, bar: 0.04, transom: 5.6 });
  for (const [v] of ground) k.mat('natuursteen').block(s(v) - 0.17, 3.2, 0, s(v) + 0.17, 3.5, WALL + 0.1, KOZ);   // sluitstenen beneden
  for (const [v] of upper) k.mat('natuursteen').block(s(v) - 0.15, 6.6, 0, s(v) + 0.15, 6.9, WALL + 0.08, KOZ);     // sluitstenen boven
  k.mat('natuursteen').ledge(L - 0.03, R + 0.03, 3.55, prof([[0.1, 0.12], [0.22, 0.2]]), KOZ, { ends: true });      // lagenband
  for (const [v] of upper) k.mat('natuursteen').block(s(v) - 0.72, 4.0, 0, s(v) + 0.72, 4.1, WALL + 0.1, KOZ);      // dorpels boven
  k.mat('pleister').ledge(L - 0.08, R + 0.08, EAVE, prof([[0.1, 0.14], [0.3, 0.22], [0.5, 0.28]]), KOZ, { ends: true }); // kroonlijst
  // brede witte dakkapel (gezien op de zonfoto's: wit front, twee hellingen ernaast)
  k.mat('pleister').block(s(2.5), EAVE + 0.25, 0, s(5.9), 9.3, WALL + 0.12, KOZ);
  k.pane(s(4.2), EAVE + 0.8, 8.8, 1.1, { z: WALL + 0.13, colour: KOZ, glass: GLAS, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(s(2.4), 9.3, 0, s(6.0), 9.5, WALL + 0.25, DAK);
  roofBack(L + 0.05, R - 0.05, EAVE + 0.2, 10.1, 8, DAK, { uit: 0.3 });
}

// ═══ Nr. 9 (6,65 m; BAG h 9,83; 1885): baksteen, begane grond met houten deur, twee hoge ramen met bovenlicht (lood) en houten deur, drie
//   hoge ramen boven, geen lagenband. Gezien: Mapillary 447696040052595 (2021-12-08, 19 m, 32°; assen uit zoom), 481906069933063, 259770879474205. ═══
{
  k.node('vv9-voor');
  const W = g9.breedte, EAVE = 7.0;
  const ground = [[0.6, 1.0, 0.1, 3.05], [2.05, 1.15, 0.5, 3.05], [3.9, 1.15, 0.5, 3.05], [5.75, 1.05, 0.1, 3.05]];
  const upper = [1.15, 3.15, 5.25].map((v) => [v, 1.25, 3.95, 6.5]);
  const { L, R, s } = muur(W, EAVE, ground, upper);
  deur(s(0.6), 1.0, 0.1, 3.05, HOUT); deur(s(5.75), 1.05, 0.1, 3.05, HOUT);
  for (const v of [2.05, 3.9]) k.pane(s(v), 0.5, 3.05, 1.15, { colour: KOZ, glass: 'a4a8a8', cols: 1, rows: 1, frame: 0.07, transom: 2.2 });
  for (const [v] of upper) k.pane(s(v), 3.95, 6.5, 1.25, { colour: KOZ, glass: GLAS, cols: 2, rows: 3, frame: 0.08, bar: 0.04, transom: 5.6 });
  for (const [v, w] of ground) k.mat('natuursteen').block(s(v) - w / 2 - 0.05, 3.1, 0, s(v) + w / 2 + 0.05, 3.2, WALL + 0.08, KOZ);
  for (const [v] of upper) k.mat('natuursteen').block(s(v) - 0.72, 3.88, 0, s(v) + 0.72, 3.97, WALL + 0.1, KOZ);
  k.mat('pleister').ledge(L - 0.06, R + 0.06, EAVE, prof([[0.1, 0.12], [0.26, 0.2], [0.42, 0.26]]), KOZ, { ends: true });
  roofBack(L + 0.05, R - 0.05, EAVE + 0.2, 9.8, 8, DAK, { uit: 0.3 });
}

// ═══ Nr. 11 (7,91 m; BAG h 9,35; 1890): baksteen met donkere tandlijst boven de begane grond en een lichte tandlijst onder de dakrand,
//   vier kleine ramen en een houten deur beneden (deur links geschat), vijf ramen boven. Gezien: Mapillary 447696040052595 (zoom). ═══
{
  k.node('vv11-voor');
  const W = g11.breedte, EAVE = 7.0;
  const px = [2.45, 4.0, 5.55, 7.1];
  const ground = [...px.map((v) => [v, 0.95, 1.0, 2.7]), [0.9, 1.0, 0.1, 3.0]];
  const upper = [0.9, ...px].map((v) => [v, 1.05, 4.2, 6.3]);
  const { L, R, s } = muur(W, EAVE, ground, upper);
  deur(s(0.9), 1.0, 0.1, 3.0, HOUT);
  for (const v of px) k.pane(s(v), 1.0, 2.7, 0.95, { colour: KOZ, glass: GLAS, cols: 1, rows: 1, frame: 0.07, transom: 2.1 });
  for (const [v] of upper) k.pane(s(v), 4.2, 6.3, 1.05, { colour: KOZ, glass: GLAS, cols: 1, rows: 2, frame: 0.07, bar: 0.04, transom: 5.5 });
  for (const [v] of upper) k.mat('natuursteen').block(s(v) - 0.62, 4.12, 0, s(v) + 0.62, 4.2, WALL + 0.08, KOZ);
  // donkere band en tandlijst boven de benedenramen; lichte tandlijst onder de goot (geschat: kleur donker/licht uit de zonfoto)
  k.mat('baksteen').block(L, 3.15, 0, L + W, 3.3, WALL + 0.03, '2e2a2a');
  for (let v = 0.2; v < W - 0.3; v += 0.55) k.block(s(v), 3.3, 0, s(v) + 0.22, 3.55, WALL + 0.06, '2e2a2a');
  for (let v = 0.2; v < W - 0.3; v += 0.55) k.block(s(v), 6.65, 0, s(v) + 0.22, 6.95, WALL + 0.06, 'b79b6c');
  k.mat('pleister').ledge(L - 0.06, R + 0.06, EAVE, prof([[0.1, 0.12], [0.26, 0.2], [0.42, 0.26]]), KOZ, { ends: true });
  roofBack(L + 0.05, R - 0.05, EAVE + 0.2, 9.3, 8, DAK, { uit: 0.3 });
}

// ═══ Nr. 13 (6,38 m; BAG h 9,25; 1915): baksteen met drie bogen-assen met crème omlijsting (twee boogramen en een boogdeur beneden,
//   drie boogramen boven). Gezien: Mapillary 447696040052595 (2021-12-08, schuin 32°, 19 m): assen en bogen geschat. ═══
{
  k.node('vv13-voor');
  const W = g13.breedte, EAVE = 7.2;
  const xs = [1.15, 3.2, 5.25];
  const ground = [[1.15, 1.0, 0.6, 3.0], [3.2, 1.0, 0.6, 3.0], [5.25, 1.0, 0.1, 3.0]];
  const upper = xs.map((v) => [v, 1.1, 4.0, 6.6]);
  const { L, R, s } = muur(W, EAVE, ground, upper, { arch: 0.45 });
  for (const v of [1.15, 3.2]) k.pane(s(v), 0.6, 3.0, 1.0, { colour: KOZ, glass: GLAS, cols: 1, rows: 3, frame: 0.07, arched: 0.45 });
  k.pane(s(5.25), 0.1, 3.0, 1.0, { colour: KOZ, glass: GLAS, cols: 1, rows: 1, frame: 0.07, arched: 0.45, panel: 2.0, panelColour: HOUT });
  for (const v of xs) k.pane(s(v), 4.0, 6.6, 1.1, { colour: KOZ, glass: GLAS, cols: 2, rows: 3, frame: 0.07, bar: 0.04, arched: 0.45 });
  for (const [v, w, y0, y1] of [...ground, ...upper]) k.mat('natuursteen').block(s(v) - w / 2 - 0.12, y1 + 0.05, 0, s(v) + w / 2 + 0.12, y1 + 0.25, WALL + 0.07, CREME); // crème boogstrook
  k.mat('natuursteen').ledge(L - 0.03, R + 0.03, 3.4, prof([[0.08, 0.1], [0.18, 0.16]]), CREME, { ends: true });
  k.mat('pleister').ledge(L - 0.06, R + 0.06, EAVE, prof([[0.1, 0.12], [0.26, 0.2], [0.42, 0.26]]), CREME, { ends: true });
  roofBack(L + 0.05, R - 0.05, EAVE + 0.2, 9.2, 8, DAK, { uit: 0.3 });
}

const delen = [
  { knoop: 'vv13-voor', bag: B13, gevel: g13 },
  { knoop: 'vv11-voor', bag: B11, gevel: g11 },
  { knoop: 'vv9-voor', bag: B9, gevel: g9 },
  { knoop: 'vv7-voor', bag: B7, gevel: g7 },
];
save('verlengde-visserstraat-1', k, delen, { bron: 'docs/panden/verlengde-visserstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
