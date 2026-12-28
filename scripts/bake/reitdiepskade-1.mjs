// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Reitdiepskade, plak 1 (zuidzijde, gevels kijken naar het noorden/water; links = oost): nr 3, 4, 5 en het flatblok Westersingel 57-93 (noordgevel).
// Bakken: node scripts/bake/reitdiepskade-1.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/reitdiepskade-1.md.
// Assen per knoop: x rechts gezien vanaf de straat/het water (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'e8e6dd', DONKER = '2d2f3a', SLATE = '4c4f55';

/** Witte banden over een pijler (rustica): x0..x1 in modelmaten vanaf links, y0..y1, om de `stap` m een band van `dik`. */
const banden = (c, x0, x1, y0, y1, stap = 0.55, dik = 0.27, col = WIT) => {
  for (let y = y0; y + dik <= y1 + 1e-6; y += stap) k.mat('pleister').block(c.s(x0), y, WALL - 0.02, c.s(x1), y + dik, WALL + 0.05, col);
};

// ── Reitdiepskade 4 (BAG 0014100010946393, 8 m, BAG h 14,0): rode baksteen, drie assen, pijlers met witte banden (rustica), witte borstweringen, donkere kozijnen, houten deur rechts.
//    Kleur gemeten: Mapillary 507409083731654 (2018-09-04, noordgevel dus schaduw), baksteen vak 1890,325,60,45 → #78635b (--schaduw --wit 1590,425,70,22: wit borstweringpaneel in dezelfde schaduw). Geschat: kozijnkleur, deur, dak.
//    Gezien schuin (±45°) vanaf de overkant; assen/hoogtes uit de verhouding op de BAG-breedte. ──
const g4 = gevel('0014100010946393', [-655.7, 42.4], [-663.6, 43.9]);
const BR4 = '78635b';
huis(k, {
  knoop: 'rk4-voor', W: g4.breedte, mat: 'baksteen', col: BR4, eave: 12.0, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 3.5, cols: [1.05, 3.5], w: 1.2, rows: 3, paneO: { colour: DONKER } },
    { y0: 4.8, y1: 8.2, cols: [1.05, 3.5, 6.0], w: 1.25, rows: 4, paneO: { colour: DONKER } },
    { y0: 9.3, y1: 11.5, cols: [1.05, 3.5, 6.0], w: 1.2, rows: 3, paneO: { colour: DONKER } },
  ],
  cornice: { y: 12.0, col: WIT, big: 1.4 },
  roof: { y0: 12.5, y1: 14.0, diep: 8, col: SLATE, uit: 0.25 },
  extra: (c) => {
    for (const [a, b] of [[0.0, 0.45], [1.7, 2.85], [4.15, 5.3], [6.7, c.W]]) banden(c, a, Math.min(b, c.W), 0.2, 11.8);
    k.mat('pleister').block(c.L, 4.1, 0, c.R, 4.75, WALL + 0.06, WIT); // doorlopende witte borstwering/lijst
    k.block(c.L, 8.5, 0, c.R, 9.0, WALL + 0.06, WIT);
    k.mat('schrijnwerk').block(c.s(6.0) - 0.62, 0, WALL, c.s(6.0) + 0.62, 3.2, WALL + 0.06, WIT);
    k.block(c.s(6.0) - 0.5, 0, WALL + 0.06, c.s(6.0) + 0.5, 2.9, WALL + 0.1, '8a5a2b'); // houten deur (geschat)
  },
});

