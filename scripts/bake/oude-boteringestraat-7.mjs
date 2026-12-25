// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Boteringestraat, plak 7 (noordelijk eind, richting Boteringeplaats/Pausgang).
// Oostwand (oneven, kijkt naar WZW) van zuid naar noord: 65 (donkerbruine baksteen met okergele kozijnen), 67, 69 (crème pleister, Pausgang 10).
// Westwand (even, kijkt naar ONO) van zuid naar noord: 62 (crème pleister), 64 (donkerrode baksteen met boogdeur en witte erker,
// Boteringeplaats 3a, SPAAK-vlag), 68 (rode baksteen met erker). De Mapillary-beelden kijken naar het ZUIDEN (links = oostwand).
// Bakken: node scripts/bake/oude-boteringestraat-7.mjs. Zie docs/panden/oude-boteringestraat-7.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: ALLE zes gevels zijn grazend gezien (Mapillary 2020-2021 langs de straat, geen Commons-foto): breedtes en hoogtes uit de BAG,
// verdiepingshoogtes uit de foto's (± 0,4 m), traveeën geschat. Kleuren = de kleur overdag op de foto (geen compensatie).
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkUithang } from './merk.mjs';
import { WALL, rect, fixBlocks, roofBack, hipRoof, raamGat, raamDelen } from './gevelFoto.mjs';

const k = fixBlocks(createKit());
await loadMerkFonts();
const prof = (layers) => steppedProfile(layers, WALL);
const meters = (g) => ({ W: g.breedte, L: -g.breedte / 2, R: g.breedte / 2, X: (v) => v, Y: (v) => v });
const muur = (mat, col, L, R, top, holes) => k.mat(mat).slab(rect(L, 0, R, top), 0, WALL, col, { holes });
const band = (mat, x0, x1, y0, y1, col, uit = 0.04) => k.mat(mat).block(x0, y0, WALL, x1, y1, WALL + uit, col, { skip: ['back'] });
/** Rij vensters met gelijke traveeën: n stuks tussen yBot en yTop. */
const rij = (M, n, yBot, yTop, w, o, margin = 0) => {
  const a = M.L + margin, b = M.R - margin, out = [];
  for (let i = 0; i < n; i++) { const c = a + ((i + 0.5) * (b - a)) / n; out.push({ x0: c - w / 2, x1: c + w / 2, yBot, yTop, ...o }); }
  return out;
};
/** Vlakke bovenrand: kroonlijst + schilddak achter de gevel. */
const kroon = (M, top, col, dak, nok) => {
  k.mat('pleister').block(M.L - 0.03, top, WALL, M.R + 0.03, top + 0.4, WALL + 0.05, col, { skip: ['back'] });
  k.mat('pleister').ledge(M.L - 0.08, M.R + 0.08, top + 0.4, prof([[0.12, 0.1], [0.26, 0.14], [0.4, 0.18]]), col, { ends: true });
  roofBack(k, M.L + 0.1, M.R - 0.1, top + 0.8, nok, 5, dak, { uit: 0.3 });
};

