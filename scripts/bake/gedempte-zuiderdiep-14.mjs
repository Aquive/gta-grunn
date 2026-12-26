// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 14 (docs/panden/gedempte-zuiderdiep-14.md). Noordwand (gevels kijken naar het zuiden), van oost naar west:
// 103/105, 109, 113, 117, 121, 123. Bakken: node scripts/bake/gedempte-zuiderdiep-14.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links/west), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'e8e6dd', ZWART = '1a1c1e', GLAS = '1d2328';
const awning = (x0, x1, y0, y1, uit, col) => {
  k.mat('schrijnwerk').add([[x0, y0, WALL], [x1, y0, WALL], [x1, y1, WALL + uit], [x0, y1, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y1 - 0.2, WALL + uit - 0.04, x1, y1, WALL + uit, col);
};
const pui = (c, { h, kozijn = WIT, achter = '2a2e33', ruiten = [], deur = null, plint = 0.45, plintCol = '3a3d42', fries = null }) => {
  k.mat('schrijnwerk').block(c.L, 0, 0, c.R, h, WALL - 0.1, achter);
  k.block(c.L, 0, 0, c.R, plint, WALL + 0.04, plintCol);
  for (const [x, w, o] of ruiten) k.pane(c.s(x), plint, h - 0.1, w, { z: WALL - 0.06, colour: kozijn, glass: GLAS, cols: Math.max(1, Math.round(w / 1.1)), rows: 1, frame: 0.08, depth: 0.08, ...(o || {}) });
  if (deur) k.pane(c.s(deur.x), 0.12, h - 0.1, deur.w, { z: WALL - 0.06, colour: deur.col ?? kozijn, glass: deur.glass ?? GLAS, cols: 1, rows: 1, frame: 0.09, depth: 0.09, panel: deur.panel ?? 0.9, panelColour: deur.col ?? kozijn });
  if (fries) k.mat('schrijnwerk').block(c.L, h, 0, c.R, h + fries.h, WALL + 0.08, fries.col);
};
const bandjes = (c, ys, col, mat = 'natuursteen') => { k.mat(mat); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.14, WALL + 0.05, col); };
const erker = (c, x, y0, y1, w, col, uit = 0.5) => {
  k.mat('schrijnwerk');
  k.block(c.s(x) - w / 2, y0, WALL, c.s(x) + w / 2, y1, WALL + uit, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.2, w - 0.3, { z: WALL + uit + 0.02, colour: WIT, glass: GLAS, cols: 3, rows: 2, frame: 0.06, depth: 0.05 });
  k.mat('natuursteen').block(c.s(x) - w / 2 - 0.05, y1, WALL, c.s(x) + w / 2 + 0.05, y1 + 0.12, WALL + uit + 0.08, WIT);
};

// ── Gedempte Zuiderdiep 103/105 (BAG 0014100010932679, 12,70 m, BAG h 14,98; 1936; ook Nieuwstad 42a-56): hoog hoekblok van rode baksteen met witte banden, erkers met groene luiken, kleine boogvensters met steenornament, bovenste laag met smalle ramen, pannendak; beneden Tainted Love Tattoo (grijze luifel TATTOO) en Kledingreparatie Zuiderdiep (oranje luifel).
//    Kleur gemeten: Mapillary 392233568569546 (2020-06-26, zon), baksteen vak 1718,60,150,150 --zon (geen wb: geen neutraal vak in dezelfde zon) → BR103. Grazend gezien (±50°); ramen/erkers uit de verhoudingen, geschat. ──
const g103 = gevel('0014100010932679', [-153.5, 525.9], [-140.8, 526.5]);
const BR103 = '5b4b4a', GROEN = '2f4f45';
huis(k, {
  knoop: 'zd103-voor', W: g103.breedte, mat: 'baksteen', col: BR103, eave: 13.6, winCol: WIT, glass: GLAS, puiH: 3.9,
  rows: [
    { y0: 4.6, y1: 6.7, cols: [1.5, 4.3, 6.9], w: 1.1, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 8.0, y1: 10.2, cols: [4.3, 6.9], w: 0.7, arch: 0.3, rows: 3, paneO: { colour: WIT, arched: 0.3 } },
    { y0: 8.1, y1: 10.2, cols: [1.5], w: 1.1, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 11.4, y1: 13.1, cols: [1.2, 2.8, 4.4, 6.0, 7.6], w: 0.6, rows: 3, paneO: { colour: WIT, cols: 1 } },
  ],
  roof: { y0: 13.7, y1: 15.0, diep: 8, col: '3d3f44', uit: 0.25 },
  pui: (c) => {
    pui(c, { h: 3.9, ruiten: [[2.0, 2.8], [5.2, 2.4]], deur: { x: 7.9, w: 1.2 }, fries: { h: 0.3, col: '2a2e33' } });
    k.mat('baksteen').block(c.s(9.0), 0, 0, c.R, 3.9, WALL + 0.03, BR103);
    k.mat('schrijnwerk').block(c.s(9.0) + 0.4, 0.3, WALL, c.R - 0.4, 3.6, WALL + 0.04, '2a2e33');
    awning(c.s(0.4), c.s(4.2), 3.2, 3.6, 0.7, '575d63'); // grijze luifel TATTOO
    awning(c.s(4.4), c.s(8.8), 3.2, 3.6, 0.7, 'd9622b'); // oranje luifel
    merkBord(k, 'TATTOO', { x: c.s(2.3), y: 3.28, z: WALL + 0.68, w: 2.2, h: 0.22, tekst: 'TATTOO', bord: false, fg: 'f2f2f2', font: 'archivo', frac: 0.9 });
  },
  extra: (c) => {
    bandjes(c, [4.1, 7.55, 10.9, 13.55], 'e0dccf');
    erker(c, 10.5, 4.3, 7.4, 2.3, '6a4b44');
    erker(c, 10.5, 7.9, 11.0, 2.3, GROEN);
    erker(c, 10.5, 11.3, 13.3, 2.3, WIT);
    k.mat('schrijnwerk'); // groene luiken naast de westelijke erkerraam
    for (const [y0, y1] of [[4.6, 6.7], [8.1, 10.2]]) { k.block(c.s(2.2), y0, WALL, c.s(2.6), y1, WALL + 0.05, GROEN); }
  },
});

// ── Gedempte Zuiderdiep 109 (BAG 0014100010906565, 5,0 m, BAG h 8,84; 1680): smal baksteenpand met trapgevel en rood pannendak (in 2020 in de steigerdoeken), begane grond met winkel.
//    Kleur: baksteen als nr. 103/105 → GESCHAT (op de foto's alleen achter de steiger of van achteren gezien). De steiger staat in Mapillary 2020; gevel geschat uit de buurpanden en het dakprofiel (rood pannendak, trapgevel). ──
const g109 = gevel('0014100010906565', [-158.7, 525.4], [-153.7, 525.9]);
huis(k, {
  knoop: 'zd109-voor', W: g109.breedte, mat: 'baksteen', col: BR103, eave: 5.9, winCol: WIT, glass: GLAS, puiH: 3.2,
  top: { kind: 'trap', top: 8.8, neck: 1.8, steps: 3, col: BR103 },
  rows: [{ y0: 3.9, y1: 5.5, cols: [1.4, 3.6], w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } }],
  pui: (c) => {
    pui(c, { h: 3.2, kozijn: 'd8d2c0', ruiten: [[1.4, 1.7]], deur: { x: 3.8, w: 1.1, col: 'd8d2c0' }, fries: { h: 0.3, col: 'd8d2c0' } });
  },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 5.9, 0, c.R + 0.03, 6.05, WALL + 0.1, 'cbc7c0');
  },
});

