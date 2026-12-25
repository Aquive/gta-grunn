// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 7. Zuidwand (even, gevels kijken naar het noordwesten/water; links = noordoost): 48, 50, 52, 54. Noordwand (oneven, gevels kijken naar het zuidoosten; links = zuidwest): 45.
// (Noorderhaven 41 = BAG 0014100010916575 is al gebakken in zoutstraat-1.)
// Bakken: node scripts/bake/noorderhaven-7.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/noorderhaven-7.md.
// Assen per knoop: x rechts gezien vanaf de straat/het water (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

/** Driehoekige topgevel (punt) op de gevelrand: vlak + twee boorden. */
const punt = (c, mat, y0, top, col, boord, xTop = 0.5) => {
  const xt = c.L + (c.R - c.L) * xTop;
  k.mat(mat).slab([[c.L, y0], [c.R, y0], [xt, top]], 0, WALL, col);
  if (boord) {
    k.mat('natuursteen');
    k.add([[c.L - 0.05, y0 - 0.05, WALL + 0.02], [xt, top - 0.05, WALL + 0.02], [xt, top + 0.12, WALL + 0.02], [c.L - 0.05, y0 + 0.15, WALL + 0.02]], [[0, 1, 2, 3]], boord);
    k.add([[xt, top - 0.05, WALL + 0.02], [c.R + 0.05, y0 - 0.05, WALL + 0.02], [c.R + 0.05, y0 + 0.15, WALL + 0.02], [xt, top + 0.12, WALL + 0.02]], [[0, 1, 2, 3]], boord);
  }
};

