// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hardewikerstraat, plak 4: nr. 35 (noordzijde), 42-58 (zuidzijde, bouwjaar 1987), 41 (noordzijde, hoek Oude Boteringestraat 73) en Oude Boteringestraat 71 (zuidzijde, hoekpand; Hardewikerstraatgevel).
// Niet gebakken: 39 (Corneliagasthuis, 0014100010934581): geen foto. Bakken: node scripts/bake/hardewikerstraat-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/hardewikerstraat-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const L0 = 0.01;
const bays = (n, x0, step) => Array.from({ length: n }, (_, i) => +(x0 + i * step).toFixed(2));

// ── Hardewikerstraat 35 (BAG 0014100010951533, 5,5 m, h 10,05 m, gem. monument 1700): okerbeige gestucte gevel met rustica-voegen, ochergele lijsten en kozijnen, grijze plint, kroonlijst.
//    Onder: groot raam met jaloezie (wit folie onder) links, groene deur met bovenlicht rechts; boven twee ramen met glas-in-lood bovenlicht.
//    Gezien: Mapillary 495454458166475 en 132645582242496 (2018-09-04, zon, schuin 49°, 3-5 m): indeling gezien, maten geschat (pose-drift).
//    Kleur gemeten (zonfoto, geen wb: geen neutraal vlak in dezelfde zon; het witte folie ligt achter glas): muur vak 1770,290,60,100 --zon → #cbba92; kozijnen/lijsten vak 1738,560,12,150 --zon → #baac7c; plint vak 1580,770,130,60 --zon → #373c43. ──
const g35 = gevel('0014100010951533', [-178.1, -188.6], [-173.1, -190.9]);
huis(k, {
  knoop: 'hw35-voor', W: g35.breedte, mat: 'pleister', col: 'cbba92', eave: 8.1, winCol: 'baac7c', glass: '1f282c',
  rows: [
    { y0: 1.0, y1: 3.4, cols: [1.45], w: 1.9, rows: 4, paneO: { colour: 'baac7c', glass: '2a2c2a', cols: 1 } },
    { y0: 4.7, y1: 7.2, cols: [1.45, 4.0], w: 1.25, rows: 4, paneO: { colour: 'baac7c', glass: '1f282c', cols: 2 } },
  ],
  cornice: { y: 8.0, col: 'baac7c', big: 1.2 },
  roof: { y0: 8.1, y1: 10.05, diep: 8, col: '2a2e33', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 0.85, WALL + 0.04, '373c43'); // plint
    const dx = c.s(4.0);
    k.mat('schrijnwerk');
    k.block(dx - 0.62, 0, WALL, dx + 0.62, 3.75, WALL + 0.06, 'baac7c'); // omlijsting
    k.block(dx - 0.5, 0.15, WALL + 0.06, dx + 0.5, 2.7, WALL + 0.09, '23382c'); // groene deur (kleur geschat)
    k.block(dx - 0.5, 2.75, WALL + 0.06, dx + 0.5, 3.65, WALL + 0.08, '2a2c2a'); // bovenlicht
  },
});

// ── Hardewikerstraat 42-58 (BAG 0014100010958684, 34,5 m, h 8,7 m, 1987; Pausgang 10a/e/k): lange noordgevel van drie lagen: beige 'steenstrip'-paneel (ruw gestructureerd) met lichtgrijs-lila kozijnen en hoge etalage-/trappenhuisramen.
//    Gezien: Mapillary 132645582242496 en 495454458166475 (2018-09-04, grazend, in de schaduw): bays, ramen en kleur zichtbaar over de eerste ±12 m; de rest door herhaling geschat.
//    Kleur gemeten (schaduw/bewolkt-modus): vak 60,700,300,300, --wb 700,1180,200,90 (grijze stoeptegels in dezelfde schaduw; geen wit kozijn aanwezig) → fotogemiddelde #625751 (zonder wb #5f5854; ander vak 60,380,200,200: #675c56); de muur ligt in de schaduw (noordgevel): hex = `hexUitFoto('#625751', LICHT.schaduw)` = **#9c877b** (rest 0). ──
const g4258 = gevel('0014100010958684', [-194.3, -174.8], [-162.8, -188.8]);
huis(k, {
  knoop: 'hw42-58-voor', W: g4258.breedte, mat: 'pleister', col: '9c877b', eave: 8.7, winCol: '8a8794', glass: '20282c',
  rows: [
    { y0: 0.6, y1: 2.9, cols: bays(12, 1.7, 2.75), w: 1.25, rows: 3, paneO: { colour: '8a8794', glass: '20282c', cols: 1 } },
    { y0: 3.5, y1: 5.8, cols: bays(12, 1.7, 2.75), w: 1.25, rows: 3, paneO: { colour: '8a8794', glass: '20282c', cols: 1 } },
    { y0: 6.3, y1: 8.1, cols: bays(12, 1.7, 2.75), w: 1.25, rows: 2, paneO: { colour: '8a8794', glass: '20282c', cols: 1 } },
  ],
  roof: { y0: 8.8, y1: 9.2, diep: 6, col: '4a4d52', uit: 0.15 },
});

