// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turfsingel, plak 3 (noordwand van de singel, gevels kijken naar het noorden/zuiden): 21, 19, 17. Van links naar rechts gezien vanaf de straat: 21 (oost) → 19 → 17 (west).
// Niet gebakken: 23, 20a/b, 22/30 (geen foto). Bakken: node scripts/bake/turfsingel-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/turfsingel-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'f2eee2', ZWART = '1d1f22';
const L0 = 0.01;

// ── Turfsingel 19 (BAG 0014100010913436, 6,7 m; RCE 18702, 18e eeuw): rode baksteen, twee hoge ramen met witte omlijsting + zwarte roedeverdeling (beneden 2x3 ruiten), drie ramen boven (15-ruits),
//    deur met ovaal bovenlicht rechts, blauwgrijze plint, pannendak. Gezien: Commons 'Groningen Turfsingel 195.JPG' (CC BY-SA 3.0 nl, 2010-10, frontaal, klimop over het midden: ramen en indeling zichtbaar).
//    Kleur gemeten (bewolkt): vak 130,830,140,350, --wb 326,760,14,300 (wit kozijn, zelfde licht) → baksteen #b08f82 (muur is voegrijk: lineair gemiddelde); plint 130,2090,150,45 → #769099; deur 1377,1712,180,250 → #605b63; dak 640,390,350,100 → #c3c6a1.
//    Wit kozijn, zwarte roeden en glas: geschat. Eave en nok uit de foto (px/m via de gevelbreedte): geschat. ──
const g19 = gevel('0014100010913436', [28.6, -299.2], [22.1, -297.6]);
huis(k, {
  knoop: 't19-voor', W: g19.breedte, mat: 'baksteen', col: 'b08f82', eave: 6.4, winCol: WIT, glass: '1b2428',
  rows: [
    { y0: 0.45, y1: 3.25, cols: [1.65, 3.75], w: 1.35, rows: 3, paneO: { colour: WIT, glass: '1b2428', cols: 2, frame: 0.1, bar: 0.05 } },
    { y0: 4.35, y1: 6.2, cols: [1.4, 3.65, 5.8], w: 0.95, rows: 5, paneO: { colour: WIT, glass: '1b2428', cols: 3, frame: 0.08, bar: 0.04 } },
  ],
  roof: { y0: 6.45, y1: 8.4, diep: 6, col: 'c3c6a1', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 0.45, WALL + 0.04, '769099'); // blauwgrijze plint
    // deur met witte omlijsting en ovaal bovenlicht, rechts
    const dx = c.s(6.05);
    k.mat('schrijnwerk');
    k.block(dx - 0.55, 0, WALL, dx + 0.55, 3.45, WALL + 0.07, WIT);
    k.block(dx - 0.42, 0.05, WALL + 0.07, dx + 0.42, 2.35, WALL + 0.1, '605b63'); // deur
    k.block(dx - 0.42, 2.4, WALL + 0.07, dx + 0.42, 3.3, WALL + 0.09, ZWART); // bovenlicht (ovaal-ornament niet getekend)
    k.mat('glas').add([[dx - 0.34, 2.46, WALL + 0.1], [dx + 0.34, 2.46, WALL + 0.1], [dx + 0.34, 3.24, WALL + 0.1], [dx - 0.34, 3.24, WALL + 0.1]], [[0, 1, 2, 3]], '1b2428');
    k.mat('natuursteen').block(dx - 0.6, 0, WALL, dx + 0.6, 0.2, WALL + 0.3, '7a7c80'); // stoep
  },
});

// ── Turfsingel 21 (BAG 0014100010906488, 5,2 m, h 9,85 m, 1860): alleen de rechterrand (±1 m) gezien op de foto van 19: rode baksteen met witte kroonlijst en console (bladmotief) naast 19, regenpijp.
//    Kleur gemeten (bewolkt): vak 4,1200,45,400, --wb 326,760,14,300 (zelfde foto als 19) → #c7b0a8 (smalle strook; lineair gemiddelde met veel voeg).
//    Venster-indeling (2 assen, 2 lagen), hoogte en dak: geschat (BAG-hoogte 9,85 m; hellend leien dak zichtbaar linksboven op de foto). ──
const g21 = gevel('0014100010906488', [33.7, -300.4], [28.6, -299.2]);
huis(k, {
  knoop: 't21-voor', W: g21.breedte, mat: 'baksteen', col: 'c7b0a8', eave: 7.6, winCol: WIT, glass: '1b2428',
  rows: [
    { y0: 0.55, y1: 3.2, cols: [1.4, 3.8], w: 1.25, rows: 4, paneO: { colour: WIT, glass: '1b2428', cols: 2 } },
    { y0: 4.55, y1: 6.7, cols: [1.4, 3.8], w: 1.15, rows: 4, paneO: { colour: WIT, glass: '1b2428', cols: 2 } },
  ],
  cornice: { y: 7.5, col: 'e6e1d3', big: 1.0 },
  roof: { y0: 7.6, y1: 9.9, diep: 7, col: '2f3338', uit: 0.3 },
});

// ── Turfsingel 17 (BAG 0014100010909160, 16,9 m, h 9,45 m, 1953): alleen de linkerrand (±1,2 m) gezien op de foto van 19: wit gepleisterde bovenbouw met bruin overstek, onder een donkergrijze portaallijst met bakstenen ruitpatroon en glasstenen.
//    Kleur gemeten (bewolkt): bovenbouw vak 1700,150,170,300, --wb 326,760,14,300 → #dde3dc (bijna wit: overbelicht-verdacht, geschat); ruitwerk 1740,1430,110,200 → #a19a9a; overstek 1540,100,350,70 → #a29ea7 (bevat lucht, verworpen: bruin geschat).
//    Hele gevel (5 assen, hoogtes, portaal in het midden) geschat. ──
const g17 = gevel('0014100010909160', [22.1, -297.6], [5.7, -293.6]);
huis(k, {
  knoop: 't17-voor', W: g17.breedte, mat: 'pleister', col: 'dde3dc', eave: 8.2, winCol: '3a3d42', glass: '1b2428',
  rows: [
    { y0: 4.1, y1: 6.2, cols: [1.8, 4.6, 7.4, 10.2, 13.0, 15.2], w: 1.2, rows: 3, paneO: { colour: '3a3d42', glass: '1b2428', cols: 2 } },
  ],
  roof: { y0: 8.3, y1: 9.45, diep: 7, col: '5a4638', uit: 0.35 },
  extra: (c) => {
    k.mat('baksteen').block(c.L + L0, 0, 0, c.R - L0, 3.6, WALL + 0.05, 'a19a9a'); // onderbouw met ruitpatroon (patroon niet getekend)
    k.mat('schrijnwerk').block(c.L + L0, 3.6, 0, c.R - L0, 3.95, WALL + 0.12, '4a4d52'); // donkergrijze lijst
    k.block(c.L + L0, 8.2, 0, c.R - L0, 8.6, WALL + 0.35, '5a4638'); // bruin overstek (geschat)
    k.pane(c.s(9.0), 0.1, 3.3, 3.0, { z: WALL + 0.06, colour: '3a3d42', glass: '14181a', cols: 3, rows: 1, frame: 0.1, depth: 0.1 }); // portaal/garagedeur
  },
});

const delen = [
  { knoop: 't21-voor', bag: '0014100010906488', gevel: g21 },
  { knoop: 't19-voor', bag: '0014100010913436', gevel: g19 },
  { knoop: 't17-voor', bag: '0014100010909160', gevel: g17 },
];
save('turfsingel-3', k, delen, { bron: 'docs/panden/turfsingel-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
