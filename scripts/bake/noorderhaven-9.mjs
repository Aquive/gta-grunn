// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 9. Oostwand (gevels kijken naar het westen/noordwesten, links = noord/noordoost): 60 (De Compagnie), 62a, 64 (hoekhuis, twee gevels).
// Westwand (gevels kijken naar het zuidoosten): 65 en Werfstraat 1c (Melkinrichting Stad en Lande). Noorderhaven 63a (BAG 0014100010945852) en Grote Markt 3 (0014100010904962) zijn NIET gebakken: zie docs/panden/noorderhaven-9.md.
// Bakken: node scripts/bake/noorderhaven-9.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/noorderhaven-9.md.
// Assen per knoop: x rechts gezien vanaf het water (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'ece9e2', SLATE = '4a4c52', CREME = 'e8e0d2';
const bandjes = (c, ys, col = CREME, h = 0.14) => { k.mat('natuursteen'); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + h, WALL + 0.04, col); };
const fronton = (c, x, w, y0, h, col) => k.mat('pleister').add([[c.s(x - w / 2), y0, WALL + 0.12], [c.s(x + w / 2), y0, WALL + 0.12], [c.s(x), y0 + h, WALL + 0.12]], [[0, 1, 2]], col);

// ── Noorderhaven 64, noordwestgevel (BAG 0014100010916330, 10,12 m, BAG h 13,58; 1750, rijksmonument 485984): wit gepleisterd hoekhuis, drie lagen met vijf assen, kroonlijst, hoog leien schilddak met dakkapel.
//    Kleur gemeten: Commons 'Groningen Noorderhaven.jpg' (2015-09-29, CC BY-SA 4.0, zon/wolken), wit stucco vak 930,478,90,32 (NW-gevel, in de schaduw: blauwig #a3afb8; geklipt wit) → gebruikt #ece9e2 (Commons 'Hoek van Ameland' 2010, vak 1198,275,62,16 zon: #efeee8).
//    Dak: geschat (leisteen, #4a4c52; de gemeten schaduwvlakken waren te licht om te gebruiken). Frontaal-schuin gezien; assen en hoogtes uit de foto op de BAG-breedte (≈ 2 m per as). ──
const g64n = gevel('0014100010916330', [-588.4, 4.2], [-596.4, 10.4]);
huis(k, {
  knoop: 'nh64-nw', W: g64n.breedte, mat: 'pleister', col: WIT, eave: 11.3, winCol: 'f4f2ec', glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 3.5, cols: [1.1, 3.15, 5.2, 7.25, 9.1], w: 1.0, rows: 6, paneO: { colour: '2a2e33', cols: 2 } },
    { y0: 4.5, y1: 7.5, cols: [1.1, 3.15, 5.2, 7.25, 9.1], w: 1.0, rows: 6, paneO: { colour: '2a2e33', cols: 2 } },
    { y0: 8.3, y1: 10.5, cols: [1.1, 3.15, 5.2, 7.25, 9.1], w: 1.0, rows: 4, paneO: { colour: '2a2e33', cols: 2 } },
  ],
  cornice: { y: 11.3, col: WIT, big: 1.3 },
  roof: { y0: 11.4, y1: 14.2, diep: 5.5, col: SLATE, uit: 0.3 },
  extra: (c) => bandjes(c, [3.6, 7.6], WIT, 0.18),
});

