// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 2 (docs/panden/gedempte-zuiderdiep-2.md): 108, 110, 112a, 116, 118, 120 (noordgevels aan de even zijde, gevels kijken naar het noorden).
// Bakken: node scripts/bake/gedempte-zuiderdiep-2.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'c2c1b7', KOZ = '676e87', GL = '1d2328';

// ── 108 (BAG 0014100010941714, 5,10 m, BAG h 8,11; 1875): rode baksteen, rechthoekige ramen met witte omlijsting op de verdieping, rondboogramen en rondboogdeur beneden (bord '108'), dakkapel, leien zadeldak.
//    Kleur gemeten: Mapillary 466267854636735 (2018, zonnig, noordgevel in schaduw), pijler vak 1690,500,35,160 --schaduw --wb 1731,600,6,80 (wit kozijn in de schaduw) → #7d6260 (oud, schaduwregel zonder anker; herijkt 2026-12-26 met --wit naar #a67d76).
//    Schuin gezien (Mapillary 466267854636735, 1652866759228968); assen en hoogtes geschat. ──
const g108 = gevel('0014100010941714', [-143.2, 556.7], [-148.3, 556.4]);
huis(k, {
  knoop: 'gz108-voor', W: g108.breedte, mat: 'baksteen', col: 'a67d76', eave: 6.2, winCol: WIT, glass: GL,
  rows: [
    { y0: 3.7, y1: 5.7, cols: [1.3, 3.8], w: 1.0, rows: 3, paneO: { colour: WIT } },
    { y0: 0.9, y1: 3.0, cols: [1.3], w: 1.1, arch: 0.4, rows: 3, paneO: { colour: WIT, arched: 0.4 } },
    { y0: 0.2, y1: 3.1, cols: [3.9], w: 1.0, arch: 0.4, rows: 3, sill: false, paneO: { colour: '1c1c1e', arched: 0.4 } },
  ],
  cornice: { y: 6.2, col: WIT, big: 1.0 },
  roof: { y0: 6.5, y1: 8.1, diep: 6, col: '3b3e44', uit: 0.3 },
  extra: (c) => {
    k.mat('pleister').block(c.s(2.55) - 0.7, 6.5, 0, c.s(2.55) + 0.7, 7.7, WALL + 0.15, WIT); // dakkapel
    k.pane(c.s(2.55), 6.7, 7.5, 0.8, { z: WALL + 0.16, colour: WIT, glass: GL, cols: 2, rows: 2, frame: 0.05, depth: 0.05 });
  },
});

// ── 110 en 112a (BAG 0014100010913509, 5,0 m, h 10,52, 1908, gem. monument; 0014100010948935, 4,4 m, h 10,51): één rij met vier rondboogramen op de bovenverdieping, witte banden en kroonlijst met balustrade, donkere baksteen met witte voegen; beneden winkelpuien en zwarte deuren.
//    Kleur gemeten: Commons 'Groningen - Gedempte Zuiderdiep 110-112a.jpg' (2017-02-12, CC BY-SA 4.0, bewolkt, frontaal), pijler vak 285,420,50,220 → #979096 (vak 285,760,50,280 #8e8587; 640,430,60,210 #a39da2; wb op de kroonlijst gaf paars en is niet gebruikt); wit (kroonlijst) vak 150,196,300,10 → #c2c1b7; kozijn vak 114,420,8,180 → #676e87.
//    Frontaal gezien (≈ 128 px/m): assen, hoogtes, banden. Beide gevels delen één foto; de grens ligt op de middenpijler. ──
const g110 = gevel('0014100010913509', [-148.3, 556.3], [-153.3, 555.8]);
const g112 = gevel('0014100010948935', [-153.3, 555.8], [-157.7, 555.4]);
const BR = '979096';
function dubbel(knoop, g, { deurL, deurR }) {
  const W = g.breedte;
  const ax = [0.29 * W, 0.71 * W];
  huis(k, {
    knoop, W, mat: 'baksteen', col: BR, eave: 9.6, winCol: KOZ, glass: GL, puiH: 3.4,
    rows: [
      { y0: 3.9, y1: 6.2, cols: ax, w: 1.2, rows: 4, paneO: { colour: KOZ, top: { cols: 2, rows: 1 } } },
      { y0: 6.8, y1: 8.7, cols: ax, w: 1.2, arch: 0.45, rows: 4, paneO: { colour: KOZ, arched: 0.45 } },
    ],
    pui: (c) => {
      k.mat('glas').add([[c.s(deurL[1]), 0.5, 0.05], [c.s(deurR[0]), 0.5, 0.05], [c.s(deurR[0]), 3.2, 0.05], [c.s(deurL[1]), 3.2, 0.05]], [[0, 1, 2, 3]], '3a3530');
      k.mat('schrijnwerk');
      for (const [a, b] of [deurL, deurR]) k.block(c.s(a), 0, WALL - 0.02, c.s(b), 2.7, WALL + 0.05, '1b1c1e');
    },
    cornice: { y: 9.6, col: WIT, big: 1.2 },
    extra: (c) => {
      k.mat('pleister');
      for (const y of [3.4, 3.75, 6.35, 6.7]) k.block(c.L, y, 0, c.R, y + 0.12, WALL + 0.05, WIT); // witte banden
      for (let x = 0.2; x < W - 0.3; x += 0.38) k.block(c.s(x), 10.1, WALL, c.s(x) + 0.06, 10.5, WALL + 0.1, WIT); // balustrade
      k.block(c.L, 10.5, WALL, c.R, 10.55, WALL + 0.1, WIT);
      for (const x of [0, W - 0.4]) k.mat('baksteen').block(c.s(x), 9.6, 0, c.s(x) + 0.4, 10.7, WALL + 0.12, '5a4a50'); // hoekpijlers
    },
  });
}
dubbel('gz110-voor', g110, { deurL: [0.1, 1.0], deurR: [4.0, 4.9] });
dubbel('gz112a-voor', g112, { deurL: [0.2, 0.9], deurR: [3.5, 4.2] });

