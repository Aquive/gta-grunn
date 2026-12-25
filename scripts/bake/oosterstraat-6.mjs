// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oosterstraat, plak 6. Westwand (kijkt naar het oosten, links = zuid): 17, 13/15. Oostwand (kijkt naar het westen, links = noord): 12, 14, 16, 18 (18 zuidelijkst).
// Bakken: node scripts/bake/oosterstraat-6.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oosterstraat-6.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkBord, merkUithang, bloem } from './merk.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
await loadMerkFonts();
zuinigePane(k);
const WIT = 'f2eee2', DAK = '2a2e33', ZWART = '1c1c1e';
const L0 = 0.01; // inzet tegen coplanaire zijvlakken

// ── Oosterstraat 12 (BAG 0014100010958771, 7,0 m, h 9,1 m): donkere baksteen, drie assen met witte kozijnen, grijs gepleisterde pui met glas; Vintage Island (OSM 2021).
//    Kleur gemeten: Mapillary 235756398352907 (2020-07-05, bewolkt), vak 1598,200,22,220, --wb 1540,265,10,250 (wit kozijn) → #6e5f5b. Vensterverdeling en hoogte uit schuine beelden: geschat. ──
const g12 = gevel('0014100010958771', [189.3, 161.5], [192.5, 167.7]);
huis(k, {
  knoop: 'o12-voor', W: g12.breedte, mat: 'baksteen', col: '6e5f5b', eave: 9.9, puiH: 3.6,
  rows: [{ y0: 3.9, y1: 6.4, cols: [1.1, 3.5, 5.9], w: 1.1, rows: 4 }, { y0: 6.9, y1: 8.6, cols: [1.1, 3.5, 5.9], w: 1.0, rows: 3 }],
  cornice: { y: 9.6, col: 'e6e1d3', big: 1.0 },
  roof: { y0: 9.9, y1: 11.2, diep: 8, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.6, WALL + 0.06, '8e8f8c'); // grijs pleisterwerk
    k.pane(c.s(2.6), 0.35, 3.0, 4.4, { z: WALL + 0.07, colour: '2a2a2c', glass: '1d2328', cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(5.9), 0.1, 2.9, 1.1, { z: WALL + 0.07, colour: '2a2a2c', glass: '14181a', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 0.9, panelColour: '2a2a2c' });
    merkBord(k, 'Vintage Island', { x: c.s(3.5), y: 3.05, z: WALL + 0.1, w: 3.2, h: 0.5, tekst: 'VINTAGE ISLAND', bg: '1c1c1e', fg: 'f2efe6', font: 'archivo', frac: 0.55 });
  },
});

// ── Oosterstraat 14 (BAG 0014100010951590, 4,8 m, h 7,3 m): baksteen met een hoog raam (glas-in-lood bovenlicht), witte ornamentele kroonlijst, crème pui met deur (nr. 14); The Smooth Brothers (OSM 2021).
//    Kleur gemeten: Commons 'Groningen - Oosterstraat 16.jpg' (linkerbuur, 2017, CC BY-SA 4.0, bewolkt), vak 255,900,55,600, --wb 452,1010,16,500 (wit kozijn van 16) → baksteen #957c61, crème pui vak 90,2150,40,500 → #b5ae88.
//    Alleen de rechter 1,3 m van de gevel is gezien: tweede raam, deurpositie en verdelingen geschat. ──
const g14 = gevel('0014100010951590', [192.8, 168.5], [195.1, 172.7]);
huis(k, {
  knoop: 'o14-voor', W: g14.breedte, mat: 'baksteen', col: '957c61', eave: 7.4, puiH: 4.3,
  rows: [{ y0: 4.55, y1: 7.2, cols: [1.1, 3.6], w: 1.2, rows: 3 }],
  cornice: { y: 7.35, col: 'e6e1d3', big: 1.0 },
  roof: { y0: 7.4, y1: 8.6, diep: 8, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 4.3, WALL + 0.06, 'b5ae88');
    k.pane(c.s(2.0), 0.4, 3.5, 2.8, { z: WALL + 0.07, colour: 'd8d2b4', glass: '1d2328', cols: 2, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(3.95), 0.05, 3.5, 0.95, { z: WALL + 0.07, colour: 'd8d2b4', glass: '2a3034', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 3.1, panelColour: 'd8d2b4' });
    merkBord(k, 'The Smooth Brothers', { x: c.s(2.0), y: 3.6, z: WALL + 0.1, w: 2.7, h: 0.45, tekst: 'THE SMOOTH BROTHERS', bg: '1d2b3a', fg: 'f0e6d0', font: 'archivo', frac: 0.5 });
  },
});