// ── Noorderhaven 64, westgevel met adelaarsfronton: vier assen op een rij met de gevelrij 66-72, deur rechts, gouden wapen op de wit gepleisterde topgevel. Zelfde kleur/bron als de noordwestgevel (zon + wit vak 1130,340,280,30 in dezelfde foto). ──
const g64w = gevel('0014100010916330', [-596.4, 10.4], [-596.2, 18.4]);
huis(k, {
  knoop: 'nh64-w', W: g64w.breedte, mat: 'pleister', col: WIT, eave: 11.3, winCol: 'f4f2ec', glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 3.5, cols: [1.0, 3.0, 5.0], w: 1.0, rows: 6, paneO: { colour: '2a2e33', cols: 2 } },
    { y0: 4.5, y1: 7.5, cols: [1.0, 3.0, 5.0, 7.0], w: 1.0, rows: 6, paneO: { colour: '2a2e33', cols: 2 } },
    { y0: 8.3, y1: 10.5, cols: [1.0, 3.0, 5.0, 7.0], w: 1.0, rows: 4, paneO: { colour: '2a2e33', cols: 2 } },
  ],
  cornice: { y: 11.3, col: WIT, big: 1.3 },
  roof: { y0: 11.4, y1: 14.2, diep: 5.5, col: SLATE, uit: 0.3 },
  extra: (c) => {
    bandjes(c, [3.6, 7.6], WIT, 0.18);
    k.mat('schrijnwerk').block(c.s(6.9) - 0.6, 0, WALL, c.s(6.9) + 0.6, 2.6, WALL + 0.06, '2a2e33'); // deur rechts
    fronton(c, 4.0, 5.4, 11.3, 1.7, WIT);
    k.mat('neon').block(c.s(4.0) - 0.45, 11.55, WALL + 0.12, c.s(4.0) + 0.45, 12.15, WALL + 0.16, 'c9a227'); // wapen (goud)
    k.mat('ijzer').block(c.s(4.0) - 1.1, 11.7, WALL + 0.12, c.s(4.0) - 0.45, 12.0, WALL + 0.15, '1c1c1e').block(c.s(4.0) + 0.45, 11.7, WALL + 0.12, c.s(4.0) + 1.1, 12.0, WALL + 0.15, '1c1c1e'); // zwarte adelaarsvleugels
  },
});

// ── Noorderhaven 62a (BAG 0014100010951698, 6,54 m, BAG h 9,67; 1915): lager rood bakstenen pand, begane grond met crème pilasters en grote etalageruiten, daarboven vier ramen met crème omlijsting, dakkapel.
//    Kleur gemeten (schaduwmuur op zonnige foto): Commons 'Groningen Noorderhaven.jpg' (2015-09-29), baksteen vak 765,505,115,10 --schaduw --wb 930,478,90,32 (wit stucco van 64 in dezelfde schaduw) → #9f7368 (oud, schaduwregel zonder anker; herijkt 2026-12-26 met --wit naar #8b6256) (vak 765,600,110,14: #997570). ──
const g62 = gevel('0014100010951698', [-583.4, 0], [-588.5, 4.1]);
huis(k, {
  knoop: 'nh62a-nw', W: g62.breedte, mat: 'baksteen', col: '8b6256', eave: 7.6, winCol: 'dcd2bd', glass: '1d2328',
  rows: [{ y0: 4.2, y1: 6.7, cols: [0.9, 2.45, 4.05, 5.6], w: 0.8, rows: 5, paneO: { colour: 'dcd2bd', cols: 2 } }],
  cornice: { y: 7.6, col: 'dcd2bd', big: 0.9 },
  roof: { y0: 7.7, y1: 10.2, diep: 6, col: '7a4a3c', uit: 0.25 },
  extra: (c) => {
    k.mat('pleister').block(c.L + 0.02, 0, 0, c.R - 0.02, 3.4, WALL + 0.05, 'dcd2bd'); // pui
    k.mat('glas').add([[c.s(1.2), 0.5, WALL + 0.07], [c.s(5.2), 0.5, WALL + 0.07], [c.s(5.2), 3.0, WALL + 0.07], [c.s(1.2), 3.0, WALL + 0.07]], [[0, 1, 2, 3]], '2b3438');
    for (const x of [0.6, 3.2, 5.9]) k.mat('natuursteen').block(c.s(x) - 0.14, 0, WALL, c.s(x) + 0.14, 3.4, WALL + 0.14, 'dcd2bd'); // pilasters
  },
});

