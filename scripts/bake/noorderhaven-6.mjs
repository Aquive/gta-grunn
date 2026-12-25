// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 6. Noordwand (oneven, gevels kijken naar het zuiden/water; links = west): 39, 37. Zuidwand (even, gevels kijken naar het noorden/water; links = oost): 40, 42, 44, 46 (westwaarts).
// Bakken: node scripts/bake/noorderhaven-6.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/noorderhaven-6.md.
// Assen per knoop: x rechts gezien vanaf de straat/het water (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;
const bandjes = (c, ys, col, h = 0.14) => { k.mat('natuursteen'); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + h, WALL + 0.05, col); };
const punt = (c, y0, top, col) => k.mat('baksteen').slab([[c.L, y0], [(c.L + c.R) / 2, top], [c.R, y0]], 0, WALL, col);

// ── Noorderhaven 40 (BAG 0014100010907024, 5,7 m, h 10,33; 1850, RCE 18596 'pakhuis ... onder zadeldak tegen puntgevel, geblokte omlijste ingang'): rode baksteen puntgevel, drie lagen, twee erkers (bow windows) op de eerste verdieping, rode luiken in de gevel, crème omlijste ingang rechts.
//    Kleur gemeten: Commons 'Groningen Noorderhaven 40.JPG' (zonnige foto), baksteen vak 520,1200,100,330 --schaduw (de gevel ligt in de schaduw: wit vak 42 meet L 0,78, zonmuur zou ~0,95 zijn; met wb op dat witte vak wordt de tint roze #bca9a7, daarom zonder wb) → #c7a89b; crème omlijsting geschat.
//    Frontaal-schuin: assen uit de foto (88 px/m), hoogtes uit BAG (foto is perspectiefgecorrigeerd: verticale maat onzeker). Opschrift ANTIQUITEITEN (foto, niet bijgewerkt: huidige zaak onbekend).
const g40 = gevel('0014100010907024', [-498.7, -53.9], [-493.9, -57]);
const B40 = 'c7a89b', W40 = 'd8d8d4', CR40 = 'd9d2b4';
huis(k, {
  knoop: 'nh40-voor', W: g40.breedte, mat: 'baksteen', col: B40, eave: 7.3, winCol: W40, glass: '1d2328',
  rows: [
    { y0: 0.5, y1: 3.3, cols: [1.08], w: 1.35, rows: 5, paneO: { colour: W40, cols: 3 } },
    { y0: 0.5, y1: 3.3, cols: [3.15], w: 1.1, rows: 5, paneO: { colour: W40, cols: 3 } },
    { y0: 4.5, y1: 7.0, cols: [2.38, 3.53], w: 0.75, rows: 4, paneO: { colour: W40, cols: 2 } },
  ],
  extra: (c) => {
    punt(c, 7.3, 10.4, B40);
    k.pane(c.s(2.85), 7.7, 9.2, 0.8, { z: WALL - 0.06, colour: W40, glass: '1d2328', cols: 2, rows: 4, arched: 0.35, frame: 0.06, depth: 0.06 });
    for (const x of [0.7, 4.7]) k.pane(c.s(x), 8.5, 9.4, 0.5, { z: WALL - 0.06, colour: W40, glass: '1d2328', cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('schrijnwerk'); for (const x of [1.25, 4.5]) k.block(c.s(x) - 0.28, 7.9, WALL, c.s(x) + 0.28, 9.1, WALL + 0.05, 'a8453f'); // rode luiken
    // erkers (bow) op de eerste verdieping
    for (const x of [1.08, 4.6]) {
      k.mat('baksteen').block(c.s(x) - 0.65, 4.3, 0, c.s(x) + 0.65, 7.2, WALL + 0.35, B40);
      k.pane(c.s(x), 4.6, 6.9, 1.1, { z: WALL + 0.36, colour: W40, glass: '1d2328', cols: 3, rows: 5, frame: 0.06, depth: 0.05 });
    }
    // crème omlijste ingang rechts
    k.mat('natuursteen').block(c.s(4.96) - 0.75, 0, WALL, c.s(4.96) + 0.75, 3.9, WALL + 0.09, CR40);
    k.mat('schrijnwerk').block(c.s(4.96) - 0.45, 0, WALL + 0.09, c.s(4.96) + 0.45, 2.8, WALL + 0.13, '24302b');
    k.pane(c.s(4.96), 2.9, 3.6, 0.8, { z: WALL + 0.1, colour: CR40, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    merkBord(k, 'ANTIQUITEITEN', { x: c.s(2.2), y: 3.55, z: WALL + 0.03, w: 3.4, h: 0.5, tekst: 'ANTIQUITEITEN', bord: true, bg: 'e8dfc0', fg: '1c1c1c', font: 'playfair', frac: 0.55, bordDiepte: 0.05, pad: 0.2 });
  },
});

// ── Noorderhaven 42 (BAG 0014100010930445, 10,9 m, h 10,61; 1915): begane grond wit geschilderd, daarboven rode baksteen met witte banden en boogstrekken, drie lagen, vijf assen.
//    Kleur: Commons 'Groningen Noorderhaven 40.JPG' toont alleen de eerste ~1,5 m van de gevel: wit vak 1060,1100,110,190 --schaduw → #ffffff (geklipt; gebruikt #f2f2f2); baksteen: pier te smal (witte rand) → baksteen = die van nr. 40 (#c7a89b, GESCHAT).
//    Rest van de gevel (assen, hoogtes, banden) geschat uit dat fragment en de BAG.
const g42 = gevel('0014100010930445', [-507.9, -48], [-498.7, -53.9]);
const B42 = B40, WIT42 = 'f2f2f2';
huis(k, {
  knoop: 'nh42-voor', W: g42.breedte, mat: 'baksteen', col: B42, eave: 9.4, winCol: 'e6e6e2', glass: '1d2328',
  rows: [
    { y0: 4.1, y1: 6.7, cols: [1.5, 3.9, 6.3, 8.7], w: 1.2, rows: 4, paneO: { colour: 'e6e6e2' } },
    { y0: 7.3, y1: 9.0, cols: [1.5, 3.9, 6.3, 8.7], w: 1.15, rows: 3, paneO: { colour: 'e6e6e2' } },
  ],
  roof: { y0: 9.5, y1: 10.9, diep: 9, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.7, WALL + 0.06, WIT42); // witte begane grond
    for (const x of [1.5, 6.3, 8.7]) k.pane(c.s(x), 0.6, 3.3, 1.3, { z: WALL + 0.07, colour: 'e6e6e2', glass: '1d2328', cols: 2, rows: 4, frame: 0.07, depth: 0.06 });
    k.mat('schrijnwerk').block(c.s(3.9) - 0.6, 0, WALL + 0.06, c.s(3.9) + 0.6, 3.0, WALL + 0.1, '1d2023');
    bandjes(c, [3.7, 6.85, 7.1, 9.1], 'e6e6e2', 0.16);
    k.mat('natuursteen').block(c.L - 0.05, 9.4, 0, c.R + 0.05, 9.7, WALL + 0.2, 'e6e6e2');
  },
});

// ── Noorderhaven 44 (BAG 0014100010958864, 7,9 m, h 12,26; 1650, gemeentelijk monument): GEEN foto gevonden (zuidwand niet bereden door Mapillary, geen Commons-bestand): GEHEEL GESCHAT: baksteen met zadeldak/trapgevel zoals de buren, drie lagen.
//    Kleur: = nr. 40 (#c7a89b), GESCHAT.
const g44 = gevel('0014100010958864', [-514.6, -43.8], [-507.9, -48]);
huis(k, {
  knoop: 'nh44-voor', W: g44.breedte, mat: 'baksteen', col: B40, eave: 9.5, winCol: W40, glass: '1d2328',
  top: { kind: 'trap', top: 12.4, neck: 1.6, steps: 3, col: B40 },
  rows: [
    { y0: 0.7, y1: 3.2, cols: [1.5, 6.4], w: 1.3, rows: 4, paneO: { colour: W40, cols: 2 } },
    { y0: 4.2, y1: 6.8, cols: [1.5, 4.0, 6.4], w: 1.2, rows: 4, paneO: { colour: W40, cols: 2 } },
    { y0: 7.6, y1: 9.0, cols: [1.5, 4.0, 6.4], w: 1.1, rows: 3, paneO: { colour: W40, cols: 2 } },
  ],
  roof: { y0: 9.6, y1: 12.2, diep: 9, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(4.0) - 0.55, 0, WALL, c.s(4.0) + 0.55, 3.0, WALL + 0.06, W40);
    k.block(c.s(4.0) - 0.45, 0, WALL + 0.06, c.s(4.0) + 0.45, 2.7, WALL + 0.1, '1d2023');
    bandjes(c, [3.45, 7.1], 'cfc7b4', 0.14);
  },
});

// ── Noorderhaven 46 (BAG 0014100010956473, 5,7 m, h 14,58; 1913; OSM Qonvoy): hoog rood baksteenpand, grote donkere ramen met witte dorpels/banden en een houten kroonlijst op klossen.
//    Kleur gemeten: Commons '20130501 Noorderhaven 48 Groningen NL.jpg' (zonnig, linkerbuur van 48): baksteen vak 138,1130,30,120 --schaduw → #a97d61 (smal vak tussen de ramen: geschat). Alleen de rechterrand gezien (±1 m): rest geschat.
const g46 = gevel('0014100010956473', [-519.4, -40.7], [-514.6, -43.8]);
const B46 = 'a97d61';
huis(k, {
  knoop: 'nh46-voor', W: g46.breedte, mat: 'baksteen', col: B46, eave: 13.3, winCol: 'e2e0da', glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 3.6, cols: [1.5, 4.2], w: 1.5, rows: 4, paneO: { colour: '23282d', cols: 2 } },
    { y0: 4.7, y1: 7.6, cols: [1.5, 4.2], w: 1.5, rows: 4, paneO: { colour: '23282d', cols: 2 } },
    { y0: 8.7, y1: 11.4, cols: [1.5, 4.2], w: 1.4, rows: 4, paneO: { colour: '23282d', cols: 2 } },
  ],
  roof: { y0: 13.4, y1: 14.6, diep: 9, col: '4c4f55', uit: 0.5 },
  extra: (c) => {
    bandjes(c, [4.35, 8.35, 11.9], 'cfc7b4', 0.2);
    k.mat('schrijnwerk').block(c.L - 0.08, 13.1, 0, c.R + 0.08, 13.5, WALL + 0.5, '3a2c22'); // houten kroonlijst
    for (let x = 0.2; x < c.W; x += 0.6) k.block(c.s(x), 12.5, WALL, c.s(x + 0.15), 13.1, WALL + 0.35, '3a2c22'); // klossen
  },
});