// ── Oosterstraat 16 (BAG 0014100010920593, 5,2 m, h 6,3 m BAG maar op de foto ±9 m; gemeentelijk monument): bruinoranje baksteen, twee lagen met drie witte ramen (onder: hoog, boven: laag, getoogde latei),
//    witte kroonlijst met consoles en een kleine tentdak-nok; zwarte pui met luifel en rolluik. Oddity (OSM 2023; in 2020 hing hier het bord Vintage Island).
//    Kleur gemeten: Commons 'Groningen - Oosterstraat 16.jpg' (2017-06-04, CC BY-SA 4.0, bewolkt/schaduw), vak 770,1000,50,500, --wb 452,1010,16,500 (wit kozijn) → #9a8169. Frontaal: alles gezien. ──
const g16 = gevel('0014100010920593', [195.2, 172.6], [197.5, 177.3]);
huis(k, {
  knoop: 'o16-voor', W: g16.breedte, mat: 'baksteen', col: '9a8169', eave: 8.3, puiH: 4.0,
  rows: [{ y0: 4.05, y1: 6.75, cols: [1.07, 2.6, 4.16], w: 1.12, rows: 4, paneO: { cols: 2 } }, { y0: 7.2, y1: 7.98, cols: [1.07, 2.6, 4.16], w: 1.12, rows: 2 }],
  cornice: { y: 8.3, col: 'e9e3cf', big: 1.3 },
  roof: { y0: 8.5, y1: 10.0, diep: 6, col: '2a2e33', uit: 0.3 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 4.0, WALL + 0.06, '1b1c26'); // zwarte (blauwzwarte) beplanking
    k.block(c.L + L0, 3.35, WALL, c.R - L0, 3.7, WALL + 0.55, '15151a'); // luifel
    k.mat('ijzer').block(c.L + 0.2, 0.1, WALL, c.R - 0.2, 3.3, WALL + 0.12, '6c7076'); // rolluik
    merkBord(k, 'Oddity', { x: c.s(2.6), y: 3.72, z: WALL + 0.1, w: 1.9, h: 0.26, tekst: 'oddity', bg: '9fb89a', fg: 'f2f0ea', font: 'pacifico', frac: 0.7 });
  },
});