// ── Oude Boteringestraat 64 (BAG 0014100010944411; Boteringeplaats 3a; 1940, 9,8 m; naast de SPAAK-koffiezaak): donkerrode baksteen, links een
//    gemetselde boogdoorgang met houten deur, rechts een groot raam met witte kozijnen, op de eerste verdieping een uitgebouwde witte
//    erker (links) en een tweeledig raam, daarboven twee ramen en een lijstgevel. Aan de gevel hangt de grijsgroene vlag van SPAAK
//    koffie & koers. Gezien: Mapillary 1142266606277459 (2021-06-22) en 307871710797565 (2020-03-20), grazend; verdeling **geschat**. ──
const g64 = gevel('0014100010944411', [-217.6, -140.2], [-221.0, -147.2]);
{
  k.node('ob64-voor');
  const M = meters(g64), L = M.L, R = M.R;
  const C = { brick: '6e3d33', white: 'f1eee8', glass: '4c5a66', frame: 'f1eee8', dark: '2a1a16' };
  const W = [];
  W.push({ x0: L + 0.45, x1: L + 1.75, yBot: 0.15, yTop: 3.3, boog: 0.75, cols: 1, rows: 1, panel: 2.4, panelKleur: '3a2a22', kozijn: '3a2a22', glas: '1e1c1b', frame: 0.06 });
  W.push({ x0: L + 2.2, x1: R - 0.4, yBot: 0.7, yTop: 3.0, cols: 3, rows: 1, transom: 2.3, tcols: 3, trows: 1, kozijn: C.frame, glas: '3c4a55', frame: 0.07, sill: 'bdb8ae' });
  W.push({ x0: L + 3.0, x1: R - 0.5, yBot: 4.2, yTop: 6.6, cols: 2, rows: 2, transom: 5.5, tcols: 2, trows: 1, kozijn: C.frame, glas: C.glass, frame: 0.06, sill: 'bdb8ae' });
  W.push({ x0: L + 0.55, x1: L + 1.55, yBot: 7.4, yTop: 8.6, cols: 2, rows: 2, kozijn: C.frame, glas: C.glass, frame: 0.06, sill: 'bdb8ae' });
  W.push({ x0: L + 3.0, x1: R - 0.5, yBot: 7.4, yTop: 8.6, cols: 2, rows: 2, kozijn: C.frame, glas: C.glass, frame: 0.06, sill: 'bdb8ae' });
  const top = 8.9;
  muur('baksteen', C.brick, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.4, '4a403c', 0.05);
  // erker op de eerste verdieping (links): houten bak met witte kozijnen op een stenen console
  { const x0 = L + 0.35, x1 = L + 2.55, y0 = 3.7, y1 = 7.0, z = WALL + 0.55;
    k.mat('schrijnwerk').block(x0, y0, WALL, x1, y1, z, C.white, { skip: ['back'] });
    for (let i = 0; i < 3; i++) { const xa = x0 + 0.18 + i * ((x1 - x0 - 0.36) / 3), xb = xa + (x1 - x0 - 0.36) / 3 - 0.12; k.mat('schrijnwerk').block(xa, y0 + 0.5, z, xb, y1 - 0.4, z + 0.03, '53606a'); }
    k.mat('natuursteen').block(x0 + 0.1, y0 - 0.3, WALL, x1 - 0.1, y0, WALL + 0.35, '4a403c', { skip: ['back'] }); }
  band('natuursteen', L, R, 6.95, 7.1, '7a6a62', 0.05);
  kroon({ L, R }, top, C.white, '4f4a4a', 11.4);
  // SPAAK-vlag (grijsgroen) boven de boogdoorgang
  merkUithang(k, 'SPAAK', { x: L + 1.1, y: 5.2, z: WALL + 0.02, w: 0.7, h: 1.0, uit: 0.5, tekst: 'SPAAK', fg: 'f4f4ee', bg: '86a09a', font: 'archivoBlack', frac: 0.35 });
}

// ── Oude Boteringestraat 67 (BAG 0014100010920484; 1450, 9,8 m): lager pand tussen 65 en 69; bruine baksteen met witte kozijnen en
//    een winkelpui; alleen aan de rand van de Mapillary-beelden gezien: indeling, kleur en hoogtes **geschat**. ──
const g67 = gevel('0014100010920484', [-205.8, -144.7], [-208.5, -150.0]);
{
  k.node('ob67-voor');
  const M = meters(g67), L = M.L, R = M.R;
  const C = { brick: '8a5a48', white: 'f0ede6', glass: '53606a' };
  const W = [];
  W.push({ x0: L + 0.4, x1: R - 1.6, yBot: 0.6, yTop: 3.0, cols: 3, rows: 1, transom: 2.4, tcols: 3, trows: 1, kozijn: C.white, glas: '3c4a55', frame: 0.06 });
  W.push({ x0: R - 1.3, x1: R - 0.4, yBot: 0.15, yTop: 3.0, cols: 1, rows: 1, panel: 2.1, panelKleur: '2a2d30', transom: 2.2, tcols: 1, trows: 1, kozijn: '2a2d30', glas: '20262b', frame: 0.06 });
  W.push(...rij(M, 2, 4.0, 6.3, 1.2, { cols: 2, rows: 3, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'bdb8ae', omlijst: { col: C.white, b: 0.07 } }, 0.3));
  W.push(...rij(M, 2, 7.0, 8.7, 1.1, { cols: 2, rows: 2, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'bdb8ae', omlijst: { col: C.white, b: 0.07 } }, 0.3));
  const top = 9.2;
  muur('baksteen', C.brick, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.45, '6b625b', 0.05);
  band('pleister', L, R, 3.1, 3.4, C.white, 0.07);
  kroon(M, top, C.white, '55535a', 11.4);
}

