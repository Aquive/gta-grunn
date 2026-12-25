// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hardewikerstraat, plak 2: noordwand (oneven, gevels kijken naar het zuiden/zuidoosten; links = west): 13, 15, 17, 19, 21a, 23.
// Bakken: node scripts/bake/hardewikerstraat-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/hardewikerstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const KOZ = 'e9e4d6', ZWART = '16181a';
const L0 = 0.01;
const DAK = '2a2e33';

// ── Hardewikerstraat 13 (BAG 0014100010930269, 6,6 m): donkere baksteen (1915) met witte kozijnen: begane grond met smalle zijdeur, dubbele garagedeur en een groene
//    deur met rondboog en bovenlicht, op de verdieping twee rondboogramen en een groot raam. Hele gevel in schaduw: hex #564e49: fotokleur --schaduw --wb 1720,520,8,260 op Mapillary 898161267428758 vak 1956,380,45,200.
//    Gezien: Mapillary 898161267428758 (2018-09-04), 2833824550202431; verdelingen/hoogtes geschat. ──
const g13 = gevel('0014100010930269', [-106.1, -219.6], [-99.9, -221.8]);
huis(k, {
  knoop: 'hw13-voor', W: g13.breedte, mat: 'baksteen', col: '564e49', eave: 8.4, winCol: KOZ, glass: '1d2326',
  rows: [
    { y0: 0, y1: 2.9, cols: [0.65], w: 0.85, rows: 3, paneO: { colour: KOZ, glass: '1d2a28', cols: 1 } },
    { y0: 0, y1: 3.4, cols: [2.5], w: 2.2, rows: 3, sill: false, paneO: { colour: KOZ, glass: '1b2420', cols: 2, transom: 2.5, top: { cols: 4, rows: 1 } } },
    { y0: 0, y1: 3.7, cols: [5.0], w: 1.3, arch: 0.45, rows: 3, sill: false, paneO: { colour: KOZ, glass: '1f3a38', arched: 0.45, panel: 2.5, panelColour: '1f3a38' } },
    { y0: 4.3, y1: 7.1, cols: [0.65], w: 0.8, arch: 0.4, rows: 3, paneO: { colour: KOZ, glass: '22282b', arched: 0.4 } },
    { y0: 4.2, y1: 7.1, cols: [2.5], w: 1.0, arch: 0.4, rows: 3, paneO: { colour: KOZ, glass: '22282b', arched: 0.4 } },
    { y0: 4.0, y1: 7.4, cols: [5.0], w: 1.3, rows: 4, paneO: { colour: KOZ, glass: '22282b', cols: 2 } },
  ],
  cornice: { y: 8.2, col: 'cdc6b6', big: 0.7 },
  roof: { y0: 8.4, y1: 10.1, diep: 8, col: DAK, uit: 0.3 },
});