// ── Oosterstraat 18 / 18a (BAG 0014100010906602, 5,2 m, BAG h 8,5 m maar op de foto ±14 m; gemeentelijk monument, 1915): bruingele baksteen met witte stucwerklijsten, bovenin drie rechte ramen, op de eerste laag drie rondbogen met balustrade,
//    getoogde lateien met smeedijzeren sierankers, witte kroonlijst; pui crème-geel (2020; 2017 paars), houten deuren. Kinki (OSM 2025; oranje neonschrift in 2017).
//    Kleur gemeten: Commons 'Oosterstraat 18-18a.jpg' (2017-02-12, CC BY-SA 4.0, zon), vak 1210,960,50,200 (pijler tussen de bovenramen), --zon --wb 1060,1480,35,50 (wit stucblok) → #ab8350 (tweede pijler 890,960,50,200: #b88a55; tweede wb 950,2140,250,20: #b0824e).
//    Pui en kozijnen crème geschat naar Mapillary 568098894158455 / 1214303989016602 (2020; niet gemeten). ──
const g18 = gevel('0014100010906602', [197.5, 177.3], [199.7, 182.0]);
huis(k, {
  knoop: 'o18-voor', W: g18.breedte, mat: 'baksteen', col: 'ab8350', eave: 12.6, puiH: 4.1, winCol: 'e8e0c4',
  rows: [
    { y0: 4.8, y1: 7.45, cols: [1.0, 2.55, 4.1], w: 1.0, arch: 0.5, rows: 4, paneO: { colour: 'e8e0c4', glass: '1d2328', arched: 0.5 } },
    { y0: 8.75, y1: 10.95, cols: [1.0, 2.55, 4.1], w: 1.05, rows: 4, paneO: { colour: 'e8e0c4', glass: '1d2328' } },
  ],
  cornice: { y: 12.6, col: 'ece6d4', big: 1.4 },
  roof: { y0: 12.7, y1: 13.8, diep: 8, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 4.1, WALL + 0.06, 'e6d9a8'); // crème-gele pui (2020)
    k.pane(c.s(2.75), 0.45, 3.4, 2.2, { z: WALL + 0.07, colour: 'e6d9a8', glass: '1d2328', cols: 1, rows: 1, frame: 0.1, depth: 0.1 });
    k.pane(c.s(1.0), 0.05, 3.5, 0.8, { z: WALL + 0.07, colour: '6b3a24', glass: '2a2a2c', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 2.6, panelColour: '6b3a24' });
    k.pane(c.s(4.25), 0.05, 3.5, 0.8, { z: WALL + 0.07, colour: '6b3a24', glass: '2a2a2c', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 2.6, panelColour: '6b3a24' });
    k.mat('neon'); letters(k, 'Kinki', c.s(2.75), 2.6, WALL + 0.03, 1.5, 0.5, { font: 'pacifico', colour: 'f59a2b', depth: 0.01 }); // oranje neonschrift in de etalage
  },
  extra: (c) => {
    k.mat('pleister'); // witte balustrade onder de rondbogen en lijsten
    k.block(c.L + 0.1, 4.1, 0, c.R - 0.1, 4.8, WALL + 0.1, 'ece6d4');
    k.block(c.L + L0, 8.2, 0, c.R - L0, 8.65, WALL + 0.06, 'ece6d4');
    k.block(c.L + L0, 11.3, 0, c.R - L0, 11.6, WALL + 0.05, 'ece6d4');
  },
});