// ── Noorderhaven 60 'De Compagnie' (BAG 0014100010937436, 13,4 m, BAG h 12,57; 1915): voormalig pakhuis, donkere baksteen met rijen smalle ramen, hoog zadeldak met dakramen; witte letters DE COMPAGNIE halverwege.
//    Kleur gemeten (schaduwmuur): Commons 'Groningen Noorderhaven.jpg' vak 645,440,100,18 --schaduw --wb 930,478,90,32 → #a49192 (oud, schaduwregel zonder anker; herijkt 2026-12-26 met --wit naar #8f7b75). Opschrift zoals op de foto 2015 (witte letters op de muur). Ramen en rijen geschat (zes assen, vier rijen). ──
const g60 = gevel('0014100010937436', [-572.1, -7.2], [-583.4, 0]);
huis(k, {
  knoop: 'nh60-nw', W: g60.breedte, mat: 'baksteen', col: '8f7b75', eave: 11.0, winCol: '5a4f50', glass: '1d2328',
  rows: [
    { y0: 1.5, y1: 3.0, cols: [1.5, 3.6, 5.7, 7.8, 9.9, 12.0], w: 0.8, rows: 3, paneO: { colour: '5a4f50', cols: 1 } },
    { y0: 4.3, y1: 5.8, cols: [1.5, 3.6, 5.7, 7.8, 9.9, 12.0], w: 0.8, rows: 3, paneO: { colour: '5a4f50', cols: 1 } },
    { y0: 7.0, y1: 8.5, cols: [1.5, 3.6, 5.7, 7.8, 9.9, 12.0], w: 0.8, rows: 3, paneO: { colour: '5a4f50', cols: 1 } },
    { y0: 9.5, y1: 10.5, cols: [1.5, 3.6, 5.7, 7.8, 9.9, 12.0], w: 0.8, rows: 2, paneO: { colour: '5a4f50', cols: 1 } },
  ],
  roof: { y0: 11.1, y1: 15.0, diep: 6.5, col: '7a4a3c', uit: 0.3 },
  extra: (c) => {
    bandjes(c, [3.7, 6.3, 8.9], 'bdb0ac', 0.1);
    merkBord(k, 'DE COMPAGNIE', { x: c.s(9.2), y: 5.9, z: WALL + 0.03, w: 4.6, h: 0.65, tekst: 'DE COMPAGNIE', bord: false, fg: 'f2efe8', font: 'archivo', frac: 0.95 });
  },
});

// ── Noorderhaven 65 (BAG 0014100010909388, 10,64 m, BAG h 11,26; 1909; Melkinrichting Stad en Lande): bleekgele baksteen met okergele en rode bandjes, rode kozijnen, twee grote boogramen met ontlastingsbogen op de begane grond, balkon met stenen balustrade, op de verdieping een groot raam met kruiskozijn, balustrade langs de dakrand.
//    Kleur gemeten: Commons '20100521 Noorderhaven 65 Werfstraat 1 (Melkinrichting Stad en Lande)' (2010-05-21, CC BY-SA 3.0, zon, blauwe lucht), baksteen vak 700,260,150,100 --zon (vak 700,545,130,110: #bfb7ab) → #c7c1b8. Geen wb (geen neutraal vak in dezelfde zon).
//    Kozijnen (rood #8a2a22), bandjes (oker #c8a45a) geschat. Hoogtes uit de foto (BAG-breedte als schaal). ──
const g65 = gevel('0014100010909388', [-634.3, -36.8], [-627.9, -45.3]);
const ROOD = '8a2a22';
huis(k, {
  knoop: 'nh65-so', W: g65.breedte, mat: 'baksteen', col: 'c7c1b8', eave: 9.0, winCol: ROOD, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 3.8, cols: [2.6, 6.4], w: 1.7, arch: 0.7, rows: 3, paneO: { colour: ROOD, arched: 0.7 } },
    { y0: 5.4, y1: 8.1, cols: [3.4, 6.8], w: 2.4, rows: 4, paneO: { colour: ROOD, cols: 3 } },
  ],
  roof: { y0: 9.5, y1: 10.9, diep: 5, col: '7a4a3c', uit: 0.2 },
  extra: (c) => {
    bandjes(c, [4.35, 8.2], 'c8a45a', 0.1);
    k.mat('natuursteen').block(c.L + 1.0, 4.0, 0, c.R - 1.0, 4.35, WALL + 1.0, 'd6d6d0'); // balkon
    for (let x = c.L + 1.1; x < c.R - 1.0; x += 0.35) k.block(x, 4.35, WALL + 0.9, x + 0.1, 5.1, WALL + 0.98, 'd6d6d0'); // balusters
    k.block(c.L + 1.0, 5.1, WALL + 0.9, c.R - 1.0, 5.2, WALL + 1.0, 'd6d6d0');
    k.mat('natuursteen').block(c.L - 0.05, 9.0, 0, c.R + 0.05, 9.5, WALL + 0.25, 'd6d6d0'); // dakrand met balustrade (gesloten, geschat)
    k.mat('schrijnwerk').block(c.s(0.8) - 0.5, 0, WALL, c.s(0.8) + 0.5, 2.7, WALL + 0.06, 'b4825b'); // deur (oranje hout)
  },
});

