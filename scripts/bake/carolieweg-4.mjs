// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Carolieweg, plak 4: alleen het hoekpand Herestraat 68 / Carolieweg 1a-1b (BAG 0014100010903927, west- en noordgevel). 15 (…913556), 14 (Hema, …930338), 3 (…909225) en …925005 niet gebakken: geen bruikbare foto.
// Bakken: node scripts/bake/carolieweg-4.mjs. Bronnen, gemeten kleuren: docs/panden/carolieweg-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, rect, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;

// ── Herestraat 68 / Carolieweg 1a-1b (BAG 0014100010903927, BAG h 12,49; kern 1450 volgens BAG, de gevels zijn 20e-eeuws): hoekpand in crème stuc, drie lagen, donkergroene kroonlijst/goot en een oranje tegelschilddak; westgevel (Herestraat, 5,3 m): drie hoge ramen met donkere kozijnen boven drie kleinere witte ramen, winkel 'pieces' (zwarte fascia, witte letters); noordgevel (Carolieweg, 16,9 m): rij smalle hoge ramen en kleine zolderramen boven winkelpui.
//    Kleur: Mapillary 130815232423617 (2018-09-04, zon, telefoon, ICC sRGB): crème stuc westgevel (zonzijde) vak 984,416,115,19 `--zon` → klemt (#f8ffed, gemiddelde in de foto #dbdac9): GESCHAT #efeee0 (geen wit kozijn ≥ 8 px, dus geen wb); noordgevel (schaduwzijde) zelfde verf: zelfde hex; dak vak 975,135,80,25 `--zon` → #bf8d7d (10 % overbelicht: geschat); groene kroonlijst te smal: #2c4a40 GESCHAT.
//    Westgevel schuin (±35°) gezien van de overkant op de Herestraat; noordgevel grazend (Mapillary 2018) en zwart-wit (RCE 20092174, 1980: alleen indeling); verdelingen, hoogtes en deuren geschat. ──
const gW = gevel('0014100010903927', [129.8, 392.0], [132.0, 396.8]); // westzijde (Herestraat): vrij, geen buurpand
const gN = gevel('0014100010903927', [129.8, 392.0], [144.9, 384.4]); // noordzijde (Carolieweg), 16,9 m: vrij; de zuidzijde is de gedeelde muur met 906610
const STUC = 'efeee0', GROEN = '2c4a40', DONKER = '1f2a26', WIT = 'f2f0ea', DAK = 'bf8d7d', FASCIA = '1b1b1b';
const EAVE = 9.45;

const kroon = (c) => {
  k.mat('schrijnwerk').block(c.L - 0.1, EAVE - 0.05, 0, c.R + 0.1, EAVE + 0.4, WALL + 0.5, GROEN);
};
const ramen = (axen, w) => [
  { y0: 4.2, y1: 6.95, cols: axen, w, rows: 5, sill: false, paneO: { colour: DONKER, cols: 1 } },
  { y0: 7.75, y1: 8.85, cols: axen, w, rows: 2, sill: false, paneO: { colour: WIT, cols: 2 } },
];

// westgevel
huis(k, {
  knoop: 'h68-west', W: gW.breedte, mat: 'pleister', col: STUC, eave: EAVE, winCol: WIT, glass: '1d2328', puiH: 3.95,
  rows: ramen([1.1, 2.65, 4.2], 1.1),
  roof: { y0: EAVE + 0.4, y1: 12.3, diep: 5, col: DAK, uit: 0.5 },
  pui: (c) => {
    k.mat('pleister').slab(rect(c.L + L0 + 0.003, 0, c.R - L0 - 0.003, 3.947), 0, WALL, STUC, { holes: [rect(c.s(0.35), 0.15, c.s(c.W - 0.35), 3.2)] });
    k.mat('schrijnwerk');
    k.pane(c.s(c.W / 2), 0.15, 3.2, c.W - 0.7, { z: WALL - 0.08, frame: 0.08, depth: 0.1, colour: FASCIA, glass: '2a2622', cols: 3, rows: 2 });
    k.block(c.L + 0.05, 3.2, WALL, c.R - 0.05, 3.95, WALL + 0.06, FASCIA);
    merkBord(k, 'Pieces', { x: c.s(c.W / 2), y: 3.3, z: WALL + 0.06, w: 3.0, h: 0.55, tekst: 'pieces', bord: false, fg: 'f4f4f0', frac: 0.8 });
  },
  extra: (c) => kroon(c),
});

// noordgevel
huis(k, {
  knoop: 'h68-noord', W: gN.breedte, mat: 'pleister', col: STUC, eave: EAVE, winCol: WIT, glass: '1d2328', puiH: 3.95,
  rows: ramen([0.9, 2.65, 4.4, 6.15, 7.9, 9.65, 11.4, 13.15, 14.9], 0.85),
  roof: { y0: EAVE + 0.4, y1: 12.3, diep: 4, col: DAK, uit: 0.5 },
  pui: (c) => {
    const bays = [[0.4, 3.9], [4.3, 8.0], [8.4, 12.2], [12.6, 15.4]];
    k.mat('pleister').slab(rect(c.L + L0 + 0.003, 0, c.R - L0 - 0.003, 3.947), 0, WALL, STUC, { holes: bays.map(([a, b]) => rect(c.s(a), 0.15, c.s(b), 3.2)) });
    k.mat('schrijnwerk');
    for (const [a, b] of bays) k.pane(c.s((a + b) / 2), 0.15, 3.2, b - a, { z: WALL - 0.08, frame: 0.08, depth: 0.1, colour: FASCIA, glass: '2a2622', cols: Math.round((b - a) / 1.3), rows: 2 });
    k.block(c.L + 0.05, 3.2, WALL, c.R - 0.05, 3.95, WALL + 0.06, FASCIA);
  },
  extra: (c) => kroon(c),
});

const delen = [
  { knoop: 'h68-west', bag: '0014100010903927', gevel: gW },
  { knoop: 'h68-noord', bag: '0014100010903927', gevel: gN },
];
save('carolieweg-4', k, delen, { bron: 'docs/panden/carolieweg-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