// ── Noorderhaven 48 (BAG 0014100010946366, 6,2 m, BAG h 10,34; 1675): crème gestuct (blokvoegen) met spitse topgevel, vier vensters op de verdieping, drie in de top, twee deuren met bovenlichten, oker kozijnen en oker gevelboorden.
//    Kleur gemeten: Commons 'Groningen Noorderhaven 48' 20130501 (2700×5400 → 1920×3840, CC BY-SA 3.0, avondzon), muur vak 300,1815,1300,140 --zon --wb 1772,1500,14,240 (wit kozijn van de buur in dezelfde zon) → #d2aa88 (zonder wb #dca86e); oker kozijn vak 438,2010,12,500 --zon (dun, geen wb) → #ffbc49; deur vak 430,2900,150,450 → #141516.
//    Frontaal gezien (52 px/m: gevel 323 px = 6,2 m). ──
const g48 = gevel('0014100010946366', [-519.4, -40.7], [-524.6, -37.4]);
const OKER = 'ffbc49', CR48 = 'd2aa88', DEUR48 = '141516';
huis(k, {
  knoop: 'nh48-voor', W: g48.breedte, mat: 'pleister', col: CR48, eave: 8.65, winCol: OKER, glass: '1d2328',
  rows: [
    { y0: 0.96, y1: 3.65, cols: [2.53, 3.9], w: 0.9, rows: 5, paneO: { colour: OKER } },
    { y0: 4.33, y1: 6.67, cols: [1.22, 2.55, 3.9, 5.35], w: 0.85, rows: 4, paneO: { colour: OKER } },
    { y0: 7.9, y1: 8.9, cols: [2.0, 4.6], w: 0.78, rows: 3, paneO: { colour: OKER } },
    { y0: 7.6, y1: 9.1, cols: [3.27], w: 0.9, rows: 4, paneO: { colour: OKER } },
    { y0: 9.4, y1: 10.05, cols: [3.3], w: 0.5, rows: 1, sill: false, paneO: { colour: '2b3438' } },
  ],
  roof: { y0: 8.7, y1: 9.6, diep: 8, col: '5a4a42', uit: 0.15 },
  extra: (c) => {
    punt(c, 'pleister', c.R > 0 ? 8.65 : 8.65, 12.9, CR48, OKER);
    k.mat('baksteen').block(c.s(3.0), 12.3, WALL * 0.3, c.s(3.8), 13.7, WALL + 0.3, 'd2aa88'); // schoorsteen op de top
    for (const x of [1.06, 5.4]) { // deuren met bovenlicht in okerkleurige omlijsting
      k.mat('schrijnwerk').block(c.s(x) - 0.62, 0, WALL, c.s(x) + 0.62, 3.75, WALL + 0.05, OKER);
      k.block(c.s(x) - 0.46, 0, WALL + 0.05, c.s(x) + 0.46, 2.75, WALL + 0.09, DEUR48);
      k.pane(c.s(x), 2.82, 3.62, 0.9, { z: WALL + 0.06, colour: OKER, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    }
  },
});

// ── Noorderhaven 50 (BAG 0014100010949378, 5,9 m, BAG h 12,64; 1939 (ankers in de topgevel)): donkere baksteen, hoge tuitgevel met hoge ramen met witte kozijnen en twee boogvensters in de top, onder een kunsthandel (Peter ter Braak) met wit uithangbord.
//    Kleur gemeten: Commons 'Groningen Noorderhaven 48' 20130501, baksteen vak 1660,1600,90,340 --zon --wb 1772,1500,14,240 → #433937 (zonder wb #453830; Commons 2010 'Groningen Noorderhaven 48.jpg' staat tegen de zon in: schaduw, overbelicht, niet gebruikt).
//    Schuin en deels gezien (rechterbuur van 48); traveeën uit de foto van 2010, hoogtes uit de verhouding op 48 (55 px/m). ──
const g50 = gevel('0014100010949378', [-524.6, -37.4], [-529.5, -34.2]);
const BR50 = '433937', WIT = 'e8e6dd';
huis(k, {
  knoop: 'nh50-voor', W: g50.breedte, mat: 'baksteen', col: BR50, eave: 10.0, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 3.7, y1: 6.2, cols: [1.4, 2.55, 3.65, 4.75], w: 0.78, rows: 4, paneO: { colour: WIT } },
    { y0: 6.7, y1: 9.2, cols: [1.4, 2.55, 3.65, 4.75], w: 0.78, rows: 4, paneO: { colour: WIT } },
    { y0: 10.4, y1: 12.1, cols: [2.0, 3.55], w: 0.62, arch: 0.3, rows: 3, paneO: { colour: WIT, arched: 0.3 } },
    { y0: 12.5, y1: 13.2, cols: [2.8], w: 0.4, arch: 0.2, rows: 2, sill: false, paneO: { colour: WIT, arched: 0.2 } },
  ],
  roof: { y0: 10.05, y1: 11.2, diep: 9, col: '3a3638', uit: 0.15 },
  extra: (c) => {
    punt(c, 'baksteen', 10.0, 14.2, BR50, null);
    // kunsthandel: glazen pui met donkere kozijnen en wit bord
    k.mat('schrijnwerk').block(c.L + 0.35, 0.25, WALL, c.R - 0.25, 3.2, WALL + 0.05, '2a2d30');
    k.pane(c.s(2.95), 0.4, 2.55, 4.9, { z: WALL + 0.06, colour: '2a2d30', glass: '2b3438', cols: 4, rows: 2, frame: 0.06, depth: 0.05 });
    merkBord(k, 'kunsthandel', { x: c.s(3.0), y: 2.62, z: WALL + 0.06, w: 4.3, h: 0.62, tekst: 'kunsthandel', bord: true, bg: 'f2f2f2', fg: '2a2d30', font: 'archivo', frac: 0.5, bordDiepte: 0.06, pad: 0.3 });
    letters(k, 'Peter ter Braak', c.s(3.0), 3.0, WALL + 0.13, 2.6, 0.2, { font: 'archivo', colour: '7a2a2f', depth: 0.02 });
  },
});

// ── Noorderhaven 52 (BAG 0014100010913985, 9,8 m breed, BAG h 7,17; 1915): GEEN FOTO gevonden, geheel geschat: laag brede rijtjeswoning in baksteen, twee lagen, vier assen, deur in het midden.
//    Kleur: = nr. 50 (#433937), GESCHAT (geen foto van dit pand). ──
const g52 = gevel('0014100010913985', [-530.6, -33.6], [-538.8, -28.3]);
huis(k, {
  knoop: 'nh52-voor', W: g52.breedte, mat: 'baksteen', col: BR50, eave: 6.4, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 2.6, cols: [1.6, 3.5, 6.3, 8.2], w: 1.1, rows: 3, paneO: { colour: WIT } },
    { y0: 3.7, y1: 5.5, cols: [1.6, 3.5, 4.9, 6.3, 8.2], w: 1.0, rows: 3, paneO: { colour: WIT } },
  ],
  roof: { y0: 6.45, y1: 8.4, diep: 8, col: '3a3638', uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(4.9) - 0.55, 0, WALL, c.s(4.9) + 0.55, 2.7, WALL + 0.05, WIT);
    k.block(c.s(4.9) - 0.42, 0, WALL + 0.05, c.s(4.9) + 0.42, 2.45, WALL + 0.09, '2a2d30');
  },
});

