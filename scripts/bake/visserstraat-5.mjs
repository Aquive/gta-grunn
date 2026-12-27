// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Visserstraat, plak 5 (westelijk stuk, naar de Hoge der A). Zuidwand (even, gevels kijken naar het noorden; links = oost): 68, 70, 72-80, hoekpand Hoge der A 35 (Visserstraat-zijde en Hoge der A-zijde).
// Noordwand (oneven, gevels kijken naar het zuiden; links = west): 63 (Vishoek 1a), 61.
// Bakken: node scripts/bake/visserstraat-5.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/visserstraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'e9e4d6', ZWART = '1c1f22', RAAM = '2c3434';
const plint = (c, h, col) => k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, h, WALL + 0.05, col);

// ── Visserstraat 68 (BAG 0014100010942209, 5,92 m, BAG h 5,28; 1915): laag wit pand met zwarte plint, links een deur, rechts een groot raam (vier ruiten, kantelraampje), zwarte overstekende goot met consoles.
//    Kleur: Mapillary 377000860336352 (2020-06-08, avondzon): schaduwmuur vak 1810,300,80,200 --schaduw --wit 1585,420,14,250 klemt aan #ffffff (het kozijn is donkerder dan de muur): onbruikbaar → GESCHAT: #b1b1b3 (= wit geschilderd metselwerk van nr. 70, gemeten, zie daar).
//    Schuin gezien (±70°); raam en deur geschat. ──
const g68 = gevel('0014100010942209', [-522.7, 40.1], [-527.8, 43.1]);
huis(k, {
  knoop: 'v68-voor', W: g68.breedte, mat: 'pleister', col: 'b1b1b3', eave: 3.9, winCol: WIT, glass: '1d2328',
  rows: [{ y0: 1.05, y1: 3.1, cols: [3.9], w: 2.7, rows: 2, paneO: { colour: ZWART, cols: 3 } }],
  roof: { y0: 4.0, y1: 5.2, diep: 7, col: '3b3a3c', uit: 0.45 },
  extra: (c) => {
    plint(c, 1.0, ZWART);
    k.mat('schrijnwerk').block(c.s(0.55), 0, WALL, c.s(1.5), 2.55, WALL + 0.05, '1f2e45'); // deur
    k.block(c.L - 0.12, 3.9, 0, c.R + 0.12, 4.2, WALL + 0.6, ZWART); // overstekende goot
    for (let x = 0.4; x < c.W; x += 1.1) k.block(c.s(x), 3.55, WALL, c.s(x) + 0.12, 3.9, WALL + 0.5, ZWART); // consoles
  },
});

// ── Visserstraat 70 (BAG 0014100010935125, 4,36 m, BAG h 9,33; 1904): wit geschilderde baksteen met zwarte plint, drie lagen, smalle hoge ramen met witte omlijsting en donkere dorpels.
//    Kleur gemeten: Mapillary 1632264067163377 (2020-03-20, bewolkt), wand vak 1300,300,60,90 --wb 1388,410,15,200 (wit raamkozijn, in hetzelfde licht; factoren 0,98/1,00/1,08) → #b1b1b3 (bewolkte foto: geschat).
//    Schuin gezien; verdeling geschat (twee assen per laag). ──
const g70 = gevel('0014100010935125', [-527.8, 43.1], [-531.5, 45.4]);
huis(k, {
  knoop: 'v70-voor', W: g70.breedte, mat: 'baksteen', col: 'b1b1b3', eave: 9.1, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 1.3, y1: 3.2, cols: [1.15, 3.2], w: 0.95, rows: 4, paneO: { colour: WIT } },
    { y0: 4.3, y1: 6.3, cols: [1.15, 3.2], w: 0.95, rows: 4, paneO: { colour: WIT } },
    { y0: 7.0, y1: 8.6, cols: [1.15, 3.2], w: 0.95, rows: 3, paneO: { colour: WIT } },
  ],
  roof: { y0: 9.2, y1: 10.2, diep: 7, col: '4c4f55', uit: 0.2 },
  extra: (c) => { plint(c, 1.15, ZWART); },
});

