// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 9 (oneven kant, gevels kijken naar het zuidoosten; links = zuidwest): 25a, 74 (Herestraat-hoek, 1972), 31 (Herestraat-hoek), 37, 39/41, 45.
// Bakken: node scripts/bake/gedempte-zuiderdiep-9.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/gedempte-zuiderdiep-9.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const GLAS = '1d2328';
/** Winkelpui: grote ruit (kozijn + glas). */
const winkel = (c, x, w, y1, frame, o = {}) => k.pane(c.s(x), 0.3, y1, w, { z: WALL - 0.06, colour: frame, glass: o.glass ?? GLAS, cols: o.cols ?? 2, rows: 1, frame: 0.07, depth: 0.07, ...o.extra });
/** Horizontale banden over de breedte (gestreepte gevel). */
const banden = (c, y0, y1, stap, col, h = 0.2) => { k.mat('pleister'); for (let y = y0; y < y1; y += stap) k.block(c.L - 0.01, y, 0, c.R + 0.01, y + h, WALL + 0.05, col); };

// ── Gedempte Zuiderdiep 25a (BAG 0014100010944513, 6,28 m, BAG h 9,60; 1915): roze-grijsbruine baksteen met crème kozijnen, op de eerste verdieping een erker, op de tweede een balkon met smeedijzeren hek, beneden een restaurant (Hertog Jan-bord).
//    Kleur gemeten: Mapillary 2880739705472905 (2020-06-26, zon), baksteen vak 1322,320,30,50 --zon (geen wb) → #645f63; crème kozijn geschat #e9e0c4.
//    Schuin gezien, smalle gevel; assen en hoogtes uit de foto geschat. ──
const g25 = gevel('0014100010944513', [186.3, 437.1], [191.7, 433.9]);
huis(k, {
  knoop: 'gz25a-voor', W: g25.breedte, mat: 'baksteen', col: '645f63', eave: 9.2, winCol: 'e9e0c4', glass: GLAS, puiH: 3.4,
  rows: [
    { y0: 7.0, y1: 9.0, cols: [4.9], w: 1.1, rows: 4, paneO: { colour: 'e9e0c4', cols: 2 } },
    { y0: 4.3, y1: 6.4, cols: [4.9], w: 1.1, rows: 4, paneO: { colour: 'e9e0c4', cols: 2 } },
    { y0: 7.0, y1: 9.0, cols: [1.6], w: 1.5, rows: 4, paneO: { colour: 'e9e0c4', cols: 2 } },
  ],
  cornice: { y: 9.2, col: '9a8f86', big: 0.8, mat: 'natuursteen' },
  roof: { y0: 9.5, y1: 9.7, diep: 6, col: '5b5d62', uit: 0.2 },
  extra: (c) => {
    // erker eerste verdieping
    k.mat('schrijnwerk').block(c.s(1.6) - 1.0, 3.75, 0.1, c.s(1.6) + 1.0, 4.3, WALL + 0.55, 'e9e0c4');
    k.block(c.s(1.6) - 1.0, 4.3, 0.1, c.s(1.6) + 1.0, 6.6, WALL + 0.55, 'e9e0c4');
    k.pane(c.s(1.6), 4.45, 6.45, 1.7, { z: WALL + 0.56, colour: 'e9e0c4', glass: GLAS, cols: 3, rows: 3, frame: 0.06, depth: 0.05 });
    // balkonhek tweede verdieping
    k.mat('ijzer').block(c.s(1.6) - 0.8, 6.95, WALL, c.s(1.6) + 0.8, 7.0, WALL + 0.35, '1c1c1e');
    k.block(c.s(1.6) - 0.8, 6.95, WALL + 0.33, c.s(1.6) + 0.8, 7.9, WALL + 0.36, '1c1c1e');
    // restaurantpui (donker) met groene luifel
    k.mat('schrijnwerk').block(c.L + 0.1, 0.1, WALL, c.R - 0.1, 3.3, WALL + 0.05, '2c3234');
    winkel(c, 3.1, 5.4, 3.2, '3c4046', { cols: 4 });
    k.mat('schrijnwerk').block(c.L + 0.1, 3.0, WALL, c.R - 0.1, 3.5, WALL + 0.8, '2f5d44');
  },
});

