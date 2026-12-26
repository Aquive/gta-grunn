// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Folkingestraat, plak 8. Oostwand (even, gevels kijken naar het westen; links = noord): 50, 52, 54, 56.
// Westwand (oneven, gevels kijken naar het oosten; links = zuid): 53, 55, 57.
// Bakken: node scripts/bake/folkingestraat-8.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/folkingestraat-8.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'e8e6dd', GLAS = '1d2328', ZWART = '1a1c1e';
/** Doekluifel (schuin) met rechte voorrand. */
const awning = (x0, x1, y0, y1, uit, col) => {
  k.mat('schrijnwerk').add([[x0, y0, WALL], [x1, y0, WALL], [x1, y1, WALL + uit], [x0, y1, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y1 - 0.2, WALL + uit - 0.04, x1, y1, WALL + uit, col);
};
/** Etalagepui: donkere achterwand, plint, ruiten met kozijnen (x vanaf links), deur optioneel, fries optioneel. */
const pui = (c, { h, kozijn = WIT, achter = '2a2e33', ruiten = [], deur = null, plint = 0.45, plintCol = '3a3d42', fries = null }) => {
  k.mat('schrijnwerk').block(c.L, 0, 0, c.R, h, WALL - 0.1, achter);
  k.block(c.L, 0, 0, c.R, plint, WALL + 0.04, plintCol);
  for (const [x, w, o] of ruiten) k.pane(c.s(x), plint, h - 0.1, w, { z: WALL - 0.06, colour: kozijn, glass: GLAS, cols: Math.max(1, Math.round(w / 1.1)), rows: 1, frame: 0.08, depth: 0.08, ...(o || {}) });
  if (deur) k.pane(c.s(deur.x), 0.12, h - 0.1, deur.w, { z: WALL - 0.06, colour: deur.col ?? kozijn, glass: deur.glass ?? GLAS, cols: 1, rows: 1, frame: 0.09, depth: 0.09, panel: deur.panel ?? 0.9, panelColour: deur.col ?? kozijn });
  if (fries) k.mat('schrijnwerk').block(c.L, h, 0, c.R, h + fries.h, WALL + 0.08, fries.col);
};
const bandjes = (c, ys, col, mat = 'natuursteen') => { k.mat(mat); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.12, WALL + 0.05, col); };
const ax = (W, n) => Array.from({ length: n }, (_, i) => (W * (2 * i + 1)) / (2 * n));

// ── Folkingestraat 50 (BAG 0014100010916237, 4,5 m, BAG h 9,92; 1880): rode baksteen met witte ornamentfries onder de goot en witte vensternissen (twee assen), witte pui met zwarte deur rechts naast een bakstenen penant, opschrift KLINKHAMER Antiek & Curiosa.
//    Kleur gemeten: Mapillary 479514253283568 (2018-09-04, zon op de oostwand), baksteen vak 1355,190,20,110 --zon --wb 1672,98,96,14 (witte vensterbank van nr. 52, zelfde zon) → #5d5451 (tweede vak 1205,300,25,60: #5c534e).
//    Gezien: frontaal-schuin (±30°) vanaf de straat; assen en pui goed, verdiepingshoogtes uit BAG-hoogte. ──
const g50 = gevel('0014100010916237', [-93.5, 458.4], [-91.8, 462.6]);
const BR50 = '5d5451';
huis(k, {
  knoop: 'f50-voor', W: g50.breedte, mat: 'baksteen', col: BR50, eave: 9.0, winCol: WIT, glass: GLAS, puiH: 3.4,
  rows: [
    { y0: 4.3, y1: 6.8, cols: ax(g50.breedte, 2), w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.4, y1: 8.7, cols: ax(g50.breedte, 2), w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.0, col: WIT, big: 0.9 },
  roof: { y0: 9.1, y1: 9.95, diep: 7, col: '5a4d49', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.4, kozijn: WIT, achter: '2a2e33', ruiten: [[c.W * 0.4, c.W * 0.62]], deur: { x: c.W * 0.86, w: 0.95, col: ZWART }, fries: { h: 0.55, col: 'f0eee6' } });
    k.mat('baksteen').block(c.s(c.W * 0.7) - 0.2, 0, 0, c.s(c.W * 0.7) + 0.2, 3.4, WALL + 0.05, BR50); // penant naast de deur
  },
  extra: (c) => {
    bandjes(c, [4.1, 7.2], WIT); // witte banden onder de ramen (ornamentfries onder de goot geschat)
    merkBord(k, 'KLINKHAMER', { x: c.s(c.W * 0.4), y: 3.45, z: WALL + 0.1, w: c.W * 0.62, h: 0.42, tekst: 'KLINKHAMER', bord: false, fg: ZWART, font: 'playfair' });
  },
});