// ── Reitdiepskade 3 (BAG 0014100010922727, 8,5 m, BAG h 12,3): rode baksteen met witte lijsten, bel-etage met rondboogramen en balkon met balustrade, trapgevel met raam en pinakel.
//    Kleur: baksteen = nr 4 (#78635b, **geschat**: eigen meting op de schuine foto onbetrouwbaar). Gezien schuin: Mapillary 507409083731654 en 293996102432745; assen en trapgevel geschat. ──
const g3 = gevel('0014100010922727', [-646.3, 41.7], [-654.8, 42.1]);
huis(k, {
  knoop: 'rk3-voor', W: g3.breedte, mat: 'baksteen', col: BR4, eave: 8.4, winCol: WIT, glass: '1d2328',
  top: { kind: 'trap', top: 12.9, neck: 2.2, steps: 3, col: BR4 },
  rows: [
    { y0: 0.9, y1: 3.1, cols: [6.1], w: 1.25, rows: 3, paneO: { colour: DONKER } },
    { y0: 4.9, y1: 8.0, cols: [2.4, 6.1], w: 1.3, arch: 0.45, rows: 4, paneO: { colour: DONKER, arched: 0.45 } },
    { y0: 9.3, y1: 11.7, cols: [4.25], w: 1.0, arch: 0.4, rows: 3, paneO: { colour: DONKER, arched: 0.4 } },
  ],
  roof: { y0: 8.6, y1: 10.8, diep: 9, col: SLATE, uit: 0.2 },
  extra: (c) => {
    k.mat('pleister').block(c.L, 4.2, 0, c.R, 4.45, WALL + 0.12, WIT); // lijst onder de bel-etage
    k.block(c.s(0.9), 4.45, 0, c.s(c.W - 0.9), 4.7, WALL + 0.85, WIT); // balkonplaat
    k.block(c.s(0.9), 4.7, WALL + 0.78, c.s(c.W - 0.9), 5.7, WALL + 0.85, WIT); // balustrade (dicht paneel)
    k.block(c.s(0.9), 5.6, WALL + 0.7, c.s(c.W - 0.9), 5.75, WALL + 0.88, WIT);
    k.block(c.s(0.9), 4.7, WALL + 0.0, c.s(0.98), 5.7, WALL + 0.85, WIT); k.block(c.s(c.W - 0.98), 4.7, WALL, c.s(c.W - 0.9), 5.7, WALL + 0.85, WIT);
    k.block(c.L - 0.05, 8.4, 0, c.R + 0.05, 8.65, WALL + 0.15, WIT); // kroonlijst
    k.mat('schrijnwerk').block(c.s(2.4) - 0.65, 0, WALL, c.s(2.4) + 0.65, 3.0, WALL + 0.06, WIT); // deur links in portaal
    k.block(c.s(2.4) - 0.5, 0, WALL + 0.06, c.s(2.4) + 0.5, 2.7, WALL + 0.1, '8a5a2b');
  },
});

// ── Reitdiepskade 5 (BAG 0014100010956443, 6,9 m, BAG h 10,3): rode baksteen, twee verdiepingen met hoge ramen in crème omlijsting, donkere kozijnen, grijze dorpels, deur links, crème kroonlijst.
//    Kleur gemeten: Mapillary 477907719929117 (2018-09-04, schaduw), baksteen vak 1812,250,36,60 → #866661 (--schaduw --wit 1566,631,34,10: witte band van nr 4 in dezelfde schaduw; vak 1812,400,36,60: #7a5e5b). Crème kozijn geklemd (> wit): #e8e2c8 geschat. ──
const g5 = gevel('0014100010956443', [-664.5, 44.3], [-671.3, 45.4]);
const CREME = 'e8e2c8';
huis(k, {
  knoop: 'rk5-voor', W: g5.breedte, mat: 'baksteen', col: '866661', eave: 8.5, winCol: CREME, glass: '1d2328',
  rows: [
    { y0: 0.95, y1: 3.8, cols: [2.35, 4.85], w: 1.35, rows: 4, paneO: { colour: '232a40' } },
    { y0: 4.8, y1: 7.7, cols: [2.35, 4.85], w: 1.35, rows: 4, paneO: { colour: '232a40' } },
  ],
  cornice: { y: 8.5, col: CREME, big: 1.5 },
  roof: { y0: 9.1, y1: 10.3, diep: 8, col: SLATE, uit: 0.25 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(0.85) - 0.6, 0, WALL, c.s(0.85) + 0.6, 3.1, WALL + 0.06, CREME);
    k.block(c.s(0.85) - 0.45, 0, WALL + 0.06, c.s(0.85) + 0.45, 2.8, WALL + 0.1, '232a40'); // deur (geschat)
  },
});

