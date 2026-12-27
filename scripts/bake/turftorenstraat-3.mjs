// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turftorenstraat, plak 3: 19 (BAG …907042), 17 (…928116) aan de noordwand (gevels kijken naar het zuiden; links = west) en 22 (…956481) aan de zuidwand (gevel kijkt naar het noorden; links = oost).
// Bakken: node scripts/bake/turftorenstraat-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/turftorenstraat-3.md.
// Niet gebakken (geen bruikbare foto): 18 (…935118), 18a/18c/20 (…928115), 24 (…907051).
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

const luifel = (c, x, y1, w, col) => { k.mat('schrijnwerk').block(c.s(x) - w / 2 - 0.08, y1 + 0.02, WALL, c.s(x) + w / 2 + 0.08, y1 + 0.42, WALL + 0.34, col); };
const omlijst = (c, x, y0, y1, w, col, t = 0.13, mat = 'pleister') => {
  k.mat(mat);
  k.block(c.s(x) - w / 2 - t, y0 - t, WALL, c.s(x) - w / 2, y1 + t, WALL + 0.04, col);
  k.block(c.s(x) + w / 2, y0 - t, WALL, c.s(x) + w / 2 + t, y1 + t, WALL + 0.04, col);
  k.block(c.s(x) - w / 2, y1, WALL, c.s(x) + w / 2, y1 + t, WALL + 0.04, col);
};

