// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Kleine Gelkingestraat, plak 1: westwand (Carolieweg 11 / KG 3-7: witte gevel met segmentboogvensters) en oostwand
// (Carolieweg 13 Stardust-hoek met bruin-gele bandenbaksteen, KG 4-10 gebroken-roze pleister boven een bruine begane
// grond, KG 2 crème met zadeldak, Burchtstraat 2 rode baksteen). Bakken: node scripts/bake/kleine-gelkingestraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten; v = afstand vanaf de
// linkerhoek gezien vanaf de straat. Maten: breedtes uit de BAG, hoogtes en assen uit (schuine) Mapillary-beelden 2020
// (± 0,3 m, geschat). Zie docs/panden/kleine-gelkingestraat-1.md.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = −diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Zadeldak met de nok evenwijdig aan de gevel (nok op −diep/2). */
const gableRoof = (x0, x1, y0, y1, diep, col) => {
  const mid = -diep / 2;
  k.mat('dak').add([[x0, y0, WALL + 0.35], [x1, y0, WALL + 0.35], [x1, y1, mid], [x0, y1, mid], [x0, y0, -diep - 0.2], [x1, y0, -diep - 0.2]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
};
/** Venster zonder boog: gat in de plaat + kozijn (lean: goedkoop). */
const win = (v, y0, y1, w) => rect(v - w / 2, y0, v + w / 2, y1);
const pane = (x, y0, y1, w, o = {}) => k.pane(x, y0, y1, w, { z: WALL - 0.08, lean: true, frame: 0.06, ...o });

// ── 1. Carolieweg 11 / Kleine Gelkingestraat 3-7 (BAG 0014100010903928, 1,4e verdieping 14,2 m): oostgevel langs de straat,
//    17,1 m, witte (kalkstenen blokken geschilderd) gevel met vijf assen segmentboogvensters in zwarte kozijnen, zwarte plint. ──
const g903 = gevel('0014100010903928', [190.2, 378], [181.6, 363.2]);
{
  k.node('kg903-oost');
  const W = g903.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'bbbeb0', plinth: '1d1d1f', frame: '1a1a1c', glass: '2a3034', cornice: 'c9ccbe' };
  const AX = [2.2, 5.45, 8.7, 11.95, 15.2], WW = 1.9;
  const ROWS = [[1.2, 4.7, 0.35], [6.1, 9.5, 0.35], [11.4, 13.7, 0.3]];
  const arched = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1 - rise, w, { rise, n: 6 }).reverse()];
  const holes = AX.flatMap((v) => ROWS.map(([a, b, r]) => arched(s(v), a, b, WW, r)));
  k.mat('natuursteen').slab(rect(L, 1.0, R, 14.0), 0, WALL, C.wall, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 1.0, WALL + 0.03, C.plinth);
  for (const v of AX) for (const [a, b, r] of ROWS) {
    pane(s(v), a, b, WW, { colour: C.frame, glass: C.glass, cols: 2, rows: b - a > 3 ? 3 : 2, arched: r, top: { cols: 2, rows: 1 } });
    k.mat('natuursteen').block(s(v) - WW / 2 - 0.08, a - 0.1, WALL - 0.02, s(v) + WW / 2 + 0.08, a, WALL + 0.05, 'd2d4c8'); // dorpel
  }
  k.mat('natuursteen').ledge(L - 0.06, R + 0.06, 13.85, prof([[0.1, 0.12], [0.22, 0.25], [0.34, 0.4]]), C.cornice, { ends: true });
  roofBack(L, R, 14.25, 15.4, 5, '4a4a4e', { uit: 0.12 });
}
// noordgevel (7,6 m) aan de Carolieweg: drie assen, grote etalageruit beneden.
const g903n = gevel('0014100010903928', [181.6, 363.2], [175.3, 367.4]);
{
  k.node('kg903-noord');
  const W = g903n.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'bbbeb0', plinth: '1d1d1f', frame: '1a1a1c', glass: '2a3034', cornice: 'c9ccbe' };
  const AX = [1.4, 3.8, 6.2], WW = 1.7;
  const ROWS = [[1.2, 4.6, 0.3], [6.1, 9.5, 0.3], [11.4, 13.7, 0.28]];
  const arched = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1 - rise, w, { rise, n: 6 }).reverse()];
  const holes = AX.flatMap((v) => ROWS.map(([a, b, r]) => arched(s(v), a, b, WW, r)));
  k.mat('natuursteen').slab(rect(L, 1.0, R, 14.0), 0, WALL, C.wall, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 1.0, WALL + 0.03, C.plinth);
  for (const v of AX) for (const [a, b, r] of ROWS) pane(s(v), a, b, WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, arched: r, top: { cols: 2, rows: 1 } });
  k.mat('natuursteen').ledge(L - 0.06, R + 0.06, 13.85, prof([[0.1, 0.12], [0.22, 0.25], [0.34, 0.4]]), C.cornice, { ends: true });
  roofBack(L, R, 14.25, 15.4, 5, '4a4a4e', { uit: 0.12 });
}

