// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Spilsluizen, plak 4 (zuidwand, gevels kijken naar het noordnoordwesten/de straat; links = oost): 30, 28 (nog: 26, 24, 20).
// Bakken: node scripts/bake/spilsluizen-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/spilsluizen-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links/oost), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Spilsluizen 30 (BAG 0014100010937258, 8,36 m, BAG h 14,18): neoclassicistisch herenhuis, rode baksteen, vier assen met hoge boogramen in rijk witte stucomlijsting,
//    deur in de tweede as met portaal, balkon met smeedijzeren hek boven de rechter drie assen op een console, witte kroonlijst met tandlijst, leien dak.
//    Kleur: Commons 'Groningen Spilsluizen 30.JPG' (2010, CC BY-SA 3.0 nl, bewolkt): baksteen vak 880,1180,26,280 --wb 130,890,100,30 (wit kozijn/kroonlijst van nr. 28) → #866962 (bewolkt = geschat; vak 640,680,60,270 onder de kroonlijst: #74615d);
//    wit stuc geschat #e6e2d8; dak geschat. Schuin gezien (±55°): assen met een projectieve schatting (4 assen op 1,4/3,3/5,1/7,0 m), hoogtes op 78 px/m links. ──
const g30 = gevel('0014100010937258', [-212.1, -198.9], [-204.6, -202.6]);
const BR30 = '866962', WIT = 'e6e2d8', DONKER = '1f2a28', DAK = '4d4f55';
huis(k, {
  knoop: 's30-voor', W: g30.breedte, mat: 'baksteen', col: BR30, eave: 10.2, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.4, y1: 2.9, cols: [1.4, 5.13, 7.0], w: 1.0, arch: 0.4, rows: 5, paneO: { colour: DONKER, arched: 0.4 } },
    { y0: 4.2, y1: 6.6, cols: [1.4, 3.27, 5.13, 7.0], w: 1.0, arch: 0.4, rows: 5, paneO: { colour: DONKER, arched: 0.4 } },
    { y0: 7.5, y1: 9.9, cols: [1.4, 3.27, 5.13, 7.0], w: 1.0, arch: 0.4, rows: 5, paneO: { colour: DONKER, arched: 0.4 } },
    { y0: 0.4, y1: 2.9, cols: [3.27], w: 1.0, rows: 5, sill: false, paneO: { colour: '5a2a22' } }, // deur
  ],
  cornice: { y: 10.2, col: WIT, big: 1.8 },
  roof: { y0: 11.5, y1: 13.6, diep: 9, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('pleister');
    // witte stucomlijsting (hoge omlijsting met krul) om alle ramen
    const rij = [[0.4, 2.9, [1.4, 5.13, 7.0]], [4.2, 6.6, [1.4, 3.27, 5.13, 7.0]], [7.5, 9.9, [1.4, 3.27, 5.13, 7.0]]];
    for (const [y0, y1, xs] of rij) for (const x of xs) {
      k.block(c.s(x) - 0.78, y0 - 0.05, 0, c.s(x) - 0.55, y1 + 0.55, WALL + 0.06, WIT); k.block(c.s(x) + 0.55, y0 - 0.05, 0, c.s(x) + 0.78, y1 + 0.55, WALL + 0.06, WIT);
      k.block(c.s(x) - 0.78, y1 + 0.35, 0, c.s(x) + 0.78, y1 + 0.55, WALL + 0.08, WIT); k.block(c.s(x) - 0.3, y1 + 0.55, 0, c.s(x) + 0.3, y1 + 0.8, WALL + 0.08, WIT); // krul
    }
    // portaal om de deur (tweede as)
    k.block(c.s(3.27) - 0.8, 0, 0, c.s(3.27) - 0.55, 3.2, WALL + 0.1, WIT); k.block(c.s(3.27) + 0.55, 0, 0, c.s(3.27) + 0.8, 3.2, WALL + 0.1, WIT);
    k.block(c.s(3.27) - 0.8, 3.05, 0, c.s(3.27) + 0.8, 3.3, WALL + 0.12, WIT);
    // balkon boven de rechter drie assen: plaat op console + smeedijzeren hek
    k.mat('natuursteen').block(c.s(2.4), 3.55, 0, c.R + 0.04, 3.85, WALL + 0.95, WIT);
    k.mat('ijzer');
    k.block(c.s(2.4), 3.85, WALL + 0.9, c.R + 0.04, 3.9, WALL + 0.95, '15181a'); k.block(c.s(2.4), 4.8, WALL + 0.9, c.R + 0.04, 4.85, WALL + 0.95, '15181a');
    for (let x = 2.45; x < c.W - 0.03; x += 0.16) k.block(c.s(x), 3.9, WALL + 0.9, c.s(x) + 0.03, 4.8, WALL + 0.93, '15181a');
    // hek voor de begane grond (witte spijlen met punten)
    for (let x = 0.1; x < c.W - 0.05; x += 0.2) k.block(c.s(x), 0, WALL + 0.55, c.s(x) + 0.03, 0.85, WALL + 0.58, 'e6e2d8');
    // kroonlijst met tandlijst
    k.mat('natuursteen'); for (let x = 0.05; x < c.W - 0.1; x += 0.3) k.block(c.s(x), 9.95, WALL, c.s(x) + 0.14, 10.2, WALL + 0.15, WIT);
  },
});