// ── Turftorenstraat 19 (BAG 0014100010907042, 6,7 m, BAG h 11,08; 1870): grijsbeige gepleisterd huis met drie assen, op de begane grond een gebosseerde plint en pijlers van natuursteen, links een donkerblauwe deur met bovenlicht, twee grote ramen; boven drie ramen met gouden luifels en lijsten; brede uitkragende kroonlijst, pannendak.
//    Kleur gemeten: Commons 'Turftorenstraat 19-21.jpg' (2017-03-11, CC BY-SA 4.0, ProPhoto→sRGB, zwaar bewerkt/HDR-achtig, zacht licht): wand vak 544,960,112,260 → #cec5b7; bossage vak 990,1856,144,448 → #adaca7; kroonlijst vak 192,560,640,45 → #a89b88; deur vak 304,1920,160,160 → #213042. Geen wit kozijn in beeld: geen wb. Alles bewolkt = GESCHAT; luifels en dakpan geschat.
//    Frontaal-schuin (de foto helt ± 4°, perspectief links→rechts): assen uit 69 px/m op de BAG-breedte, hoogtes ± 0,3 m. ──
const g19 = gevel('0014100010907042', [-368.9, 138.4], [-362.6, 136.1]);
const MUUR19 = 'cec5b7', STEEN19 = 'adaca7', LIJST19 = 'a89b88', KOZ19 = '2b3a4a', GOUD = 'c9a45a';
huis(k, {
  knoop: 'tt19-voor', W: g19.breedte, mat: 'pleister', col: MUUR19, eave: 8.5, winCol: KOZ19, glass: '1d2328',
  rows: [
    { y0: 5.2, y1: 7.3, cols: [1.04], w: 1.0, rows: 4, paneO: { colour: KOZ19 } },
    { y0: 5.2, y1: 7.3, cols: [2.96], w: 1.1, rows: 4, paneO: { colour: KOZ19 } },
    { y0: 5.2, y1: 7.3, cols: [5.2], w: 1.3, rows: 4, paneO: { colour: KOZ19 } },
    { y0: 1.25, y1: 3.7, cols: [2.97], w: 1.2, rows: 5, paneO: { colour: KOZ19 } },
    { y0: 1.25, y1: 3.7, cols: [5.3], w: 1.5, rows: 5, paneO: { colour: KOZ19 } },
  ],
  cornice: { y: 8.45, col: LIJST19, big: 2.2, mat: 'natuursteen' },
  roof: { y0: 8.95, y1: 11.0, diep: 5, col: '6c5a52', uit: 0.35 },
  extra: (c) => {
    k.mat('natuursteen');
    k.block(c.L - 0.02, 0, 0, c.R + 0.02, 1.0, WALL + 0.06, STEEN19); // plint
    for (const [a, b] of [[1.5, 2.1], [3.6, 4.3], [6.1, 6.7]]) k.block(c.s(a), 1.0, 0, c.s(Math.min(b, c.W)), 3.55, WALL + 0.07, STEEN19); // bossage-pijlers
    for (const y of [4.5, 7.85]) k.block(c.L - 0.03, y, 0, c.R + 0.03, y + 0.22, WALL + 0.1, LIJST19); // lijsten op vloerhoogte
    for (const x of [1.04, 2.96, 5.2]) { omlijst(c, x, 5.2, 7.3, x === 5.2 ? 1.3 : 1.05, MUUR19, 0.14); luifel(c, x, 7.35, 1.1, GOUD); }
    for (const x of [2.97, 5.3]) { omlijst(c, x, 1.25, 3.7, x === 5.3 ? 1.5 : 1.2, MUUR19, 0.14); luifel(c, x, 3.75, 1.3, GOUD); }
    // deur links met bovenlicht
    k.mat('schrijnwerk').block(c.s(0.97) - 0.5, 0.25, WALL, c.s(0.97) + 0.5, 2.7, WALL + 0.07, '213042');
    k.pane(c.s(0.97), 2.85, 3.7, 1.0, { z: WALL + 0.02, colour: KOZ19, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
  },
});

// ── Turftorenstraat 17 (BAG 0014100010928116, 5,9 m, BAG h 11,34; 1915): smal bakstenen pand met twee erkers (eerste en tweede verdieping), op de begane grond links een deur en een groot stalen winkelraam; leien dak.
//    Kleur: baksteen vak 1720,1300,100,380 op Commons 'Turftorenstraat 19-21.jpg' (rechterbuur, zacht licht, HDR-achtig) → #b97c62; op Commons 15.JPG (linkerbuur, zijkant in de schaduw) vak 6,300,80,430 --wb 754,1707,34,427 → #704b41. Gebruikt #b97c62 (voorgevel; GESCHAT).
//    Alleen de zijvlakken en de rand zijn recent gezien (Commons 15.JPG en 19-21.jpg, grazend); vorm van de erkers en de begane grond uit RCE 20094365 (1969, zwart-wit; toen donkere baksteen): GROTENDEELS GESCHAT. ──
const g17 = gevel('0014100010928116', [-362.6, 136.1], [-356.9, 134.4]);
const BR17 = 'b97c62', WIT17 = 'ece9e2';
huis(k, {
  knoop: 'tt17-voor', W: g17.breedte, mat: 'baksteen', col: BR17, eave: 10.6, winCol: WIT17, glass: '1d2328',
  rows: [
    { y0: 0.6, y1: 3.7, cols: [3.85], w: 3.2, rows: 5, paneO: { colour: WIT17, cols: 4 } },
  ],
  cornice: { y: 10.45, col: 'c8baaa', big: 1.0, mat: 'natuursteen' },
  roof: { y0: 10.9, y1: 12.8, diep: 8, col: '4a4d55', uit: 0.25 },
  extra: (c) => {
    k.mat('baksteen');
    k.block(c.s(1.9), 4.4, 0, c.s(5.1), 7.4, WALL + 0.6, BR17); // erker eerste verdieping
    k.block(c.s(2.2), 7.8, 0, c.s(5.4), 10.4, WALL + 0.6, BR17); // erker tweede verdieping
    k.pane(c.s(3.5), 4.8, 7.0, 2.7, { z: WALL + 0.61, colour: WIT17, glass: '1d2328', cols: 3, rows: 3, frame: 0.06, depth: 0.06 });
    k.pane(c.s(3.8), 8.2, 10.0, 2.7, { z: WALL + 0.61, colour: WIT17, glass: '1d2328', cols: 3, rows: 2, frame: 0.06, depth: 0.06 });
    k.mat('schrijnwerk').block(c.s(0.35), 0, WALL, c.s(1.4), 2.7, WALL + 0.07, '2a2e33'); // deur links
    k.pane(c.s(0.88), 2.8, 3.6, 0.85, { z: WALL + 0.02, colour: WIT17, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
  },
});

// ── Turftorenstraat 22 (BAG 0014100010956481, 6,7 m, BAG h 10,47; 1600 (BAG), gevel nieuwer): bakstenen pand van drie lagen, witte vensteromlijstingen met blauwe kozijnen, rollagen boven de ramen, begane grond met twee blauwe deuren met bovenlicht en een groot winkelraam; witte uitkragende kroonlijst, plat dak.
//    Kleur gemeten: Commons 'Turftorenstraat 22-22a.jpg' (2017-03-11, CC BY-SA 4.0, ProPhoto→sRGB, zacht licht): baksteen vak 416,1610,960,80 --wb 385,1110,36,440 (wit kozijn, 36 px): #b08979 (tweede vak 265,1200,90,330: #b98e7d); kozijn wit #ececea; deur blauw vak 1400,2176,70,400 → #132d77; kroonlijst vak 700,262,900,32 → #c8baaa (wb heeft nauwelijks effect: factoren 0,997/0,999/1,016). Bewolkt = GESCHAT.
//    Frontaal gezien (73 px/m op de BAG-breedte): assen en hoogtes uit de foto. ──
const g22 = gevel('0014100010956481', [-365.9, 146.4], [-372.3, 148.5]);
const BR22 = 'b08979', BLAUW = '132d77', KOZ22 = '1c3a8a', WIT22 = 'ececea';
huis(k, {
  knoop: 'tt22-voor', W: g22.breedte, mat: 'baksteen', col: BR22, eave: 8.75, winCol: KOZ22, sillCol: WIT22, glass: '1d2328',
  rows: [
    { y0: 7.65, y1: 8.8, cols: [1.27, 3.22, 5.18], w: 1.2, rows: 2, paneO: { colour: KOZ22, cols: 2 } },
    { y0: 4.6, y1: 6.75, cols: [1.27, 3.22, 5.18], w: 1.2, rows: 4, paneO: { colour: KOZ22, cols: 2 } },
    { y0: 0.6, y1: 3.45, cols: [3.16], w: 2.05, rows: 5, paneO: { colour: KOZ22, cols: 3 } },
  ],
  cornice: { y: 8.7, col: 'c8baaa', big: 1.9, mat: 'pleister' },
  extra: (c) => {
    for (const x of [1.27, 3.22, 5.18]) { omlijst(c, x, 7.65, 8.8, 1.2, WIT22, 0.13); omlijst(c, x, 4.6, 6.75, 1.2, WIT22, 0.13); }
    omlijst(c, 3.16, 0.6, 3.45, 2.05, WIT22, 0.13);
    for (const x of [1.03, 5.45]) { // deur met bovenlicht
      k.mat('schrijnwerk').block(c.s(x) - 0.5, 0.05, WALL, c.s(x) + 0.5, 2.35, WALL + 0.07, BLAUW);
      k.pane(c.s(x), 2.5, 3.3, 0.95, { z: WALL + 0.02, colour: KOZ22, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
      omlijst(c, x, 0.05, 3.35, 1.0, WIT22, 0.12);
    }
  },
});

save('turftorenstraat-3', k, [
  { knoop: 'tt19-voor', bag: '0014100010907042', gevel: g19 },
  { knoop: 'tt17-voor', bag: '0014100010928116', gevel: g17 },
  { knoop: 'tt22-voor', bag: '0014100010956481', gevel: g22 },
], { bron: 'Commons Turftorenstraat 19-21 en 22-22a (2017), 15.JPG (2010), RCE 20094365' });