// ── 2. Carolieweg 13 (BAG 0014100010956003, 14,6 m): westgevel langs de straat (12,6 m): donkerbruine baksteen met gele
//    banden, winkelpui's beneden, drie rijen kleine vensters; noordgevel: Stardust, glazen erker boven een zwarte fries. ──
const g956 = gevel('0014100010956003', [193.7, 368.5], [187.1, 357.8]);
{
  k.node('kg956-west');
  const W = g956.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '766a65', band: 'a68b72', frame: '3a342f', glass: '2a2f33', shop: '2c2724' };
  const WX = [1.7, 4.6, 7.5, 10.4], WWD = 1.05;
  const ROWS = [[4.8, 6.5], [8.4, 10.1], [12.0, 13.7]];
  const shops = [[0.5, 3.5], [4.4, 8.0], [8.9, 12.1]];
  const holes = [
    ...WX.flatMap((v) => ROWS.map(([a, b]) => win(s(v), a, b, WWD))),
    ...shops.map(([a, b]) => rect(s(a), 0.5, s(b), 3.3)),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, 14.5), 0, WALL, C.brick, { holes });
  k.mat('natuursteen');
  for (const y of [0.95, 3.55, 7.15, 10.75, 14.3]) k.block(L - 0.02, y, 0, R + 0.02, y + (y > 14 ? 0.3 : 0.3), WALL + 0.05, C.band);
  for (const v of WX) for (const [a, b] of ROWS) pane(s(v), a, b, WWD, { colour: C.frame, glass: C.glass, cols: 1, rows: 2 });
  for (const [a, b] of shops) pane((s(a) + s(b)) / 2, 0.5, 3.3, b - a, { colour: C.shop, glass: C.glass, cols: Math.max(2, Math.round((b - a) / 1.3)), transom: 2.5, top: { cols: Math.max(2, Math.round((b - a) / 1.3)) }, z: WALL - 0.1 });
  roofBack(L, R, 14.6, 15.4, 5, '4a4a4e', { uit: 0.08 });
}
const g956n = gevel('0014100010956003', [191.4, 354.8], [187.1, 357.8]);
{
  k.node('kg956-noord');
  const W = g956n.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'dcd7cd', bay: '77706b', glass: '2d363a', fascia: '161618', white: 'ece9e0' };
  k.mat('pleister').slab(rect(L, 0.2, R, 14.5), 0, WALL, C.wall);
  // begane grond: zwarte fries, etalage, witte ronde pilaar rechts
  k.mat('schrijnwerk').block(L, 3.0, 0, R, 3.9, WALL + 0.1, C.fascia);
  pane(s(1.9), 0.3, 2.9, 3.4, { colour: '2a2623', glass: C.glass, cols: 3, rows: 2, z: WALL - 0.1 });
  k.mat('pleister').turned(R - 0.3, 0, WALL + 0.2, [[0, 0.22], [0.15, 0.2], [3.0, 0.2], [3.15, 0.24], [3.3, 0.24]], C.white, { n: 10 });
  k.mat('neon');
  letters(k, 'STAR  DUST', s(2.2), 3.25, WALL + 0.13, 2.6, 0.38, { font: 'archivoBlack', colour: 'efeee8', depth: 0.02 });
  // erker: vier verdiepingen glas, 0,6 m uitkragend
  k.mat('schrijnwerk').block(s(0.6), 3.9, WALL, s(4.5), 14.4, WALL + 0.6, C.bay);
  for (const [a, b] of [[4.3, 7.6], [7.8, 11.1], [11.3, 14.2]]) pane(s(2.55), a, b, 3.3, { colour: '5e5852', glass: C.glass, cols: 3, rows: 2, z: WALL + 0.58, frame: 0.07 });
  k.mat('schrijnwerk').block(s(0.5), 3.9, WALL + 0.3, s(4.6), 4.1, WALL + 0.68, '5e5852');
  k.block(s(0.5), 14.3, WALL + 0.3, s(4.6), 14.5, WALL + 0.68, '5e5852');
  roofBack(L, R, 14.6, 15.4, 5, '4a4a4e', { uit: 0.5 });
}
// oostgevel (blinde zijmuur, 13 m): crème pleister, alleen als vlak
const g956o = gevel('0014100010956003', [199.7, 364.9], [192.9, 353.8]);
{
  k.node('kg956-oost');
  const W = g956o.breedte, L = -W / 2, R = W / 2;
  k.mat('pleister').slab(rect(L, 3.2, R, 14.5), 0, WALL, 'dcd7cd');
}