// ── Spilsluizen 28 (BAG 0014100010934577, 9,88 m, BAG h 10,90): jaren-twintig baksteenpand, donkere plint, deur met ruit en raam op de begane grond (rechts), erker met wit lijstwerk op de eerste verdieping,
//    witte kroonlijst met dakkapellenrij, leien dak. Op de foto alleen de rechter ±6,5 m gezien (links buiten beeld, de poort/boog en de linker assen zijn geschat).
//    Kleur: Commons 'Groningen Spilsluizen 30.JPG' (bewolkt): baksteen vak 25,930,150,230 --wb 130,890,100,30 (wit kroonlijstband, in dezelfde schaduwloze bewolking; factoren 0,98/1,00/1,05) → #805f59 (bewolkt = geschat). ──
const g28 = gevel('0014100010934577', [-203.6, -203.1], [-194.8, -207.6]);
const BR28 = '805f59', PLINT28 = '45332f', DAK28 = '4d4f55';
huis(k, {
  knoop: 's28-voor', W: g28.breedte, mat: 'baksteen', col: BR28, eave: 8.7, winCol: 'ece8de', glass: '1d2328',
  rows: [
    { y0: 1.4, y1: 3.2, cols: [6.6, 1.3], w: 1.35, rows: 4, paneO: { colour: '26302d', cols: 3 } },
    { y0: 5.2, y1: 7.2, cols: [1.3], w: 1.1, rows: 4, paneO: { colour: '26302d', cols: 2 } },
  ],
  cornice: { y: 8.7, col: 'ece8de', big: 2.2 },
  roof: { y0: 9.8, y1: 10.8, diep: 9, col: DAK28, uit: 0.3 },
  extra: (c) => {
    k.mat('baksteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.95, WALL + 0.05, PLINT28); // donkere plint
    // deur rechts (zwart, met ruit) en boog links (poort)
    k.mat('schrijnwerk').block(c.s(9.07) - 0.55, 0, WALL, c.s(9.07) + 0.55, 3.3, WALL + 0.06, 'ece8de');
    k.block(c.s(9.07) - 0.45, 0, WALL + 0.06, c.s(9.07) + 0.45, 2.6, WALL + 0.1, '15181a');
    k.pane(c.s(9.07), 2.7, 3.2, 0.9, { z: WALL + 0.07, colour: 'ece8de', glass: '2b3438', cols: 1, rows: 1, frame: 0.05, depth: 0.04 });
    // erker (wit lijstwerk): onderplaat, drie ruiten, bovenplaat
    k.mat('pleister').block(c.s(7.0) - 1.6, 4.55, 0, c.s(7.0) + 1.6, 4.85, WALL + 0.7, 'ece8de');
    k.mat('baksteen').block(c.s(7.0) - 1.5, 4.85, 0, c.s(7.0) + 1.5, 7.55, WALL + 0.55, BR28);
    k.mat('pleister').block(c.s(7.0) - 1.6, 7.55, 0, c.s(7.0) + 1.6, 7.8, WALL + 0.7, 'ece8de');
    k.pane(c.s(7.0), 5.0, 7.4, 2.8, { z: WALL + 0.56, colour: '26302d', glass: '1d2328', cols: 3, rows: 3, frame: 0.06, depth: 0.05 });
    // dakkapellen (wit, vierruits) boven de kroonlijst
    k.mat('pleister').block(c.s(2.2), 9.5, -1.0, c.s(5.0), 11.0, WALL + 0.5, 'ece8de');
    k.pane(c.s(3.6), 9.7, 10.8, 2.6, { z: WALL + 0.51, colour: '26302d', glass: '1d2328', cols: 4, rows: 2, frame: 0.05, depth: 0.05 });
  },
});

const delen = [
  { knoop: 's30-voor', bag: '0014100010937258', gevel: g30 },
  { knoop: 's28-voor', bag: '0014100010934577', gevel: g28 },
];
save('spilsluizen-4', k, delen, { bron: 'docs/panden/spilsluizen-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
