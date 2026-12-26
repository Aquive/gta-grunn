// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Lage der A, plak 1: Reitdiepskade 1 (ontvangerskantoor 1883), Lage der A 37, 36, 35 (34-1), 32 en 31. De gevels aan Lage der A
// kijken naar het oosten (links = zuid), Reitdiepskade 1 kijkt naar het noorden (links = oost). Let op: Hoge der A 37 (noorderhaven-10)
// is een ander pand. Bronnen, gezien/geschat, gemeten kleuren: docs/panden/lage-der-a-1.md.
// Bakken: node scripts/bake/lage-der-a-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'dcdcd6', GLAS = '1d2328', DAK = '4b4f56';

// ── Reitdiepskade 1 (BAG 0014100010949356, ontvangerskantoor 1883/1913, rijksmonument 486306, 10,4 m, BAG 8,8 m): rode baksteen met
//    rode rollagen en lichte natuursteen. Twee lagen hoge zwarte schuiframen met witte omlijsting en segmentbogen van rode baksteen
//    boven de ramen, rechts een zwarte deur met witte omlijsting en bovenlicht, lichte kroonlijst. Mapillary 924196488355025
//    (2018-09-04, schaduwgevel op zonfoto, `--schaduw --wit` 1758,590,5,100, vak 1722,640,30,50 → #7b6a69; 805432693409435 vak
//    1994,283,35,66 met wit anker van Lage der A 37 → #736566). Indeling gezien (de zijde met de deur is ~5 m gezien), assen van de
//    10,4 m brede gevel en de dakrand geschat. ──
const gR = gevel('0014100010949356', [-629.5, 45.9], [-639.3, 42.3]);
huis(k, {
  knoop: 'reit1-voor', W: gR.breedte, mat: 'baksteen', col: '7b6a69', eave: 7.2, winCol: WIT, glass: GLAS, sillCol: 'a8a79f',
  rows: [
    { y0: 0.95, y1: 3.1, cols: [1.2, 3.4, 5.6], w: 1.2, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 4.15, y1: 6.2, cols: [1.2, 3.4, 5.6, 7.8], w: 1.2, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 7.3, y1: 9.2, diep: 7, col: DAK, uit: 0.25 },
  extra: (c) => {
    k.mat('baksteen');
    for (const [x, y0, y1] of [[1.2, 3.1, 3.55], [3.4, 3.1, 3.55], [5.6, 3.1, 3.55], [1.2, 6.2, 6.65], [3.4, 6.2, 6.65], [5.6, 6.2, 6.65], [7.8, 6.2, 6.65]]) k.block(c.s(x) - 0.75, y0 + 0.02, 0, c.s(x) + 0.75, y1, WALL + 0.05, '86504a'); // rode segmentbogen
    k.mat('natuursteen').block(c.L, 3.85, 0, c.R, 4.0, WALL + 0.08, 'a8a79f'); // waterlijst
    k.block(c.L - 0.05, 7.2, 0, c.R + 0.05, 7.5, WALL + 0.22, 'b8b7ae'); // kroonlijst
    k.mat('schrijnwerk');
    k.block(c.s(9.3) - 0.62, 0, WALL - 0.02, c.s(9.3) + 0.62, 2.9, WALL + 0.07, WIT); // deur: witte omlijsting en zwarte deur
    k.block(c.s(9.3) - 0.45, 0, WALL + 0.07, c.s(9.3) + 0.45, 2.55, WALL + 0.11, '1a1a1c');
  },
});

// ── Lage der A 37, 37a, 37b (BAG 0014100010936786, 6,4 m, 1905, BAG 10,9 m): donkerbruine baksteen met lichte stenen banden. Beneden
//    witgepleisterd met een boogdeur; erboven op de eerste verdieping een ronde erker met twee tweelichtsramen met rolluiken en witte
//    omlijsting, op de tweede verdieping een driedelig raam, witte lijst met tandwerk. Mapillary 805432693409435 (2018-09-04, schaduwgevel
//    op zonfoto): `--schaduw --wit` 1659,292,6,110, baksteen vak 1756,348,28,64 → #7e7171. Indeling gezien, hoogtes geschat. ──
const g37 = gevel('0014100010936786', [-613.6, 62.7], [-617.1, 57.4]);
huis(k, {
  knoop: 'lda37-voor', W: g37.breedte, mat: 'baksteen', col: '7e7171', eave: 9.4, winCol: WIT, glass: GLAS, sillCol: 'a8a79f',
  rows: [
    { y0: 7.0, y1: 9.0, cols: [1.4, 3.1, 4.8], w: 1.15, rows: 3, paneO: { colour: WIT } },
    { y0: 4.35, y1: 6.35, cols: [5.1], w: 1.2, rows: 3, paneO: { colour: WIT } },
  ],
  roof: { y0: 9.5, y1: 11.7, diep: 8, col: DAK, uit: 0.25 },
  extra: (c) => {
    k.mat('pleister').block(c.L, 0, 0, c.R, 3.7, WALL + 0.07, 'bab9b3'); // pleisterwerk beneden (hoogte geschat)
    k.mat('schrijnwerk');
    k.block(c.s(1.0) - 0.55, 0, WALL + 0.07, c.s(1.0) + 0.55, 2.7, WALL + 0.12, '2a2d2e'); // boogdeur (geschat, plat)
    k.pane(c.s(3.0), 0.9, 2.6, 1.4, { z: WALL + 0.06, colour: WIT, glass: GLAS, cols: 2, rows: 2, frame: 0.07, depth: 0.06 });
    k.pane(c.s(5.0), 0.9, 2.6, 1.0, { z: WALL + 0.06, colour: WIT, glass: GLAS, cols: 1, rows: 2, frame: 0.07, depth: 0.06 });
    // ronde erker op de eerste verdieping (links), twee tweelichtsramen met rolluiken
    k.mat('pleister').block(c.s(0.5), 3.7, WALL, c.s(3.9), 3.95, WALL + 0.5, 'bab9b3');
    k.mat('baksteen').block(c.s(0.55), 3.95, WALL, c.s(3.85), 6.7, WALL + 0.42, '7e7171');
    k.mat('schrijnwerk');
    for (const x of [1.35, 3.05]) k.pane(c.s(x), 4.3, 6.35, 1.45, { z: WALL + 0.43, colour: WIT, glass: '5a5d5a', cols: 2, rows: 3, frame: 0.07, depth: 0.06 });
    k.mat('pleister').block(c.s(0.4), 6.7, WALL, c.s(4.0), 6.85, WALL + 0.55, 'bab9b3');
    k.mat('natuursteen').block(c.L - 0.05, 9.4, 0, c.R + 0.05, 9.7, WALL + 0.22, 'bab9b3'); // witte lijst
    for (let x = 0.1; x < c.W - 0.2; x += 0.5) k.block(c.s(x), 9.1, 0, c.s(x + 0.22), 9.4, WALL + 0.1, 'bab9b3'); // tandwerk
  },
});

// ── Lage der A 36 (BAG 0014100010924798, 6,5 m, 1650, gemeentelijk monument, BAG 8,0 m): wit/crème gepleisterd woonhuis (ambachtelijk-
//    traditioneel): twee lagen hoge ramen met donkere kozijnen, groot dakkapel, donker pannendak. Mapillary 805432693409435 (z1d):
//    stuc vak 1499,427,14,66 `--schaduw --wit 1659,292,6,110` → #bab9b3. Gezien schuin en half achter boomtakken/auto: assen en pui geschat. ──
const g36 = gevel('0014100010924798', [-609.9, 68.0], [-613.6, 62.7]);
huis(k, {
  knoop: 'lda36-voor', W: g36.breedte, mat: 'pleister', col: 'bab9b3', eave: 5.7, winCol: '2a2e30', glass: GLAS, sillCol: 'bab9b3', puiH: 0,
  rows: [
    { y0: 0.9, y1: 2.8, cols: [1.0, 2.5, 4.0, 5.5], w: 0.9, rows: 3, paneO: { colour: '2a2e30' } },
    { y0: 3.5, y1: 5.2, cols: [1.0, 2.5, 4.0, 5.5], w: 1.0, rows: 3, paneO: { colour: '2a2e30' } },
  ],
  roof: { y0: 5.8, y1: 8.0, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.05, 5.7, 0, c.R + 0.05, 5.95, WALL + 0.25, 'cfcdc4'); // lijst
    // dakkapel
    k.mat('pleister').block(c.s(c.W / 2) - 1.0, 5.95, 0, c.s(c.W / 2) + 1.0, 7.3, WALL + 0.3, 'bab9b3');
    k.pane(c.s(c.W / 2), 6.2, 7.1, 1.4, { z: WALL + 0.3, colour: '2a2e30', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.06 });
    k.mat('dak').block(c.s(c.W / 2) - 1.15, 7.3, 0, c.s(c.W / 2) + 1.15, 7.5, WALL + 0.5, DAK);
  },
});