// ── Noorderhaven 37 (BAG 0014100010916578, 8,1 m, h 8,28; 1650 in BAG): twee lagen wit gepleisterd (blokvoegen), blauwe kozijnen en deuren, blauwgrijze kroonlijst, vier assen.
//    Kleur gemeten: Commons '20100904 Noorderhaven 37 Groningen NL.jpg' (2010-09-04, frontaal, zon op de gevel): wand vak 320,480,80,200 --zon → #dbe7fb (foto neutraal: C 0,002); deur vak 180,925,90,200 → #273e56; kroonlijst vak 300,215,700,55 → #222f3a.
//    Frontaal gezien: assen 0,88 / 2,89 / 4,96 / 6,98 (91 px/m).
const g37 = gevel('0014100010916578', [-545.6, -97.9], [-538.5, -101.7]);
const WIT37 = 'dbe7fb', BL37 = '273e56', COR37 = '222f3a';
huis(k, {
  knoop: 'nh37-voor', W: g37.breedte, mat: 'pleister', col: WIT37, eave: 6.55, winCol: BL37, glass: '1d2328',
  rows: [
    { y0: 3.6, y1: 5.75, cols: [0.88, 2.89, 4.96, 6.98], w: 1.15, rows: 3, paneO: { colour: BL37, cols: 2 } },
    { y0: 0.6, y1: 2.8, cols: [2.89, 4.93], w: 1.15, rows: 3, paneO: { colour: BL37, cols: 2 } },
  ],
  roof: { y0: 7.6, y1: 8.4, diep: 8, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk'); for (const x of [0.83, 7.06]) { k.block(c.s(x) - 0.5, 0, WALL, c.s(x) + 0.5, 2.75, WALL + 0.06, BL37); k.block(c.s(x) - 0.45, 2.75, WALL, c.s(x) + 0.45, 3.4, WALL + 0.04, BL37); }
    k.mat('natuursteen').block(c.L + L0, 3.1, 0, c.R - L0, 3.35, WALL + 0.04, 'c5c8cc'); // lijst tussen de lagen
    k.mat('pleister').block(c.L - 0.35, 6.55, 0, c.R + 0.35, 7.55, WALL + 0.45, COR37); // blauwgrijze kroonlijst
  },
});

