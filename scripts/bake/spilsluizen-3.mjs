// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Spilsluizen, plak 3. Zuidwand (kijkt naar het NNW): nr. 18 (herenhuis 1775). Noordwand (kijkt naar het ZZO): nr. 13 en 15.
// Niet gebakken: 11, 12, 16 (geen bruikbare foto), zie docs/panden/spilsluizen-3.md.
// Bakken: node scripts/bake/spilsluizen-3.mjs. Bronnen/gemeten kleuren: docs/panden/spilsluizen-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, cornice, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

/** Omlijsting van natuursteen/stuc om een venster. */
function omlijsting(c, x, y0, y1, w, col, t = 0.11, mat = 'pleister') {
  k.mat(mat);
  k.block(c.s(x) - w / 2 - t, y0 - 0.05, 0, c.s(x) - w / 2 + 0.012, y1 + t, WALL + 0.05, col);
  k.block(c.s(x) + w / 2 - 0.012, y0 - 0.05, 0, c.s(x) + w / 2 + t, y1 + t, WALL + 0.05, col);
  k.block(c.s(x) - w / 2, y1 - 0.012, 0, c.s(x) + w / 2, y1 + t, WALL + 0.05, col);
  k.block(c.s(x) - w / 2 - t, y0 - 0.12, 0, c.s(x) + w / 2 + t, y0 - 0.02, WALL + 0.09, col);
}

// ── Spilsluizen 18 (BAG 0014100010941634, 8,10 m, BAG h 8,64; 1775 (jaartal MDCCLXXV), RCE 18689): rode baksteen met okergele
//    omlijstingen, zandstenen plint, vijf traveeën met boogvensters en groene kozijnen, ingang met waaierlicht in het midden,
//    rococo-kroonlijst met verhoogd midden (cartouche) en consoles, pannendak met twee schoorstenen.
//    Kleur gemeten: Commons 'Gronngen Spilsluizen 18.JPG' (2010-10, CC BY-SA 3.0 nl, bewolkt), baksteen vak 455,450,50,300 → #9d7b70
//    (controle 460,900,50,250: #9d796d), geen wb (geen wit vlak in de foto); omlijsting vak 326,500,10,220 → #cfbba3; plint vak 300,1330,700,60 → #918570;
//    dak vak 600,160,300,60 → #85807c. Maten uit '20130501 Spilsluizen 18 Groningen NL.jpg' (2013-05-01, frontaal, 96,9 px/m: gevel 785 px = 8,1 m). ──
const g18 = gevel('0014100010941634', [-155.3, -227.5], [-162.5, -223.8]);
const BR18 = '9d7b70', OKER = 'cfbba3', PLINT18 = '918570', GROEN = '2c3a30';
const AX18 = [0.98, 2.51, 4.05, 5.58, 7.12];
huis(k, {
  knoop: 's18-voor', W: g18.breedte, mat: 'baksteen', col: BR18, eave: 6.9, winCol: GROEN, glass: '1d2328',
  rows: [
    { y0: 4.5, y1: 6.75, cols: AX18, w: 1.0, arch: 0.45, rows: 4, sill: false, paneO: { colour: GROEN, arched: 0.45, cols: 2 } },
    { y0: 1.1, y1: 3.6, cols: [0.98, 2.51, 5.58, 7.12], w: 1.05, arch: 0.45, rows: 5, sill: false, paneO: { colour: GROEN, arched: 0.45, cols: 2 } },
  ],
  roof: { y0: 7.9, y1: 9.7, diep: 5, col: '85807c', uit: 0.15 },
  extra: (c) => {
    for (const x of AX18) omlijsting(c, x, 4.5, 6.75, 1.0, OKER);
    for (const x of [0.98, 2.51, 5.58, 7.12]) omlijsting(c, x, 1.1, 3.6, 1.05, OKER);
    k.mat('natuursteen').block(c.L - 0.03, 0, 0, c.R + 0.03, 1.1, WALL + 0.07, PLINT18); // zandstenen plint
    // ingang: ochre omlijsting met boog, groene deur, waaierlicht, lijst met consoles
    const dx = 4.05;
    k.mat('pleister').block(c.s(dx) - 0.78, 0, 0, c.s(dx) + 0.78, 3.6, WALL + 0.08, OKER);
    k.mat('schrijnwerk').block(c.s(dx) - 0.46, 0.2, WALL + 0.08, c.s(dx) + 0.46, 2.5, WALL + 0.12, '2a4a3a');
    k.block(c.s(dx) - 0.46, 2.55, WALL + 0.08, c.s(dx) + 0.46, 3.3, WALL + 0.11, '8a9a90');
    k.mat('natuursteen').block(c.s(dx) - 0.8, 0, WALL, c.s(dx) + 0.8, 0.18, WALL + 0.45, PLINT18); // stoep
    k.mat('pleister').block(c.s(dx) - 0.9, 3.6, 0, c.s(dx) + 0.9, 3.78, WALL + 0.16, OKER); // lijst boven de deur
    // kroonlijst met fries, consoles en verhoogd midden
    k.mat('pleister').block(c.L - 0.05, 6.9, 0, c.R + 0.05, 7.9, WALL + 0.14, OKER);
    cornice(k, c.L + 0.04, c.R - 0.04, 7.9, OKER, 1.2);
    for (const x of [0.2, 1.75, 3.28, 4.81, 6.35, 7.9]) k.mat('pleister').block(c.s(x) - 0.13, 6.2, WALL, c.s(x) + 0.13, 7.9, WALL + 0.3, OKER);
    k.mat('pleister').block(c.s(dx) - 1.5, 7.9, -0.3, c.s(dx) + 1.5, 8.75, WALL + 0.2, OKER);
    k.mat('schrijnwerk').block(c.s(dx) - 0.55, 7.98, WALL + 0.2, c.s(dx) + 0.55, 8.5, WALL + 0.23, '5a6a6e'); // plaat met jaartal
    merkBord(k, 'MDCCLXXV', { x: c.s(dx), y: 8.12, z: WALL + 0.23, w: 0.9, h: 0.26, tekst: 'MDCCLXXV', bord: false, fg: 'e6dcc0', font: 'playfair', depth: 0.015 });
    k.mat('dak').block(c.s(dx) - 1.6, 8.75, -0.4, c.s(dx) + 1.6, 8.9, WALL + 0.3, '85807c');
    // twee schoorstenen
    k.mat('baksteen').block(c.s(0.9), 8.4, -1.9, c.s(1.7), 11.0, -1.1, BR18);
    k.block(c.s(6.8), 8.6, -1.9, c.s(7.6), 11.1, -1.1, BR18);
  },
});