// ── Noorderhaven 54 (BAG 0014100010913990, 5,8 m, BAG h 8,11; 1750): GEEN FOTO, geheel geschat: smal huis van baksteen met drie lagen en drie assen, dakrand met lijst.
//    Kleur: = nr. 49 (#787074, gemeten, Mapillary), GESCHAT voor dit pand. ──
const g54 = gevel('0014100010913990', [-538.8, -28.3], [-543.8, -25.4]);
huis(k, {
  knoop: 'nh54-voor', W: g54.breedte, mat: 'baksteen', col: '787074', eave: 7.4, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 2.7, cols: [1.1, 3.1, 4.7], w: 0.95, rows: 3, paneO: { colour: WIT } },
    { y0: 3.6, y1: 5.4, cols: [1.1, 2.9, 4.7], w: 0.95, rows: 3, paneO: { colour: WIT } },
    { y0: 6.1, y1: 7.0, cols: [1.1, 2.9, 4.7], w: 0.8, rows: 2, paneO: { colour: WIT } },
  ],
  cornice: { y: 7.4, col: 'a8a29a', big: 0.9 },
  roof: { y0: 7.9, y1: 9.6, diep: 8, col: '3a3638', uit: 0.2 },
});

// ── Noorderhaven 45 (BAG 0014100010944691, 5,9 m, BAG h 9,02; 1900; oriel 'Anno 1904'): rood-bruine baksteen met okerbruine bakstenen accenten, olijfgroene kozijnen, op de begane grond drie bogen (winkel/deur, zoals Roel & Jasper), links boven een zwarte houten erker met klok, rechts een hoog boograam.
//    Kleur gemeten: Mapillary 179678837371159 (2020-06-08, bewolkt), baksteen vak 1573,330,35,190 --wb 1843,520,10,200 (wit kozijn van de buur, zelfde schaduw; factoren 1,08/0,99/0,93) → #756767 (zonder wb #71686b); olijf kozijn zie doc.
//    Schuin (±20°) gezien: de verdeling van de erker en de bogen is uit het beeld, hoogtes geschat. ──
const g45 = gevel('0014100010944691', [-579, -80.5], [-573.8, -83.3]);
const OLIJF = '484438';
huis(k, {
  knoop: 'nh45-voor', W: g45.breedte, mat: 'baksteen', col: '756767', eave: 9.0, winCol: OLIJF, glass: '1d2328',
  rows: [
    { y0: 0.4, y1: 2.9, cols: [1.0, 3.0, 4.9], w: 0.95, arch: 0.45, rows: 4, paneO: { colour: OLIJF, arched: 0.45 } },
    { y0: 3.4, y1: 6.4, cols: [4.8], w: 0.95, arch: 0.45, rows: 5, paneO: { colour: OLIJF, arched: 0.45 } },
    { y0: 7.0, y1: 8.4, cols: [1.1, 2.7, 4.3], w: 0.8, rows: 3, paneO: { colour: OLIJF } },
  ],
  cornice: { y: 9.0, col: '8a7d75', big: 0.8 },
  extra: (c) => {
    // zwarte houten erker met klok (tweede en derde bouwlaag, links)
    k.mat('schrijnwerk').block(c.s(0.3), 3.3, WALL, c.s(3.3), 8.2, WALL + 0.62, '1f2124');
    k.pane(c.s(1.8), 3.9, 7.6, 2.6, { z: WALL + 0.63, colour: OLIJF, glass: '1d2328', cols: 2, rows: 5, frame: 0.06, depth: 0.05 });
    k.mat('glas').add([[c.s(2.9), 3.7, WALL + 0.66], [c.s(3.2), 3.7, WALL + 0.66], [c.s(3.2), 4.4, WALL + 0.66], [c.s(2.9), 4.4, WALL + 0.66]], [[0, 1, 2, 3]], 'e8e6dd'); // klok
    k.mat('natuursteen').block(c.s(0.2), 8.2, 0, c.s(3.4), 8.4, WALL + 0.7, '2a2c2e');
    k.mat('baksteen').block(c.s(0.0), 0, WALL, c.s(0.2), 3.2, WALL + 0.04, '8a5a3e'); // okerbruine accenten
  },
});

const delen = [
  { knoop: 'nh48-voor', bag: '0014100010946366', gevel: g48 },
  { knoop: 'nh50-voor', bag: '0014100010949378', gevel: g50 },
  { knoop: 'nh52-voor', bag: '0014100010913985', gevel: g52 },
  { knoop: 'nh54-voor', bag: '0014100010913990', gevel: g54 },
  { knoop: 'nh45-voor', bag: '0014100010944691', gevel: g45 },
];
save('noorderhaven-7', k, delen, { bron: 'docs/panden/noorderhaven-7.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
