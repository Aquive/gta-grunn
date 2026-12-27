// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Haddingestraat, plak 3. Westwand (oneven, gevels kijken naar het O; links = zuid): 15, 17, 19a. Oostwand (even, gevels kijken naar het W; links = noord): 20, 22.
// Bakken: node scripts/bake/haddingestraat-3.mjs. Bronnen, maten, gemeten kleuren en gezien/geschat: docs/panden/haddingestraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const SLATE = '4c4f55';

// ── Haddingestraat 15 (BAG 0014100010927703, 7,0 m, BAG h 7,85; 1475, rijksmonument): crème gepleisterd, donkere plint met ijzeren hekjes voor de ramen, drie hoge ramen op de begane grond (twaalfruits, wit), erboven kleinere ramen.
//    Kleur: GESCHAT (crème/wit pleister, ≈ #ddd9cf): Mapillary 144160377690343 (2018-09-04), de witte ruitroeden geven als anker een muur die aan wit klemt ("LET OP"); het anker is niet betrouwbaar (kozijn staat dieper dan de muur).
//    Schuin gezien (±50°, GoPro): aantal assen en raamhoogtes zijn geschat (twaalfruits begane grond zeker). ──
const g15 = gevel('0014100010927703', [-64.9, 354.3], [-67.6, 347.8]);
const CREME = 'ddd9cf', WIT = 'ecebe6';
huis(k, {
  knoop: 'h15-voor', W: g15.breedte, mat: 'pleister', col: CREME, eave: 7.0, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.95, y1: 3.5, cols: [1.15], w: 1.15, rows: 6, paneO: { colour: WIT } },
    { y0: 0.95, y1: 3.5, cols: [3.4], w: 1.9, rows: 6, paneO: { colour: WIT, cols: 3 } },
    { y0: 0.95, y1: 3.5, cols: [5.9], w: 1.5, rows: 6, paneO: { colour: WIT } },
    { y0: 4.3, y1: 6.2, cols: [1.15, 3.4, 5.9], w: 1.1, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 7.0, col: CREME, big: 1.0 },
  roof: { y0: 7.3, y1: 7.85, diep: 8, col: SLATE, uit: 0.25 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.9, WALL + 0.06, '2b3034'); // donkere plint
    k.mat('ijzer');
    for (const [x, w] of [[1.15, 1.15], [3.4, 1.9], [5.9, 1.5]]) k.block(c.s(x) - w / 2, 0.95, WALL + 0.02, c.s(x) + w / 2, 1.05, WALL + 0.07, '1c1c1e'), k.block(c.s(x) - w / 2, 1.5, WALL + 0.02, c.s(x) + w / 2, 1.56, WALL + 0.07, '1c1c1e');
  },
});

// ── Haddingestraat 17 (BAG 0014100010948954, 8,9 m, BAG h 8,25; monument, 1700): donkerbruine baksteen met witte hoekblokken, brede witte deuromlijsting met zwarte deur links (huisnummer 17), erboven een groot raam met witte omlijsting en tandlijst, rechts een groot raam met brede witte omlijsting.
//    Kleur gemeten: Mapillary 847178885881787 (2018-09-04, schaduwgevel), baksteen vak 1858,205,40,90 en 1858,330,40,70 --schaduw --wit 1790,190,38,60 (witte hoekblokken, zelfde schaduw) → #6b6362 resp. #877c77 (gemiddeld #796f6c); wit omlijsting #ecebe6.
//    Schuin gezien; de assen rechts van het zichtbare deel (tot 8,9 m) zijn geschat, de verdieping boven het raam is geschat. ──
const g17 = gevel('0014100010948954', [-61.4, 362.5], [-64.8, 354.3]);
const BR17 = '796f6c';
huis(k, {
  knoop: 'h17-voor', W: g17.breedte, mat: 'baksteen', col: BR17, eave: 7.3, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 3.2, cols: [5.9], w: 1.9, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 4.0, y1: 6.0, cols: [1.9, 5.9], w: 1.45, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 7.4, y1: 8.25, diep: 8, col: SLATE, uit: 0.25 },
  extra: (c) => {
    // deur met brede witte omlijsting (pilasters, kroonlijstje) en zwarte deur
    k.mat('natuursteen');
    k.block(c.s(1.9) - 0.95, 0, WALL, c.s(1.9) - 0.65, 3.7, WALL + 0.1, WIT); k.block(c.s(1.9) + 0.65, 0, WALL, c.s(1.9) + 0.95, 3.7, WALL + 0.1, WIT);
    k.block(c.s(1.9) - 1.0, 3.45, WALL, c.s(1.9) + 1.0, 3.75, WALL + 0.14, WIT);
    k.mat('schrijnwerk').block(c.s(1.9) - 0.65, 0, WALL, c.s(1.9) + 0.65, 3.45, WALL + 0.06, '2a2220');
    // witte hoekblokken (afwisselend breed/smal) tussen deur en raam
    k.mat('natuursteen');
    for (let i = 0, y = 0.4; y < 7.0; i++, y += 0.7) { const w = i % 2 ? 0.5 : 0.8; k.block(c.s(3.55), y, WALL, c.s(3.55) + w, y + 0.62, WALL + 0.05, WIT); }
    k.block(c.L + 0.01, 0, 0, c.R - 0.01, 0.55, WALL + 0.05, '3a3d40'); // zwarte plint
  },
});

