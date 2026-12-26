// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westerkade, plak 3. Zuidwand aan het plein (gevels kijken naar het zuiden; links = west): 17, 18, 19. (20 en 21 niet gebakken: geen foto.)
// Bakken: node scripts/bake/westerkade-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/westerkade-3.md.
// Assen per knoop: x rechts gezien vanaf de straat/het plein (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// ── Westerkade 17 (BAG 0014100010956317, 8,33 m, 1895; BAG-hoogte 3,56 m is de achterbouw, de voorgevel is ±11 m): oranjebruine baksteen met okergele (zandstenen) banden en een geblokte fries, grijze winkelpui met glazen deur links.
//    Kleur gemeten: Commons 'Groningen - Westerkade 16 (2).jpg' (2017-08-22, CC BY-SA 4.0, zon), baksteen vak 1610,1000,55,300 --zon → #a28476 (14 % overbelicht: GESCHAT); okergeel vak 1675,956,175,40 --zon → #c8976e (27 % overbelicht: GESCHAT); grijze pui vak 1640,1760,200,150 --zon → #4f5563.
//    Alleen de linker ±2 m van de gevel gezien (rechts van 16): de asverdeling over 8,33 m (drie traveeën), de hoogtes en de rechterhelft zijn GESCHAT. Opschrift s-k-i-n uit OSM (2025-10; foto 2018: DermaClinic) in geschatte huisstijl. ──
const g17 = gevel('0014100010956317', [-572.3, 492.8], [-564, 493.5]);
const BR17 = 'a28476', OKER = 'c8976e', GRIJS17 = '4f5563', WIT = 'e8e6dd', SLATE = '6d757e';
huis(k, {
  knoop: 'wk17-voor', W: g17.breedte, mat: 'baksteen', col: BR17, eave: 9.1, winCol: WIT, glass: '1d2328',
  puiH: 3.3,
  pui: (c) => {
    // grijze winkelpui: glazen deur links (0,6–1,9 m), etalage rechts; vlak paneel boven (fascia)
    k.mat('pleister').slab(rect(c.L, 0, c.R, 3.3), 0, WALL, GRIJS17, { holes: [rect(c.s(0.6), 0.1, c.s(1.9), 2.6), rect(c.s(2.4), 0.55, c.s(c.W - 0.5), 2.6)] });
    k.pane(c.s(1.25), 0.1, 2.6, 1.3, { z: WALL - 0.06, colour: '33383f', glass: '1d2328', cols: 1, rows: 4, frame: 0.06, depth: 0.06 });
    k.pane(c.s(2.4 + (c.W - 2.9) / 2), 0.55, 2.6, c.W - 2.9, { z: WALL - 0.06, colour: '33383f', glass: '1d2328', cols: 4, rows: 1, frame: 0.06, depth: 0.06 });
    merkBord(k, 's-k-i-n', { x: c.s(4.6), y: 2.7, z: WALL, w: 2.6, h: 0.45, tekst: 's-k-i-n', bord: false, fg: 'f2f2f2', font: 'archivo', frac: 0.9 });
  },
  rows: [
    { y0: 3.75, y1: 6.2, cols: [1.0, 4.15, 7.3], w: 1.3, arch: 0.4, rows: 4, paneO: { colour: WIT, arched: 0.4 } },
    { y0: 7.0, y1: 8.7, cols: [1.0, 4.15, 7.3], w: 1.2, rows: 3, paneO: { colour: WIT } },
  ],
  cornice: { y: 9.1, col: OKER, big: 1.3, mat: 'natuursteen' },
  roof: { y0: 9.5, y1: 11.4, diep: 8, col: SLATE, uit: 0.25 },
  extra: (c) => {
    k.mat('natuursteen');
    k.block(c.L - 0.03, 3.3, 0, c.R + 0.03, 3.5, WALL + 0.08, OKER);     // okerband boven de pui
    k.block(c.L - 0.03, 6.5, 0, c.R + 0.03, 6.75, WALL + 0.08, OKER);    // okerband tussen de lagen
    k.block(c.L - 0.03, 9.5 - 0.65, 0, c.R + 0.03, 9.1 - 0.05, WALL + 0.06, OKER); // fries onder de kroonlijst
  },
});

