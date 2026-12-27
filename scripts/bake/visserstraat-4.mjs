// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Visserstraat, plak 4. Zuidwand (even, gevels kijken naar het noorden; links = oost): 58a, 58/60, 62, 64.
// Noordwand (oneven, gevels kijken naar het zuiden; links = west): 51, 53, 55/57.
// Bakken: node scripts/bake/visserstraat-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/visserstraat-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, rect, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'e9e4d6', ZWART = '1c1f22', RAAM = '2c3434';

/** Ruit met kozijn (kleur `c`) in een muurplaat. */
const raam = (c, x, y0, y1, w, o = {}) => k.pane(c.s(x), y0, y1, w, { z: WALL - 0.06, colour: WIT, glass: '1d2328', cols: w > 0.8 ? 2 : 1, rows: Math.max(2, Math.round((y1 - y0) / 0.6)), ...o });
const hol = (c, x, y0, y1, w) => rect(c.s(x) - w / 2, y0, c.s(x) + w / 2, y1);

// ── Visserstraat 58a (BAG 0014100010921016, 4,38 m, BAG h 9,49; 1930; ook 56, 56a, 56b): smal pand naast de luifelflat van nr. 58/60: begane grond wit geschilderd met zwarte tegelplint, kleine winkelruit met kantelraampje en deur, erboven baksteen met smalle witte ramen en lichte kroonlijst.
//    Kleur gemeten: Mapillary 264620515345946 (2020-06-14, zonnige foto, muur in de schaduw), wit ground vak 1395,640,25,60 --schaduw --wit 1590,80,14,180 (wit kozijn van de glazen erker van 58/60 in dezelfde schaduw) → #d9c0a6; baksteen erboven = die van 58/60 (#684435, geschat: geen schoon vak op dit pand).
//    Schuin gezien (±60°): assen, hoogtes en deurpositie geschat. ──
const g58a = gevel('0014100010921016', [-486.0, 21.9], [-489.9, 23.9]);
{
  const W = g58a.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, c = { s, L, R };
  k.node('v58a-voor');
  k.mat('baksteen').slab(rect(L, 3.2, R, 8.9), 0, WALL, '684435', { holes: [hol(c, 1.1, 4.0, 6.0, 0.85), hol(c, 3.2, 4.0, 6.0, 0.85), hol(c, 1.1, 6.7, 8.4, 0.85), hol(c, 3.2, 6.7, 8.4, 0.85)] });
  k.mat('pleister').slab(rect(L, 0, R, 3.2), 0, WALL, 'd9c0a6', { holes: [rect(s(0.5), 0.0, s(1.45), 2.55), rect(s(2.1), 1.0, s(3.9), 2.6)] });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 1.0, WALL + 0.05, '1e2124'); // zwarte tegelplint
  for (const [x, a, b] of [[1.1, 4.0, 6.0], [3.2, 4.0, 6.0], [1.1, 6.7, 8.4], [3.2, 6.7, 8.4]]) raam(c, x, a, b, 0.85, { rows: 4, cols: 1 });
  raam(c, 3.0, 1.0, 2.6, 1.8, { cols: 2, rows: 2 });
  k.mat('schrijnwerk').block(s(0.5), 0, WALL - 0.06, s(1.45), 2.55, WALL + 0.02, RAAM);
  cornice(k, L, R, 8.9, WIT, 0.9);
  roofBack(k, L + 0.05, R - 0.05, 9.05, 10.3, 7, '4c4f55', { uit: 0.2 });
}

