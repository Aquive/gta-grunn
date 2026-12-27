// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Stoeldraaierstraat, plak 1 (alleen de oneven oostkant; gevels kijken naar het westen, links = noord): 31-35 (906531), 25 (909141), 23 (920516).
// Overige BAG-id's van plak 1 (921034, 921022 = Akerkstraat-agent, 941687) niet gebakken.
// Bakken: node scripts/bake/stoeldraaierstraat-1.mjs. Bronnen/gemeten kleuren: docs/panden/stoeldraaierstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, schijf } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'e8e6dd', GLAS = '1d2328';

// ── Stoeldraaierstraat 25 (BAG 0014100010909141, 13,70 m, BAG h 13,54; 1954; hoek Soephuisstraatje, Woldring Cadeautjes): wit geschilderde baksteen, vier lagen: onder twee openingen met witte pijlers en ronde bordjes, links en rechts een glazen etalagebox met grijs kader; erboven grijze glaspuien/panelen, een rij grijze erkers, bovenaan ramen met in de tweede as een olijfgroene balkondoos, en een uitkragend plat dak met houten onderkant.
//    Kleur: Mapillary 167343391989602 (2020-05-29, zon) wand vak 10,300,55,250 --zon → hex klemt aan #ffffff (wit geschilderd, overbelicht): GESCHAT als #e8e6dd (zelfde wit als de kozijnen). Grijs van erkers/panelen: Commons c32149123 (2014, wand in schaduw, geen wit anker) vak 1520,1190,90,190 → #cfd1d4 (schaduw, geschat) → gebruikt #c4c7ca; olijfgroene doos vak 1120,760,45,400 → #807e72 (schaduw, geschat) → #86846f; pijlers vak 1270,1800,100,400 → #6d7c8b (blauwe schaduw, geschat) → gebruikt #aeb2b6.
//    Schuin gezien (Commons 2014 vanaf het noordwesten, Mapillary 2020 grazend): 4 gelijke assen, hoogtes uit de foto (62 px/m aan de noordhoek); de bovenste rij ramen en balkondoos zijn geschat. ──
const g25 = gevel('0014100010909141', [-209.7, 173.7], [-205.1, 186.6]);
const GRIJS25 = 'c4c7ca', PIJLER = 'aeb2b6', OLIJF = '86846f', KADER = 'b9bcbf';
huis(k, {
  knoop: 'sd25-voor', W: g25.breedte, mat: 'baksteen', col: WIT, eave: 13.1, winCol: KADER, glass: GLAS,
  rows: [
    // glaspui eerste verdieping: eerste en vierde as
    { y0: 2.55, y1: 5.0, cols: [1.75, 11.95], w: 2.5, sill: false, rows: 5, paneO: { colour: KADER, cols: 3 } },
    // ingangen (as 2 en 3): hoge opening met glazen deur
    { y0: 0.0, y1: 4.6, cols: [5.2, 8.5], w: 2.4, sill: false, paneO: { colour: PIJLER, glass: '2b3438', cols: 2, rows: 3, frame: 0.1 } },
    // rij boven de erkers (venster boven het glas)
    { y0: 7.85, y1: 8.75, cols: [1.75, 8.5, 11.95], w: 2.4, sill: false, rows: 2, paneO: { colour: KADER, cols: 3 } },
    // bovenste rij
    { y0: 9.3, y1: 11.1, cols: [1.75, 8.5, 11.95], w: 1.7, rows: 3, paneO: { colour: KADER, cols: 2 } },
    // balkondeur in de olijfgroene doos (as 2)
    { y0: 8.5, y1: 11.1, cols: [5.2], w: 1.9, sill: false, rows: 4, paneO: { colour: KADER, cols: 2 } },
  ],
  extra: (c) => {
    // grijze panelen boven de glaspui (as 1 en 4) en boven de ingangen (as 2 en 3)
    k.mat('pleister');
    for (const x of [1.75, 11.95]) k.block(c.s(x) - 1.25, 5.1, WALL, c.s(x) + 1.25, 6.2, WALL + 0.04, GRIJS25);
    for (const x of [5.2, 8.5]) k.block(c.s(x) - 1.2, 4.7, WALL, c.s(x) + 1.2, 6.2, WALL + 0.04, GRIJS25);
    // pijlers rond de ingangen (voorbij de gevel, tot de erkers)
    for (const x of [3.7, 6.8, 10.1]) k.block(c.s(x) - 0.28, 0, WALL, c.s(x) + 0.28, 4.6, WALL + 0.55, PIJLER);
    // etalagebox links en rechts (grijs kader, glas voor)
    for (const x of [1.75, 11.95]) {
      k.mat('schrijnwerk').block(c.s(x) - 1.45, 0.25, WALL, c.s(x) + 1.45, 2.5, WALL + 0.4, PIJLER);
      k.mat('glas').add([[c.s(x) - 1.3, 0.5, WALL + 0.41], [c.s(x) + 1.3, 0.5, WALL + 0.41], [c.s(x) + 1.3, 2.3, WALL + 0.41], [c.s(x) - 1.3, 2.3, WALL + 0.41]], [[0, 1, 2, 3]], GLAS);
    }
    // erkers (grijze dozen met glasfront) op de eerste, tweede, derde en vierde as
    for (const x of [1.75, 5.2, 8.5, 11.95]) {
      const w = x === 5.2 || x === 8.5 ? 2.5 : 2.7;
      k.mat('pleister').block(c.s(x) - w / 2, 6.15, WALL, c.s(x) + w / 2, 7.75, WALL + 0.85, GRIJS25);
      k.mat('glas').add([[c.s(x) - w / 2 + 0.12, 6.4, WALL + 0.86], [c.s(x) + w / 2 - 0.12, 6.4, WALL + 0.86], [c.s(x) + w / 2 - 0.12, 7.55, WALL + 0.86], [c.s(x) - w / 2 + 0.12, 7.55, WALL + 0.86]], [[0, 1, 2, 3]], GLAS);
    }
    // olijfgroene balkondoos boven as 2 (open front: wangen, boven- en onderkant, hek)
    const bx = c.s(5.2), bw = 3.3;
    k.mat('pleister');
    k.block(bx - bw / 2, 8.2, WALL, bx - bw / 2 + 0.22, 11.4, WALL + 0.95, OLIJF);
    k.block(bx + bw / 2 - 0.22, 8.2, WALL, bx + bw / 2, 11.4, WALL + 0.95, OLIJF);
    k.block(bx - bw / 2, 11.2, WALL, bx + bw / 2, 11.4, WALL + 0.95, OLIJF);
    k.block(bx - bw / 2, 8.2, WALL, bx + bw / 2, 8.4, WALL + 0.95, OLIJF);
    k.mat('ijzer').block(bx - bw / 2 + 0.22, 8.4, WALL + 0.9, bx + bw / 2 - 0.22, 9.4, WALL + 0.93, 'd8dadc');
    // ronde bordjes Woldring (echte naam, foto 2014) op de pijlers
    for (const x of [3.7, 6.8]) {
      schijf(k, c.s(x) + 1.55, 3.0, WALL + 0.6, 0.55, 'f4f2ec', 0.05, 28);
      merkBord(k, 'woldring', { x: c.s(x) + 1.55, y: 2.85, z: WALL + 0.65, w: 0.85, h: 0.3, tekst: 'woldring', bord: false, fg: '3d3d3f', font: 'archivo', frac: 0.9 });
    }
    // uitkragend plat dak met houten onderkant
    k.mat('schrijnwerk').block(c.L - 0.1, 13.1, 0, c.R + 0.1, 13.25, WALL + 1.3, '8c8575');
    k.mat('dak').block(c.L - 0.1, 13.25, -2.0, c.R + 0.1, 13.5, WALL + 1.3, '5d6166');
  },
});