// ── Hardewikerstraat 15 (BAG 0014100010948852, 8,4 m; 1915): wit/crème gepleisterd met pilasters, garagedeur (dubbel, zwart) en voordeur 15 met bovenlicht, op de verdieping een rondboograam,
//    een blind boogveld en een groot raam, grijze goot en dakkapel met witte kast. Hex #ffffff (ondergrens): fotokleur --schaduw --wb 1720,520,8,260, vak 1578,270,50,100 (schaduwdeel; zon overbelicht). ──
const g15 = gevel('0014100010948852', [-114.1, -216.9], [-106.1, -219.6]);
huis(k, {
  knoop: 'hw15-voor', W: g15.breedte, mat: 'pleister', col: 'ffffff', eave: 8.0, winCol: KOZ, glass: '1d2326', sillCol: 'd8d3c4',
  rows: [
    { y0: 0.8, y1: 2.6, cols: [0.55], w: 0.7, rows: 3, paneO: { colour: KOZ, glass: '22282b', cols: 1 } },
    { y0: 0, y1: 3.4, cols: [2.6], w: 2.3, rows: 3, sill: false, paneO: { colour: KOZ, glass: '1b1d1f', cols: 2, transom: 2.6, top: { cols: 4, rows: 1 } } },
    { y0: 0, y1: 3.3, cols: [6.3], w: 1.05, rows: 3, sill: false, paneO: { colour: KOZ, glass: '1a1b1e', cols: 1, transom: 2.55, panel: 2.5, panelColour: '1a1b1e' } },
    { y0: 4.1, y1: 6.4, cols: [1.1], w: 0.9, arch: 0.4, rows: 3, paneO: { colour: KOZ, glass: '22282b', arched: 0.4 } },
    { y0: 4.0, y1: 6.7, cols: [6.3], w: 1.2, rows: 4, paneO: { colour: KOZ, glass: '22282b', cols: 2 } },
  ],
  cornice: { y: 7.9, col: 'd8d3c4', big: 1.1 },
  roof: { y0: 8.0, y1: 9.9, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('pleister').block(c.s(1.8), 4.2, WALL, c.s(3.8), 6.4, WALL + 0.03, 'f0ecdc'); // blind boogveld (iets lichter)
    k.block(c.s(1.6), 4.0, 0, c.R - 0.01, 4.4, WALL + 0.06, 'e6e1d1'); // lijst boven de pui
    const x = c.s(3.4); // dakkapel: witte kast met vier ramen
    k.mat('pleister').block(x - 2.0, 8.0, 0.0, x + 2.0, 9.5, WALL + 0.45, 'f4f1e8');
    for (let i = 0; i < 4; i++) k.pane(x - 1.5 + i, 8.3, 9.2, 0.8, { z: WALL + 0.45, colour: KOZ, glass: '1d2326', cols: 1, rows: 2, frame: 0.05, depth: 0.06 });
  },
});

// ── Hardewikerstraat 17 (BAG 0014100010909161, 7,6 m; monument, 1450): geelgeschilderd (blokvoegen), vier assen: begane grond met deur en drie boogramen/deuren op een zwarte plint,
//    eerste verdieping vier hoge boogramen met zwarte roeden, witte kroonlijst en een dakkapel met vier ramen; oranje pannen. Zij- (oost-)gevel met sierankers niet gebakken.
//    Kleur gemeten: Mapillary 783696245875086 (2018-09-04, zon), vak 1898,120,100,220 (zijgevel), --zon --wb 1841,420,10,300 (wit kozijn) → #a79c8a (tweede vak 1878,560,150,200). Vorm: Commons 'Hardewikerstraat 17.jpg' (2010) frontaal. ──
const g17 = gevel('0014100010909161', [-126, -212.8], [-118.8, -215.2]);
huis(k, {
  knoop: 'hw17-voor', W: g17.breedte, mat: 'pleister', col: 'a79c8a', eave: 8.4, winCol: '1f2a24', glass: '2b3438',
  rows: [
    { y0: 0.9, y1: 3.5, cols: [0.9, 2.75, 4.6, 6.45], w: 1.25, arch: 0.5, rows: 4, sill: false, paneO: { colour: '1f2a24', glass: '181d1b', arched: 0.5, cols: 2 } },
    { y0: 4.35, y1: 7.5, cols: [0.9, 2.75, 4.6, 6.45], w: 1.15, arch: 0.55, rows: 6, paneO: { colour: '1f2a24', glass: '2b3438', arched: 0.55, cols: 2 } },
  ],
  cornice: { y: 8.3, col: 'efece4', big: 1.7 },
  roof: { y0: 8.5, y1: 10.8, diep: 8, col: 'a8532f', uit: 0.3 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 0.9, WALL + 0.06, ZWART); // zwarte plint
    const x = c.s(3.7);
    k.mat('pleister').block(x - 1.9, 8.5, 0.0, x + 1.9, 9.9, WALL + 0.5, 'f4f1e8'); // dakkapel
    for (let i = 0; i < 4; i++) k.pane(x - 1.4 + i * 0.93, 8.75, 9.65, 0.82, { z: WALL + 0.5, colour: '1f2a24', glass: '2b3438', cols: 1, rows: 2, frame: 0.05, depth: 0.06 });
  },
});