// ── Visserstraat 58/60 (BAG 0014100010928108, 5,59 m, BAG h 11,97; 1930; Westerkade 7, nu o.a. Amac): luifelflat: begane grond een teruggelegen winkelpui met wit kader, daarboven een brede lichte betonnen balkonbak (±1,8 m hoog, steekt vooruit), daarachter een teruggelegen baksteenwand met een grote glazen erker (witte stijlen) en op de bovenste laag twee ramen onder een lichte kroonlijst.
//    Kleur gemeten: Mapillary 264620515345946, baksteen vak 1760,40,40,50 --schaduw --wit 1590,80,14,180 (wit stijl van de erker, in dezelfde schaduw; wit anker #afb8c6) → #684435; balkonbak vak 1648,300,100,60 (zelfde anker) → #ecd0b8.
//    Schuin gezien (±60°); aantal ramen op de bovenste laag en de kroonlijst geschat. ──
const g58 = gevel('0014100010928108', [-490.7, 24.3], [-495.7, 26.8]);
{
  const W = g58.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, c = { s, L, R };
  k.node('v58-voor');
  const ZB = -1.5; // teruggelegen wand
  k.mat('baksteen').slab(rect(L + 0.1, 3.4, R - 0.1, 11.2), ZB, ZB + WALL, '684435', { holes: [rect(s(0.8), 5.7, s(W - 0.8), 8.5), rect(s(1.0), 9.0, s(2.2), 10.7), rect(s(W - 2.2), 9.0, s(W - 1.0), 10.7)] });
  k.pane((L + R) / 2, 5.7, 8.5, W - 1.6, { z: ZB + WALL - 0.06, colour: WIT, glass: '1d2328', cols: 3, rows: 3, frame: 0.1, depth: 0.1 });
  for (const x of [1.6, W - 1.6]) k.pane(s(x), 9.0, 10.7, 1.2, { z: ZB + WALL - 0.06, colour: WIT, glass: '1d2328', cols: 2, rows: 3 });
  // teruggelegen winkelpui
  k.mat('pleister').block(L + 0.1, 0, ZB - 0.2, R - 0.1, 3.4, ZB, '2b2f33');
  k.pane((L + R) / 2, 0.45, 3.25, W - 0.5, { z: ZB + 0.02, colour: WIT, glass: '2b3a40', cols: 3, rows: 2, frame: 0.1, depth: 0.1 });
  k.mat('pleister').block(L, 0, ZB, L + 0.12, 3.5, 0.0, 'ecd0b8'); k.block(R - 0.12, 0, ZB, R, 3.5, 0.0, 'ecd0b8');
  // balkonbak: lichte betonnen bak, achterkant gesloten
  k.mat('pleister').block(L, 3.45, ZB, R, 5.45, WALL + 0.05, 'ecd0b8');
  k.mat('pleister').block(L + 0.05, 5.45, ZB, R - 0.05, 5.5, WALL + 0.0, 'cfc4b5'); // dakrandje van de bak
  cornice(k, L, R, 11.2, WIT, 1.1);
  roofBack(k, L + 0.05, R - 0.05, 11.35, 12.4, 8, '4c4f55', { uit: 0.2 });
}