// ── Lage der A 34-1, 35 (BAG 0014100010938876, 6,6 m, 1650, gemeentelijk monument, eclecticisme, BAG 9,1 m): crème gepleisterd, op de verdieping
//    drie smalle ramen met stuc schelpfronten (rondboog met sierlijst); beneden deur en raam met gebogen sierlijst. Mapillary 805432693409435:
//    stuc #bab9b3 (zelfde vak als 36, zelfde gevelrij en licht). Ornament gezien, assen en hoogtes geschat. ──
const g35 = gevel('0014100010938876', [-609.9, 68.0], [-606.3, 73.5]);
huis(k, {
  knoop: 'lda35-voor', W: g35.breedte, mat: 'pleister', col: 'bab9b3', eave: 7.4, winCol: WIT, glass: GLAS, sillCol: 'bab9b3',
  rows: [
    { y0: 4.2, y1: 6.3, cols: [1.3, 3.3, 5.3], w: 0.85, arch: 0.3, rows: 4, paneO: { colour: WIT, arched: 0.3 } },
    { y0: 1.0, y1: 3.0, cols: [3.3, 5.3], w: 0.95, rows: 3, paneO: { colour: WIT } },
  ],
  roof: { y0: 7.5, y1: 9.3, diep: 8, col: DAK, uit: 0.25 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.05, 7.4, 0, c.R + 0.05, 7.65, WALL + 0.25, 'cfcdc4');
    k.mat('schrijnwerk').block(c.s(1.3) - 0.55, 0, WALL, c.s(1.3) + 0.55, 2.7, WALL + 0.07, WIT); // deur links (geschat)
    k.block(c.s(1.3) - 0.42, 0, WALL + 0.07, c.s(1.3) + 0.42, 2.45, WALL + 0.1, '3a3d3e');
    k.mat('pleister');
    for (const x of [1.3, 3.3, 5.3]) k.block(c.s(x) - 0.5, 6.55, 0, c.s(x) + 0.5, 6.7, WALL + 0.08, 'cfcdc4'); // sierfronton (schelp, plat)
    k.block(c.s(0.1), 3.4, 0, c.s(c.W - 0.1), 3.55, WALL + 0.06, 'cfcdc4'); // gordelband
  },
});