// ── Herestraat 74 / Gedempte Zuiderdiep (BAG 0014100010910757, GZ-gevels 27,68 + 11,8 m, Herestraat-gevel 27,43 m, BAG h 18,53; 1972): grote warenhuisdoos, lichtgrijze steenstrips, beneden donker glas met overstek, bovenin horizontale raamstroken en luchtroosters.
//    Kleur gemeten: Mapillary 2880739705472905 (2020-06-26, zon), grijs vak 1340,170,100,70 --zon (zonder wb; gevel van ver, bijna neutraal) → #9c9ba7.
//    Alleen de zuidwestzijde gezien (schuin); de GZ-voorgevel en de Herestraatzijde zijn naar die zijde en de BAG-maten geëxtrapoleerd: GESCHAT. ──
const g74 = gevel('0014100010910757', [162.6, 451.4], [186.3, 437.1]);
const g74b = gevel('0014100010910757', [151.8, 456.1], [162.6, 451.4]);
const g74h = gevel('0014100010910757', [141.2, 430.8], [151.8, 456.1]);
const GR74 = '9c9ba7', BET = 'c8c5c3';
const doos74 = (knoop, g, vents) => huis(k, {
  knoop, W: g.breedte, mat: 'baksteen', col: GR74, eave: 18.2, winCol: BET, glass: GLAS, puiH: 4.2,
  rows: [], 
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.05, 0.1, WALL, c.R - 0.05, 4.15, WALL + 0.05, GLAS); // donker glas
    for (let x = 1.5; x < c.W - 1; x += 3.2) k.block(c.s(x) - 0.1, 0, WALL, c.s(x) + 0.1, 4.2, WALL + 0.25, '2a3036');
    k.mat('natuursteen').block(c.L - 0.03, 4.2, 0, c.R + 0.03, 4.6, WALL + 1.6, BET); // overstek
    k.mat('schrijnwerk'); for (const x of vents) { k.block(c.s(x), 13.4, WALL, c.s(x) + 2.4, 15.0, WALL + 0.06, '6b6e74'); k.block(c.s(x), 9.0, WALL, c.s(x) + 1.6, 10.2, WALL + 0.06, '6b6e74'); } // luchtroosters
    k.block(c.L + 0.2, 16.2, WALL, c.R - 0.2, 17.2, WALL + 0.06, GLAS); // raamstrook bovenin
    k.mat('natuursteen').block(c.L - 0.02, 18.2, 0, c.R + 0.02, 18.53, WALL + 0.12, BET);
  },
});
doos74('gz74-voor', g74, [6, 15]);
doos74('gz74-hoek', g74b, [3]);
doos74('gz74-herestraat', g74h, [7, 18]);

// ── Gedempte Zuiderdiep 31 / Herestraat 83 (BAG 0014100010938881, GZ-gevel 12,11 m + Herestraat-gevel 8,45 m, BAG h 14,27; 1850; Delftse-Schoolhoek, gemeentelijk monument; H&M): donkere baksteen met zandstenen banden, hoge ramen met witte kozijnen, beneden boogvormige openingen met winkelruiten, leien kap.
//    Kleur gemeten: Mapillary 1707017019482263 (2020-05-05, avondschaduw), baksteen vak 1745,240,25,230 --schaduw → #66504c (geen wb: geen wit vlak in dezelfde schaduw); zandsteen geschat #b9a98c; kozijn wit geschat #e9e6dc; leien dak geschat #4c4f55.
//    Schuin gezien: assen en hoogtes uit de foto en de overlay op Mapillary 1707017019482263 en 322503092605804. ──
const g31 = gevel('0014100010938881', [125.6, 467], [136.8, 462.4]);
const g31h = gevel('0014100010938881', [136.8, 462.4], [133.8, 454.5]);
const B31 = '66504c', ZS = 'b9a98c';
const hoek31 = (knoop, g, cols) => huis(k, {
  knoop, W: g.breedte, mat: 'baksteen', col: B31, eave: 11.9, winCol: 'e9e6dc', glass: GLAS, puiH: 4.0,
  rows: [
    { y0: 4.9, y1: 7.6, cols, w: 1.3, rows: 5, paneO: { colour: 'e9e6dc', cols: 2 } },
    { y0: 8.3, y1: 10.9, cols, w: 1.3, rows: 5, paneO: { colour: 'e9e6dc', cols: 2 } },
  ],
  roof: { y0: 12.0, y1: 14.2, diep: 7, col: '4c4f55', uit: 0.25 },
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [4.2, 7.8, 11.3]) k.block(c.L - 0.03, y, 0, c.R + 0.03, y + 0.25, WALL + 0.08, ZS); // zandsteenbanden
    k.block(c.L - 0.03, 0, 0, c.R + 0.03, 0.6, WALL + 0.06, '8f8a82'); // plint
    k.mat('schrijnwerk').block(c.L + 0.1, 0.6, WALL, c.R - 0.1, 3.9, WALL + 0.05, '2a2d31');
    for (let x = 0.4; x < c.W - 1; x += (c.W - 0.8) / Math.max(2, Math.round(c.W / 2.7))) winkel(c, x + 1.15, 2.1, 3.7, 'e9e6dc', { cols: 2 });
  },
});
hoek31('gz31-voor', g31, [1.2, 3.6, 6.0, 8.4, 10.8]);
hoek31('gz31-herestraat', g31h, [1.4, 4.2, 7.0]);