// ── Spilsluizen 15 (BAG 0014100010942240, 6,76 m, BAG h 9,75; 1900): rode baksteen met grijze steenbanden en grijze plint met
//    keldervenster en ijzeren hek, twee lagen boven de plint, hoog raam met witte kozijnen en rode luifel op de begane grond,
//    balkon met ijzeren hek erboven, smalle hoge ramen links. Alleen schuin gezien (±54°, Mapillary 1699357093570481 en 962652844538450,
//    2020-06-08, bewolkt; identificatie via de camerapose: bij 1699 is dit het eerste rode pand voor de camera, 5–11 m vooruit): indeling geschat.
//    Kleur gemeten: Mapillary 962652844538450 (2048×1536), baksteen vak 1480,150,20,100 --wb 1442,610,8,100 (wit raamkozijn in hetzelfde licht) → #a37570;
//    plint vak 1340,880,130,60 → #6d6f6f; steenband vak 1325,420,30,60 --wb idem → #6a6668; leien dak vak 1300,5,40,50 → #7d828c. ──
const g15 = gevel('0014100010942240', [-185.8, -271.5], [-179.9, -274.8]);
const BR15 = 'a37570', BAND15 = '6a6668', PLINT15 = '6d6f6f', WIT15 = 'dedbd2';
huis(k, {
  knoop: 's15-voor', W: g15.breedte, mat: 'baksteen', col: BR15, eave: 9.0, winCol: WIT15, glass: '1d2328',
  rows: [
    { y0: 2.5, y1: 5.0, cols: [3.4], w: 1.5, rows: 4, paneO: { colour: WIT15, cols: 2 } },
    { y0: 2.9, y1: 5.0, cols: [1.0, 5.75], w: 0.6, rows: 3, paneO: { colour: WIT15 } },
    { y0: 5.7, y1: 8.2, cols: [3.4], w: 1.5, rows: 4, paneO: { colour: WIT15, cols: 2 } },
    { y0: 5.7, y1: 8.2, cols: [1.0, 5.75], w: 0.6, rows: 4, paneO: { colour: WIT15 } },
  ],
  roof: { y0: 9.4, y1: 10.9, diep: 5, col: '7d828c', uit: 0.15 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 0, 0, c.R + 0.03, 1.7, WALL + 0.07, PLINT15); // grijze plint
    for (const y of [5.15, 8.35]) k.block(c.L - 0.03, y, 0, c.R + 0.03, y + 0.22, WALL + 0.06, BAND15); // grijze steenbanden
    k.mat('ijzer'); // balkonhek op de eerste verdieping
    k.block(c.s(3.4) - 1.0, 5.1, WALL + 0.02, c.s(3.4) + 1.0, 5.2, WALL + 0.55, '1a1a1a');
    k.block(c.s(3.4) - 1.0, 5.95, WALL + 0.5, c.s(3.4) + 1.0, 6.0, WALL + 0.55, '1a1a1a');
    k.mat('schrijnwerk').block(c.s(3.4) - 0.9, 4.7, WALL + 0.04, c.s(3.4) + 0.9, 5.05, WALL + 0.3, '7a2a2a'); // luifel
    cornice(k, c.L + 0.04, c.R - 0.04, 9.0, BAND15, 1.2, 'natuursteen');
  },
});