// ── 3. Kleine Gelkingestraat 4-10 (BAG 0014100010951596, 15 m): begane grond bruine baksteen met gele banden en vier
//    winkelpuien, erboven drie verdiepingen gebroken-roze (lila-grijs) pleister met hoge smalle vensters in bruine kozijnen. ──
const g951 = gevel('0014100010951596', [202.2, 382.6], [193.7, 368.5]);
{
  k.node('kg951-west');
  const W = g951.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { pink: 'aaa8b0', brick: '766a65', band: 'a68b72', frame: '5a3a2c', glass: '2a3034', shop: '2c2724' };
  const WX = Array.from({ length: 8 }, (_, i) => 1.1 + i * 2.0), WWD = 1.05;
  const ROWS = [[4.7, 6.7], [8.1, 10.1], [11.5, 13.5]];
  const shops = [0, 1, 2, 3].map((i) => [0.35 + i * 4.05, 0.35 + i * 4.05 + 3.2]);
  const holes = [...WX.flatMap((v) => ROWS.map(([a, b]) => win(s(v), a, b, WWD)))];
  k.mat('pleister').slab(rect(L, 3.6, R, 14.4), 0, WALL, C.pink, { holes });
  k.mat('baksteen').slab(rect(L, 0, R, 3.7), 0, WALL + 0.02, C.brick, { holes: shops.map(([a, b]) => rect(s(a), 0.45, s(b), 3.2)) });
  k.mat('natuursteen');
  for (const y of [0.9, 3.3]) k.block(L - 0.02, y, 0, R + 0.02, y + 0.25, WALL + 0.07, C.band);
  k.mat('schrijnwerk').block(L - 0.04, 3.7, 0, R + 0.04, 3.85, WALL + 0.1, '3b3330');
  for (const v of WX) for (const [a, b] of ROWS) pane(s(v), a, b, WWD, { colour: C.frame, glass: C.glass, cols: 1, rows: 2 });
  for (const [a, b] of shops) pane(s((a + b) / 2), 0.45, 3.2, b - a, { colour: C.shop, glass: C.glass, cols: 3, transom: 2.5, top: { cols: 3 }, z: WALL - 0.1 });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, 14.25, prof([[0.08, 0.1], [0.16, 0.2]]), 'b8b6bc', { ends: true });
  roofBack(L, R, 14.5, 15.2, 5, '4a4a4e', { uit: 0.1 });
}

// ── 4. Kleine Gelkingestraat 2 (BAG 0014100010951597, 10,1 m): lage crème gevel met zadeldak, drie verdiepingen kleine
//    vensters; en Burchtstraat 2 (BAG 0014100010960309, 10,1 m): rode baksteen. Alleen schuin en van ver gezien: geschat. ──
const g951b = gevel('0014100010951597', [202.2, 382.6], [206.3, 389.8]);
{
  k.node('kg2-west');
  const W = g951b.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const WX = [1.0, 3.0, 5.2, 7.2], ROWS = [[4.0, 5.5], [6.8, 8.3]];
  k.mat('pleister').slab(rect(L, 0, R, 9.2), 0, WALL, 'd2cabc', { holes: [...WX.flatMap((v) => ROWS.map(([a, b]) => win(s(v), a, b, 0.95))), rect(s(0.5), 0.5, s(3.6), 3.0), rect(s(4.4), 0.5, s(7.5), 3.0)] });
  for (const v of WX) for (const [a, b] of ROWS) pane(s(v), a, b, 0.95, { colour: 'efece2', glass: '2a3034', cols: 1, rows: 2 });
  for (const [a, b] of [[0.5, 3.6], [4.4, 7.5]]) pane(s((a + b) / 2), 0.5, 3.0, b - a, { colour: '2c2724', glass: '2a3034', cols: 2, z: WALL - 0.1 });
  gableRoof(L, R, 9.2, 10.4, 7, '7a4a3c');
}
const g960 = gevel('0014100010960309', [206.3, 389.8], [209.9, 396.6]);
{
  k.node('burcht2-west');
  const W = g960.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const WX = [1.0, 3.0, 5.2], ROWS = [[0.9, 2.4], [4.1, 5.8], [7.0, 8.7]];
  k.mat('baksteen').slab(rect(L, 0, R, 9.9), 0, WALL, '8a4a3c', { holes: WX.flatMap((v) => ROWS.map(([a, b]) => win(s(v), a, b, 1.1))) });
  for (const v of WX) for (const [a, b] of ROWS) pane(s(v), a, b, 1.1, { colour: 'ece9df', glass: '2a3034', cols: 1, rows: 2 });
  roofBack(L, R, 9.9, 10.4, 4, '4a4a4e', { uit: 0.08 });
}

save('kleine-gelkingestraat-1', k, [
  { knoop: 'kg903-oost', bag: '0014100010903928', gevel: g903 },
  { knoop: 'kg903-noord', bag: '0014100010903928', gevel: g903n },
  { knoop: 'kg956-west', bag: '0014100010956003', gevel: g956 },
  { knoop: 'kg956-noord', bag: '0014100010956003', gevel: g956n },
  { knoop: 'kg956-oost', bag: '0014100010956003', gevel: g956o },
  { knoop: 'kg951-west', bag: '0014100010951596', gevel: g951 },
  { knoop: 'kg2-west', bag: '0014100010951597', gevel: g951b },
  { knoop: 'burcht2-west', bag: '0014100010960309', gevel: g960 },
], { bron: 'docs/panden/kleine-gelkingestraat-1.md', append: true });
for (const [n, g] of Object.entries({ g903, g903n, g956, g956n, g956o, g951, g951b, g960 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