// ── Visserstraat 72-80 (BAG 0014100010949406, 8,08 m, BAG h 9,70; 1915): rode baksteen, drie lagen, hoge smalle ramen met witte omlijsting; begane grond met twee witte deurportalen met groene dubbele deuren.
//    Kleur gemeten: Mapillary 1632264067163377 (bewolkt, nat), baksteen vak 1440,200,60,200 --wb 1388,410,15,200 → #716865; groene deuren vak 1620,680,50,100 → #404842 (beide bewolkt: geschat). Zonnige schaduwmeting op het buurblok (nr. 35, #a5837e) wijkt af; het nattere beeld gebruikt voor dit pand.
//    Schuin gezien; asverdeling geschat. ──
const g72 = gevel('0014100010949406', [-531.5, 45.4], [-538.4, 49.6]);
huis(k, {
  knoop: 'v72-voor', W: g72.breedte, mat: 'baksteen', col: '716865', eave: 9.2, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 3.0, cols: [4.05], w: 1.05, rows: 4, paneO: { colour: WIT } },
    { y0: 4.2, y1: 6.7, cols: [1.1, 3.0, 5.1, 7.0], w: 1.0, rows: 5, paneO: { colour: WIT } },
    { y0: 7.3, y1: 8.9, cols: [1.1, 3.0, 5.1, 7.0], w: 1.0, rows: 3, paneO: { colour: WIT } },
  ],
  roof: { y0: 9.3, y1: 10.3, diep: 7, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    plint(c, 0.7, ZWART);
    for (const x of [1.7, 6.4]) { // deurportalen met groene dubbele deur
      k.mat('pleister').block(c.s(x) - 1.1, 0, WALL, c.s(x) + 1.1, 3.1, WALL + 0.06, WIT);
      k.mat('schrijnwerk').block(c.s(x) - 0.9, 0, WALL + 0.06, c.s(x) + 0.9, 2.75, WALL + 0.1, '404842');
      k.block(c.s(x) - 0.03, 0, WALL + 0.1, c.s(x) + 0.03, 2.75, WALL + 0.13, WIT);
    }
  },
});

// ── Hoge der A 34/35/35a (BAG 0014100010942210, 13,99 m langs de Visserstraat + 8,97 m langs de Hoge der A, BAG h 11,30; rijksmonument 18530: hoekpand onder dwars schilddak met forse kroonlijst): rode baksteen met witte omlijsting; Hoge der A-zijde vier assen met boogvensters (begane grond met glas-in-lood, tweede laag kleine ramen) en deur 35a rechts; Visserstraat-zijde vijf rechthoekige hoge ramen met lichtgrijze dorpels.
//    Kleur gemeten: Commons '20100806 Hoge der A 35-35A Groningen NL.jpg' (Wutsje, 2010-08-06, CC BY-SA 3.0, zon), baksteen vak 478,830,34,180 --zon (geen wb: witte lijsten deels overbelicht) → #815545. Het donkerder beeld van de Visserstraat-zijde (Mapillary 3832123700175126, schaduw, vak 1760,250,150,150 --schaduw --wit 1585,420,16,400 → #a5837e) is hier níet gebruikt (zonfoto gaat voor).
//    Hoge der A-zijde frontaal gezien (91 px/m); de Visserstraat-zijde schuin (grazend), ramen geschat. ──
const gHA = gevel('0014100010942210', [-538.4, 49.6], [-550.4, 56.8]);
const gHW = gevel('0014100010942210', [-550.4, 56.8], [-545.8, 64.5]);
const BR35 = '815545';
huis(k, {
  knoop: 'v35-voor', W: gHA.breedte, mat: 'baksteen', col: BR35, eave: 9.6, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 4.2, cols: [1.5, 4.2, 7.0, 9.8, 12.5], w: 1.2, rows: 6, paneO: { colour: WIT } },
    { y0: 5.2, y1: 8.0, cols: [1.5, 4.2, 7.0, 9.8, 12.5], w: 1.2, rows: 5, paneO: { colour: WIT } },
  ],
  cornice: { y: 9.6, col: WIT, big: 1.6 },
  roof: { y0: 10.4, y1: 11.3, diep: 5, col: '4c4f55', uit: 0.3 },
  extra: (c) => { for (const x of [1.5, 4.2, 7.0, 9.8, 12.5]) for (const y of [1.0, 5.2]) k.mat('natuursteen').block(c.s(x) - 0.72, y - 0.1, 0, c.s(x) + 0.72, y - 0.012, WALL + 0.08, 'a9aeb3'); },
});
huis(k, {
  knoop: 'v35-west', W: gHW.breedte, mat: 'baksteen', col: BR35, eave: 9.6, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 1.5, y1: 4.1, cols: [1.1, 3.35, 5.6], w: 1.15, arch: 0.5, rows: 4, paneO: { colour: '3a4146', arched: 0.5 } },
    { y0: 5.0, y1: 7.7, cols: [1.1, 3.35, 5.6, 7.85], w: 1.15, arch: 0.5, rows: 5, paneO: { colour: '3a4146', arched: 0.5 } },
    { y0: 8.2, y1: 9.3, cols: [1.1, 3.35, 5.6, 7.85], w: 1.0, arch: 0.4, rows: 2, paneO: { colour: '3a4146', arched: 0.4 } },
  ],
  cornice: { y: 9.7, col: WIT, big: 1.7 },
  roof: { y0: 10.5, y1: 11.3, diep: 5, col: '4c4f55', uit: 0.3 },
  extra: (c) => {
    // deur 35a rechts met boogvormig bovenlicht (zwarte deur), eerste raam links met luik
    k.mat('schrijnwerk').block(c.s(7.85) - 0.55, 0, WALL, c.s(7.85) + 0.55, 3.0, WALL + 0.05, ZWART);
    k.mat('natuursteen').block(c.L - 0.03, 0, 0, c.R + 0.03, 0.3, WALL + 0.06, '6b6f73');
  },
});