// ── Spilsluizen 13 (BAG 0014100010942239, 7,16 m, BAG h 13,57; 1900): bruinrode baksteen, vier lagen, op de begane grond twee smalle
//    deuren met baksteenbogen en klein bovenlicht, daarnaast een hoog raam met witte kozijnen en baksteenboog, erboven ramen met
//    zandstenen consoles. Alleen schuin gezien (±52°, Mapillary 962652844538450, 2020-06-08, bewolkt): indeling en rechterhelft geschat.
//    Kleur gemeten: Mapillary 962652844538450, baksteen vak 1880,360,60,120 zonder wb (wb op het kozijn gaf factor 1,17 blauw: onbetrouwbaar; met wb #746462)
//    → #77645a (controle 1530,300,40,100: #806d64); donkere plint vak 1760,960,200,40 → #56504a; dak niet gezien (schil). ──
const g13 = gevel('0014100010942239', [-179.9, -274.8], [-173.6, -278.2]);
const BR13 = '77645a', STEEN13 = '8a8a86', WIT13 = 'dedbd2';
huis(k, {
  knoop: 's13-voor', W: g13.breedte, mat: 'baksteen', col: BR13, eave: 11.8, winCol: WIT13, glass: '1d2328',
  rows: [
    { y0: 0.8, y1: 3.7, cols: [4.2], w: 1.5, rows: 5, paneO: { colour: WIT13, cols: 2 } },
    { y0: 0.9, y1: 3.0, cols: [6.3], w: 0.9, rows: 4, paneO: { colour: WIT13 } },
    { y0: 4.8, y1: 7.5, cols: [1.4, 4.2, 6.3], w: 1.1, rows: 4, paneO: { colour: WIT13, cols: 2 } },
    { y0: 8.5, y1: 11.1, cols: [1.4, 4.2, 6.3], w: 1.1, rows: 4, paneO: { colour: WIT13, cols: 2 } },
  ],
  roof: { y0: 12.2, y1: 14.2, diep: 6, col: '7d828c', uit: 0.15 },
  extra: (c) => {
    k.mat('baksteen').block(c.L - 0.03, 0, 0, c.R + 0.03, 0.5, WALL + 0.05, '56504a'); // donkere plint
    for (const x of [0.75, 1.95]) { // twee smalle deuren met bovenlicht
      k.mat('pleister').block(c.s(x) - 0.62, 0, 0, c.s(x) + 0.62, 3.0, WALL + 0.05, WIT13);
      k.mat('schrijnwerk').block(c.s(x) - 0.45, 0.2, WALL + 0.05, c.s(x) + 0.45, 2.4, WALL + 0.09, '1f2326');
      k.block(c.s(x) - 0.3, 2.55, WALL + 0.05, c.s(x) + 0.3, 2.95, WALL + 0.08, '1d2328');
    }
    k.mat('natuursteen');
    for (const x of [1.4, 4.2, 6.3]) { k.block(c.s(x) - 0.95, 7.6, 0, c.s(x) + 0.95, 7.78, WALL + 0.07, STEEN13); k.block(c.s(x) - 0.95, 11.2, 0, c.s(x) + 0.95, 11.38, WALL + 0.07, STEEN13); }
    cornice(k, c.L + 0.04, c.R - 0.04, 11.8, STEEN13, 1.2, 'natuursteen');
  },
});

const delen = [
  { knoop: 's18-voor', bag: '0014100010941634', gevel: g18 },
  { knoop: 's13-voor', bag: '0014100010942239', gevel: g13 },
  { knoop: 's15-voor', bag: '0014100010942240', gevel: g15 },
];
save('spilsluizen-3', k, delen, { bron: 'docs/panden/spilsluizen-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