// ── 116 (BAG 0014100010941718, 6,80 m, BAG h 10,93; 1895; winkel 'perfect damp'): rode baksteen met crème banden, drie rondboogramen per verdieping, topgevel met pinakel, crème winkelpui.
//    Kleur gemeten: Mapillary 2849701755361377 (2025-12-29, zonnig, noordgevel), vak 1485,655,30,65 --schaduw → #9d7962. Vorm uit het beeld (116 = de rode topgevel); schuin en op 33 m: alles geschat. ──
const g116 = gevel('0014100010941718', [-165.0, 554.7], [-171.8, 554.0]);
huis(k, {
  knoop: 'gz116-voor', W: g116.breedte, mat: 'baksteen', col: '9d7962', eave: 9.8, winCol: 'cfc5a4', glass: GL, puiH: 3.6,
  top: { kind: 'trap', top: 11.9, neck: 1.8, steps: 2, col: '9d7962' },
  rows: [
    { y0: 4.3, y1: 6.9, cols: [1.2, 3.4, 5.6], w: 1.0, arch: 0.4, rows: 3, paneO: { colour: 'cfc5a4', arched: 0.4 } },
    { y0: 7.5, y1: 9.4, cols: [1.2, 3.4, 5.6], w: 1.0, arch: 0.4, rows: 3, paneO: { colour: 'cfc5a4', arched: 0.4 } },
  ],
  pui: (c) => {
    k.mat('glas').add([[c.L + 0.3, 0.5, 0.05], [c.R - 0.3, 0.5, 0.05], [c.R - 0.3, 3.3, 0.05], [c.L + 0.3, 3.3, 0.05]], [[0, 1, 2, 3]], '2a3034');
    k.mat('pleister').block(c.L, 3.6, 0, c.R, 4.0, WALL + 0.1, 'e6dcc0');
  },
  cornice: { y: 9.8, col: 'e6dcc0', big: 1.0 },
  roof: { y0: 10.1, y1: 11.5, diep: 6, col: '3b3e44', uit: 0.3 },
});

// ── 118 en 120 (BAG 0014100010955965, 3,6 m, h 11,05, 1910; 0014100010906571, 3,5 m, h 9,22, 1885, hoek Driemolendrift): gele baksteen met oranje banden, hoge ramen met crème kozijnen, zwarte winkelpui.
//    Kleur gemeten: Mapillary 2849701755361377, vak 1690,470,40,120 --schaduw → #dcba93 (118; 120 vak 1958,580,25,120 gaf #b39779 maar viel op een dorpel in de schaduw: 118-hex ook voor 120). Geen wb. Oranje banden en kozijnen geschat. ──
const g118 = gevel('0014100010955965', [-171.8, 554.0], [-175.4, 553.7]);
const g120 = gevel('0014100010906571', [-175.4, 553.7], [-178.9, 553.4]);
function geel(knoop, g, h1, h2) {
  huis(k, {
    knoop, W: g.breedte, mat: 'baksteen', col: 'dcba93', eave: h2 + 0.6, winCol: 'd8d0b8', glass: GL, puiH: 3.8,
    rows: [
      { y0: 4.4, y1: h1, cols: [g.breedte / 2], w: 1.7, rows: 5, paneO: { colour: 'd8d0b8' } },
      { y0: h1 + 0.7, y1: h2, cols: [g.breedte / 2], w: 1.7, rows: 5, paneO: { colour: 'd8d0b8' } },
    ],
    pui: (c) => {
      k.mat('schrijnwerk').block(c.L, 0, WALL - 0.02, c.R, 3.8, WALL + 0.06, '1e2124');
      k.mat('glas').add([[c.L + 0.3, 0.6, WALL + 0.07], [c.R - 0.3, 0.6, WALL + 0.07], [c.R - 0.3, 3.3, WALL + 0.07], [c.L + 0.3, 3.3, WALL + 0.07]], [[0, 1, 2, 3]], '2a3034');
    },
    cornice: { y: h2 + 0.6, col: 'd8d0b8', big: 0.8 },
    roof: { y0: h2 + 0.9, y1: h2 + 2.0, diep: 5, col: '3b3e44', uit: 0.2 },
    extra: (c) => { k.mat('pleister'); for (const y of [4.0, h1 + 0.35]) k.block(c.L, y, 0, c.R, y + 0.18, WALL + 0.05, 'c9894f'); },
  });
}
geel('gz118-voor', g118, 7.6, 10.2);
geel('gz120-voor', g120, 6.6, 8.5);

const delen = [
  { knoop: 'gz108-voor', bag: '0014100010941714', gevel: g108 },
  { knoop: 'gz110-voor', bag: '0014100010913509', gevel: g110 },
  { knoop: 'gz112a-voor', bag: '0014100010948935', gevel: g112 },
  { knoop: 'gz116-voor', bag: '0014100010941718', gevel: g116 },
  { knoop: 'gz118-voor', bag: '0014100010955965', gevel: g118 },
  { knoop: 'gz120-voor', bag: '0014100010906571', gevel: g120 },
];
save('gedempte-zuiderdiep-2', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