// ── Visserstraat 62 (BAG 0014100010907028, 4,16 m, BAG h 5,21; gemeentelijk monument, 1679): witgepleisterd huisje met puntgevel (jaartal 1679), zwarte deur met bovenlicht links, twee hoge ramen met zwarte roeden rechts, één raam in de top, zwarte muurankers, groenzwarte plint.
//    Kleur gemeten: Commons 'Visserstraat 62.jpg' (Hardscarf, 2017-03-11, CC BY-SA 4.0, bewolkt), pleister vak 520,930,300,250 --wb 392,1700,28,600 (wit deurkozijn, neutraal: factoren 0,98/1,01/0,97) → #bec8cf (bewolkte foto: geschat, geen fotometrische meting). Maten uit de frontale foto (169 px/m). ──
const g62 = gevel('0014100010907028', [-495.7, 26.8], [-499.4, 28.7]);
{
  const W = g62.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, c = { s, L, R };
  k.node('v62-voor');
  const EAVE = 3.95, TOP = 6.9, MID = s(2.28);
  const holes = [rect(s(0.5), 0, s(1.5), 3.55), rect(s(1.88), 1.08, s(2.72), 3.35), rect(s(3.02), 1.08, s(3.74), 3.35), rect(MID - 0.32, 4.1, MID + 0.32, 5.4)];
  k.mat('pleister').slab([[L, 0], [R, 0], [R, EAVE], [MID, TOP], [L, EAVE]], 0, WALL, 'bec8cf', { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.3, WALL + 0.04, '5b6048');
  k.mat('schrijnwerk').block(s(0.55), 0, WALL - 0.06, s(1.45), 2.55, WALL + 0.03, ZWART);
  k.pane(s(1.0), 2.62, 3.5, 0.9, { z: WALL - 0.06, colour: WIT, glass: '1d2328', frame: 0.06, depth: 0.06 });
  k.mat('schrijnwerk').block(s(1.9) - 0.1, 1.0, 0, s(3.78) + 0.0, 1.08, WALL + 0.06, '6d6c78'); // dorpels (grijs-paars)
  for (const [x, w] of [[2.3, 0.84], [3.38, 0.72]]) k.pane(s(x), 1.08, 3.35, w, { z: WALL - 0.06, colour: ZWART, glass: '2b2f33', cols: 2, rows: 2, frame: 0.07, depth: 0.07 });
  k.pane(MID, 4.1, 5.4, 0.64, { z: WALL - 0.06, colour: ZWART, glass: '2b2f33', cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('natuursteen').block(L - 0.1, EAVE - 0.05, 0, L + 0.25, EAVE + 0.12, WALL + 0.08, 'bec8cf'); k.block(R - 0.25, EAVE - 0.05, 0, R + 0.1, EAVE + 0.12, WALL + 0.08, 'bec8cf');
  k.mat('ijzer'); for (const x of [0.35, 1.7, 2.8, 3.95]) k.block(s(x) - 0.02, 2.9, WALL, s(x) + 0.02, 3.85, WALL + 0.06, ZWART); // muurankers
  // dak: twee vlakken achter de puntgevel
  k.mat('dak').add([[L, EAVE, WALL + 0.1], [MID, TOP, WALL + 0.1], [MID, TOP, -7], [L, EAVE, -7]], [[0, 1, 2, 3]], '4c4f55');
  k.add([[R, EAVE, WALL + 0.1], [R, EAVE, -7], [MID, TOP, -7], [MID, TOP, WALL + 0.1]], [[0, 1, 2, 3]], '4c4f55');
}

// ── Visserstraat 64 (BAG 0014100010907027, 5,28 m, BAG h 6,61; 1915): rode baksteen, twee lagen, links een deur met rond boogvak en kruisraam, rechts een hoog raam met glas-in-lood boven, witte omlijsting en dorpel, boven een rond raampje en een raam, zwarte plint.
//    Kleur gemeten: Commons 'Visserstraat 62.jpg' (buurpand rechts, 2017, bewolkt), baksteen vak 1775,1300,60,600 → #976554 (bewolkt: geschat; Mapillary 965966174200484 gaf met dezelfde methode #91726b, flets door de natte foto).
//    Schuin gezien (965966174200484); verdeling en hoogtes geschat, ronde raam op de bovenverdieping links. ──
const g64 = gevel('0014100010907027', [-499.4, 28.7], [-504.1, 31.1]);
huis(k, {
  knoop: 'v64-voor', W: g64.breedte, mat: 'baksteen', col: '976554', eave: 5.4, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 3.6, cols: [3.9], w: 1.35, arch: 0.55, rows: 5, paneO: { colour: ZWART, arched: 0.55 } },
    { y0: 4.2, y1: 5.0, cols: [3.9], w: 1.1, rows: 2, paneO: { colour: ZWART } },
  ],
  roof: { y0: 5.5, y1: 6.7, diep: 7, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, 0.8, WALL + 0.05, '2c2e30');
    k.mat('pleister').block(c.s(1.15) - 0.62, 0, WALL, c.s(1.15) + 0.62, 2.9, WALL + 0.04, WIT); // witte omlijsting van de deur
    k.block(c.s(1.15) - 0.45, 0, WALL + 0.04, c.s(1.15) + 0.45, 2.45, WALL + 0.08, ZWART);
    k.pane(c.s(1.15), 2.5, 2.8, 0.9, { z: WALL + 0.05, colour: ZWART, glass: '2b2f33', frame: 0.04, depth: 0.04 });
    k.mat('schrijnwerk').block(c.s(1.15) - 0.35, 4.3, WALL, c.s(1.15) + 0.35, 4.9, WALL + 0.05, WIT); // rond raampje (vierkant benaderd)
    k.block(c.s(1.15) - 0.25, 4.4, WALL + 0.05, c.s(1.15) + 0.25, 4.8, WALL + 0.07, '1d2328');
    k.mat('natuursteen').block(c.s(3.9) - 0.82, 0.92, 0, c.s(3.9) + 0.82, 1.0, WALL + 0.1, WIT);
  },
});