// ── Gedempte Zuiderdiep 113 (BAG 0014100010909195, 11,5 m, BAG h 7,65; 1850; ook Nieuwstad 58a/b): vrijstaand lijkend huis met brede dakoversteek, hoog schilddak van oranje pannen, gevel grotendeels met klimop begroeid (grijs pleister links met zwarte voordeur), twee lagen kleine ramen, tweede deur rechts.
//    Kleur gemeten: pleister Mapillary 4212693872103514 (2020-06-26, zon), vak 1395,650,60,250 --zon → #8d8e88; klimop vak 1700,400,250,250 --zon → #29322b; dak Commons 20130403 Zuiderdiep 113 (2013-04-03, zon), vak 500,230,300,150 --zon → #805e4b.
//    Frontaal gezien (Commons 2013, 67 px/m): assen en raamhoogtes gemeten. ──
const g113 = gevel('0014100010909195', [-173.6, 523.9], [-162.2, 525.2]);
const PL113 = '8d8e88', KLIM = '29322b', PAN113 = '805e4b';
huis(k, {
  knoop: 'zd113-voor', W: g113.breedte, mat: 'pleister', col: KLIM, eave: 4.9, winCol: 'ddd8c8', glass: GLAS,
  zones: [{ x0: 0, x1: 1.9, col: PL113, eave: 4.9 }, { x0: 1.9, x1: g113.breedte, col: KLIM, eave: 4.9 }],
  rows: [
    { y0: 0.12, y1: 2.5, cols: [1.45], w: 0.95, sill: false, rows: 1, paneO: { colour: 'ddd8c8', glass: '16191b', cols: 1, rows: 1, panel: 1.5, panelColour: '1a1c1e' } },
    { y0: 3.0, y1: 4.2, cols: [1.65], w: 0.4, rows: 2, paneO: { colour: 'ddd8c8', cols: 1 } },
    { y0: 0.75, y1: 2.25, cols: [4.5, 7.5], w: 0.9, rows: 3, paneO: { colour: 'ddd8c8', cols: 2 } },
    { y0: 2.8, y1: 4.3, cols: [4.7, 7.2, 10.0], w: 0.9, rows: 3, paneO: { colour: 'ddd8c8', cols: 2 } },
    { y0: 0.12, y1: 2.5, cols: [10.1], w: 0.95, sill: false, rows: 1, paneO: { colour: 'ddd8c8', glass: '16191b', cols: 1, rows: 1, panel: 1.5, panelColour: '1a1c1e' } },
  ],
  roof: { y0: 4.95, y1: 8.1, diep: 4.2, col: PAN113, uit: 0.55 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.1, 4.78, 0, c.R + 0.1, 4.95, WALL + 0.45, 'e0dccf'); // dakrand
    k.mat('baksteen').block(c.s(2.6), 6.0, -1.5, c.s(3.2), 9.0, -0.9, '8a4a3a'); // schoorsteen
  },
});