// ── Hardewikerstraat 19 (BAG 0014100010916158, 7,6 m; monument, 1700): bruingele/beige baksteen boven een olijf-beige geschilderde begane grond (oud opschrift), witte kozijnen met gele rand, voordeur 19 met waaierlicht links.
//    Kleur gemeten: Mapillary 690488138365593 (2018-09-04, zon), baksteen boven vak 1920,160,60,90 → #a29489; beige beganegrond vak 1920,480,60,170 → #a8977e (beide --zon --wb 1420,440,70,15 = wit kozijn nr. 21a, zelfde zon).
//    Assen en dakkapel geschat naar Mapillary 1436834543329951, 783696245875086. ──
const g19 = gevel('0014100010916158', [-132.9, -209.6], [-126, -212.8]);
huis(k, {
  knoop: 'hw19-voor', W: g19.breedte, mat: 'baksteen', col: 'a29489', eave: 9.4, winCol: 'dfd2a8', glass: '1d2326',
  rows: [
    { y0: 4.1, y1: 6.5, cols: [1.3, 3.8, 6.3], w: 1.15, rows: 4, paneO: { colour: 'dfd2a8', glass: '22282b', cols: 2 } },
    { y0: 7.2, y1: 9.0, cols: [1.3, 3.8, 6.3], w: 1.1, rows: 3, paneO: { colour: 'dfd2a8', glass: '22282b', cols: 2 } },
  ],
  puiH: 3.6,
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.6, WALL + 0.06, 'a8977e');
    k.pane(c.s(1.0), 0.0, 3.2, 1.05, { z: WALL + 0.07, colour: 'efe6c8', glass: '2a2a2c', cols: 1, rows: 1, frame: 0.08, depth: 0.1, transom: 2.5, panel: 2.45, panelColour: 'efe6c8' });
    for (const x of [2.9, 4.7, 6.5]) k.pane(c.s(x), 0.8, 3.0, 1.2, { z: WALL + 0.07, colour: 'dfd2a8', glass: '1d2328', cols: 2, rows: 3, frame: 0.07, depth: 0.09 });
  },
  extra: (c) => {
    k.mat('pleister').block(c.L + L0, 3.6, 0, c.R - L0, 3.8, WALL + 0.08, 'c9bb92'); // band boven de pui
  },
  cornice: { y: 9.4, col: 'cfc7b2', big: 1.0 },
  roof: { y0: 9.5, y1: 11.1, diep: 8, col: DAK, uit: 0.3 },
});

// ── Hardewikerstraat 21a (BAG 0014100010930268, 4,9 m; 1850): witte begane grond met roze dubbele deur en twee grote ramen (klimrozen), baksteen met drie hoge witte ramen erboven.
//    Kleur gemeten: Mapillary 690488138365593 (2018-09-04, zon), baksteen vak 1498,200,15,180 (smal vak tussen twee ramen), --zon --wb 1420,440,70,15 (wit kozijn) → #cd9b8e (eerste vak 1390,260,22,140: #e1a697).
//    Wit gepleisterde begane grond: foto overbelicht (gemeten #ffffff = ondergrens) → geschat #f2eee2. Roze deurkleur geschat. ──
const g21 = gevel('0014100010930268', [-137.3, -207.5], [-132.9, -209.6]);
huis(k, {
  knoop: 'hw21a-voor', W: g21.breedte, mat: 'baksteen', col: 'cd9b8e', eave: 7.9, winCol: 'f2eee2', glass: '1f282c',
  rows: [{ y0: 4.1, y1: 6.9, cols: [0.8, 2.4, 4.0], w: 1.0, rows: 4, paneO: { colour: 'f2eee2', glass: '22282b', cols: 2 } }],
  puiH: 3.3,
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.3, WALL + 0.06, 'f2eee2');
    k.pane(c.s(0.8), 0.0, 2.9, 1.3, { z: WALL + 0.07, colour: 'f2eee2', glass: 'a1264f', cols: 2, rows: 1, frame: 0.07, depth: 0.1, transom: 2.5, panel: 2.45, panelColour: 'a1264f' });
    for (const x of [2.5, 4.0]) k.pane(c.s(x), 0.8, 3.0, 1.1, { z: WALL + 0.07, colour: 'f2eee2', glass: '1d2328', cols: 2, rows: 3, frame: 0.07, depth: 0.09 });
  },
  cornice: { y: 7.8, col: 'e6e1d3', big: 0.9 },
  roof: { y0: 7.9, y1: 9.1, diep: 8, col: DAK, uit: 0.3 },
});