// ── Gedempte Zuiderdiep 37 (BAG 0014100010923302, 6,59 m, BAG h 11,75; 1890): donkere baksteen met witte steenbanden en witte kozijnen, beneden wit beplakte winkelruiten; het H&M HOME-bord hangt aan de rechterkant (hoek met de pijler van BAG 953158). De Griekse-meanderbanden horen bij het buurpand BAG 953158 (gedempte-zuiderdiep-16), NIET hier (Mapillary 322503092605804 + 488522842576906).
//    Kleur gemeten: Mapillary 322503092605804 (2020-05-05, avondschaduw), vak 1655,230,55,200 --schaduw (met wb op wit kozijn 1722,260,10,150: #7e6b67) → #7e6a62; witte banden geschat #e9e6dc.
//    Schuin gezien (±18°); aantal assen en lagen uit de foto. ──
const g37 = gevel('0014100010923302', [95, 479.5], [101.1, 477]);
const B37 = '8e726a'; // herijkt 2026-12-26 met --wit 1722,260,10,150 (oud #7e6a62)
huis(k, {
  knoop: 'gz37-voor', W: g37.breedte, mat: 'baksteen', col: B37, eave: 10.6, winCol: 'efeee9', glass: GLAS, puiH: 3.8,
  rows: [
    { y0: 4.5, y1: 6.9, cols: [1.65, 4.95], w: 1.5, rows: 4, paneO: { colour: 'efeee9', cols: 2 } },
    { y0: 7.8, y1: 10.1, cols: [1.65, 4.95], w: 1.5, rows: 4, paneO: { colour: 'efeee9', cols: 2 } },
  ],
  roof: { y0: 10.8, y1: 11.7, diep: 6, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [3.85, 7.15, 10.25]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.2, WALL + 0.07, 'e9e6dc'); // smalle witte steenbanden (geen meander: die zit op 953158)
    k.mat('schrijnwerk').block(c.L + 0.1, 0.1, WALL, c.R - 0.1, 3.7, WALL + 0.05, 'efeee9'); // witte panelen
    winkel(c, 1.7, 2.4, 3.5, 'efeee9', { cols: 1, glass: 'e3e1da' }); winkel(c, 4.8, 1.8, 3.5, 'efeee9', { cols: 1, glass: 'e3e1da' });
    merkBord(k, 'H&M HOME', { x: c.s(5.75), y: 4.15, z: WALL + 0.03, w: 1.0, h: 0.45, tekst: 'H&M HOME', bord: true, bg: '15161a', fg: 'f4f4f4', font: 'archivo', frac: 0.45, bordDiepte: 0.1, pad: 0.1 });
  },
});