// ── Westersingel 57-93 (BAG 0014100010931997, noordgevel 19,1 m, BAG h 20,8; flatblok jaren vijftig): rode baksteen, wit geschilderde begane grond met witte ramen, zes lagen met witte kozijnen (kleine en grote ramen afwisselend) en een balkonstrook aan de oostkant.
//    Kleur gemeten: Mapillary 142634874539426 (2018-09-04, noordgevel = schaduw), baksteen vak 1700,420,40,50 → #947975 (--schaduw --wit 1426,705,26,20: wit geschilderde begane grond). Geschat: kozijnrasters, aantal assen (herhaalde eenheid), balkons.
//    Herhaalde eenheid, geen coplanaire overlap: elke verdieping is een eigen rij ramen op één muurplaat. ──
const gW = gevel('0014100010931997', [-671.3, 45.4], [-690.1, 49.0]);
{
  const rows = [];
  const kamer = [];
  for (let f = 0; f < 6; f++) {
    const y0 = 3.5 + f * 2.9;
    rows.push({ y0: y0 + 0.75, y1: y0 + 2.3, cols: [4.4, 12.2], w: 1.6, rows: 2, paneO: { colour: WIT, cols: 2 } });
    rows.push({ y0: y0 + 0.55, y1: y0 + 2.3, cols: [8.3, 16.1], w: 2.3, rows: 2, paneO: { colour: WIT, cols: 3 } });
    kamer.push(y0);
  }
  huis(k, {
    knoop: 'ws57-voor', W: gW.breedte, mat: 'baksteen', col: '947975', eave: 20.9, winCol: WIT, glass: '1d2328', puiH: 3.4,
    rows,
    roof: { y0: 20.9, y1: 21.2, diep: 3, col: SLATE, uit: 0.2 },
    pui: (c) => {
      k.mat('pleister').slab([[c.L, 0], [c.R, 0], [c.R, 3.4], [c.L, 3.4]], 0, WALL, 'd6d7d4', { holes: [] }); // wit geschilderde begane grond
      for (const x of [2.0, 4.4, 6.9, 9.4, 12.2, 14.8, 17.2]) k.pane(c.s(x), 0.9, 2.5, 1.4, { z: WALL - 0.06, colour: WIT, glass: '1d2328', cols: 2, rows: 2, frame: 0.07, depth: 0.07 });
      k.mat('schrijnwerk').block(c.s(10.8) - 0.6, 0, WALL, c.s(10.8) + 0.6, 2.6, WALL + 0.06, '2d3a52'); // donkere deur (geschat)
    },
    extra: (c) => {
      for (const y0 of kamer) { // balkonstrook oost: witte balustrade per laag
        k.mat('pleister').block(c.s(0.25), y0 + 0.0, 0, c.s(2.0), y0 + 0.14, WALL + 0.7, WIT);
        k.block(c.s(0.25), y0 + 0.14, WALL + 0.62, c.s(2.0), y0 + 1.1, WALL + 0.7, WIT);
        k.mat('schrijnwerk').block(c.s(0.45), y0 + 0.2, WALL, c.s(1.8), y0 + 2.4, WALL + 0.05, WIT);
      }
      k.mat('pleister').block(c.L - 0.05, 20.7, 0, c.R + 0.05, 20.95, WALL + 0.12, WIT);
    },
  });
}

const delen = [
  { knoop: 'rk4-voor', bag: '0014100010946393', gevel: g4 },
  { knoop: 'rk3-voor', bag: '0014100010922727', gevel: g3 },
  { knoop: 'rk5-voor', bag: '0014100010956443', gevel: g5 },
  { knoop: 'ws57-voor', bag: '0014100010931997', gevel: gW },
];
save('reitdiepskade-1', k, delen, { bron: 'docs/panden/reitdiepskade-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