// ── Folkingestraat 52 (BAG 0014100010958784, 5,6 m, BAG h 8,62; 1915): wit geschilderde baksteen met zwarte kozijnen en brede zwarte kroonlijst boven een grote zwarte houten pui (etalage links, deur rechts), uithangbord mooi (sieraden).
//    Kleur gemeten: Mapillary 479514253283568 (2018-09-04, zon), witte muur vak 1625,80,70,140 --zon --wb 1672,98,96,14 (witte vensterbank, zelfde zon) → #848686 (let op: foto onderbelicht, wit rendert grijs); pui zwart geschat.
//    Gezien: schuin vanaf de straat (±35°); twee assen, drie lagen uit de BAG-hoogte. ──
const g52 = gevel('0014100010958784', [-91.8, 462.6], [-89.9, 467.9]);
const WIT52 = '848686';
huis(k, {
  knoop: 'f52-voor', W: g52.breedte, mat: 'baksteen', col: WIT52, eave: 8.0, winCol: ZWART, glass: GLAS, puiH: 3.9, sillCol: 'a6a8a6',
  rows: [
    { y0: 4.7, y1: 6.5, cols: ax(g52.breedte, 2), w: 1.15, rows: 3, paneO: { colour: ZWART, cols: 2 } },
    { y0: 7.0, y1: 7.8, cols: ax(g52.breedte, 2), w: 1.15, rows: 2, paneO: { colour: ZWART, cols: 2 } },
  ],
  cornice: { y: 3.9, col: ZWART, big: 1.0, mat: 'schrijnwerk' },
  roof: { y0: 8.1, y1: 8.7, diep: 7, col: '4c4f55', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.85, kozijn: ZWART, achter: '22252a', plintCol: '2a2d31', ruiten: [[c.W * 0.4, c.W * 0.62, { cols: 2, rows: 2 }]], deur: { x: c.W * 0.86, w: 0.95, col: '23262a' } });
  },
  extra: (c) => { k.mat('schrijnwerk').block(c.L - 0.03, 7.95, 0, c.R + 0.03, 8.15, WALL + 0.14, 'a6a8a6'); },
});

// ── Folkingestraat 54 (BAG 0014100010913498, 4,4 m, BAG h 9,94; 1915): donkere (zwartbruine) baksteen met witte vensteromlijsting en gebogen witte kroonlijst, crème houten pui met groen-wit gestreept zonnescherm (Ariola, Italiaanse delicatessen).
//    Kleur gemeten: Mapillary 376034093767090 (2018-09-04, zon), baksteen vak 1240,35,45,60 --zon (geen wb: geen neutraal vak in dezelfde zon) → #505252 (geschat: foto grijs-neutraal).
//    Gezien: schuin vanaf het zuiden (±50°). Verdeling twee assen, lagen uit BAG. ──
const g54 = gevel('0014100010913498', [-89.9, 467.9], [-88.3, 472.0]);
const BR54 = '505252';
huis(k, {
  knoop: 'f54-voor', W: g54.breedte, mat: 'baksteen', col: BR54, eave: 9.2, winCol: WIT, glass: GLAS, puiH: 3.5,
  rows: [
    { y0: 4.3, y1: 6.9, cols: ax(g54.breedte, 2), w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.4, y1: 8.9, cols: ax(g54.breedte, 2), w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.2, col: WIT, big: 1.0 },
  roof: { y0: 9.3, y1: 10.0, diep: 7, col: '4c4f55', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.5, kozijn: 'e6dfc8', achter: '2a2e33', ruiten: [[c.W * 0.36, c.W * 0.58, { cols: 2, rows: 2 }]], deur: { x: c.W * 0.84, w: 0.9, col: 'e6dfc8' }, fries: { h: 0.5, col: 'efe8d4' } });
    awning(c.s(0.1), c.s(c.W - 0.1), 2.7, 3.2, 0.9, '1f8a6b'); // groen-wit gestreept zonnescherm (vereenvoudigd groen)
  },
  extra: (c) => {
    merkBord(k, 'Ariola', { x: c.s(c.W * 0.5), y: 3.55, z: WALL + 0.1, w: 2.4, h: 0.4, tekst: 'Ariola', bord: false, fg: 'c8402f', font: 'playfair' });
  },
});