// ── Gedempte Zuiderdiep 39 / 41 (BAG 0014100010958790, 5,92 m, BAG h 12,26; 1915): smal pand met gestreepte (bruine baksteen/witte banden) neorenaissancegevel, hoge boogramen en bordes. GESCHAT naar het buurpand nr. 45 (zelfde stijl op de foto's) en de oblique Mapillary 322503092605804/149534140413583; geen eigen frontale foto.
//    Kleur: gelijk aan nr. 45 (zie plak 45: bewolkt, geschat) #877570; banden #dedad4. ──
const g39 = gevel('0014100010958790', [89.5, 481.7], [95, 479.5]);
const BR = '877570', BAND = 'dedad4';
const gestreept = (knoop, g, o) => huis(k, {
  knoop, W: g.breedte, mat: 'baksteen', col: BR, eave: o.eave, winCol: BAND, glass: GLAS,
  top: { kind: 'trap', top: o.top, neck: o.neck, steps: 2, col: BR },
  rows: o.rows,
  roof: { y0: o.eave + 0.2, y1: o.top + 0.8, diep: 8, col: '4c4f55', uit: 0.25 },
  extra: (c) => {
    banden(c, 1.5, o.eave, 0.5, BAND);
    k.mat('natuursteen').block(c.L - 0.05, o.eave, 0, c.R + 0.05, o.eave + 0.45, WALL + 0.25, BAND); // kroonlijst
    k.block(c.L - 0.03, 0, 0, c.R + 0.03, 1.5, WALL + 0.05, '5d6268'); // plint/souterrain
    o.extra?.(c);
  },
});
gestreept('gz39-voor', g39, {
  eave: 9.3, top: 11.6, neck: 2.2,
  rows: [
    { y0: 2.0, y1: 4.6, cols: [1.65], w: 2.2, arch: 0.55, rows: 4, paneO: { colour: '1d2d28', arched: 0.55, cols: 3 } },
    { y0: 5.8, y1: 8.2, cols: [1.65], w: 2.2, arch: 0.55, rows: 4, paneO: { colour: '1d2d28', arched: 0.55, cols: 3 } },
    { y0: 5.8, y1: 8.2, cols: [4.55], w: 1.2, arch: 0.45, rows: 4, paneO: { colour: '1d2d28', arched: 0.45, cols: 2 } },
    { y0: 9.9, y1: 11.1, cols: [1.65], w: 1.1, arch: 0.45, rows: 2, sill: false, paneO: { colour: '1d2d28', arched: 0.45, cols: 2 } },
  ],
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(4.55) - 0.55, 1.3, WALL, c.s(4.55) + 0.55, 3.4, WALL + 0.06, '2c3234'); // deur
    k.mat('natuursteen'); for (let i = 0; i < 4; i++) k.block(c.s(4.0) - 0.2 + (i % 2 ? 0.2 : 0), 0.3 * i, WALL, c.s(5.2), 0.3 * i + 0.3, WALL + 0.35 + (3 - i) * 0.3, '6d7176'); // bordes
  },
});