// ── Haddingestraat 19a (BAG 0014100010917778, 9,4 m, BAG h 10,12; 1600, rijksmonument 18481): lichtgrijs gepleisterd, vier traveeën, begane grond met drie boogramen en rechts een hoge boogdeur (bruin), erboven twee lagen hoge ramen met witte kozijnen, stenen balkon op consoles boven de deur, kroonlijst met consoles.
//    Kleur gemeten: Mapillary 847178885881787 (2018-09-04, schaduwgevel), pleister vak 1475,320,40,110 en 1400,300,40,100 --schaduw --wit 1790,190,38,60 (witte hoekblokken van nr. 17, zelfde foto en schaduw) → #9c9b9b resp. #a6a49f (gemiddeld #a1a09f); deur: geschat (donkerrood-bruin hout, #5b2f28).
//    Schuin gezien (grazend vanaf het noorden): vier traveeën, kroonlijst en hoogtes uit de foto en de RCE-omschrijving; tweede laag (bovenste) geschat. ──
const g19 = gevel('0014100010917778', [-57.2, 372], [-61, 363.4]);
const PL19 = 'a1a09f', DEUR = '5b2f28';
huis(k, {
  knoop: 'h19a-voor', W: g19.breedte, mat: 'pleister', col: PL19, eave: 9.35, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.95, y1: 3.2, cols: [1.15, 3.45, 5.75], w: 1.35, arch: 0.5, rows: 4, paneO: { colour: WIT, arched: 0.5, cols: 2 } },
    { y0: 0.0, y1: 3.6, cols: [8.05], w: 1.35, arch: 0.55, sill: false, rows: 5, paneO: { colour: DEUR, arched: 0.55, glass: '3a2a28', panel: 2.1, panelColour: DEUR } },
    { y0: 4.35, y1: 6.7, cols: [1.15, 3.45, 5.75, 8.05], w: 1.25, rows: 6, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.3, y1: 9.0, cols: [1.15, 3.45, 5.75, 8.05], w: 1.2, rows: 5, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.35, col: PL19, big: 1.3 },
  roof: { y0: 9.75, y1: 10.12, diep: 9, col: SLATE, uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.5, WALL + 0.05, '6f7478'); // plint
    // stenen balkon op consoles boven de deur
    k.mat('natuursteen').block(c.s(6.9), 3.9, 0, c.s(9.25), 4.15, WALL + 0.45, 'b4b2ac');
    for (const x of [7.15, 8.95]) k.block(c.s(x) - 0.12, 3.35, 0, c.s(x) + 0.12, 3.9, WALL + 0.3, 'b4b2ac');
    // consoles onder de kroonlijst
    for (let x = 0.6; x < 9.2; x += 1.15) k.block(c.s(x), 8.95, WALL, c.s(x) + 0.2, 9.35, WALL + 0.16, 'b4b2ac');
  },
});