// ── Oude Boteringestraat 69 (BAG 0014100010906494; Pausgang 10a-10m; 1450, 11,6 m): breed crème gepleisterd hoekpand van drie lagen aan de
//    ingang van de Pausgang, witte kozijnen, brede pui op de begane grond; gezien als het witte pand aan de linkerrand van Mapillary
//    961342941278721 (grazend); indeling **geschat**. ──
const g69 = gevel('0014100010906494', [-208.5, -150.1], [-211.9, -157.5]);
{
  k.node('ob69-voor');
  const M = meters(g69), L = M.L, R = M.R;
  const C = { brick: 'ebe4d2', white: 'f7f5ee', glass: '53606a' };
  const W = [];
  W.push({ x0: L + 0.5, x1: L + 3.2, yBot: 0.6, yTop: 3.0, cols: 3, rows: 1, transom: 2.4, tcols: 3, trows: 1, kozijn: C.white, glas: '3c4a55', frame: 0.06 });
  W.push({ x0: L + 3.6, x1: L + 4.7, yBot: 0.15, yTop: 3.0, cols: 1, rows: 1, panel: 2.1, panelKleur: '2a2d30', transom: 2.2, tcols: 1, trows: 1, kozijn: '2a2d30', glas: '20262b', frame: 0.06 });
  W.push({ x0: R - 2.6, x1: R - 0.5, yBot: 0.6, yTop: 3.0, cols: 2, rows: 1, transom: 2.4, tcols: 2, trows: 1, kozijn: C.white, glas: '3c4a55', frame: 0.06 });
  W.push(...rij(M, 3, 4.0, 6.4, 1.25, { cols: 2, rows: 3, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'bdb8ae', omlijst: { col: C.white, b: 0.07 } }, 0.35));
  W.push(...rij(M, 3, 7.2, 9.4, 1.2, { cols: 2, rows: 3, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'bdb8ae', omlijst: { col: C.white, b: 0.07 } }, 0.35));
  const top = 10.2;
  muur('pleister', C.brick, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.45, '6b625b', 0.05);
  band('pleister', L, R, 3.1, 3.4, C.white, 0.07);
  kroon(M, top, C.white, '4f4a4a', 13.0);
}

// ── Oude Boteringestraat 62 (BAG 0014100010941648; 1900, 13,8 m): hoog crème gepleisterd pand van vier lagen met witte kozijnen en
//    een zwarte pui/deur; gezien als het eerste witte pand links op de Mapillary-beelden 961342941278721 en 371635887602311 (grazend);
//    indeling en hoogtes **geschat**. ──
const g62 = gevel('0014100010941648', [-214.4, -134.3], [-217.6, -140.2]);
{
  k.node('ob62-voor');
  const M = meters(g62), L = M.L, R = M.R;
  const C = { wall: 'eae3d2', white: 'f7f5ee', glass: '3f4c57' };
  const W = [];
  W.push({ x0: L + 0.45, x1: L + 1.55, yBot: 0.2, yTop: 3.2, cols: 1, rows: 1, panel: 2.2, panelKleur: '15171a', transom: 2.3, tcols: 1, trows: 2, kozijn: '15171a', glas: '1f252a', frame: 0.07, omlijst: { col: C.white, b: 0.1 } });
  W.push({ x0: R - 2.5, x1: R - 0.5, yBot: 0.8, yTop: 3.2, cols: 2, rows: 3, kozijn: '15171a', glas: '1f252a', frame: 0.06, omlijst: { col: C.white, b: 0.1 } });
  for (const [y0, y1] of [[4.2, 7.1], [7.9, 10.6]]) W.push(...rij(M, 2, y0, y1, 1.25, { cols: 2, rows: 4, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'cfc9b8', omlijst: { col: C.white, b: 0.1 } }, 0.5));
  W.push(...rij(M, 2, 11.2, 12.4, 1.1, { cols: 2, rows: 2, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'cfc9b8', omlijst: { col: C.white, b: 0.08 } }, 0.5));
  const top = 12.9;
  muur('pleister', C.wall, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.5, '2f2f31', 0.05);
  band('pleister', L, R, 3.5, 3.8, C.white, 0.07);
  band('pleister', L, R, 7.4, 7.6, C.white, 0.06);
  kroon(M, top, C.white, '55555c', 15.4);
}