// ── Visserstraat 63 / Vishoek 1a (BAG 0014100010956489, 10,83 m, BAG h 8,06; 1915, gemeentelijk monument): bleek (crème-roze) gepleisterd huis met gebosseerde stuclagen, grijze plint, links een groot raam met donker kozijn, een zwarte deur met bovenlicht, verderop smalle ramen; boven hoge ramen met witte omlijsting; lage dakrand.
//    Kleur gemeten: Mapillary 3832123700175126 (2020-06-08, avondschaduw), stuc vak 230,280,80,100 --schaduw --wit 398,560,22,380 (wit deurkozijn, in dezelfde schaduw; anker #9ea9ae) → #e8dbd3.
//    Schuin gezien (±75°); asverdeling geschat. ──
const g63 = gevel('0014100010956489', [-554.5, 52.7], [-545.0, 47.5]);
huis(k, {
  knoop: 'v63-voor', W: g63.breedte, mat: 'pleister', col: 'e8dbd3', eave: 7.3, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 3.0, cols: [1.5], w: 2.0, rows: 3, paneO: { colour: RAAM, cols: 2 } },
    { y0: 1.0, y1: 2.9, cols: [6.2, 8.1], w: 0.85, rows: 4, paneO: { colour: RAAM } },
    { y0: 4.2, y1: 6.5, cols: [1.3, 3.9, 6.2, 8.1, 9.7], w: 0.9, rows: 5, paneO: { colour: RAAM } },
  ],
  roof: { y0: 7.4, y1: 8.0, diep: 8, col: '4c4f55', uit: 0.3 },
  extra: (c) => {
    plint(c, 0.5, '8c8b8a');
    k.mat('pleister').block(c.s(4.0) - 0.7, 0, WALL, c.s(4.0) + 0.7, 3.6, WALL + 0.05, WIT); // omlijsting deur
    k.mat('schrijnwerk').block(c.s(4.0) - 0.5, 0, WALL + 0.05, c.s(4.0) + 0.5, 2.7, WALL + 0.09, ZWART);
    k.pane(c.s(4.0), 2.8, 3.5, 0.9, { z: WALL + 0.06, colour: ZWART, glass: '1d2328', frame: 0.04, depth: 0.04 });
    k.mat('schrijnwerk').block(c.s(9.7) - 0.45, 0, WALL, c.s(9.7) + 0.45, 2.5, WALL + 0.05, ZWART); // tweede deur
  },
});

// ── Visserstraat 61 (BAG 0014100010921042, 4,00 m, BAG h 8,53; gemeentelijk monument, 1650): smal gepleisterd huis in dezelfde crème stuc als nr. 63, grijze plint, links een smalle deur, rechts twee smalle ramen, boven twee ramen.
//    Kleur: zelfde stuc als nr. 63 (#e8dbd3, geschat: geen eigen schoon vak); Mapillary 3832123700175126 schuin.
//    Asverdeling geschat. ──
const g61 = gevel('0014100010921042', [-545.0, 47.5], [-541.6, 45.4]);
huis(k, {
  knoop: 'v61-voor', W: g61.breedte, mat: 'pleister', col: 'e8dbd3', eave: 7.6, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 3.0, cols: [2.2, 3.3], w: 0.7, rows: 4, paneO: { colour: RAAM } },
    { y0: 4.4, y1: 6.5, cols: [1.2, 2.8], w: 0.8, rows: 4, paneO: { colour: RAAM } },
  ],
  roof: { y0: 7.7, y1: 8.5, diep: 8, col: '4c4f55', uit: 0.3 },
  extra: (c) => {
    plint(c, 0.5, '8c8b8a');
    k.mat('schrijnwerk').block(c.s(0.9) - 0.45, 0, WALL, c.s(0.9) + 0.45, 2.6, WALL + 0.05, ZWART);
  },
});

const delen = [
  { knoop: 'v68-voor', bag: '0014100010942209', gevel: g68 },
  { knoop: 'v70-voor', bag: '0014100010935125', gevel: g70 },
  { knoop: 'v72-voor', bag: '0014100010949406', gevel: g72 },
  { knoop: 'v35-voor', bag: '0014100010942210', gevel: gHA },
  { knoop: 'v35-west', bag: '0014100010942210', gevel: gHW },
  { knoop: 'v63-voor', bag: '0014100010956489', gevel: g63 },
  { knoop: 'v61-voor', bag: '0014100010921042', gevel: g61 },
];
save('visserstraat-5', k, delen, { bron: 'docs/panden/visserstraat-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
void rect; void roofBack;