// ── Hardewikerstraat 41 (BAG 0014100010933660, 19,7 m, h 11,27 m; hoek Oude Boteringestraat 73, RCE 18626: onderkelderd hoekpand met verdieping): wit gestucte gevel met rustica-voegen, zwarte plint, keldervensters met zwarte kozijnen, hoge ramen met grijze lateien, forse kroonlijst.
//    Gezien: Mapillary 222350375934686 (2018-08/09, rechter gevel, schuin, in de zon en deels in schaduw): kleur, kozijnen en kroonlijst; assen/aantal geschat.
//    Kleur gemeten: schaduwdeel van de muur, vak 1580,380,100,150 --wb 672,90,22,100 (wit kozijn van 71, andere gevel maar zelfde foto en vergelijkbaar licht) → fotogemiddelde #d4d0c8 (tweede vak #d9d3c9), maar teruggerekend naar de schaduw geeft dat #ffffff (rest 62: buiten bereik, bijlicht) en het zonvlak (1440,300,110,200) is geklipt (L 0,97): overbelicht, dus **geschat**: wit stucwerk #efe9dc. ──
const g41 = gevel('0014100010933660', [-201.6, -178.4], [-219.6, -170.5]);
huis(k, {
  knoop: 'hw41-voor', W: g41.breedte, mat: 'pleister', col: 'efe9dc', eave: 9.5, winCol: 'e8e4d6', glass: '1b2428',
  rows: [
    { y0: 0.3, y1: 1.0, cols: bays(7, 1.5, 2.75), w: 1.0, rows: 2, sill: false, paneO: { colour: '1d1f22', glass: '1b2428', cols: 2, frame: 0.06 } },
    { y0: 2.3, y1: 5.0, cols: bays(7, 1.5, 2.75), w: 1.25, rows: 4, paneO: { colour: '1d1f22', glass: '1b2428', cols: 2 } },
    { y0: 6.0, y1: 8.7, cols: bays(7, 1.5, 2.75), w: 1.25, rows: 4, paneO: { colour: '1d1f22', glass: '1b2428', cols: 2 } },
  ],
  cornice: { y: 9.35, col: 'e8e4d6', big: 1.5 },
  roof: { y0: 9.5, y1: 11.27, diep: 8, col: '2c3038', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 0.5, WALL + 0.04, '2b2d30'); // zwarte plint (kleur geschat)
  },
});

// ── Oude Boteringestraat 71 (BAG 0014100010948859, 23,6 m Hardewikerstraatgevel, h 11,81 m; RCE 18625: onderkelderd hoekpand met verdieping en lage zolderverdieping onder zadeldak met voorschild, bordes, omlijste ingang):
//    crèmekleurig gestuct met rustica-voegen (grote platen), witte kozijnen met omlijsting, ventilatieroosters op de kelder.
//    Gezien: Mapillary 222350375934686 (linker gevel, grazend, in de schaduw): maten, voegen en kozijnen op de eerste ±8 m; de rest geschat.
//    Kleur gemeten (schaduw/bewolkt-modus): vak 100,800,300,250, --wb 672,90,22,100 (wit kozijn, zelfde schaduw) → fotogemiddelde #8c857b (zonder wb #86867c; ander vak 120,1300,250,150: #817a72); noordgevel in de schaduw: `hexUitFoto('#8c857b', LICHT.schaduw)` = **#e6d0ba** (rest 0). ──
const g71 = gevel('0014100010948859', [-215.9, -165.4], [-194.2, -174.6]);
huis(k, {
  knoop: 'ob71-hw', W: g71.breedte, mat: 'pleister', col: 'e6d0ba', eave: 9.4, winCol: 'e8e4d6', glass: '1b2428',
  rows: [
    { y0: 0.4, y1: 1.2, cols: bays(8, 1.6, 2.9), w: 0.9, rows: 2, sill: false, paneO: { colour: 'e8e4d6', glass: '1b2428', cols: 2, frame: 0.06 } },
    { y0: 2.3, y1: 5.1, cols: bays(8, 1.6, 2.9).filter((x) => x !== 13.2), w: 1.3, rows: 4, paneO: { colour: 'e8e4d6', glass: '1b2428', cols: 2 } },
    { y0: 6.2, y1: 8.8, cols: bays(8, 1.6, 2.9), w: 1.3, rows: 4, paneO: { colour: 'e8e4d6', glass: '1b2428', cols: 2 } },
  ],
  cornice: { y: 9.25, col: 'e8e4d6', big: 1.3 },
  roof: { y0: 9.4, y1: 11.81, diep: 9, col: '3a3e44', uit: 0.3 },
  extra: (c) => {
    const dx = c.s(13.2);
    k.mat('natuursteen').block(dx - 1.0, 0, WALL, dx + 1.0, 1.9, WALL + 1.1, '8d8a82'); // bordes met trap (geschat)
    k.mat('schrijnwerk');
    k.block(dx - 0.7, 1.9, WALL, dx + 0.7, 5.3, WALL + 0.07, 'e8e4d6'); // omlijste ingang
    k.block(dx - 0.55, 2.0, WALL + 0.07, dx + 0.55, 4.4, WALL + 0.1, '23382c'); // deur (kleur geschat)
    k.block(dx - 0.55, 4.45, WALL + 0.07, dx + 0.55, 5.2, WALL + 0.09, '1d1f22'); // bovenlicht
  },
});

const delen = [
  { knoop: 'hw35-voor', bag: '0014100010951533', gevel: g35 },
  { knoop: 'hw42-58-voor', bag: '0014100010958684', gevel: g4258 },
  { knoop: 'hw41-voor', bag: '0014100010933660', gevel: g41 },
  { knoop: 'ob71-hw', bag: '0014100010948859', gevel: g71 },
];
save('hardewikerstraat-4', k, delen, { bron: 'docs/panden/hardewikerstraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