// ── Gedempte Zuiderdiep 117 (BAG 0014100010927667, 11,0 m, BAG h 11,94; 1906): Veilinghuis Klinkhamer: rode baksteen, twee verdiepingen met hoge boogramen in witte omlijsting, brede witte fascia met het opschrift VEILINGHUIS KLINKHAMER boven de begane grond met etalageramen, groene luifel, deur rechts met bovenlicht.
//    Kleur gemeten: Mapillary 2318393034958652 (2020-06-26, zon), baksteen vak 1753,275,60,45 --zon → #7f6161 (geen wb: geen wit vlak groot genoeg). Grazend gezien (±55°); kolommen en raamhoogtes geschat uit de gevelbreedte. ──
const g117 = gevel('0014100010927667', [-204.5, 521.7], [-193.6, 522.9]);
const BR117 = '7f6161';
huis(k, {
  knoop: 'zd117-voor', W: g117.breedte, mat: 'baksteen', col: BR117, eave: 10.9, winCol: WIT, glass: GLAS, puiH: 3.9,
  rows: [
    { y0: 4.9, y1: 7.5, cols: [1.4, 4.1, 6.8, 9.5], w: 1.2, arch: 0.4, rows: 4, paneO: { colour: 'e9e1c9', arched: 0.4 } },
    { y0: 8.1, y1: 10.4, cols: [1.4, 4.1, 6.8, 9.5], w: 1.2, arch: 0.4, rows: 4, paneO: { colour: 'e9e1c9', arched: 0.4 } },
  ],
  cornice: { y: 10.9, col: WIT, big: 1.1 },
  roof: { y0: 11.0, y1: 11.9, diep: 7, col: '3a3d42', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.9, achter: '2a2e33', ruiten: [[2.0, 1.5], [4.1, 1.5], [6.2, 1.5]], deur: { x: 9.5, w: 1.3, col: '1d2321', panel: 1.0 } });
    k.mat('natuursteen').block(c.L - 0.05, 3.9, 0, c.R + 0.05, 4.5, WALL + 0.14, 'e6e0cf'); // fascia
    awning(c.s(0.2), c.s(5.0), 3.5, 3.9, 0.7, '1f6f52'); // groene luifel
    merkBord(k, 'VEILINGHUIS KLINKHAMER', { x: c.s(5.5), y: 4.0, z: WALL + 0.15, w: 8.0, h: 0.4, tekst: 'VEILINGHUIS KLINKHAMER', bord: false, fg: '2a2a28', font: 'playfair', frac: 0.85 });
  },
  extra: (c) => {
    // lichte boogstrekken boven de ramen (steenband)
    bandjes(c, [7.55, 10.45], 'b59a8c', 'baksteen');
  },
});