// ── Lage der A 32 (BAG 0014100010906997, 5,9 m, 1585, gemeentelijk monument, BAG 5,4 m): laag crème woonhuis met puntgevel naast de Visserbrug: op
//    de begane grond drie kleine ramen en een raam rechts, boven één raam; trapvormige dakrand, tegeldak. Mapillary 365263784890567
//    (2018-09-04): stuc vak 1899,456,50,50 (`--schaduw --wit` met klemmende hex: **geschat**, #d8d1b8). Indeling gezien, maten geschat. ──
const g32 = gevel('0014100010906997', [-589.5, 89.7], [-586.3, 94.6]);
huis(k, {
  knoop: 'lda32-voor', W: g32.breedte, mat: 'pleister', col: 'd8d1b8', eave: 3.2, winCol: '2a2e30', glass: GLAS, sillCol: 'd8d1b8',
  top: { kind: 'trap', top: 5.4, neck: 0.5, steps: 3, col: 'd8d1b8' },
  rows: [
    { y0: 0.7, y1: 2.2, cols: [1.1, 2.6, 4.3], w: 0.75, rows: 2, paneO: { colour: '2a2e30' } },
    { y0: 3.6, y1: 4.7, cols: [3.5], w: 0.95, rows: 2, paneO: { colour: '2a2e30' } },
  ],
  roof: { y0: 3.3, y1: 5.2, diep: 7, col: DAK, uit: 0.25 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 3.1, 0, c.R + 0.03, 3.3, WALL + 0.12, 'cfcdc4');
  },
});

// ── Lage der A 31 (BAG 0014100010918028, 6,4 m, 1875, BAG 10,7 m): donkerbruine baksteen, drie lagen; beneden boogramen en een boogdeur met witte
//    omlijsting, een gele gevelband boven de begane grond, daarboven twee lagen hoge witte raamkozijnen (drie assen), lijst. Mapillary 278464673956202
//    (2018-09-04, schaduwgevel): wit anker niet te meten, daarom **geschat** naar de buren (zelfde dag en licht: Lage der A 37 #7e7171,
//    Reitdiepskade 1 #7b6a69) → #7a6b6a. Indeling gezien (door boom/hek), maten geschat. ──
const g31 = gevel('0014100010918028', [-586.3, 94.6], [-582.8, 99.9]);
huis(k, {
  knoop: 'lda31-voor', W: g31.breedte, mat: 'baksteen', col: '7a6b6a', eave: 9.7, winCol: WIT, glass: GLAS, sillCol: 'a8a79f',
  rows: [
    { y0: 1.0, y1: 2.9, cols: [1.2, 3.4, 5.2], w: 0.9, arch: 0.3, rows: 3, paneO: { colour: WIT, arched: 0.3 } },
    { y0: 4.5, y1: 6.7, cols: [1.1, 3.2, 5.3], w: 1.2, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.3, y1: 9.2, cols: [1.1, 3.2, 5.3], w: 1.2, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 9.8, y1: 11.4, diep: 8, col: DAK, uit: 0.25 },
  extra: (c) => {
    k.mat('pleister').block(c.L, 3.55, 0, c.R, 3.95, WALL + 0.12, 'd9c27a'); // gele gevelband (geschat)
    k.mat('natuursteen').block(c.L - 0.05, 9.7, 0, c.R + 0.05, 9.95, WALL + 0.2, 'cfcdc4');
  },
});

const delen = [
  { knoop: 'reit1-voor', bag: '0014100010949356', gevel: gR },
  { knoop: 'lda37-voor', bag: '0014100010936786', gevel: g37 },
  { knoop: 'lda36-voor', bag: '0014100010924798', gevel: g36 },
  { knoop: 'lda35-voor', bag: '0014100010938876', gevel: g35 },
  { knoop: 'lda32-voor', bag: '0014100010906997', gevel: g32 },
  { knoop: 'lda31-voor', bag: '0014100010918028', gevel: g31 },
];
save('lage-der-a-1', k, delen, { bron: 'docs/panden/lage-der-a-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
