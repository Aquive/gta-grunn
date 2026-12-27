// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hofstraat, plak 4 (even zijde, noordkant): Hofstraat 20 (BAG 0014100010906490, frontaal op Commons 27416828), 22
// (0014100010910745, schuin op Mapillary 1056637971529532) en 24 (0014100010955895, schuin op Mapillary 301085604954642).
// Niet gebakken (geen gevelfoto): oneven zijde 15 (0014100010906519), 17 (0014100010906518), 19 (0014100010920502).
// Zie docs/panden/hofstraat-4.md. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

const B20 = '0014100010906490', B22 = '0014100010910745', B24 = '0014100010955895';
const g20 = gevel(B20, [29.7, -222.4], [36.0, -221.5]);  // Hofstraat 20 (6,3 m)
const g22 = gevel(B22, [36.0, -221.5], [42.2, -220.8]);  // Hofstraat 22 (6,2 m)
const g24 = gevel(B24, [42.2, -220.8], [50.2, -219.8]);  // Hofstraat 24 (8,0 m); oostzijde (W.A. Scholtenstraat) niet gebakken

const GLAS = '2b3338', DAK = '3a3d45';
const CREME = 'd8d2bf'; // geschat: crème lijsten zijn op alle foto's overbelicht of in schaduw (zie doc)

// ═══ Hofstraat 20: donkerpaarse baksteen (gemeten 413c3a), crème bandlijst, kroonlijst met zwarte strook, dakkapel.
//   Gezien: Commons 27416828 (frontaal, schuin van links; perspectiefcorrectie in doc). Assen via log-afbeelding. ═══
{
  k.node('hf20-voor');
  const W = g20.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 6.31), EAVE = 7.45, BAKS = '413c3a', KOZ = '1d2422';
  const gf = [[0.78, 2.10, 'w'], [2.78, 3.83, 'w'], [4.42, 5.08, 'd'], [5.45, 5.89, 'w']];
  const f1 = [[0.95, 2.24], [3.05, 4.10], [4.79, 5.66]];
  const holes = [];
  for (const [a, b, t] of gf) holes.push(rect(s(a), t === 'd' ? 0.35 : 0.95, s(b), t === 'd' ? 3.2 : 3.0));
  for (const [a, b] of f1) holes.push(rect(s(a), 4.0, s(b), 6.25));
  k.mat('baksteen').slab(rect(L, 0.35, R, EAVE), 0, WALL, BAKS, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.35, WALL + 0.04, '4a4745'); // plint
  for (const [a, b, t] of gf) {
    if (t === 'd') {
      k.pane(s((a + b) / 2), 0.35, 3.2, b - a, { colour: '1a1b1c', glass: '1a1b1c', cols: 1, rows: 1, frame: 0.07, transom: 2.55, panel: 2.55, panelColour: '1a1b1c' });
    } else {
      k.pane(s((a + b) / 2), 0.95, 3.0, b - a, { colour: KOZ, glass: GLAS, cols: 1, rows: 2, frame: 0.07, bar: 0.04 });
      k.mat('natuursteen').block(s(a) - 0.08, 0.85, 0, s(b) + 0.08, 0.97, WALL + 0.1, CREME); // dorpel
    }
    const m = s((a + b) / 2);
    k.mat('natuursteen').block(m - 0.14, 3.2, WALL, m + 0.14, 3.65, WALL + 0.04, CREME); // sluitsteen
  }
  for (const [a, b] of f1) {
    k.pane(s((a + b) / 2), 4.0, 6.25, b - a, { colour: KOZ, glass: GLAS, cols: 1, rows: 2, frame: 0.07, bar: 0.04 });
    k.mat('natuursteen').block(s(a) - 0.08, 3.9, 0, s(b) + 0.08, 4.02, WALL + 0.1, CREME);
    const m = s((a + b) / 2);
    k.mat('natuursteen').block(m - 0.14, 6.25, WALL, m + 0.14, 6.7, WALL + 0.04, CREME);
  }
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, 3.75, prof([[0.1, 0.12], [0.3, 0.18]]), CREME, { ends: true }); // bandlijst
  k.mat('natuursteen').ledge(L - 0.08, R + 0.08, EAVE, prof([[0.12, 0.14], [0.36, 0.2], [0.5, 0.22]]), CREME, { ends: true }); // kroonlijst
  k.block(L - 0.05, EAVE - 0.22, WALL, R + 0.05, EAVE - 0.06, WALL + 0.12, '1a1b1c'); // zwarte strook onder de kroonlijst
  roofBack(L, R, EAVE + 0.2, 9.9, 5.5, DAK, { uit: 0.5 });
  // dakkapel (boven de middelste traveeën)
  const dx = s(3.6);
  k.mat('pleister').block(dx - 0.75, EAVE + 0.25, 0.55, dx + 0.75, 9.45, 1.2, CREME);
  k.pane(dx, EAVE + 0.55, 9.1, 1.2, { z: 1.2, colour: KOZ, glass: GLAS, cols: 2, rows: 2, frame: 0.06, bar: 0.035 });
  k.mat('natuursteen').block(dx - 0.9, 9.45, 0.5, dx + 0.9, 9.62, 1.35, CREME);
}