// ── Visserstraat 51 (BAG 0014100010916340, 5,55 m, BAG h 7,07; 1915): rode baksteen, twee lagen, begane grond één breed raam met witte kozijnen en lichte lateiband, boven twee dubbele ramen met witte omlijsting.
//    Kleur gemeten: Mapillary 264620515345946 (2020-06-14, zonnige foto, muur in de zon), baksteen vak 595,300,30,100 --zon (geen wb: witte kozijnen overbelicht) → #524040. Frontaal niet gezien; verdeling geschat. ──
const g51 = gevel('0014100010916340', [-496.0, 19.2], [-491.1, 16.6]);
huis(k, {
  knoop: 'v51-voor', W: g51.breedte, mat: 'baksteen', col: '524040', eave: 6.35, winCol: WIT, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 3.0, cols: [2.5], w: 3.9, rows: 3, paneO: { colour: WIT, cols: 4 } },
    { y0: 4.0, y1: 5.7, cols: [1.4, 3.7], w: 1.25, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 6.45, y1: 7.0, diep: 7, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 3.05, 0, c.R + 0.03, 3.55, WALL + 0.1, 'cfc9bd'); // witte lateiband
  },
});

// ── Visserstraat 53 (BAG 0014100010928107, 7,47 m, BAG h 8,71; 1932; winkel): moderne gevel: begane grond en eerste verdieping glazen pui met donkere stalen kozijnen, bovenaan een grijze metalen borstwering met dakterras; klimop aan de oostzijde.
//    Kleur gemeten: Commons niet; Mapillary 965966174200484 (bewolkt, vak 580,150,60,150: grijze metalen band) → #a0a6a9 (geschat); stalen kozijnen donkergrijs #34393d (geschat).
//    Schuin gezien; kozijnverdeling geschat. ──
const g53 = gevel('0014100010928107', [-502.7, 22.7], [-496.1, 19.2]);
{
  const W = g53.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.node('v53-voor');
  k.mat('baksteen').slab(rect(L, 0, R, 0.45), 0, WALL, '5a3f36');
  k.mat('schrijnwerk').block(L, 3.4, 0, R, 3.75, WALL + 0.08, '34393d');
  k.mat('pleister').block(L, 6.9, 0, R, 8.6, WALL + 0.1, 'a0a6a9'); // metalen borstwering
  k.block(L - 0.02, 8.6, 0, R + 0.02, 8.7, WALL + 0.14, '7e8589');
  const n = 5, wcol = (W - 0.3) / n;
  for (const [y0, y1] of [[0.45, 3.4], [3.75, 6.9]]) {
    k.pane((L + R) / 2, y0, y1, W - 0.3, { z: 0.02, colour: '34393d', glass: '26343d', cols: n, rows: 2, frame: 0.09, depth: 0.1 });
  }
  void wcol;
  roofBack(k, L + 0.05, R - 0.05, 8.7, 8.75, 6, '4c4f55', { uit: 0.1 });
}