// ── Werfstraat 1c (BAG 0014100010949481, 9,2 m, BAG h 11,12; 1909): rechtervleugel van de Melkinrichting: zelfde bleke baksteen, twee boogdeuren met oranje deuren, hoog dak, op de dakrand het bord MELKINRICHTING.
//    Kleur: zelfde gemeten baksteen als nr. 65 (zelfde foto, vak 700,260,150,100 --zon → #c7c1b8); deurkleur vak 1235,640,50,100 --zon (muur+deur gemengd #b4825b): geschat #b4825b. Alleen schuin (±40°) gezien, de ronde erker op de hoek is vereenvoudigd tot een vlak. ──
const gW = gevel('0014100010949481', [-639.9, -29.5], [-634.3, -36.8]);
huis(k, {
  knoop: 'nh-wf1c-so', W: gW.breedte, mat: 'baksteen', col: 'c7c1b8', eave: 8.8, winCol: ROOD, glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 3.2, cols: [4.4], w: 1.3, arch: 0.5, rows: 3, paneO: { colour: ROOD, arched: 0.5 } },
    { y0: 4.6, y1: 7.0, cols: [1.5, 4.4, 7.3], w: 1.1, rows: 4, paneO: { colour: ROOD, cols: 2 } },
  ],
  roof: { y0: 9.3, y1: 11.0, diep: 5, col: '7a4a3c', uit: 0.2 },
  extra: (c) => {
    bandjes(c, [4.2, 7.9], 'c8a45a', 0.1);
    for (const x of [1.3, 7.0]) {
      k.mat('schrijnwerk').block(c.s(x) - 0.55, 0, WALL, c.s(x) + 0.55, 2.7, WALL + 0.06, 'b4825b');
    }
    merkBord(k, 'MELKINRICHTING', { x: c.s(4.6), y: 8.0, z: WALL + 0.03, w: 4.4, h: 0.55, tekst: 'MELKINRICHTING', bord: false, fg: '5a3a2a', font: 'archivo', frac: 0.95 });
  },
});

const delen = [
  { knoop: 'nh64-nw', bag: '0014100010916330', gevel: g64n },
  { knoop: 'nh64-w', bag: '0014100010916330', gevel: g64w },
  { knoop: 'nh62a-nw', bag: '0014100010951698', gevel: g62 },
  { knoop: 'nh60-nw', bag: '0014100010937436', gevel: g60 },
  { knoop: 'nh65-so', bag: '0014100010909388', gevel: g65 },
  { knoop: 'nh-wf1c-so', bag: '0014100010949481', gevel: gW },
];
save('noorderhaven-9', k, delen, { bron: 'docs/panden/noorderhaven-9.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