// ── Hardewikerstraat 23 (BAG 0014100010960281, 7,9 m; 1915): bruinrode baksteen, vier assen met rondboogramen op de verdieping, begane grond met etalageramen en een groene deur met bovenlicht, gemetselde dakkapel links.
//    Kleur gemeten: Mapillary 690488138365593 (2018-09-04, zon), vak 1362,250,18,180, --zon --wb 1420,440,70,15 (wit kozijn 21a) → #b79a90. Verdeling geschat (schuin gezien). ──
const g23 = gevel('0014100010960281', [-144.5, -204.2], [-137.3, -207.5]);
huis(k, {
  knoop: 'hw23-voor', W: g23.breedte, mat: 'baksteen', col: 'b79a90', eave: 7.8, winCol: KOZ, glass: '1d2326',
  rows: [
    { y0: 0.8, y1: 2.9, cols: [0.95, 2.6], w: 1.35, rows: 3, paneO: { colour: KOZ, glass: '3a4144', cols: 2 } },
    { y0: 0.8, y1: 2.9, cols: [4.1], w: 1.0, rows: 3, paneO: { colour: KOZ, glass: '3a4144', cols: 1 } },
    { y0: 0, y1: 3.3, cols: [6.9], w: 1.05, rows: 3, sill: false, paneO: { colour: KOZ, glass: '2c5a3f', cols: 1, transom: 2.5, panel: 2.45, panelColour: '2c5a3f' } },
    { y0: 4.0, y1: 6.6, cols: [1.0, 2.95, 4.9, 6.85], w: 1.0, arch: 0.4, rows: 4, paneO: { colour: KOZ, glass: '22282b', arched: 0.4, cols: 2 } },
  ],
  cornice: { y: 7.7, col: 'e6e1d3', big: 0.9 },
  roof: { y0: 7.8, y1: 9.3, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('baksteen').slab([[c.s(0.4), 7.8], [c.s(3.3), 7.8], [c.s(3.3), 9.9], [c.s(0.4), 9.9]], 0, WALL, 'b79a90', { holes: [[[c.s(1.4), 8.4], [c.s(2.3), 8.4], [c.s(2.3), 9.5], [c.s(1.4), 9.5]]] });
    k.pane(c.s(1.85), 8.4, 9.5, 0.9, { z: WALL - 0.06, colour: KOZ, glass: '22282b', cols: 1, rows: 2, frame: 0.06, depth: 0.07 });
  },
});

const delen = [
  { knoop: 'hw13-voor', bag: '0014100010930269', gevel: g13 },
  { knoop: 'hw15-voor', bag: '0014100010948852', gevel: g15 },
  { knoop: 'hw17-voor', bag: '0014100010909161', gevel: g17 },
  { knoop: 'hw19-voor', bag: '0014100010916158', gevel: g19 },
  { knoop: 'hw21a-voor', bag: '0014100010930268', gevel: g21 },
  { knoop: 'hw23-voor', bag: '0014100010960281', gevel: g23 },
];
save('hardewikerstraat-2', k, delen, { bron: 'docs/panden/hardewikerstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