// ── Oosterstraat 17 (BAG 0014100010913537, 5,9 m, h 11,6 m): grijsgeschilderde baksteen met zwarte kozijnen, drie lagen met drie hoge ramen, zwarte pui met grote glazen etalage en bord Maximilian.
//    Kleur gemeten: Wikimedia Commons 'Oosterstraat 19.JPG' (2010, rechterbuur, CC BY-SA 3.0, bewolkt), vak 1645,720,40,380, --wb 40,1200,12,330 (wit kozijn buurpand) → #575b64.
//    Pui en aantal assen uit Mapillary 205212721265993 (2020-07-05, schuin): assen/hoogte geschat. ──
const g17 = gevel('0014100010913537', [187.2, 183.8], [184.6, 178.5]);
huis(k, {
  knoop: 'o17-voor', W: g17.breedte, mat: 'baksteen', col: '575b64', eave: 11.6, puiH: 3.8, winCol: '1f2123',
  rows: [4.3, 7.3, 10.0].map((y0, i) => ({ y0, y1: y0 + (i === 2 ? 1.4 : 2.4), cols: [1.0, 2.95, 4.9], w: 1.3, rows: i === 2 ? 2 : 4, paneO: { colour: '1f2123', glass: '1d2326', cols: 2 } })),
  cornice: { y: 11.4, col: '2d2f33', big: 0.8 },
  roof: { y0: 11.6, y1: 12.8, diep: 8, col: '2a2e33', uit: 0.25 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.8, WALL + 0.06, ZWART);
    k.pane(c.s(2.95), 0.3, 3.1, 4.9, { z: WALL + 0.07, colour: '1f2123', glass: '1b2226', cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
    merkBord(k, 'Maximilian', { x: c.s(2.95), y: 3.15, z: WALL + 0.1, w: 2.4, h: 0.5, tekst: 'Maximilian', bg: '141416', fg: '5bbf7a', font: 'pacifico', frac: 0.7 });
  },
});

// ── Oosterstraat 13 / 15 (BAG 0014100010958770, 16,5 m, h 14,4 m; 1913): lange donkerbruine baksteen gevel met vijf hoge groene kozijnen per laag en een middenrisaliet met stenen kroonlijst, natuurstenen rondboogportaal links van het midden,
//    pui links met Big Bazar, rechts pui met rood bord pipoos. Kleur gemeten: Mapillary 205212721265993 (2020-07-05, bewolkt), vak 650,500,25,200, --wb 1858,280,7,200 (wit kozijn Oddity-pand) → #574c4e (tweede wb 1950,230,10,300: #564c4f).
//    Gezien schuin vanaf de straat; assen, portaalpositie (±6-8 m van de zuidhoek) en pui geschat. ──
const g1315 = gevel('0014100010958770', [184.7, 178.4], [177.7, 163.5]);
const GROEN = '2f4a3c', STEEN = 'c9c1b0';
huis(k, {
  knoop: 'o13-15-voor', W: g1315.breedte, mat: 'baksteen', col: '574c4e', eave: 13.8, puiH: 4.2,
  rows: [
    { y0: 4.9, y1: 8.2, cols: [1.5, 3.8, 8.2, 12.6, 14.9], w: 1.15, rows: 5, paneO: { colour: GROEN, glass: '1d2326', cols: 2 } },
    { y0: 8.9, y1: 12.2, cols: [1.5, 3.8, 8.2, 12.6, 14.9], w: 1.15, rows: 5, paneO: { colour: GROEN, glass: '1d2326', cols: 2 } },
  ],
  cornice: { y: 13.6, col: STEEN, big: 1.5, mat: 'natuursteen' },
  roof: { y0: 13.8, y1: 15.2, diep: 10, col: '2a2e33', uit: 0.3 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 4.2, WALL + 0.06, '3a2a26'); // donkere pui-pilaren
    k.pane(c.s(2.7), 0.4, 3.4, 4.6, { z: WALL + 0.07, colour: '2a2a2c', glass: '1d2328', cols: 3, rows: 1, frame: 0.08, depth: 0.1 }); // Big Bazar
    k.pane(c.s(12.2), 0.4, 3.4, 6.6, { z: WALL + 0.07, colour: '2a2a2c', glass: '1d2328', cols: 4, rows: 1, frame: 0.08, depth: 0.1 }); // pui rechts (pipoos)
    merkBord(k, 'Big Bazar', { x: c.s(2.7), y: 3.45, z: WALL + 0.1, w: 3.2, h: 0.6, tekst: 'BIG BAZAR', bg: 'e84b8a', fg: 'ffffff', font: 'archivoBlack', frac: 0.55 });
    // natuurstenen rondboogportaal (links van het midden)
    k.mat('natuursteen');
    k.block(c.s(5.8), 0, 0, c.s(6.4), 3.6, WALL + 0.25, STEEN); k.block(c.s(8.0), 0, 0, c.s(8.6), 3.6, WALL + 0.25, STEEN);
    k.block(c.s(5.8), 3.6, 0, c.s(8.6), 4.2, WALL + 0.25, STEEN);
    k.pane(c.s(7.2), 0.0, 3.6, 1.6, { z: WALL + 0.07, colour: '3a2a26', glass: '14181a', cols: 1, rows: 1, frame: 0.08, depth: 0.12, arched: 0.5 });
    merkUithang(k, 'pipoos', { x: c.s(10.2), y: 3.0, z: WALL, w: 0.75, h: 0.75, d: 0.08, uit: 0.1, tekst: 'pipoos', bg: 'd6232a', fg: 'ffffff', font: 'varela', frac: 0.3 });
    k.at({ x: c.s(10.2) + 0.045, y: 0, z: WALL + 0.1 + 0.37, yaw: Math.PI / 2 }, () => { k.mat('neon'); bloem(k, 0, 3.55, 0, 0.17, 'ffffff', 0.012); });
    k.at({ x: c.s(10.2) - 0.045, y: 0, z: WALL + 0.1 + 0.37, yaw: -Math.PI / 2 }, () => { k.mat('neon'); bloem(k, 0, 3.55, 0, 0.17, 'ffffff', 0.012); });
  },
});

const delen = [
  { knoop: 'o18-voor', bag: '0014100010906602', gevel: g18 },
  { knoop: 'o17-voor', bag: '0014100010913537', gevel: g17 },
  { knoop: 'o16-voor', bag: '0014100010920593', gevel: g16 },
  { knoop: 'o14-voor', bag: '0014100010951590', gevel: g14 },
  { knoop: 'o12-voor', bag: '0014100010958771', gevel: g12 },
  { knoop: 'o13-15-voor', bag: '0014100010958770', gevel: g1315 },
];
save('oosterstraat-6', k, delen, { bron: 'docs/panden/oosterstraat-6.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
