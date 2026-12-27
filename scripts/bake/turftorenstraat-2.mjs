// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turftorenstraat, plak 2 (noordwand, gevels kijken naar het zuiden; links = west): 15 (BAG …949387), 13 (…949388), 11 (…935117).
// Bakken: node scripts/bake/turftorenstraat-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/turftorenstraat-2.md.
// Niet gebakken (geen bruikbare foto): 12 (…928112), 14 (…921025), 16 (…949386) aan de zuidwand.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

/** Luifel/valance boven een raam (geschat: oranje doek, alleen de voorkant als blok). */
const luifel = (c, x, y1, w, col) => { k.mat('schrijnwerk').block(c.s(x) - w / 2 - 0.08, y1 + 0.02, WALL, c.s(x) + w / 2 + 0.08, y1 + 0.42, WALL + 0.34, col); };
/** Witte omlijsting (4 blokken) rond een raamgat. */
const omlijst = (c, x, y0, y1, w, col, t = 0.13) => {
  k.mat('pleister');
  k.block(c.s(x) - w / 2 - t, y0 - t, WALL, c.s(x) - w / 2, y1 + t, WALL + 0.04, col);
  k.block(c.s(x) + w / 2, y0 - t, WALL, c.s(x) + w / 2 + t, y1 + t, WALL + 0.04, col);
  k.block(c.s(x) - w / 2, y1, WALL, c.s(x) + w / 2, y1 + t, WALL + 0.04, col);
};
/** Ingang met pilasters, bovenlicht en dubbele deur; x = midden. */
const portiek = (c, x, col, deur) => {
  k.mat('pleister');
  k.block(c.s(x) - 0.95, 0, 0, c.s(x) - 0.7, 3.9, WALL + 0.08, col); k.block(c.s(x) + 0.7, 0, 0, c.s(x) + 0.95, 3.9, WALL + 0.08, col);
  k.block(c.s(x) - 1.2, 3.9, 0, c.s(x) + 1.2, 4.22, WALL + 0.34, col); // kroonlijst op consoles
  k.mat('schrijnwerk').block(c.s(x) - 0.7, 0, WALL, c.s(x) + 0.7, 2.75, WALL + 0.07, deur);
  k.pane(c.s(x), 2.85, 3.85, 1.35, { z: WALL + 0.02, colour: col, glass: '1d2328', cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
};

// ── Turftorenstraat 15 (BAG 0014100010949387, 7,8 m, BAG h 10,22; 1550, wit gestuct met stucblokken en schelpornamenten): hoge begane grond met ingang links (dubbele zwarte deur, bovenlicht, pilasters en kroonlijst op consoles), rechts twee hoge ramen met schelp; boven drie hoge ramen met oranje luifels; kroonlijst met consoles, hoekkapiteel; leien dak met dakkapel rechts van het midden.
//    Kleur gemeten: Commons 'Groningen Turftorenstraat 15.JPG' (2010-10-19, CC BY-SA 3.0 nl, bewolkt/schaduw), wand vak 811,1479,114,370 --wb 754,1707,34,427 (wit omlijsting naast de deur): #a8abb0 (geschat: bewolkt); deur vak 469,1735,242,569 → #222626; luifel (oranje) geschat; leien dak geschat.
//    Frontaal-schuin gezien (±15°, 67 px/m): assen en raamhoogtes uit de foto (en RCE 20094364/65, 1966-69, zwart-wit); ramen 1,2 × 3,3 m. ──
const g15 = gevel('0014100010949387', [-356.7, 134.4], [-349.0, 132.2]);
const WIT = 'e8e7e3', LUIFEL = 'c97b3a', LEI = '4a4d55';
huis(k, {
  knoop: 'tt15-voor', W: g15.breedte, mat: 'pleister', col: 'a8abb0', eave: 9.8, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 5.1, y1: 8.0, cols: [1.8, 4.4, 6.4], w: 1.2, arch: 0.3, rows: 8, paneO: { colour: WIT, arched: 0.3 } },
    { y0: 0.65, y1: 3.15, cols: [4.5, 6.5], w: 1.2, arch: 0.25, rows: 7, paneO: { colour: WIT, arched: 0.25 } },
  ],
  cornice: { y: 9.55, col: 'a8abb0', big: 1.5, mat: 'pleister' },
  roof: { y0: 10.0, y1: 12.5, diep: 8, col: LEI, uit: 0.3 },
  extra: (c) => {
    portiek(c, 1.8, WIT, '222626');
    for (const x of [1.8, 4.4, 6.4]) { omlijst(c, x, 5.1, 8.0, 1.2, WIT); luifel(c, x, 8.05, 1.2, LUIFEL); }
    for (const x of [4.5, 6.5]) { omlijst(c, x, 0.65, 3.15, 1.2, WIT); luifel(c, x, 3.2, 1.2, LUIFEL); }
    // dakkapel rechts van het midden
    k.mat('pleister').block(c.s(4.4) - 0.75, 10.0, -1.4, c.s(4.4) + 0.75, 11.7, WALL + 0.12, WIT);
    k.pane(c.s(4.4), 10.2, 11.45, 0.9, { z: WALL + 0.13, colour: WIT, glass: '1d2328', cols: 2, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('dak').block(c.s(4.4) - 0.9, 11.7, -1.4, c.s(4.4) + 0.9, 11.9, WALL + 0.3, LEI);
  },
});

// ── Turftorenstraat 13 (BAG 0014100010949388, 8,5 m, BAG h 4,35 (klopt niet: gevel ± 10 m); 1915 volgens BAG; Juridisch Instituut RUG 1969, nu woningen): zusterpand van nr. 15: wit gestuct, hoge ramen met schelp en festoen, ingang links met bordes/portiek, boven drie hoge ramen met oranje luifels, leien dak.
//    Kleur gemeten: Commons 'Groningen Turftorenstraat 13.JPG' (2010-10-19, CC BY-SA 3.0 nl, bewolkt), wand vak 1265,569,100,540 --wb 1010,740,28,300 (wit kozijn in dezelfde schaduw): #d4d0ce (zonder wb #ced1d6; geschat: bewolkt); deur vak 1550,1962,160,110 → #1c1f1f.
//    Zichtbaar: voorgevel schuin (±35°), RCE 20094364 (1966) bijna frontaal: assen (2,0 / 4,6 / 6,9 m) uit de verhouding op 8,5 m geschat. ──
const g13 = gevel('0014100010949388', [-349.0, 132.2], [-340.8, 130.0]);
huis(k, {
  knoop: 'tt13-voor', W: g13.breedte, mat: 'pleister', col: 'd4d0ce', eave: 9.8, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 5.1, y1: 8.0, cols: [2.0, 4.6, 6.9], w: 1.2, arch: 0.3, rows: 8, paneO: { colour: WIT, arched: 0.3 } },
    { y0: 0.65, y1: 3.15, cols: [4.6, 6.9], w: 1.2, arch: 0.25, rows: 7, paneO: { colour: WIT, arched: 0.25 } },
  ],
  cornice: { y: 9.55, col: 'd4d0ce', big: 1.5, mat: 'pleister' },
  roof: { y0: 10.0, y1: 12.4, diep: 8, col: LEI, uit: 0.3 },
  extra: (c) => {
    portiek(c, 2.0, WIT, '1c1f1f');
    for (const x of [2.0, 4.6, 6.9]) { omlijst(c, x, 5.1, 8.0, 1.2, WIT); luifel(c, x, 8.05, 1.2, LUIFEL); }
    for (const x of [4.6, 6.9]) { omlijst(c, x, 0.65, 3.15, 1.2, WIT); luifel(c, x, 3.2, 1.2, LUIFEL); }
  },
});

