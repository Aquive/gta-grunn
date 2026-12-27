// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westersingel, plak 1 (docs/panden/westersingel-1.md): Westersingel 2 (hoek Aweg: Integra Video, oostgevel) en Westersingel 1
// (hoek Astraat: westgevel + zuidgevel). 2a, 3, 4 en 6 niet gebakken (geen bruikbare foto).
// Bakken: node scripts/bake/westersingel-1.mjs. Bronnen/gemeten kleuren: docs/panden/westersingel-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'e8e4da', SLATE = '3c4048';

// ── Westersingel 2 (BAG 0014100010928053, 1930, BAG h 11,41; hoek Aweg/Hoendiepskade): donkerbruine baksteen met witte banden en vensteromlijsting, shop (Integra Video) met wit fries,
//    twee lagen, mansardedak met dakkapel. Oostgevel gezien (Mapillary 303040221440400, 2020-05-29, schaduwmuur).
//    Kleur gemeten: --schaduw --wit 1300,273,100,8 (witte band in dezelfde schaduw), baksteen vak 1278,300,150,160 → #716865. Dak, kozijnen en winkelpui geschat. ──
const g2 = gevel('0014100010928053', [-608.1, 332.5], [-611.3, 324.9]);
const BR2 = '716865', PIL = '2a2d33';
huis(k, {
  knoop: 'ws2-oost', W: g2.breedte, mat: 'baksteen', col: BR2, eave: 6.7, winCol: WIT, glass: '1d2328', puiH: 3.5,
  rows: [{ y0: 3.95, y1: 6.05, cols: [1.25, 4.2, 5.9, 7.6], w: 0.95, rows: 4, paneO: { colour: WIT, cols: 2 } }],
  cornice: { y: 6.7, col: WIT, big: 1.2 },
  extra: (c) => {
    const { L, R, s } = c;
    // witte banden en omlijstingen
    k.mat('natuursteen');
    k.block(L, 3.5, 0, R, 3.66, WALL + 0.05, WIT);       // vloerband boven de winkelpui
    k.block(L, 6.1, 0, R, 6.22, WALL + 0.05, WIT);       // band onder de kroonlijst
    for (const x of [1.25, 4.2, 5.9, 7.6]) {
      const w = x === 1.25 ? 1.55 : 1.15;
      k.block(s(x) - w / 2, 3.85, WALL, s(x) - w / 2 + 0.12, 6.15, WALL + 0.07, WIT);
      k.block(s(x) + w / 2 - 0.12, 3.85, WALL, s(x) + w / 2, 6.15, WALL + 0.07, WIT);
      k.block(s(x) - w / 2, 6.0, WALL, s(x) + w / 2, 6.15, WALL + 0.07, WIT);
    }
    // winkelpui: wit fries met opschrift, donkere penanten, glas
    k.mat('schrijnwerk').block(L, 2.65, 0, R, 3.5, WALL + 0.1, WIT);
    k.block(L, 0, 0, s(1.0), 2.65, WALL + 0.12, PIL);                 // hoekpenant
    k.block(s(3.9), 0, 0, s(4.2), 2.65, WALL + 0.12, PIL);
    k.block(s(6.4), 0, 0, s(6.7), 2.65, WALL + 0.12, PIL);
    k.block(s(8.05), 0, 0, R, 2.65, WALL + 0.12, PIL);
    k.mat('glas');
    for (const [a, b] of [[1.0, 3.9], [4.2, 6.4], [6.7, 8.05]]) k.add([[s(a), 0.45, WALL + 0.02], [s(b), 0.45, WALL + 0.02], [s(b), 2.65, WALL + 0.02], [s(a), 2.65, WALL + 0.02]], [[0, 1, 2, 3]], '1d2328');
    k.mat('schrijnwerk').block(s(1.0), 0, WALL, s(3.9), 0.45, WALL + 0.05, PIL);
    k.block(s(4.2), 0, WALL, s(8.05), 0.45, WALL + 0.05, PIL);
    merkBord(k, 'Integra Video', { x: s(4.3), y: 2.78, z: WALL + 0.1, w: 4.6, h: 0.62, tekst: 'Integra Video', bord: false, fg: '151717', font: 'archivo', frac: 0.85 });
    // mansardedak: steile voorvlak, platter bovenvlak, dakkapel
    const zf = WALL + 0.3, y0 = 6.8;
    k.mat('dak').add([[L + 0.05, y0, zf], [R - 0.05, y0, zf], [R - 0.05, 9.9, -1.2], [L + 0.05, 9.9, -1.2], [L + 0.05, 11.3, -5], [R - 0.05, 11.3, -5], [L + 0.05, y0, -5.5], [R - 0.05, y0, -5.5]],
      [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4, 6], [1, 7, 5, 2]], SLATE);
    k.mat('schrijnwerk').block(s(6.3) - 0.7, 7.4, -0.6, s(6.3) + 0.7, 9.0, 0.2, WIT);
    k.pane(s(6.3), 7.7, 8.7, 0.8, { z: 0.21, colour: WIT, glass: '1d2328', cols: 2, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('dak').block(s(6.3) - 0.8, 9.0, -1.0, s(6.3) + 0.8, 9.2, 0.35, SLATE);
  },
});

// ── Westersingel 1 (BAG 0014100010927948, 1880, gem. monument, BAG h 11,1; hoek Astraat): baksteen met crème hoekpijler, drie lagen, winkels op de begane grond.
//    Schuin gezien (Mapillary 1123917338093409, 2020-05-29, zonmuur); assen, ramen en winkels geschat.
//    Kleur gemeten: --zon baksteen vak 1500,170,80,150 → #8c746c; hoekpijler vak 1830,30,50,120 → #efdcc3; plint (tegels) geklemd → geschat #ded5c3. ──
const g1w = gevel('0014100010927948', [-600.1, 308], [-593.9, 322.6]);
const g1z = gevel('0014100010927948', [-588, 320.5], [-593.9, 322.6]);
const BR1 = '8c746c', STEEN = 'efdcc3', TEGEL = 'ded5c3', SHOP = '1f2429';
const pijler = (c, rechts) => {
  k.mat('natuursteen').block(rechts ? c.R - 1.4 : c.L, 0, 0, rechts ? c.R : c.L + 1.4, 9.55, WALL + 0.14, STEEN);
  for (let y = 4.2; y < 9.4; y += 0.95) k.block(rechts ? c.R - 1.55 : c.L - 0.05, y, 0, rechts ? c.R + 0.05 : c.L + 1.55, y + 0.4, WALL + 0.2, STEEN);
};
huis(k, {
  knoop: 'ws1-west', W: g1w.breedte, mat: 'baksteen', col: BR1, eave: 9.6, winCol: STEEN, glass: '1d2328', puiH: 3.6,
  rows: [
    { y0: 4.05, y1: 6.55, cols: [g1w.breedte - 2.9, g1w.breedte - 7.1, g1w.breedte - 9.0, g1w.breedte - 10.9, g1w.breedte - 12.8], w: 1.0, rows: 4, paneO: { colour: STEEN, cols: 2 } },
    { y0: 7.15, y1: 9.2, cols: [g1w.breedte - 2.9, g1w.breedte - 7.1, g1w.breedte - 9.0, g1w.breedte - 10.9, g1w.breedte - 12.8], w: 1.0, rows: 3, paneO: { colour: STEEN, cols: 2 } },
  ],
  cornice: { y: 9.6, col: STEEN, big: 1.1 },
  roof: { y0: 9.75, y1: 11.0, diep: 6, col: SLATE, uit: 0.2 },
  extra: (c) => {
    const { L, R, s } = c;
    k.mat('natuursteen').block(L, 3.55, 0, R, 3.7, WALL + 0.05, STEEN);   // vloerband
    k.block(L, 6.7, 0, R, 6.82, WALL + 0.04, STEEN);
    // plint en winkelpuien (geschat)
    k.mat('schrijnwerk').block(L, 0, 0, R - 1.4, 0.5, WALL + 0.06, TEGEL);
    k.mat('glas');
    for (const [a, b] of [[R - 5.6, R - 1.6], [L + 4.7, L + 8.9], [L + 9.6, L + 13.6]]) k.add([[a, 0.6, WALL + 0.02], [b, 0.6, WALL + 0.02], [b, 3.2, WALL + 0.02], [a, 3.2, WALL + 0.02]], [[0, 1, 2, 3]], SHOP);
    k.mat('schrijnwerk').block(L + 8.9, 0.5, 0, L + 9.6, 3.0, WALL + 0.08, SHOP);                  // deur
    k.block(R - 1.4 - 4.2, 3.2, 0, R - 1.4, 3.5, WALL + 0.1, TEGEL);
    // rode luifel en gele pui (Westersingelbar, geschat uit foto)
    k.block(L + 3.4, 3.1, WALL, L + 8.7, 3.6, WALL + 0.45, 'b3262a');
    k.block(L + 0.0, 0.5, 0, L + 4.6, 3.1, WALL + 0.06, 'd9a82b');
    pijler(c, true);
  },
});
huis(k, {
  knoop: 'ws1-zuid', W: g1z.breedte, mat: 'baksteen', col: BR1, eave: 9.6, winCol: STEEN, glass: '1d2328', puiH: 3.6,
  rows: [
    { y0: 4.05, y1: 6.55, cols: [1.9, 4.6], w: 1.1, rows: 4, paneO: { colour: STEEN, cols: 2 } },
    { y0: 7.15, y1: 9.2, cols: [1.9, 4.6], w: 1.1, rows: 3, paneO: { colour: STEEN, cols: 2 } },
  ],
  cornice: { y: 9.6, col: STEEN, big: 1.1 },
  roof: { y0: 9.75, y1: 11.0, diep: 6, col: SLATE, uit: 0.2 },
  extra: (c) => {
    const { L, R, s } = c;
    k.mat('natuursteen').block(L, 3.55, 0, R, 3.7, WALL + 0.05, STEEN);
    k.mat('schrijnwerk').block(L, 0, 0, R, 3.6, WALL + 0.04, TEGEL);
    k.block(s(4.6) - 0.5, 0, WALL + 0.04, s(4.6) + 0.5, 2.7, WALL + 0.08, SHOP);   // deur
    k.mat('glas').add([[s(0.7), 0.6, WALL + 0.06], [s(3.4), 0.6, WALL + 0.06], [s(3.4), 3.0, WALL + 0.06], [s(0.7), 3.0, WALL + 0.06]], [[0, 1, 2, 3]], SHOP);
    pijler(c, false);
  },
});

const delen = [
  { knoop: 'ws2-oost', bag: '0014100010928053', gevel: g2 },
  { knoop: 'ws1-west', bag: '0014100010927948', gevel: g1w },
  { knoop: 'ws1-zuid', bag: '0014100010927948', gevel: g1z },
];
save('westersingel-1', k, delen, { bron: 'docs/panden/westersingel-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2), 'normaal', d.gevel.normaal.map((v) => v.toFixed(2)).join(','));