// ── Gedempte Zuiderdiep 121 (BAG 0014100010913505, 4,9 m, BAG h 5,3; 1800): laag winkelpandje (ModieS) van roze-oranje pleister met gele kozijnen, brede etalageruit en deur, donker leien dak met gele dakkapel.
//    Kleur gemeten: Mapillary 312925123803673 (2020-06-26, zon), pleister vak 1758,975,185,37 --zon → #58413c (onder de dorpel, mogelijk iets te donker); leisteen vak 1798,480,120,35 → #545861; gele kozijnen 81 % overbelicht → GESCHAT #e0bc4a. Gezien schuin (±50°) en als buurpand op de Commons-foto van nr. 123. ──
const g121 = gevel('0014100010913505', [-216.7, 520], [-211.8, 520.7]);
const PL121 = '58413c', GEEL = 'e0bc4a';
huis(k, {
  knoop: 'zd121-voor', W: g121.breedte, mat: 'pleister', col: PL121, eave: 3.7, winCol: GEEL, glass: GLAS, puiH: 3.0, rows: [],
  roof: { y0: 3.75, y1: 5.4, diep: 6, col: '545861', uit: 0.2 },
  pui: (c) => {
    pui(c, { h: 3.0, kozijn: GEEL, achter: '2a2e33', ruiten: [[1.6, 2.5]], deur: { x: 3.9, w: 1.0, col: '203a2a' }, plint: 0.6, plintCol: PL121 });
    merkBord(k, 'ModieS', { x: c.s(1.6), y: 2.0, z: WALL + 0.03, w: 1.8, h: 0.55, tekst: 'ModieS', bord: false, fg: 'f2f2f2', font: 'playfair', frac: 0.95 });
  },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L, 3.0, 0, c.R, 3.7, WALL + 0.08, GEEL); // gele fascia
    // dakkapel met gele omlijsting
    k.block(c.s(2.45) - 1.2, 3.9, -1.0, c.s(2.45) + 1.2, 5.0, WALL + 0.25, GEEL);
    k.pane(c.s(2.45), 4.0, 4.9, 1.9, { z: WALL + 0.26, colour: '2a2e33', glass: GLAS, cols: 2, rows: 1, frame: 0.06, depth: 0.06 });
  },
});