// ═══ Hofstraat 22: oranjerode baksteen met crème speklagen (geschat: overbelicht), drie traveeën met grote ramen,
//   donkere onderpui met crème plaquettes, hoge kroonlijst. Gezien: Mapillary 1056637971529532 en 301085604954642 (schuin ~40°). ═══
{
  k.node('hf22-voor');
  const W = g22.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 6.2), EAVE = 7.45, BAKS = 'a8523c', GRIJS = '5b5a58', KOZ = '33403a';
  const f1 = [[0.5, 1.6], [2.35, 3.8], [4.55, 5.75]];
  const gf = [[0.55, 1.55, 'w'], [2.5, 3.5, 'd'], [4.6, 5.6, 'w']];
  const holes = [];
  for (const [a, b, t] of gf) holes.push(rect(s(a), t === 'd' ? 0.1 : 0.95, s(b), t === 'd' ? 3.1 : 2.8));
  for (const [a, b] of f1) holes.push(rect(s(a), 3.9, s(b), 6.2));
  k.mat('baksteen').slab(rect(L, 3.4, R, EAVE), 0, WALL, BAKS, { holes: holes.slice(3) });
  k.mat('natuursteen').slab(rect(L, 0, R, 3.4), 0, WALL, GRIJS, { holes: holes.slice(0, 3) }); // donkere onderpui
  for (const [a, b, t] of gf) {
    if (t === 'd') k.pane(s((a + b) / 2), 0.1, 3.1, b - a, { colour: 'f2eee2', glass: GLAS, cols: 1, rows: 1, frame: 0.07, transom: 2.4, panel: 2.4, panelColour: '6b4a30' });
    else k.pane(s((a + b) / 2), 0.95, 2.8, b - a, { colour: 'f2eee2', glass: GLAS, cols: 1, rows: 2, frame: 0.07, bar: 0.04 });
  }
  for (const [a, b] of f1) {
    k.pane(s((a + b) / 2), 3.9, 6.2, b - a, { colour: 'e9e5da', glass: GLAS, cols: 1, rows: 2, frame: 0.08, bar: 0.04 });
    k.mat('natuursteen').block(s(a) - 0.1, 3.8, 0, s(b) + 0.1, 3.92, WALL + 0.12, CREME);
  }
  for (const y of [4.55, 5.0, 5.45, 5.9, 6.4, 6.85]) k.mat('natuursteen').ledge(L, R, y, prof([[0.02, 0.06]]), CREME, { ends: false }); // speklagen
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, 3.55, prof([[0.1, 0.14], [0.3, 0.2]]), CREME, { ends: true }); // bandlijst
  k.mat('natuursteen').ledge(L - 0.08, R + 0.08, EAVE, prof([[0.12, 0.14], [0.36, 0.2], [0.5, 0.22]]), CREME, { ends: true });
  roofBack(L, R, EAVE + 0.2, 9.6, 5.5, DAK, { uit: 0.5 });
}

// ═══ Hofstraat 24: wit gepleisterd, onderpui met twee blauwe deuren (gemeten 384457), vier traveeën met hoge ramen,
//   zolderverdieping onder een kroonlijst; wit geschat (overbelicht). Gezien: Mapillary 301085604954642 (schuin ~25°). ═══
{
  k.node('hf24-voor');
  const W = g24.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 8.0), EAVE = 8.3, WIT = 'e6e2d8', BLAUW = '384457', KOZ = 'f2eee2';
  const gf = [[0.6, 1.4, 'w'], [2.5, 3.5, 'w'], [4.3, 5.4, 'd'], [6.3, 7.4, 'd']];
  const f1 = [[0.5, 1.6], [2.2, 3.3], [3.9, 5.0], [5.8, 7.0]];
  const f2 = [[2.2, 3.3], [3.9, 5.0], [5.8, 7.0]];
  const holes = [];
  for (const [a, b, t] of gf) holes.push(rect(s(a), t === 'd' ? 0.4 : 1.0, s(b), t === 'd' ? 3.0 : 2.7));
  for (const [a, b] of f1) holes.push(rect(s(a), 3.7, s(b), 6.0));
  for (const [a, b] of f2) holes.push(rect(s(a), 6.5, s(b), 7.9));
  k.mat('pleister').slab(rect(L, 0.4, R, EAVE), 0, WALL, WIT, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.4, WALL + 0.04, '2f2f31'); // zwarte plint
  for (const [a, b, t] of gf) {
    if (t === 'd') k.pane(s((a + b) / 2), 0.4, 3.0, b - a, { colour: KOZ, glass: GLAS, cols: 1, rows: 1, frame: 0.07, transom: 2.3, panel: 2.3, panelColour: BLAUW });
    else k.pane(s((a + b) / 2), 1.0, 2.7, b - a, { colour: KOZ, glass: GLAS, cols: 1, rows: 2, frame: 0.07, bar: 0.04 });
  }
  for (const [a, b] of f1) k.pane(s((a + b) / 2), 3.7, 6.0, b - a, { colour: KOZ, glass: GLAS, cols: 1, rows: 2, frame: 0.07, bar: 0.04 });
  for (const [a, b] of f2) k.pane(s((a + b) / 2), 6.5, 7.9, b - a, { colour: KOZ, glass: GLAS, cols: 2, rows: 1, frame: 0.07 });
  k.mat('pleister').ledge(L - 0.05, R + 0.05, 3.3, prof([[0.08, 0.12], [0.2, 0.16]]), WIT, { ends: true }); // bandlijst
  k.mat('pleister').ledge(L - 0.08, R + 0.08, EAVE, prof([[0.12, 0.14], [0.36, 0.2], [0.5, 0.22]]), WIT, { ends: true });
  roofBack(L, R, EAVE + 0.2, 10.2, 5.5, DAK, { uit: 0.5 });
}

save('hofstraat-4', k, [
  { knoop: 'hf20-voor', bag: B20, gevel: g20 },
  { knoop: 'hf22-voor', bag: B22, gevel: g22 },
  { knoop: 'hf24-voor', bag: B24, gevel: g24 },
], { bron: 'docs/panden/hofstraat-4.md', append: true });