// ── Stoeldraaierstraat 23 (BAG 0014100010920516, 6,52 m, BAG h 9,61; 1952): gele baksteen met witte kozijnen, drie lagen: begane grond met glazen pui (glasdeur, etalage), wit luifeltje, op de eerste verdieping een breed raam met gele gordijnen, op de tweede een raam met zwart balkonbakje en een hoog raam; wit uitkragend dak.
//    Kleur gemeten: Mapillary 167343391989602 (2020-05-29, zon), gele baksteen vak 530,200,30,200 --zon → #bba285 (6 % overbelicht = ondergrens: GESCHAT); wit (kozijnen, luifel, dak) = #e8e6dd geschat (wit klemt). Geen wb.
//    Schuin gezien (grazend), maten uit de foto op de BAG-breedte (≈ 125 px/m); assen en hoogtes geschat. ──
const g23 = gevel('0014100010920516', [-205.1, 186.9], [-202.9, 193]);
const GEEL = 'bba285';
huis(k, {
  knoop: 'sd23-voor', W: g23.breedte, mat: 'baksteen', col: GEEL, eave: 9.0, winCol: WIT, glass: GLAS,
  puiH: 3.1,
  rows: [
    { y0: 4.0, y1: 6.2, cols: [3.1], w: 4.6, rows: 3, paneO: { colour: WIT, cols: 4, glass: 'a89a5c' } },
    { y0: 6.9, y1: 8.8, cols: [1.6], w: 1.6, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.7, y1: 8.8, cols: [4.4], w: 1.9, sill: false, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  extra: (c) => {
    // glazen pui: donkere vloer-tot-plafond-glaspartij met witte stijlen en een glasdeur rechts
    k.mat('schrijnwerk');
    for (const x of [0.15, 1.5, 2.9, 4.6, c.W - 0.15]) k.block(c.L + x - 0.06, 0, WALL, c.L + x + 0.06, 3.1, WALL + 0.1, WIT);
    k.block(c.L, 3.05, WALL, c.R, 3.25, WALL + 0.12, WIT);
    k.mat('glas').add([[c.L + 0.25, 0.3, WALL + 0.04], [c.R - 0.25, 0.3, WALL + 0.04], [c.R - 0.25, 3.0, WALL + 0.04], [c.L + 0.25, 3.0, WALL + 0.04]], [[0, 1, 2, 3]], '2b3438');
    // luifeltje
    k.mat('schrijnwerk').block(c.L - 0.02, 3.25, 0, c.R + 0.02, 3.5, WALL + 0.7, WIT);
    // zwart balkonbakje boven het rechter raam
    k.mat('ijzer').block(c.s(4.4) - 0.8, 6.0, WALL, c.s(4.4) + 0.8, 6.75, WALL + 0.45, '2a2c2f');
    // wit uitkragend dak
    k.mat('schrijnwerk').block(c.L - 0.05, 9.0, 0, c.R + 0.05, 9.3, WALL + 0.8, WIT);
    k.mat('dak').block(c.L - 0.05, 9.3, -2.0, c.R + 0.05, 9.45, WALL + 0.8, '5d6166');
  },
});

// ── Stoeldraaierstraat 31-35 (BAG 0014100010906531, 11,85 m, BAG h 13,54; 1950, rijksmonument-omgeving; Flokstra / Van Beek Art Supplies): bruine baksteen, vier lagen: begane grond brede winkelpui met donkere fascia en oranje luifel, eerste verdieping links een breed raam (glasopdruk 'Groningen') en rechts een klein raam, tweede verdieping idem, bovenin twee ramen.
//    Kleur gemeten: Mapillary 461496024917819 (2020-05-29, zon), baksteen vak 400,140,50,260 --zon → #908575 (controle vak 260,510,160,60: #8a7d71); fascia/luifel geschat (#3d3f42 / #c4552b).
//    Schuin gezien (grazend, 75 px/m): assen geschat uit de foto, ramen op de noordhelft zijn gezien, de bovenste verdieping gedeeltelijk. ──
const g31 = gevel('0014100010906531', [-216.9, 150.5], [-212.5, 161.5]);
const BRUIN = '908575';
huis(k, {
  knoop: 'sd31-voor', W: g31.breedte, mat: 'baksteen', col: BRUIN, eave: 13.2, winCol: WIT, glass: GLAS,
  puiH: 3.6,
  rows: [
    { y0: 4.7, y1: 6.9, cols: [3.1], w: 5.0, rows: 3, paneO: { colour: WIT, cols: 4, glass: '4a5560' } },
    { y0: 5.0, y1: 6.6, cols: [8.7], w: 1.2, rows: 3, paneO: { colour: '2a2e33', cols: 1 } },
    { y0: 8.0, y1: 10.2, cols: [3.1], w: 5.0, rows: 3, paneO: { colour: WIT, cols: 4 } },
    { y0: 8.5, y1: 10.1, cols: [8.7], w: 1.2, rows: 3, paneO: { colour: '2a2e33', cols: 1 } },
    { y0: 11.0, y1: 12.7, cols: [2.6, 6.0, 9.4], w: 1.6, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  extra: (c) => {
    // winkelpui: glas met donkere kozijnen, donkere fascia, oranje luifel
    k.mat('glas').add([[c.L + 0.3, 0.25, WALL + 0.04], [c.R - 0.3, 0.25, WALL + 0.04], [c.R - 0.3, 3.0, WALL + 0.04], [c.L + 0.3, 3.0, WALL + 0.04]], [[0, 1, 2, 3]], '2b3438');
    k.mat('schrijnwerk');
    for (const x of [0.15, 3.0, 5.9, 8.8, c.W - 0.15]) k.block(c.L + x - 0.07, 0, WALL, c.L + x + 0.07, 3.3, WALL + 0.1, '3d3f42');
    k.block(c.L, 3.3, WALL, c.R, 4.1, WALL + 0.16, '3d3f42'); // fascia
    k.block(c.L - 0.02, 3.1, WALL + 0.16, c.R + 0.02, 3.6, WALL + 1.1, 'c4552b'); // luifel (geschat)
    // witte dorpels/lijst bij de grote ramen en een dakrand
    k.mat('natuursteen').block(c.L - 0.05, 13.2, 0, c.R + 0.05, 13.5, WALL + 0.2, 'c9c8c5');
    k.mat('dak').block(c.L - 0.05, 13.5, -2.5, c.R + 0.05, 13.6, WALL + 0.2, '5d6166');
  },
});

const delen = [
  { knoop: 'sd31-voor', bag: '0014100010906531', gevel: g31 },
  { knoop: 'sd25-voor', bag: '0014100010909141', gevel: g25 },
  { knoop: 'sd23-voor', bag: '0014100010920516', gevel: g23 },
];
save('stoeldraaierstraat-1', k, delen, { bron: 'docs/panden/stoeldraaierstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