// ── Westerkade 18 (BAG 0014100010943913, 9,04 m, 1890; BAG-hoogte 3,77 m is de achterbouw): rood-bruine baksteen met witte kroonlijst, vier hoge boogramen met witte omlijsting en marineblauwe bogen, mansardedak met middenkapel; begane grond wit met horizontale latten, marineblauwe plint en pilasters, twee witte deuren en een etalage. Restaurant Amari (OSM 2025).
//    Kleur gemeten: Commons 'La compagnie office.JPG' (2008-03-11, CC BY 3.0, bewolkt/schemer), witbalans op witte latten 165,820,45,200: baksteen vak 585,470,60,250 → #927f7a (bewolkt = fotogemiddelde: GESCHAT); wit (latten) vak 165,820,45,200 → #b5b5b5; marineplint vak 400,1075,300,30 → #1c2743; dak vak 250,125,150,100 → #6d757e.
//    Frontaal gezien (104 px/m op 9,04 m): assen, hoogtes, mansarde; de dakkapel is geschat. ──
const g18 = gevel('0014100010943913', [-563.6, 493.5], [-554.6, 494.3]);
const BR18 = '927f7a', WIT18 = 'b5b5b5', NAVY = '1c2743';
huis(k, {
  knoop: 'wk18-voor', W: g18.breedte, mat: 'baksteen', col: BR18, eave: 7.7, winCol: WIT18, glass: '1f2a44',
  puiH: 3.2,
  pui: (c) => {
    const deuren = [[1.4, 1.2], [7.6, 1.3]];
    const holes = [rect(c.s(4.5) - 1.55, 0.8, c.s(4.5) + 1.55, 2.55), ...deuren.map(([x, w]) => rect(c.s(x) - w / 2, 0.42, c.s(x) + w / 2, 2.95))];
    k.mat('pleister').slab(rect(c.L, 0.42, c.R, 3.2), 0, WALL, WIT18, { holes });
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.42, WALL + 0.06, NAVY);    // marineblauwe plint
    // horizontale latten op de wit geschilderde muur
    k.mat('pleister'); for (let y = 0.7; y < 3.15; y += 0.3) k.block(c.L, y, WALL, c.R, y + 0.03, WALL + 0.035, 'a3a3a3');
    // marineblauwe kozijnen en pilasters
    k.mat('schrijnwerk');
    for (const x of [0.2, 2.35, 6.7, 8.5]) k.block(c.s(x) - 0.12, 0.42, WALL, c.s(x) + 0.12, 3.0, WALL + 0.07, NAVY);
    k.pane(c.s(4.5), 0.8, 2.55, 3.1, { z: WALL - 0.06, colour: 'e9e7df', glass: '1d2328', cols: 4, rows: 2, frame: 0.07, depth: 0.07 });
    for (const [x, w] of deuren) {
      k.block(c.s(x) - w / 2 - 0.1, 0.42, WALL, c.s(x) + w / 2 + 0.1, 3.05, WALL + 0.06, NAVY);
      k.pane(c.s(x), 0.42, 2.95, w, { z: WALL - 0.04, colour: 'e9e7df', glass: '1d2328', cols: 2, rows: 5, frame: 0.1, depth: 0.08 });
    }
  },
  rows: [
    { y0: 3.7, y1: 6.35, cols: [1.75, 3.38, 5.57, 7.2], w: 1.0, arch: 0.5, rows: 4, paneO: { colour: WIT18, arched: 0.5, frame: 0.12 } },
  ],
  cornice: { y: 7.7, col: WIT18, big: 1.4 },
  roof: { y0: 8.05, y1: 9.9, diep: 9, col: SLATE, uit: 0.2 },
  extra: (c) => {
    // witte omlijsting met boog om de vier ramen, marineblauwe valance in de boog
    k.mat('pleister');
    for (const x of [1.75, 3.38, 5.57, 7.2]) {
      k.block(c.s(x) - 0.72, 3.55, 0, c.s(x) - 0.52, 6.25, WALL + 0.07, WIT18);
      k.block(c.s(x) + 0.52, 3.55, 0, c.s(x) + 0.72, 6.25, WALL + 0.07, WIT18);
      k.block(c.s(x) - 0.75, 3.45, 0, c.s(x) + 0.75, 3.62, WALL + 0.1, NAVY);
    }
    k.block(c.L - 0.02, 6.95, 0, c.R + 0.02, 7.7, WALL + 0.1, WIT18);                   // witte fries onder de kroonlijst
    // middenkapel op het mansardedak (bakstenen kapel met boograam)
    k.mat('baksteen').block(c.s(4.0) - 0.95, 8.05, -1.4, c.s(4.0) + 0.95, 9.9, WALL + 0.15, BR18);
    k.pane(c.s(4.0), 8.35, 9.4, 0.9, { z: WALL + 0.16, colour: WIT18, glass: '1f2a44', cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
    k.mat('natuursteen').block(c.s(4.0) - 1.05, 9.9, -1.4, c.s(4.0) + 1.05, 10.05, WALL + 0.25, WIT18);
  },
});

// ── Westerkade 19 (BAG 0014100010915676, 7,13 m, 1890, BAG h 9,22): marineblauw geschilderde gevel met crème omlijstingen en kroonlijst, rood-wit gestreepte valances, drie hoge ramen boven, deur met bovenlicht links en twee ramen beneden, stoeptrap, schilddak met dakkapel.
//    Kleur gemeten: dezelfde foto (La compagnie office.JPG), wb op de witte latten van nr. 18 (zelfde licht): marine vak 1350,440,70,200 → #333544 (bewolkt, GESCHAT); crème omlijsting vak 1400,255,400,30 → #aaa697; valance rood vak 1446,352,12,100 → #7d5259; dak vak 1500,125,200,70 → #7c848a.
//    Alleen de linker ±5,6 m gezien (rechts valt buiten de foto): de rechterrand en het aantal assen rechts zijn geschat. ──
const g19 = gevel('0014100010915676', [-552, 494.5], [-544.9, 495.1]);
const NAVY19 = '333544', CREME = 'aaa697', RODE = '7d5259';
huis(k, {
  knoop: 'wk19-voor', W: g19.breedte, mat: 'pleister', col: NAVY19, eave: 8.8, winCol: CREME, glass: '1f2a44',
  rows: [
    { y0: 5.15, y1: 7.7, cols: [1.7, 3.5, 5.3], w: 1.1, rows: 4, paneO: { colour: CREME, frame: 0.09 } },
    { y0: 1.45, y1: 4.1, cols: [2.8, 4.6], w: 1.1, rows: 4, paneO: { colour: CREME, frame: 0.09 } },
  ],
  cornice: { y: 8.8, col: CREME, big: 1.3 },
  roof: { y0: 9.15, y1: 10.9, diep: 8, col: SLATE, uit: 0.2 },
  extra: (c) => {
    // deur links met bovenlicht (donkerrood), trap
    k.mat('schrijnwerk').block(c.s(1.0) - 0.62, 0.55, WALL, c.s(1.0) + 0.62, 4.15, WALL + 0.07, CREME);
    k.block(c.s(1.0) - 0.45, 0.55, WALL + 0.07, c.s(1.0) + 0.45, 3.0, WALL + 0.11, '4a1f27');
    k.pane(c.s(1.0), 3.1, 4.05, 0.8, { z: WALL + 0.08, colour: CREME, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    k.mat('natuursteen'); for (let i = 0; i < 3; i++) k.block(c.s(1.0) - 0.8, 0, WALL, c.s(1.0) + 0.8, 0.54 - i * 0.18, WALL + 0.3 * (i + 1), '8e8e92'); // drie treden
    // gestreepte valances boven de ramen (rood, wit gebroken: gemiddelde kleur)
    k.mat('schrijnwerk');
    for (const x of [1.7, 3.5, 5.3]) k.block(c.s(x) - 0.65, 7.05, WALL, c.s(x) + 0.65, 7.8, WALL + 0.12, RODE);
    for (const x of [2.8, 4.6]) k.block(c.s(x) - 0.65, 3.4, WALL, c.s(x) + 0.65, 4.15, WALL + 0.12, RODE);
    k.mat('natuursteen').block(c.L - 0.02, 4.65, 0, c.R + 0.02, 4.85, WALL + 0.06, CREME);   // tussenlijst
    // dakkapel
    k.mat('pleister').block(c.s(3.55) - 0.7, 9.15, -1.2, c.s(3.55) + 0.7, 10.7, WALL + 0.1, NAVY19);
    k.pane(c.s(3.55), 9.4, 10.35, 0.8, { z: WALL + 0.11, colour: CREME, glass: '1d2328', cols: 1, rows: 2, frame: 0.06, depth: 0.06 });
  },
});

const delen = [
  { knoop: 'wk17-voor', bag: '0014100010956317', gevel: g17 },
  { knoop: 'wk18-voor', bag: '0014100010943913', gevel: g18 },
  { knoop: 'wk19-voor', bag: '0014100010915676', gevel: g19 },
];
save('westerkade-3', k, delen, { bron: 'docs/panden/westerkade-3.md', append: true, dakKleur: '#6d757e' });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
