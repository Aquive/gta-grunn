// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hofstraat, plak 3 (west-oost straat, nummers lopen naar het oosten). Even zijde (noord, gevels kijken naar het zuiden; links = west):
// 12, 14, 16, 18. Oneven zijde (zuid, gevels kijken naar het noorden; links = oost): 9, 11, 13. Bronnen/gezien/geschat/hexen: docs/panden/hofstraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const CREME = 'e6dcc0', FRAME = 'efe9d2', GLAS = '1f282c', DAK = '4a4b52';

// ── Hofstraat 12 (BAG 0014100010941640, 4,0 m, BAG h 10,16): donkere bruine baksteen, drie lagen met hoge boogramen in gelige kozijnen, links begane grond een boograam, rechts de gang (poort). Kroonlijst crème met klossen.
//    Gezien: Mapillary 144431997700092 (22°, 6 m; 2018-09-04), schuin. Kleur GESCHAT (zon: foto overbelicht). ──
const g12 = gevel('0014100010941640', [1.3, -225.8], [5.3, -225.3]);
huis(k, {
  knoop: 'hf12-voor', W: g12.breedte, mat: 'baksteen', col: 'a67c64', eave: 9.2, winCol: FRAME, glass: GLAS, sillCol: CREME,
  rows: [
    { y0: 0.9, y1: 2.9, cols: [0.95], w: 1.1, arch: 0.35, rows: 3 },
    { y0: 3.5, y1: 5.9, cols: [0.95, 2.85], w: 1.1, arch: 0.35, rows: 4 },
    { y0: 6.4, y1: 8.6, cols: [0.95, 2.85], w: 1.1, arch: 0.35, rows: 4 },
  ],
  cornice: { y: 9.2, col: CREME, big: 1.5 },
  roof: { y0: 9.5, y1: 10.2, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => { // poort rechts: donkere nis met boog
    k.mat('natuursteen').block(c.s(2.85) - 0.8, 0, 0, c.s(2.85) + 0.8, 0.2, WALL + 0.06, '6f655c');
    k.mat('schrijnwerk').block(c.s(2.85) - 0.65, 0.2, WALL - 0.02, c.s(2.85) + 0.65, 2.7, WALL + 0.02, '2b2420');
  },
});

// ── Hofstraat 14 (BAG 0014100010948856, 3,9 m, BAG h 8,78): oranjerode baksteen met witte kozijnen, twee lagen, begane grond twee ramen met roedenbovenlicht, crème band en kroonlijst, muurankers.
//    Gezien: Mapillary 144431997700092 (22°, 6 m), schuin; rechterbaai deels buiten beeld. Kleur GESCHAT (overbelicht). ──
const g14 = gevel('0014100010948856', [5.3, -225.3], [9.2, -225.3]);
huis(k, {
  knoop: 'hf14-voor', W: g14.breedte, mat: 'baksteen', col: 'c98f6a', eave: 7.4, winCol: 'f6f3ea', glass: GLAS, sillCol: CREME,
  rows: [
    { y0: 0.9, y1: 2.7, cols: [1.0, 2.9], w: 1.2, rows: 3 },
    { y0: 3.7, y1: 6.2, cols: [1.0, 2.9], w: 1.3, rows: 4 },
  ],
  cornice: { y: 7.4, col: CREME, big: 1.2 },
  roof: { y0: 7.7, y1: 8.7, diep: 7, col: DAK, uit: 0.25 },
  extra: (c) => { k.mat('pleister').block(c.L - 0.02, 3.15, 0, c.R + 0.02, 3.3, WALL + 0.05, CREME); },
});

// ── Hofstraat 16 (BAG 0014100010920482, 13,0 m, BAG h 11,82): rode baksteen met crème banden en lijsten, crème (beige) plint, drie lagen met grote ramen, rechts een dubbele zwarte deur met rond bovenlicht, crème kroonlijst.
//    Gezien: Mapillary 1918737651598005 (26°, 7 m) en 541138473580413 (30°); assen uit de verhouding op de BAG-breedte, rechterdeel geschat. Kleur GESCHAT (overbelicht). ──
const g16 = gevel('0014100010920482', [10.4, -224.8], [23.4, -223.3]);
huis(k, {
  knoop: 'hf16-voor', W: g16.breedte, mat: 'baksteen', col: 'b98368', eave: 10.5, winCol: 'f6f3ea', glass: GLAS, sillCol: CREME,
  rows: [
    { y0: 1.2, y1: 3.3, cols: [2.0, 4.9, 10.9], w: 1.5, rows: 3 },
    { y0: 4.1, y1: 6.5, cols: [2.0, 4.9, 8.0, 10.9], w: 1.5, rows: 4 },
    { y0: 7.3, y1: 9.7, cols: [2.0, 4.9, 8.0, 10.9], w: 1.5, rows: 4 },
  ],
  cornice: { y: 10.5, col: CREME, big: 1.6 },
  roof: { y0: 10.8, y1: 11.8, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.02, 0, 0, c.R + 0.02, 1.0, WALL + 0.04, 'cbbfa5'); // beige plint
    k.block(c.L - 0.02, 1.0, 0, c.R + 0.02, 1.08, WALL + 0.08, '9d9a92');
    for (const y of [3.75, 6.85]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.12, WALL + 0.05, CREME); // banden
    k.block(c.s(8.0) - 1.15, 0, WALL, c.s(8.0) + 1.15, 3.7, WALL + 0.06, FRAME); // deuromlijsting
    k.mat('schrijnwerk').block(c.s(8.0) - 0.95, 0, WALL + 0.06, c.s(8.0) + 0.95, 2.6, WALL + 0.1, '23262a'); // dubbele deur
    k.block(c.s(8.0) - 0.02, 0, WALL + 0.1, c.s(8.0) + 0.02, 2.6, WALL + 0.12, 'cfcabb');
    k.pane(c.s(8.0), 2.75, 3.55, 1.9, { z: WALL + 0.07, colour: FRAME, glass: '1a2024', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
  },
});

// ── Hofstraat 18 (BAG 0014100010948855, 4,8 m, BAG h 7,45): lage topgevel van oranjerode baksteen met crème dekstrook, begane grond een boogpoort en een raam, daarboven een groot raam met veelkleurig (geel/rood) boogveld.
//    Gezien: Mapillary 541138473580413 (30°, 7 m), schuin. Kleur GESCHAT (overbelicht). ──
const g18 = gevel('0014100010948855', [24.8, -223.0], [29.6, -222.4]);
huis(k, {
  knoop: 'hf18-voor', W: g18.breedte, mat: 'baksteen', col: 'b8805f', eave: 5.6, winCol: 'f6f3ea', glass: GLAS, sillCol: CREME,
  rows: [
    { y0: 0.9, y1: 2.6, cols: [3.5], w: 1.3, rows: 3 },
    { y0: 3.4, y1: 5.1, cols: [2.4], w: 2.2, rows: 3, paneO: { cols: 4 } },
  ],
  cornice: { y: 5.6, col: CREME, big: 1.0 },
  extra: (c) => {
    k.mat('baksteen').slab([[c.L, 5.6], [c.R, 5.6], [0, 7.45]], 0, WALL, 'b8805f'); // topgevel
    k.mat('pleister').add([[c.L - 0.08, 5.6, WALL + 0.06], [0, 7.6, WALL + 0.06], [0, 7.45, WALL + 0.06], [c.L - 0.08, 5.5, WALL + 0.06]], [[0, 1, 2, 3]], CREME);
    k.mat('baksteen').block(c.s(1.0) - 0.55, 0, 0, c.s(1.0) + 0.55, 2.4, WALL + 0.02, '2f2622'); // boogpoort (donkere nis)
    k.block(c.s(1.0) - 0.62, 2.4, 0, c.s(1.0) + 0.62, 2.55, WALL + 0.06, CREME);
    k.mat('baksteen').block(c.s(2.4) - 1.1, 5.1, WALL, c.s(2.4) + 1.1, 5.4, WALL + 0.04, 'd9a441'); // geel/rood boogveld (vereenvoudigd)
  },
  roof: { y0: 5.7, y1: 7.0, diep: 6, col: DAK, uit: 0.15 },
});

// ── Oneven zijde: donkerrode baksteen (jaren dertig), plint, wit kozijnwerk, erker met donkere overstek, houten boogdeur (13a). Mapillary 541138473580413 (links, in de schaduw), 760695167973636, 1918737651598005.
//    Welk huisnummer welke gevel is, is uit de ligging afgeleid (± 3 m); indeling geschat. Kleur: --schaduw --wit (zie doc), zwak anker. ──
const ODD = '998278';
const odd = (knoop, id, a, b, { h, cols1, w1, plus }) => {
  const g = gevel(id, a, b);
  huis(k, {
    knoop, W: g.breedte, mat: 'baksteen', col: ODD, eave: h - 0.9, winCol: 'e9e6dc', glass: GLAS, sillCol: 'bfbab0',
    rows: [
      { y0: 1.1, y1: 2.7, cols: cols1, w: w1, rows: 2 },
      { y0: 3.6, y1: 5.5, cols: cols1, w: w1 * 0.9, rows: 3 },
      { y0: 6.3, y1: 8.0, cols: cols1, w: w1 * 0.9, rows: 3 },
    ],
    cornice: { y: h - 0.9, col: 'bfbab0', big: 0.9 },
    roof: { y0: h - 0.6, y1: h + 0.3, diep: 7, col: DAK, uit: 0.5 },
    extra: (c) => {
      k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, 0.9, WALL + 0.04, '4a3b36'); // donkere plint
      plus?.(c);
    },
  });
  return g;
};
const g13 = odd('hf13-voor', '0014100010958689', [28.1, -214.4], [17.4, -216.0], { h: 9.49, cols1: [4.0, 6.6, 9.2], w1: 1.7, plus: (c) => {
  // 13a: houten boogdeur met witte omlijsting (oostelijk = links) en erker met donker overstek (foto 541138473580413)
  k.mat('schrijnwerk').block(c.s(1.1) - 0.7, 0, WALL, c.s(1.1) + 0.7, 2.9, WALL + 0.05, 'e9e6dc');
  k.block(c.s(1.1) - 0.5, 0, WALL + 0.05, c.s(1.1) + 0.5, 2.6, WALL + 0.09, '8a4a1e');
  k.pane(c.s(2.8), 1.0, 2.7, 1.6, { z: WALL + 0.1, colour: 'e9e6dc', glass: GLAS, cols: 2, rows: 2, frame: 0.07, depth: 0.2 });
  k.mat('dak').block(c.s(2.8) - 1.0, 2.8, 0, c.s(2.8) + 1.0, 3.1, WALL + 0.4, '2b2220');
} });
const g11 = odd('hf11-voor', '0014100010939658', [17.4, -216.0], [10.6, -217.0], { h: 9.48, cols1: [1.7, 4.2, 6.0], w1: 1.5 });
const g9 = odd('hf9-voor', '0014100010913466', [10.6, -217.0], [4.4, -217.9], { h: 9.37, cols1: [1.6, 3.8, 5.6], w1: 1.4 });

const delen = [
  { knoop: 'hf12-voor', bag: '0014100010941640', gevel: g12 },
  { knoop: 'hf14-voor', bag: '0014100010948856', gevel: g14 },
  { knoop: 'hf16-voor', bag: '0014100010920482', gevel: g16 },
  { knoop: 'hf18-voor', bag: '0014100010948855', gevel: g18 },
  { knoop: 'hf13-voor', bag: '0014100010958689', gevel: g13 },
  { knoop: 'hf11-voor', bag: '0014100010939658', gevel: g11 },
  { knoop: 'hf9-voor', bag: '0014100010913466', gevel: g9 },
];
save('hofstraat-3', k, delen, { bron: 'docs/panden/hofstraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