// ── Noorderhaven 39 (BAG 0014100010944885, 7,1 m, BAG h 3,5 = lage bouw; foto's tonen twee lagen; OSM: Seeds Shop, foto 2020-06: 'Cannabis Light Shop', wietzadenshop.nl): rode baksteen met boogramen op de begane grond (witte kozijnen, groene deuren), grote witte ramen erboven.
//    Kleur gemeten: Mapillary 531700337820252 (2020-06-08, bewolkt), baksteen vak 1850,280,100,90 --wb 1750,50,10,150 (wit kozijn, #b1c3cd bluish → factoren 1,195/0,968/0,864) → #ab857d (zonder wb #9e8786).
//    Grazend gezien (±65°) plus rand van de foto van nr. 37: assen geschat.
const g39 = gevel('0014100010944885', [-551.9, -94.7], [-545.6, -97.9]);
const B39 = 'ab857d';
huis(k, {
  knoop: 'nh39-voor', W: g39.breedte, mat: 'baksteen', col: B39, eave: 6.9, winCol: 'e4e4e0', glass: '1d2328',
  rows: [
    { y0: 4.2, y1: 6.4, cols: [1.2, 3.55, 5.9], w: 1.3, rows: 3, paneO: { colour: 'e4e4e0', cols: 2 } },
    { y0: 0.7, y1: 3.0, cols: [1.4, 3.9], w: 1.7, rows: 3, arch: 0.4, paneO: { colour: 'e4e4e0', arched: 0.4, cols: 2 } },
  ],
  roof: { y0: 7.0, y1: 8.0, diep: 6, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(5.95) - 0.55, 0, WALL, c.s(5.95) + 0.55, 3.0, WALL + 0.06, '2f5a4a'); // groene deur
    k.mat('natuursteen').block(c.L - 0.03, 3.3, 0, c.R + 0.03, 3.5, WALL + 0.06, 'cfc7b4');
    k.mat('natuursteen').block(c.L - 0.03, 6.9, 0, c.R + 0.03, 7.15, WALL + 0.12, 'e4e4e0');
    merkBord(k, 'Cannabis Light Shop', { x: c.s(3.3), y: 3.65, z: WALL + 0.03, w: 2.6, h: 0.5, tekst: 'CANNABIS LIGHT SHOP', bord: true, bg: '2a1d3a', fg: 'f2f2f2', font: 'archivo', frac: 0.5, bordDiepte: 0.05, pad: 0.2 });
  },
});

const delen = [
  { knoop: 'nh40-voor', bag: '0014100010907024', gevel: g40 },
  { knoop: 'nh42-voor', bag: '0014100010930445', gevel: g42 },
  { knoop: 'nh44-voor', bag: '0014100010958864', gevel: g44 },
  { knoop: 'nh46-voor', bag: '0014100010956473', gevel: g46 },
  { knoop: 'nh37-voor', bag: '0014100010916578', gevel: g37 },
  { knoop: 'nh39-voor', bag: '0014100010944885', gevel: g39 },
];
save('noorderhaven-6', k, delen, { bron: 'docs/panden/noorderhaven-6.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