// ── Gedempte Zuiderdiep 45 (BAG 0014100010927664, 5,74 m, BAG h 13,23; 1885; rijksmonument): neorenaissance herenhuis op een bordes: bruine baksteen met brede witte banden (gestreept), links groot boogvenster met glas-in-lood boven, rechts boogdeur met bovenlicht en rond raam, daarboven een groot en een smal boogvenster met groene zonwering, witte kroonlijst, topgevel met boograam en rond raam, donker leien dak.
//    Kleur gemeten: Commons 'Groningen Gedempte Zuiderdiep 45.JPG' (2010-10-07, CC BY-SA 3.0 nl, bewolkt/diffuus), baksteen vak 915,1180,105,42 --bewolkt (voegen mee: gemiddelde #877570; steen #5f4943, voeg #eee0d9) → #877570 (bewolkte foto: geschat, niet fotometrisch); witte band vak 915,1232,105,16 → #dedad4 (crème: geen wb).
//    Frontaal gezien (≈ 153 px/m op de originele foto): assen, hoogtes en boogvensters uit de foto. ──
const g45 = gevel('0014100010927664', [62.6, 492.5], [67.9, 490.3]);
huis(k, {
  knoop: 'gz45-voor', W: g45.breedte, mat: 'baksteen', col: BR, eave: 9.0, winCol: '1d2d28', glass: GLAS,
  top: { kind: 'trap', top: 12.4, neck: 2.2, steps: 2, col: BR },
  rows: [
    { y0: 2.0, y1: 4.6, cols: [1.63], w: 2.3, arch: 0.6, rows: 4, paneO: { colour: '1d2d28', arched: 0.6, cols: 3 } },
    { y0: 6.1, y1: 8.4, cols: [1.63], w: 2.35, arch: 0.6, rows: 4, paneO: { colour: '1d2d28', arched: 0.6, cols: 3 } },
    { y0: 6.1, y1: 8.4, cols: [4.58], w: 1.27, arch: 0.5, rows: 4, paneO: { colour: '1d2d28', arched: 0.5, cols: 2 } },
    { y0: 10.3, y1: 11.7, cols: [1.63], w: 1.1, arch: 0.45, rows: 3, sill: false, paneO: { colour: '1d2d28', arched: 0.45, cols: 2 } },
  ],
  roof: { y0: 9.2, y1: 13.2, diep: 8, col: '3c3f44', uit: 0.25 },
  extra: (c) => {
    banden(c, 1.5, 9.0, 0.5, BAND, 0.24); // brede witte banden
    k.mat('natuursteen'); k.block(c.L - 0.05, 8.9, 0, c.R + 0.05, 10.1, WALL + 0.3, BAND); // witte kroonlijst
    k.block(c.L - 0.03, 0, 0, c.R + 0.03, 1.5, WALL + 0.06, '5d6268'); // souterrain
    for (const [x, w] of [[1.63, 2.9], [4.58, 1.8]]) { k.block(c.s(x) - w / 2, 4.65, 0, c.s(x) + w / 2, 5.0, WALL + 0.1, BAND); } // lijst boven benedenvensters
    // deur rechts met bovenlicht (boogdeur) + rond raam erboven
    k.mat('schrijnwerk').block(c.s(4.66) - 0.62, 1.27, WALL, c.s(4.66) + 0.62, 3.45, WALL + 0.06, BAND);
    k.block(c.s(4.66) - 0.52, 1.27, WALL + 0.06, c.s(4.66) + 0.52, 3.35, WALL + 0.1, '1c2420');
    k.pane(c.s(4.47), 4.0, 5.0, 0.7, { z: WALL + 0.02, colour: BAND, glass: GLAS, cols: 1, rows: 1, frame: 0.08, depth: 0.06 });
    // bordes met trap (3 treden) en groene zonweringen
    k.mat('natuursteen'); for (let i = 0; i < 4; i++) k.block(c.s(3.7), 0.32 * i, WALL, c.s(5.5), 0.32 * i + 0.32, WALL + 0.25 + (3 - i) * 0.3, '6d7176');
    k.mat('schrijnwerk'); for (const x of [1.63]) k.block(c.s(x) - 1.1, 8.3, WALL, c.s(x) + 1.1, 8.5, WALL + 0.35, '2f5d44');
    // ronde ramen (oculus) in de topgevel
    k.pane(c.s(4.47), 10.5, 11.3, 0.8, { z: WALL + 0.02, colour: BAND, glass: GLAS, cols: 1, rows: 1, frame: 0.1, depth: 0.06 });
  },
});

const delen = [
  { knoop: 'gz25a-voor', bag: '0014100010944513', gevel: g25 },
  { knoop: 'gz74-voor', bag: '0014100010910757', gevel: g74 },
  { knoop: 'gz74-hoek', bag: '0014100010910757', gevel: g74b },
  { knoop: 'gz74-herestraat', bag: '0014100010910757', gevel: g74h },
  { knoop: 'gz31-voor', bag: '0014100010938881', gevel: g31 },
  { knoop: 'gz31-herestraat', bag: '0014100010938881', gevel: g31h },
  { knoop: 'gz37-voor', bag: '0014100010923302', gevel: g37 },
  { knoop: 'gz39-voor', bag: '0014100010958790', gevel: g39 },
  { knoop: 'gz45-voor', bag: '0014100010927664', gevel: g45 },
];
save('gedempte-zuiderdiep-9', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-9.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