// ── Gedempte Zuiderdiep 123 (BAG 0014100010927670, 5,4 m, BAG h 8,99; 1896): rode baksteen met gele kozijnen en kroonlijst, begane grond met twee boogramen en deur met bovenlicht (rechts), eerste verdieping met drie hoge boogramen met stenen bogen, gele fries, leien mansardedak met dakkapel met fronton.
//    Kleur gemeten: Commons '20130401 Zuiderdiep 123 Groningen NL.jpg' (Wutsje, CC BY-SA 3.0, 2013-04-01, zon), baksteen vak 340,1140,600,50 --zon --wb 60,1300,100,120 (wit gepleisterde buurgevel nr. 125 in dezelfde zon; wb-factoren 1,06/0,98/0,98: rood blijft rood) → #9b6852, maar 7 % van het vak is overbelicht (ondergrens → GESCHAT);
//    gele lijsten (68 % overbelicht → GESCHAT), leisteen vak 400,470,100,90 --zon → #575756. Frontaal gezien (137 px/m); assen en hoogtes uit de foto gemeten. ──
const g123 = gevel('0014100010927670', [-222, 519.1], [-216.7, 520]);
const BR123 = '9b6852', GEEL123 = 'd9b64a';
huis(k, {
  knoop: 'zd123-voor', W: g123.breedte, mat: 'baksteen', col: BR123, eave: 8.0, winCol: GEEL123, glass: GLAS,
  rows: [
    { y0: 0.8, y1: 3.15, cols: [1.0, 2.7], w: 1.25, arch: 0.35, rows: 2, paneO: { colour: GEEL123, arched: 0.35, glass: '15191c' } },
    { y0: 0.12, y1: 3.2, cols: [4.4], w: 1.1, arch: 0.3, sill: false, rows: 1, paneO: { colour: GEEL123, arched: 0.3, glass: '15191c', panel: 1.9, panelColour: '1d2321' } },
    { y0: 4.15, y1: 6.4, cols: [1.0, 2.7, 4.4], w: 1.25, arch: 0.35, rows: 4, paneO: { colour: GEEL123, arched: 0.35, cols: 2 } },
  ],
  roof: { y0: 8.1, y1: 9.3, diep: 6, col: '575756', uit: 0.15 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L - 0.05, 7.05, 0, c.R + 0.05, 7.55, WALL + 0.08, GEEL123); // gele fries
    k.mat('natuursteen').block(c.L - 0.12, 7.9, 0, c.R + 0.12, 8.2, WALL + 0.3, GEEL123); // kroonlijst
    k.mat('baksteen').block(c.L + 0.2, 6.5, 0, c.R - 0.2, 6.9, WALL + 0.04, 'a1634a'); // boogstrekken (iets lichter, geschat)
    // dakkapel met fronton
    k.mat('baksteen').block(c.s(2.7) - 0.55, 8.2, -0.3, c.s(2.7) + 0.55, 10.1, WALL + 0.24, BR123);
    k.pane(c.s(2.7), 8.5, 9.9, 0.85, { z: WALL + 0.25, colour: '1d2321', glass: '9aa6aa', cols: 2, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('schrijnwerk').add([[c.s(2.7) - 0.95, 10.1, WALL + 0.26], [c.s(2.7) + 0.95, 10.1, WALL + 0.26], [c.s(2.7), 10.8, WALL + 0.26]], [[0, 1, 2]], GEEL123);
  },
});

const delen = [
  { knoop: 'zd103-voor', bag: '0014100010932679', gevel: g103 },
  { knoop: 'zd109-voor', bag: '0014100010906565', gevel: g109 },
  { knoop: 'zd113-voor', bag: '0014100010909195', gevel: g113 },
  { knoop: 'zd117-voor', bag: '0014100010927667', gevel: g117 },
  { knoop: 'zd121-voor', bag: '0014100010913505', gevel: g121 },
  { knoop: 'zd123-voor', bag: '0014100010927670', gevel: g123 },
];
save('gedempte-zuiderdiep-14', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-14.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