// ── Turftorenstraat 11 (BAG 0014100010935117, 7,3 m, BAG h 10,29; 1882; 1966 slagerij/chocolaterie H.T. Holtkamp): bruine baksteen, op de begane grond een zalmroze omlijsting met zwarte dubbele garagedeur met siersmeedwerk, daarboven een crème lijst, hoog boogvenster met zwarte roeden, boven een venster met witte lijst en een lijst op vloerhoogte.
//    Kleur gemeten: Commons 'Groningen Turftorenstraat 13.JPG' (rechts in beeld), baksteen vak 1393,512,142,654 --wb 1010,740,28,300: #7c635a (geschat: bewolkt); roze vak 1415,1394,45,400: #946a63; deur 1550,1962,160,110: #1c1f1f; lijst vak 1393,1265,310,57: #7f6f68 (in de schaduw).
//    Alleen de linkerhelft is gezien (±35°); aantal assen (3) uit RCE 20094364 (1966); rechterkant van de begane grond en de bovenste verdieping GESCHAT. ──
const g11 = gevel('0014100010935117', [-340.8, 130.0], [-333.8, 127.8]);
const BR11 = '7c635a', ROZE = '946a63', LIJST11 = '7f6f68';
huis(k, {
  knoop: 'tt11-voor', W: g11.breedte, mat: 'baksteen', col: BR11, eave: 10.4, winCol: '2a2e33', glass: '1d2328',
  rows: [
    { y0: 4.6, y1: 7.7, cols: [1.5, 3.65, 5.8], w: 1.2, arch: 0.4, rows: 7, paneO: { colour: '2a2e33', arched: 0.4 } },
    { y0: 8.7, y1: 10.1, cols: [1.5, 3.65, 5.8], w: 1.1, rows: 3, paneO: { colour: WIT } },
  ],
  cornice: { y: 10.2, col: LIJST11, big: 1.3, mat: 'natuursteen' },
  roof: { y0: 10.6, y1: 12.2, diep: 7, col: LEI, uit: 0.25 },
  extra: (c) => {
    k.mat('pleister');
    k.block(c.L, 0, 0, c.s(0.5), 3.9, WALL + 0.06, ROZE); // roze pilaster links
    k.block(c.L, 3.5, 0, c.R, 3.9, WALL + 0.06, ROZE); // roze balk boven de begane grond
    k.mat('natuursteen').block(c.L - 0.05, 3.9, 0, c.R + 0.05, 4.2, WALL + 0.2, LIJST11); // lijst boven de begane grond
    k.block(c.L - 0.05, 8.3, 0, c.R + 0.05, 8.5, WALL + 0.12, LIJST11); // lijst op vloerhoogte tweede verdieping
    k.mat('schrijnwerk').block(c.s(0.5), 0, WALL, c.s(3.4), 3.5, WALL + 0.07, '1c1f1f'); // dubbele garagedeur
    for (const x of [1.3, 2.6]) k.mat('ijzer').block(c.s(x) - 0.3, 1.0, WALL + 0.07, c.s(x) + 0.3, 2.6, WALL + 0.1, '5c5f63'); // siersmeedwerk (grillevlak)
    k.mat('schrijnwerk').block(c.s(5.2), 0, WALL, c.s(6.3), 2.6, WALL + 0.07, '1c1f1f'); // GESCHAT: tweede deur rechts
    k.pane(c.s(5.75), 2.7, 3.4, 1.1, { z: WALL + 0.02, colour: '2a2e33', glass: '1d2328', cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
  },
});

save('turftorenstraat-2', k, [
  { knoop: 'tt15-voor', bag: '0014100010949387', gevel: g15 },
  { knoop: 'tt13-voor', bag: '0014100010949388', gevel: g13 },
  { knoop: 'tt11-voor', bag: '0014100010935117', gevel: g11 },
], { bron: 'Commons Turftorenstraat 13/15 (2010), RCE 20094364/65' });