// ── Haddingestraat 20 (BAG 0014100010932316, 5,5 m, BAG h 8,22; 1500): wit gepleisterd, smal en hoog, links een boogdeur (huisnummer 20), rechts een breed boograam, erboven drie hoge ramen met lichtgrijze omlijsting.
//    Kleur: GESCHAT (wit pleister ≈ #e4e0d6): Mapillary 3986002818149661 en 847178885881787 (2018-09-04); de muur is wit (zelf het wit-anker → fotokleur geeft per definitie wit, #efebe3); omlijsting lichtgrijs #c9c8c4.
//    Schuin gezien (±50°, vanaf het noorden). Tweede bovenlaag en roofvorm geschat. ──
const g20 = gevel('0014100010932316', [-51.9, 360.8], [-49.8, 365.9]);
const WIT20 = 'e4e0d6', OML20 = 'c9c8c4';
huis(k, {
  knoop: 'h20-voor', W: g20.breedte, mat: 'pleister', col: WIT20, eave: 7.75, winCol: OML20, glass: '1d2328',
  rows: [
    { y0: 0.0, y1: 3.2, cols: [1.15], w: 1.3, arch: 0.5, sill: false, rows: 5, paneO: { colour: '3a3d40', arched: 0.5, glass: 'b8b6aa', panel: 1.2, panelColour: '3a3d40' } },
    { y0: 0.95, y1: 3.1, cols: [3.95], w: 2.1, arch: 0.45, rows: 4, paneO: { colour: OML20, arched: 0.45, cols: 3 } },
    { y0: 4.0, y1: 6.3, cols: [0.95, 2.75, 4.55], w: 1.0, rows: 5, paneO: { colour: OML20 } },
    { y0: 6.75, y1: 7.5, cols: [0.95, 2.75, 4.55], w: 1.0, rows: 2, paneO: { colour: OML20 } },
  ],
  cornice: { y: 7.75, col: WIT20, big: 0.9 },
  roof: { y0: 8.05, y1: 8.22, diep: 7, col: SLATE, uit: 0.2 },
});

// ── Haddingestraat 22 (BAG 0014100010946345, 5,1 m, BAG h 7,64; 1870): donkere blauwgrijze baksteen, drie hoge boogramen op de eerste laag, op de begane grond drie smalle boogopeningen, lichte lijst onder de dakgoot.
//    Kleur gemeten: Mapillary 3986002818149661 (2018-09-04), vak 714,336,27,27 --schaduw --wit 443,120,35,150 (de witte muur van nr. 20, zelfde foto en schaduw; wit = aanname, dus GESCHAT) → #7f8080; lijst #d4d2cc (geschat); kozijnen donker #2b2e33.
//    Schuin gezien; de begane-grondopeningen en het dak zijn geschat. ──
const g22 = gevel('0014100010946345', [-49.4, 366.7], [-47.4, 371.4]);
const DK22 = '7f8080';
huis(k, {
  knoop: 'h22-voor', W: g22.breedte, mat: 'baksteen', col: DK22, eave: 6.6, winCol: '2b2e33', glass: '1d2328',
  rows: [
    { y0: 0.55, y1: 2.9, cols: [0.9, 2.55, 4.2], w: 0.95, arch: 0.4, rows: 4, paneO: { colour: '2b2e33', arched: 0.4 } },
    { y0: 3.7, y1: 6.0, cols: [0.9, 2.55, 4.2], w: 0.95, arch: 0.4, rows: 5, paneO: { colour: '2b2e33', arched: 0.4 } },
  ],
  roof: { y0: 6.95, y1: 7.64, diep: 7, col: SLATE, uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.04, 6.6, 0, c.R + 0.04, 6.98, WALL + 0.2, 'd4d2cc'); // lijst onder de goot
    k.block(c.L + 0.01, 0, 0, c.R - 0.01, 0.5, WALL + 0.05, '3a3d40'); // plint
  },
});

const delen = [
  { knoop: 'h15-voor', bag: '0014100010927703', gevel: g15 },
  { knoop: 'h17-voor', bag: '0014100010948954', gevel: g17 },
  { knoop: 'h19a-voor', bag: '0014100010917778', gevel: g19 },
  { knoop: 'h20-voor', bag: '0014100010932316', gevel: g20 },
  { knoop: 'h22-voor', bag: '0014100010946345', gevel: g22 },
];
save('haddingestraat-3', k, delen, { bron: 'docs/panden/haddingestraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