// ── Folkingestraat 56 (BAG 0014100010948929, 4,6 m, BAG h 10,33; 1915): witgepleisterd pand, houten crème pui met grote roedenramen (twee kolommen, drie rijen) en roze zonnescherm (Kapsoones 1), twee lagen hoge ramen met crème omlijsting.
//    Kleur: wit pleister GESCHAT (#c9c4b8): foto's overbelicht of in schaduw met blauwe weerspiegeling (Mapillary 487258492335572 vak 650,520,50,60 --schaduw --wit: anker onbruikbaar). Pui crème geschat.
//    Gezien: schuin vanaf het zuiden en noorden; bovenverdiepingen nauwelijks. ──
const g56 = gevel('0014100010948929', [-88.3, 472.0], [-86.6, 476.3]);
huis(k, {
  knoop: 'f56-voor', W: g56.breedte, mat: 'pleister', col: 'c9c4b8', eave: 9.6, winCol: 'e6dfc8', glass: GLAS, puiH: 3.4,
  rows: [
    { y0: 4.3, y1: 6.9, cols: ax(g56.breedte, 2), w: 1.0, rows: 4, paneO: { colour: 'e6dfc8', cols: 2 } },
    { y0: 7.6, y1: 9.3, cols: ax(g56.breedte, 2), w: 1.0, rows: 3, paneO: { colour: 'e6dfc8', cols: 2 } },
  ],
  cornice: { y: 9.6, col: 'e6dfc8', big: 1.0 },
  roof: { y0: 9.7, y1: 10.4, diep: 7, col: '5a4d49', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.4, kozijn: 'e6dfc8', achter: '2a2e33', ruiten: [[c.W * 0.4, c.W * 0.66, { cols: 2, rows: 3, bar: 0.05 }]], deur: { x: c.W * 0.88, w: 0.8, col: 'e6dfc8' }, fries: { h: 0.45, col: 'e6dfc8' } });
    awning(c.s(0.1), c.s(c.W * 0.78), 2.6, 3.1, 0.9, 'b3446b'); // roze (bordeaux-roze) zonnescherm
  },
  extra: (c) => {
    merkBord(k, 'kapsoones', { x: c.s(c.W * 0.44), y: 3.1, z: WALL + 0.95, w: c.W * 0.62, h: 0.3, tekst: 'kapsoones 1', bord: false, fg: 'f4f4f2', font: 'archivoBlack' });
  },
});

// ── Folkingestraat 53 (BAG 0014100010937343, 4,2 m, BAG h 5,91; 1920): oker-oranje gepleisterd pand, twee grote witte schuifvensters boven een winkelpui met gekleurde letters (EROTIEK) en gele band, zonder dakoverstek.
//    Kleur gemeten: Mapillary 479514253283568 (2018-09-04, zon), muur vak 150,90,70,90 --zon --wb 232,70,12,100 (wit vensterkozijn, zelfde zon) → #6a5947 (zonder wb #705848).
//    Gezien: schuin vanaf de straat (±35°). ──
const g53 = gevel('0014100010937343', [-98.9, 468.9], [-100.2, 464.9]);
huis(k, {
  knoop: 'f53-voor', W: g53.breedte, mat: 'pleister', col: '6a5947', eave: 5.3, winCol: WIT, glass: GLAS, puiH: 3.3,
  rows: [{ y0: 3.9, y1: 5.1, cols: ax(g53.breedte, 2), w: 1.05, rows: 3, paneO: { colour: WIT, cols: 2 } }],
  cornice: { y: 5.3, col: 'cbb89a', big: 0.8 },
  roof: { y0: 5.4, y1: 6.0, diep: 6, col: '5a4d49', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.3, kozijn: WIT, achter: '2a2e33', ruiten: [[c.W * 0.4, c.W * 0.62, { cols: 1, rows: 1 }]], deur: { x: c.W * 0.85, w: 0.85, col: WIT }, fries: { h: 0.5, col: '5e6f35' } });
  },
});

