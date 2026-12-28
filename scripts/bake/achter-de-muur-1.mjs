// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Achter de Muur / Poelestraat 35, plak 1: wit blok (BAG 0014100022188606, zuidgevel), Poelestraat 35-4 (café-pand, oostgevel), Poelestraat 35-3 (steegwand, noordgevel).
// Bakken: node scripts/bake/achter-de-muur-1.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/achter-de-muur-1.md.
// Assen per knoop: x rechts gezien vanaf de straat/steeg (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'e8e6dd';

// ── BAG 0014100022188606 (22,8 m zuidgevel, BAG h 12,9): wit gepleisterd/betimmerd blok met drie rijen glazen-bouwstenen-ramen (grijs), donkere plint, plat dak.
//    Kleur: wit geklemd in de zon (hex > #ffffff, fotokleur 'LET OP') → **geschat** #d9d8d2; glasbouwsteen vak 1480,160,40,40 --zon → #596c7e. Foto Mapillary 3234746616752777 (2018-09-04, ±21 m, 20°).
//    Rijen/kolommen uit de foto (ruiten ≈ 2,0 × 1,9 m, hart op hart ≈ 4,5 m, drie rijen om ≈ 3,9 m); begane grond onzichtbaar achter een bus: geschat gesloten. ──
const g1 = gevel('0014100022188606', [345.7, 186.8], [367.9, 181.6]);
huis(k, {
  knoop: 'adm1-voor', W: g1.breedte, mat: 'pleister', col: 'd9d8d2', eave: 12.9, winCol: '9a9ea2', glass: '596c7e',
  rows: [4.1, 8.0, 11.9].map((c) => ({ y0: c - 0.95, y1: c + 0.95, cols: [6.9, 11.4, 15.9, 20.4], w: 2.0, rows: 4, sill: false, paneO: { colour: '9a9ea2', cols: 4, frame: 0.1 } })),
  roof: { y0: 12.9, y1: 13.2, diep: 3, col: '6b6e72', uit: 0.15 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.6, WALL + 0.05, '3a3b3e'); // donkere plint
  },
});

// ── Poelestraat 35-4 (BAG 0014100010953833, oostgevel 10,8 m, BAG h 12,3): café-pand, begane grond in donkerrood graniet met glasbouwband en café-ramen, witte band, drie lagen rode baksteen met witte ramen en twee Franse balkons rechts.
//    Kleur gemeten: Mapillary 209706280734481 (2018-09-04 15:10, oostgevel = schaduw): baksteen vak 358,150,35,100 → #816257, graniet vak 20,430,100,60 → #62504b (pijler 668,500,20,150: #8f7a6c) met --schaduw --wit 220,110,10,150 (wit raamkozijn). Hoogteverdeling en asverdeling uit de schuine foto (±45°): geschat. ──
const g2 = gevel('0014100010953833', [334.3, 191.4], [330.4, 181.3]);
const rows2 = [5.6, 8.4, 11.1].map((c) => ({ y0: c - 0.75, y1: c + 0.8, cols: [1.2, 3.3, 5.3, 7.3, 9.4], w: 1.25, rows: 2, paneO: { colour: WIT, cols: 1, frame: 0.09 } }));
huis(k, {
  knoop: 'ps354-voor', W: g2.breedte, mat: 'baksteen', col: '816257', eave: 12.2, winCol: WIT, glass: '1d2328', puiH: 3.9,
  rows: rows2,
  roof: { y0: 12.3, y1: 13.3, diep: 8, col: '4c4f55', uit: 0.2 },
  pui: (c) => {
    k.mat('natuursteen').slab([[c.L, 0], [c.R, 0], [c.R, 3.9], [c.L, 3.9]], 0, WALL, '62504b', { holes: [] });
    k.mat('glas').block(c.s(0.6), 3.0, WALL, c.s(6.4), 3.6, WALL + 0.03, '5b6670'); // glasbouwband
    k.mat('schrijnwerk').block(c.s(0.5), 0.6, WALL, c.s(4.3), 2.9, WALL + 0.05, WIT); k.block(c.s(0.6), 0.7, WALL + 0.05, c.s(4.2), 2.8, WALL + 0.08, '1d2328'); // café-raam links
    k.block(c.s(5.0), 0.7, WALL, c.s(6.5), 2.8, WALL + 0.05, WIT); k.block(c.s(5.1), 0.8, WALL + 0.05, c.s(6.4), 2.7, WALL + 0.08, '1d2328'); // café-raam 'Streetlife'
    k.block(c.s(9.0), 0, WALL, c.s(9.9), 2.5, WALL + 0.05, WIT); k.block(c.s(9.1), 0, WALL + 0.05, c.s(9.8), 2.4, WALL + 0.08, '1d2328'); // deur rechts
  },
  extra: (c) => {
    k.mat('pleister').block(c.L, 3.9, 0, c.R, 4.3, WALL + 0.06, WIT); // witte band boven de begane grond
    for (const x of [9.4]) { // Frans balkon: hekwerk voor het raam op de 2e en 3e laag
      for (const y0 of [7.7, 10.4]) k.mat('schrijnwerk').block(c.s(x) - 0.75, y0, WALL, c.s(x) + 0.75, y0 + 1.0, WALL + 0.14, 'dcdad2');
    }
  },
});

// ── Poelestraat 35-3 (BAG 0014100010932607, noordgevel aan de steeg Achter de Muur, ±20,4 m, BAG h 12,4): steegwand van roodbruin geschilderd baksteen, vier lagen, ingang met brievenbussen onder een luifel, hoge blinde boogramen.
//    Kleur: Mapillary 511385306878551 (2018-09-04, in de steeg, schaduw; geen wit kozijn in dezelfde schaduw) → fotogemiddelde vak 360,500,60,200 = #483530: **geschat** (donkerder dan de muur in spelzon); gebruikt #6a4a42. Foto zeer schuin (±4°/30°): assen, raamverdeling en toewijzing van de wand aan dit BAG-pand geschat. ──
const g3 = gevel('0014100010932607', [327.9, 174.0], [308.6, 180.6]);
huis(k, {
  knoop: 'ps353-voor', W: g3.breedte, mat: 'baksteen', col: '6a4a42', eave: 12.0, winCol: '3a3236', glass: '1d2328',
  rows: [
    { y0: 4.2, y1: 6.4, cols: [6.0, 9.6, 13.2, 16.8], w: 1.1, arch: 0.4, rows: 3, sill: false, paneO: { colour: '3a3236', arched: 0.4 } },
    { y0: 7.8, y1: 10.0, cols: [6.0, 9.6, 13.2, 16.8], w: 1.1, arch: 0.4, rows: 3, sill: false, paneO: { colour: '3a3236', arched: 0.4 } },
  ],
  roof: { y0: 12.0, y1: 12.6, diep: 4, col: '4c4f55', uit: 0.15 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(2.2) - 1.3, 0, WALL, c.s(2.2) + 1.3, 3.2, WALL + 0.05, '1f2a22'); // ingang met brievenbussen
    k.block(c.s(2.2) - 1.5, 3.2, 0, c.s(2.2) + 1.5, 3.35, WALL + 0.9, 'c9bba8'); // luifel
  },
});

const delen = [
  { knoop: 'adm1-voor', bag: '0014100022188606', gevel: g1 },
  { knoop: 'ps354-voor', bag: '0014100010953833', gevel: g2 },
  { knoop: 'ps353-voor', bag: '0014100010932607', gevel: g3 },
];
save('achter-de-muur-1', k, delen, { bron: 'docs/panden/achter-de-muur-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