// ── Oude Boteringestraat 65 (BAG 0014100010941644; 1485, 11,5 m): brede gevel van donkerbruine baksteen met drie
//    rijen hoge, smalle vensters in okergele kozijnen; boven de begane grond een okergele band. Gezien: Mapillary 961342941278721 en
//    371635887602311 (grazend, het donkerbruine blok met gele kozijnen links); verdeling **geschat**. ──
const g65 = gevel('0014100010941644', [-202.6, -138.3], [-205.5, -144.2]);
{
  k.node('ob65-voor');
  const M = meters(g64), L = M.L, R = M.R;
  const C = { brick: '6a4337', ocher: 'dcc67e', glass: '2f3a44' };
  const W = [];
  W.push(...rij(M, 3, 0.9, 3.6, 1.15, { cols: 2, rows: 3, kozijn: C.ocher, glas: C.glass, frame: 0.06, sill: '8a8378', omlijst: { col: C.ocher, b: 0.1 } }, 0.35));
  W.push(...rij(M, 3, 4.4, 7.0, 1.15, { cols: 2, rows: 3, kozijn: C.ocher, glas: C.glass, frame: 0.06, sill: '8a8378', omlijst: { col: C.ocher, b: 0.1 } }, 0.35));
  W.push(...rij(M, 3, 7.8, 9.8, 1.1, { cols: 2, rows: 2, kozijn: C.ocher, glas: C.glass, frame: 0.06, sill: '8a8378', omlijst: { col: C.ocher, b: 0.1 } }, 0.35));
  const top = 10.4;
  muur('baksteen', C.brick, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.5, '5a514b', 0.05);
  band('pleister', L, R, top, top + 0.4, C.ocher, 0.05);
  k.mat('pleister').ledge(L - 0.06, R + 0.06, top + 0.4, prof([[0.1, 0.08], [0.22, 0.12], [0.34, 0.16]]), C.ocher, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, top + 0.8, 12.6, 5, '4a3f3c', { uit: 0.3 });
}

// ── Oude Boteringestraat 68 (BAG 0014100010927597; 1915, 12,1 m): smal rood bakstenen pand van vier lagen met een rode erker over twee
//    lagen, witte kozijnen en lijstwerk; gezien als de rode gevel op Mapillary 371635887602311 (grazend, ver weg); **geschat**. ──
const g68 = gevel('0014100010927597', [-223.8, -153.4], [-225.5, -157.0]);
{
  k.node('ob68-voor');
  const M = meters(g68), L = M.L, R = M.R;
  const C = { brick: '8e4a3a', white: 'efebe2', glass: '3c4955' };
  const W = [];
  W.push({ x0: L + 0.4, x1: R - 0.4, yBot: 0.9, yTop: 3.2, cols: 2, rows: 2, transom: 2.5, tcols: 2, trows: 1, kozijn: C.white, glas: '2f3b46', frame: 0.06, sill: 'bdb8ae' });
  W.push({ x0: R - 1.2, x1: R - 0.35, yBot: 7.8, yTop: 10.0, cols: 1, rows: 3, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'bdb8ae', omlijst: { col: C.white, b: 0.08 } });
  W.push({ x0: L + 0.4, x1: L + 1.4, yBot: 10.6, yTop: 11.6, cols: 2, rows: 2, kozijn: C.white, glas: C.glass, frame: 0.05, sill: 'bdb8ae' });
  const top = 12.0;
  muur('baksteen', C.brick, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.4, '5d544e', 0.05);
  // erker over twee lagen (3,6–7,4 m)
  { const x0 = L + 0.3, x1 = R - 0.3, y0 = 4.0, y1 = 7.5, z = WALL + 0.5;
    k.mat('baksteen').block(x0, y0, WALL, x1, y1, z, C.brick, { skip: ['back'] });
    k.mat('schrijnwerk').block(x0 + 0.25, y0 + 0.6, z, x1 - 0.25, y1 - 0.5, z + 0.03, C.glass);
    k.mat('pleister').block(x0 - 0.04, y1, WALL, x1 + 0.04, y1 + 0.18, z + 0.04, C.white, { skip: ['back'] }); }
  kroon(M, top, C.white, '4a4545', 14.4);
}

save('oude-boteringestraat-7', k, [
  { knoop: 'ob65-voor', bag: '0014100010941644', gevel: g65 },
  { knoop: 'ob67-voor', bag: '0014100010920484', gevel: g67 },
  { knoop: 'ob69-voor', bag: '0014100010906494', gevel: g69 },
  { knoop: 'ob62-voor', bag: '0014100010941648', gevel: g62 },
  { knoop: 'ob64-voor', bag: '0014100010944411', gevel: g64 },
  { knoop: 'ob68-voor', bag: '0014100010927597', gevel: g68 },
], { bron: 'docs/panden/oude-boteringestraat-7.md', append: true });
for (const [n, g] of Object.entries({ g65, g67, g69, g62, g64, g68 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