// ── Visserstraat 55/57 (BAG 0014100010935108, 8,86 m, BAG h 6,28; rijksmonument 18729 'wellicht nog uit de 16e eeuw'): laag pand: begane grond crème gestuct met gebosseerde hoeken, links een raam met bovenlicht, midden een raam, rechts zwarte deur (nr. 55) met bovenlicht; erboven rauwe oude baksteen met natuurstenen lateien en een raam; puntgevel met vlechtingen.
//    Kleur gemeten: Mapillary 965966174200484 (2020-06-08, bewolkt en onderbelicht): stuc vak 80,540,40,180 → #b4ae9a; baksteen vak 330,170,100,110 → #4a4242 en vak 15,170,80,100 → #4f443d (donker door de natte foto: bewust het schonere tweede vak #4f443d gebruikt; geschat).
//    Schuin gezien (±55°); asverdeling geschat, de westelijke helft (57) niet gezien. ──
const g55 = gevel('0014100010935108', [-510.7, 26.5], [-502.7, 22.7]);
{
  const W = g55.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, c = { s, L, R };
  k.node('v55-voor');
  const EAVE = 4.4;
  const holes = [rect(s(0.7), 0.95, s(1.9), 3.0), rect(s(3.2), 0.95, s(4.4), 3.0), rect(s(5.2), 0, s(6.2), 2.55), rect(s(6.3), 2.6, s(7.5), 3.3), rect(s(1.0), 4.4, s(2.0), 5.6)];
  k.mat('pleister').slab(rect(L, 0, R, 3.35), 0, WALL, 'b4ae9a', { holes: holes.slice(0, 4) });
  k.mat('baksteen').slab([[L, 3.35], [R, 3.35], [R, EAVE], [R - 1.2, 5.1], [R - 2.4, 5.5], [R - 3.6, 5.9], [R - 4.8, 6.3], [L + 3.6, 6.3], [L + 2.4, 5.9], [L + 1.2, 5.5], [L, 5.1]], 0, WALL, '4f443d');
  void holes;
  k.mat('schrijnwerk').block(s(5.2), 0, WALL - 0.06, s(6.2), 2.55, WALL + 0.03, ZWART);
  k.pane(s(5.7), 2.6, 3.3, 0.95, { z: WALL - 0.06, colour: RAAM, glass: '1d2328', frame: 0.05, depth: 0.05 });
  for (const x of [1.3, 3.8]) k.pane(s(x), 0.95, 3.0, 1.15, { z: WALL - 0.06, colour: RAAM, glass: '1d2328', cols: 2, rows: 3, frame: 0.06, depth: 0.06 });
  k.pane(s(1.5), 4.1, 5.2, 1.0, { z: WALL + 0.0, colour: WIT, glass: '1d2328', cols: 2, rows: 3, frame: 0.07, depth: 0.07 });
  k.mat('natuursteen').block(s(0.5), 3.35, 0, s(2.1), 3.55, WALL + 0.06, 'a8a089'); k.block(s(3.0), 3.35, 0, s(4.6), 3.55, WALL + 0.06, 'a8a089'); // lateien
  k.mat('natuursteen').block(L - 0.03, 0, 0, L + 0.2, 3.4, WALL + 0.06, 'b4ae9a'); k.block(R - 0.2, 0, 0, R + 0.03, 3.4, WALL + 0.06, 'b4ae9a'); // hoekbossen
  roofBack(k, L + 0.05, R - 0.05, 4.5, 6.3, 7, '4c4f55', { uit: 0.1 });
  void c;
}

const delen = [
  { knoop: 'v58a-voor', bag: '0014100010921016', gevel: g58a },
  { knoop: 'v58-voor', bag: '0014100010928108', gevel: g58 },
  { knoop: 'v62-voor', bag: '0014100010907028', gevel: g62 },
  { knoop: 'v64-voor', bag: '0014100010907027', gevel: g64 },
  { knoop: 'v51-voor', bag: '0014100010916340', gevel: g51 },
  { knoop: 'v53-voor', bag: '0014100010928107', gevel: g53 },
  { knoop: 'v55-voor', bag: '0014100010935108', gevel: g55 },
];
save('visserstraat-4', k, delen, { bron: 'docs/panden/visserstraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