// ── Folkingestraat 55 (BAG 0014100010909233, 4,0 m, BAG h 3,4: kan niet kloppen, de foto's tonen twee lagen; 1915): licht greige-wit gepleisterd pand met salie-grijze kozijnen (Beauties), brede glazen pui met zes roedevakken, zwarte krulletters als bord.
//    Kleur: wand GESCHAT crème-wit (#dcdcd8): Mapillary 223221602902051 (2020-04-16, zon) vak 1600,270,120,50 --zon gaf #e0eaf6 (koude telefoonfoto, geen neutraal vak in dezelfde zon); kozijn salie gemeten vak 1605,600,14,300 --zon → #676d67.
//    Gezien: schuin vanaf het noorden (±35°). Hoogte geschat op twee lagen (BAG 3,4 m is onwaarschijnlijk). ──
const g55 = gevel('0014100010909233', [-97.5, 472.7], [-98.9, 468.9]);
huis(k, {
  knoop: 'f55-voor', W: g55.breedte, mat: 'pleister', col: 'dcdcd8', eave: 6.0, winCol: '676d67', glass: GLAS, puiH: 3.7,
  rows: [{ y0: 4.4, y1: 5.7, cols: [g55.breedte / 2], w: 1.9, rows: 2, paneO: { colour: '676d67', cols: 2 } }],
  cornice: { y: 6.0, col: 'e8e8e4', big: 0.9 },
  roof: { y0: 6.1, y1: 6.8, diep: 6, col: '5a4d49', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.7, kozijn: '676d67', achter: '2a2e33', ruiten: [[c.W * 0.33, c.W * 0.5, { cols: 2, rows: 2 }], [c.W * 0.78, c.W * 0.36, { cols: 1, rows: 2 }]], plint: 0.5, plintCol: 'a8a79c' });
  },
  extra: (c) => { merkBord(k, 'Beauties', { x: c.s(c.W * 0.5), y: 3.85, z: WALL + 0.03, w: c.W * 0.65, h: 0.5, tekst: 'Beauties', bord: false, fg: '1a1c1e', font: 'playfair' }); },
});

// ── Folkingestraat 57 (BAG 0014100010955953, 4,9 m, BAG h 8,99; 1850): donkerbruine baksteen met witte vensters (grote schuiframen, twee lagen), zwarte pui met geel geschilderde deuren aan beide kanten en grote etalage (De Boergondiër, Groninger producten), Groningen-vlag.
//    Kleur gemeten: Mapillary 177807400801583 (2020-05-03, zon), baksteen vak 1505,90,30,200 --zon --wb 1555,232,90,12 (witte vensterbank, zelfde zon) → #6f645d (zonder wb #686569).
//    Gezien: schuin vanaf de straat (±40°). ──
const g57 = gevel('0014100010955953', [-96.0, 477.4], [-97.5, 472.7]);
const BR57 = '6f645d';
huis(k, {
  knoop: 'f57-voor', W: g57.breedte, mat: 'baksteen', col: BR57, eave: 8.3, winCol: WIT, glass: GLAS, puiH: 4.0,
  rows: [
    { y0: 4.7, y1: 7.0, cols: ax(g57.breedte, 2), w: 1.25, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.3, y1: 8.1, cols: ax(g57.breedte, 2), w: 1.25, rows: 2, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 8.3, col: WIT, big: 0.9 },
  roof: { y0: 8.4, y1: 9.1, diep: 7, col: '5a4d49', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.9, kozijn: ZWART, achter: '22252a', plintCol: '2f3237', ruiten: [[c.W * 0.5, c.W * 0.5, { cols: 1, rows: 2 }]], deur: { x: 0.5, w: 0.85, col: 'f2c21b' } });
    k.mat('schrijnwerk').block(c.s(c.W - 1.0), 0.12, WALL - 0.06, c.s(c.W - 0.15), 3.6, WALL + 0.05, 'f2c21b'); // tweede gele deur rechts
    k.mat('schrijnwerk').block(c.L, 3.9, 0, c.R, 4.4, WALL + 0.1, ZWART);
  },
  extra: (c) => { merkBord(k, 'De Boergondier', { x: c.s(c.W * 0.5), y: 2.75, z: WALL + 0.02, w: c.W * 0.4, h: 0.22, tekst: 'De Boergondiër', bord: false, fg: 'f4f4f2', font: 'playfair' }); },
});

const delen = [
  { knoop: 'f50-voor', bag: '0014100010916237', gevel: g50 },
  { knoop: 'f52-voor', bag: '0014100010958784', gevel: g52 },
  { knoop: 'f54-voor', bag: '0014100010913498', gevel: g54 },
  { knoop: 'f56-voor', bag: '0014100010948929', gevel: g56 },
  { knoop: 'f53-voor', bag: '0014100010937343', gevel: g53 },
  { knoop: 'f55-voor', bag: '0014100010909233', gevel: g55 },
  { knoop: 'f57-voor', bag: '0014100010955953', gevel: g57 },
];
save('folkingestraat-8', k, delen, { bron: 'docs/panden/folkingestraat-8.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
