// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Ebbingestraat, plak 7 (agent oe67). Oostwand (oneven, gevels kijken naar het westen; links = noord): 47, 45.
// Westwand (even, gevels kijken naar het oosten; links = zuid): 44, 42, 40 (Weeshuisgang 5a), 38 (Weeshuisgang 5).
// Bakken: node scripts/bake/oude-ebbingestraat-7.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oude-ebbingestraat-7.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { zuinigePane, WALL, roofBack } from './huisKit.mjs';
import { huisBanden, erker } from './oe67Kit.mjs';
import { loadMerkFonts } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const SLATE = '4f535a', WIT = 'f2f2f2', GRIJS = '9d9e9a', BAND = '67696e';
const doek = (x0, x1, y0, z0, y1, z1, col) => k.add([[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);

// ── Oude Ebbingestraat 47 (BAG 0014100010920498, 7,47 m, BAG h 12,04; 1904): bestaat uit twee huizen: links (2,6 m) een smal bakstenen trapgeveltje met witte houten erker en groen Gulpener-zonnescherm, rechts (4,9 m) een bruinrode baksteengevel met drie rondboogvensters (witte kozijnen), witte kroonlijst, leien dak met dakkapel en beneden een etalage met tweede groen zonnescherm (café De Drie Uiltjes). Gevel staat op een hoge stoep (souterrain).
//    Kleur gemeten: Mapillary 284478333130198 (2012-08-04, zon, frontaal/schuin), baksteen rechts vak 1710,480,14,90 --zon → #655653 (gemiddeld #846c61; controle vak 1530,590,80,12 → #605453); smalle huis: GESCHAT = dezelfde baksteen; zonnescherm vak 1500,660,30,50 --zon → #1cada9. Geen wb.
//    Maten: ~60 px/m (arceren: uitsnede (1350,330), links px 165 voor het rechterhuis; y = (922-py)/62). ──
const g47 = gevel('0014100010920498', [-7.7, -132.7], [-4.6, -125.9]);
const BR47 = '655653';
huisBanden(k, {
  knoop: 'oe47-voor', W: g47.breedte, mat: 'baksteen', winCol: WIT, glass: '1d2328', sillCol: 'c9c4ba',
  bands: [
    { y0: 0, y1: 1.5, col: '8b877f', mat: 'natuursteen' },
    { y0: 1.5, y1: 8.66, col: BR47, mat: 'baksteen' },
  ],
  gable: { pts: [[0, 8.66], [2.6, 8.66], [2.6, 9.3], [1.3, 11.1], [0, 9.3]], col: BR47, mat: 'baksteen' },
  rows: [
    { y0: 1.8, y1: 4.0, cols: [1.45], w: 1.5, rows: 3, paneO: { colour: '3a2f2a' } },
    { y0: 1.8, y1: 4.2, cols: [5.4], w: 2.3, rows: 3, sill: false, paneO: { colour: '3a2f2a', cols: 3 } },
    { y0: 1.8, y1: 4.0, cols: [3.3], w: 0.9, rows: 3, paneO: { colour: '3a2f2a' } },
    { y0: 5.5, y1: 7.6, cols: [3.15], w: 0.75, arch: 0.37, rows: 4, paneO: { colour: WIT, arched: 0.37 } },
    { y0: 5.5, y1: 7.6, cols: [4.2], w: 1.3, arch: 0.6, rows: 4, paneO: { colour: WIT, arched: 0.6 } },
    { y0: 5.5, y1: 7.6, cols: [5.3], w: 0.9, arch: 0.45, rows: 4, paneO: { colour: WIT, arched: 0.45 } },
  ],
  roof: { y0: 8.7, y1: 10.5, diep: 8, col: SLATE, uit: 0.2 },
  extra: (c) => {
    erker(k, c, 0.1, 2.5, 4.8, 8.2, 0.55, WIT, WIT, '2a3035');
    k.mat('pleister').block(c.s(2.6), 8.5, 0, c.R + 0.03, 8.78, WALL + 0.2, WIT); // witte kroonlijst
    k.mat('baksteen').block(c.s(3.0), 8.7, -1.2, c.s(4.1), 10.0, WALL + 0.1, BR47); // dakkapel
    k.pane(c.s(3.55), 8.9, 9.8, 0.75, { z: WALL + 0.11, colour: WIT, glass: '1d2328', cols: 2, rows: 2, frame: 0.05, depth: 0.05 });
    k.pane(c.s(0.85), 8.8, 9.35, 1.0, { z: WALL, colour: WIT, glass: '1d2328', cols: 3, rows: 1, frame: 0.05, depth: 0.05 }); // raam in het topgeveltje
    // groene zonneschermen (Gulpener), gezien
    doek(c.s(0.9), c.s(4.1), 4.3, WALL + 0.06, 2.95, WALL + 1.0, '1cada9');
    doek(c.s(4.0), c.R - 0.1, 4.3, WALL + 0.06, 3.9, WALL + 0.5, '1cada9');
    // stoep met trap
    k.mat('natuursteen');
    for (let i = 0; i < 4; i++) k.block(c.s(2.7), 0, WALL + 1.4 - 0.35 * (i + 1), c.s(3.9), 0.35 * (i + 1), WALL + 1.4 - 0.35 * i, '8b877f');
  },
});

// ── Oude Ebbingestraat 45 (BAG 0014100010913461, 7,4 m, BAG h 12,97; 1904, A.Th. van Elmpt, Art Nouveau): rode baksteen op souterrain met hoge stoep, houten voordeur rechts met bovenlicht, twee hoge boogramen met gestreepte zonneschermen beneden, drie ramen in een groep en een los raam boven, topgevel met witte zesruits dakkapel, leien dak; grijze natuursteen plint en lijsten, bakstenen ontlastingsbogen.
//    Kleur gemeten: Commons 'LG-Groningen- 168.JPG' (2013-09-08, CC BY-SA 3.0 nl), gevel in de schaduw op een zonfoto: vakken 447,490,27,90 en 683,550,50,90 --schaduw --wit 579,478,5,68 (wit kozijnstijl in dezelfde schaduw; anker #e4e6e8) → #83675c / #88685c, gemiddeld #86685d (controle met wit-vak 515,474,5,76: #86685d / #89695e). Bij herijking van --schaduw opnieuw rekenen.
//    Frontaal gezien (69,3 px/m op 1000 px breed; links px 262, grond py 1100; y = (1100-py)/69,3). ──
const g45 = gevel('0014100010913461', [-4.6, -125.9], [-1.6, -119.1]);
const BR45 = '86685d'; // gemeten, zie het commentaar hierboven
huisBanden(k, {
  knoop: 'oe45-voor', W: g45.breedte, mat: 'baksteen', winCol: WIT, glass: '1d2328', sillCol: '9a9086',
  bands: [
    { y0: 0, y1: 0.9, col: '6e6c68', mat: 'natuursteen' },
    { y0: 0.9, y1: 10.1, col: BR45, mat: 'baksteen' },
  ],
  gable: { pts: [[0.1, 10.1], [2.4, 12.8], [4.66, 10.1]], col: BR45, mat: 'baksteen' },
  rows: [
    { y0: 1.6, y1: 4.4, cols: [1.5, 3.3], w: 1.25, arch: 0.5, rows: 4, paneO: { colour: WIT, arched: 0.5 } },
    { y0: 0.95, y1: 3.55, cols: [6.19], w: 1.12, rows: 1, sill: false, paneO: { colour: '8a5a2a', glass: '6b4420', cols: 1 } },
    { y0: 3.95, y1: 4.85, cols: [6.1], w: 1.6, rows: 1, paneO: { colour: WIT, cols: 5 } },
    { y0: 5.9, y1: 8.3, cols: [1.23], w: 0.72, rows: 4, paneO: { colour: WIT } },
    { y0: 5.9, y1: 8.3, cols: [2.35], w: 0.86, rows: 4, paneO: { colour: WIT } },
    { y0: 5.9, y1: 8.3, cols: [3.53], w: 0.68, rows: 4, paneO: { colour: WIT } },
    { y0: 6.2, y1: 8.55, cols: [5.94], w: 1.32, rows: 4, paneO: { colour: WIT } },
  ],
  extra: (c) => {
    roofBack(k, c.s(4.66), c.R - 0.05, 10.1, 11.9, 9, SLATE, { uit: 0.2 });
    k.mat('natuursteen').block(c.L - 0.02, 4.95, 0, c.R + 0.02, 5.1, WALL + 0.06, '9a9086'); // lijst boven de beganegrond
    k.block(c.L - 0.02, 8.4, 0, c.R + 0.02, 8.55, WALL + 0.06, '9a9086');
    k.mat('pleister').block(c.s(1.6), 9.55, WALL, c.s(3.2), 10.65, WALL + 0.12, WIT); // dakkapelomlijsting in de top
    k.pane(c.s(2.4), 9.6, 10.6, 1.4, { z: WALL + 0.13, colour: WIT, glass: '1d2328', cols: 6, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('natuursteen');
    for (let i = 0; i < 4; i++) k.block(c.s(5.2), 0, WALL + 1.12 - 0.28 * (i + 1), c.s(7.0), 0.22 * (i + 1), WALL + 1.12 - 0.28 * i, '8b877f'); // stoep met trap
    for (const x0 of [0.87, 2.64]) doek(c.s(x0), c.s(x0 + 1.3), 4.9, WALL + 0.05, 4.2, WALL + 0.5, '9a8a6a'); // gestreepte zonneschermen (geschat)
  },
});

// ── Oude Ebbingestraat 44 (BAG 0014100010906501, front 6,0 m, BAG h 3,69; 1850): laag pand voor de doorgang naar de Weeshuisgang (achter nr. 46/42; de BAG is 33 m diep). GEHEEL GESCHAT: lage pleistergevel met brede etalage/poort.
//    Kleur: GESCHAT, grijze pleister als nr. 42 (#9d9e9a). Geen foto van deze gevel (de lage voorbouw is op geen enkele foto herkenbaar).
const g44 = gevel('0014100010906501', [-22.3, -127.2], [-25.4, -132.4]);
huisBanden(k, {
  knoop: 'oe44-voor', W: g44.breedte, mat: 'pleister', winCol: '3a3f45', glass: '1d2328',
  bands: [{ y0: 0, y1: 3.5, col: GRIJS, mat: 'pleister' }],
  rows: [{ y0: 0.4, y1: 2.9, cols: [1.7, 4.3], w: 2.0, rows: 3, sill: false, paneO: { colour: '3a3f45', cols: 3 } }],
  roof: { y0: 3.5, y1: 3.8, diep: 6, col: '3d3f44', uit: 0.15 },
});

// ── Oude Ebbingestraat 42 (BAG 0014100010906502, 6,0 m, BAG h 9,06; 1548 op de BAG, gevel van na de oorlog): wit/grijs gepleisterd, drie lagen, brede donkergrijze reclameband boven de glazen pui, grote ramen met witte kozijnen.
//    Kleur: Mapillary 963713157732753 (2020-06-09, dashcam, bewolkt, grazend), grijze wand vak 1430,320,40,130 --bewolkt --wb 1490,300,25,200 (wit paneel in hetzelfde licht) → #9d9e9a; bandkleur vak 1620,225,180,50 (zelfde wb) → #67696e. Alles GESCHAT (grazend, dashcam).
const g42 = gevel('0014100010906502', [-19.7, -121.8], [-22.3, -127.2]);
huisBanden(k, {
  knoop: 'oe42-voor', W: g42.breedte, mat: 'pleister', winCol: WIT, glass: '2a3035', sillCol: 'c9c4ba',
  bands: [
    { y0: 0, y1: 3.2, col: '3a3f45', mat: 'schrijnwerk' },
    { y0: 3.2, y1: 4.9, col: BAND, mat: 'pleister' },
    { y0: 4.9, y1: 8.6, col: GRIJS, mat: 'pleister' },
  ],
  rows: [
    { y0: 0.3, y1: 3.0, cols: [3.0], w: 5.4, rows: 2, sill: false, paneO: { colour: '3a3f45', cols: 4 } },
    { y0: 5.3, y1: 8.0, cols: [1.6, 4.4], w: 1.7, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 8.6, col: GRIJS, big: 0.8 },
  roof: { y0: 9.0, y1: 9.6, diep: 8, col: '3d3f44', uit: 0.15 },
});

// ── Oude Ebbingestraat 40 (BAG 0014100010913444, 7,0 m, BAG h 9,67; 1948, Weeshuisgang 5a): wederopbouw, grijs/beige gepleisterd, drie lagen, boven de pui een verticale rij erkervensters, platte kroon.
//    Kleur: Mapillary 963713157732753, grijze wand vak 1430,320,40,130 --bewolkt --wb 1490,300,25,200 → #9d9e9a (zelfde meting als 42; GESCHAT). Grazend gezien: ramen en erkers geschat.
const g40 = gevel('0014100010913444', [-19.4, -120.6], [-16.6, -114.2]);
huisBanden(k, {
  knoop: 'oe40-voor', W: g40.breedte, mat: 'pleister', winCol: WIT, glass: '2a3035', sillCol: 'c9c4ba',
  bands: [
    { y0: 0, y1: 3.4, col: '3a3f45', mat: 'schrijnwerk' },
    { y0: 3.4, y1: 9.3, col: GRIJS, mat: 'pleister' },
  ],
  rows: [
    { y0: 0.3, y1: 3.1, cols: [3.5], w: 6.0, rows: 2, sill: false, paneO: { colour: '3a3f45', cols: 5 } },
    { y0: 4.3, y1: 6.2, cols: [1.4, 3.5, 5.6], w: 1.2, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.9, y1: 8.8, cols: [1.4, 3.5, 5.6], w: 1.2, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 9.3, y1: 9.7, diep: 8, col: '3d3f44', uit: 0.2 },
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.03, 9.1, 0, c.R + 0.03, 9.35, WALL + 0.15, WIT);
  },
});

// ── Oude Ebbingestraat 38 (BAG 0014100010913445, 7,0 m, BAG h 9,54; 1948, Weeshuisgang 5): wederopbouw, beige gepleisterd, drie lagen met erkers, donkere pui.
//    Kleur: GESCHAT, zelfde grijze pleister (#9d9e9a). Mapillary 759457231405083 (2020-06-09, grazend) toont het blok alleen van heel schuin ver weg.
const g38 = gevel('0014100010913445', [-16.6, -114.2], [-13.8, -107.8]);
huisBanden(k, {
  knoop: 'oe38-voor', W: g38.breedte, mat: 'pleister', winCol: WIT, glass: '2a3035', sillCol: 'c9c4ba',
  bands: [
    { y0: 0, y1: 3.4, col: '3a3f45', mat: 'schrijnwerk' },
    { y0: 3.4, y1: 9.2, col: GRIJS, mat: 'pleister' },
  ],
  rows: [
    { y0: 0.3, y1: 3.1, cols: [3.5], w: 6.0, rows: 2, sill: false, paneO: { colour: '3a3f45', cols: 5 } },
    { y0: 4.3, y1: 6.2, cols: [1.4, 3.5, 5.6], w: 1.2, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.9, y1: 8.7, cols: [1.4, 3.5, 5.6], w: 1.2, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 9.2, y1: 9.6, diep: 8, col: '3d3f44', uit: 0.2 },
});

const delen = [
  { knoop: 'oe47-voor', bag: '0014100010920498', gevel: g47 },
  { knoop: 'oe45-voor', bag: '0014100010913461', gevel: g45 },
  { knoop: 'oe44-voor', bag: '0014100010906501', gevel: g44 },
  { knoop: 'oe42-voor', bag: '0014100010906502', gevel: g42 },
  { knoop: 'oe40-voor', bag: '0014100010913444', gevel: g40 },
  { knoop: 'oe38-voor', bag: '0014100010913445', gevel: g38 },
];
save('oude-ebbingestraat-7', k, delen, { bron: 'docs/panden/oude-ebbingestraat-7.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
