// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoogkerk, hoek Kerkstraat × Hoendiep (plak 1): Makelaardij John Schokker (voorheen Café Reijer, Hoendiep 211/212, hoekhuis met
// westgevel aan de Kerkstraat), het winkelstrookje ernaast, het voormalige gemeentehuis (Hoendiep 210, gemeentelijk monument)
// met het Jugendstil-aanbouwtje, en Café Welgelegen (hoek Kerkstraat/Hoendiep, nu Hairstudio Marion).
// Bakken: node scripts/bake/hk-kerk-1.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/hk-kerk-1.md.
// Assen per knoop: x rechts gezien vanaf de straat/het water (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save, bagPand } from './pandData.mjs';
import { zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

/** Raam: kozijn + ruit (k.pane) met een lichte omlijsting en dorpel. m = midden vanaf de linkerhoek. */
function raam(L, m, y0, y1, w, o = {}) {
  const x = L + m, { omlijst = 'c4af7f', kozijn = '27342f', glass = '1d2a2c', cols = 2, rows = Math.max(2, Math.round((y1 - y0) / 0.55)), sill = true } = o;
  k.pane(x, y0, y1, w, { z: WALL - 0.06, frame: 0.06, depth: 0.07, colour: kozijn, glass, cols, rows });
  const b = 0.1, e = 0.01; // omlijsting, e = 1 cm van de gatrand af (geen coplanair vlak met de gatwand)
  k.mat('natuursteen');
  k.block(x - w / 2 - b - e, y0 - 0.03, WALL - 0.02, x - w / 2 - e, y1 + b + e, WALL + 0.045, omlijst); k.block(x + w / 2 + e, y0 - 0.03, WALL - 0.02, x + w / 2 + b + e, y1 + b + e, WALL + 0.045, omlijst);
  k.block(x - w / 2 - e, y1 + e, WALL - 0.02, x + w / 2 + e, y1 + b + e, WALL + 0.045, omlijst);
  if (sill) k.block(x - w / 2 - b - 0.03, y0 - 0.1, WALL - 0.02, x + w / 2 + b + 0.03, y0 - 0.01, WALL + 0.09, o.dorpel ?? '777a7a');
}
/** Muurplaat in twee kleuren: onder (y0..yb, gepleisterd) en boven (yb..eave, baksteen), elk met gaten. */
function plaat(L, R, yb, eave, colLo, colUp, lo, up, { matLo = 'pleister' } = {}) {
  const holes = (hs) => hs.map(([m, y0, y1, w, arch]) => (arch ? [[L + m - w / 2, y0], [L + m + w / 2, y0], ...k.roundTop(L + m, y1 - arch, w, { rise: arch, n: 6 }).reverse()] : rect(L + m - w / 2, y0, L + m + w / 2, y1)));
  k.mat('baksteen').slab(rect(L, yb, R, eave), 0, WALL, colUp, { holes: holes(up) });
  k.mat(matLo).slab(rect(L, 0, R, yb), 0, WALL, colLo, { holes: holes(lo) });
}
const band = (L, R, y0, y1, col, uit = 0.07, mat = 'natuursteen') => k.mat(mat).block(L - 0.02, y0, 0.03, R + 0.02, y1, WALL + uit, col);
const dak = (L, R, y0, y1, diep, col, uit = 0.4) => roofBack(k, L - 0.12, R + 0.12, y0, y1, diep, col, { uit });
const schoorsteen = (x, y0, y1, z, col, kop = '2c2f33') => {
  k.mat('baksteen').block(x - 0.45, y0, z - 0.45, x + 0.45, y1, z + 0.45, col);
  k.mat('dak').block(x - 0.62, y1, z - 0.62, x + 0.62, y1 + 0.1, z + 0.62, kop);
};

/** Eén doorlopend schilddak over de hele BAG-footprint (in het assenstelsel van knoop `g`: x langs de gevel, z naar buiten): rand 0,35 m uitgebouwd, nok op halve diepte, elke dakrand loopt naar het dichtstbijzijnde nokeinde. Geen overlappende wiggen per gevel. */
function schilddak(g, bag, volgorde, y0, y1, col, uit = 0.35) {
  const fp = bag ? bagPand(bag).footprint : null;
  const loc = (p) => [(p[0] - g.anker[0]) * g.rechts[0] + (p[1] - g.anker[1]) * g.rechts[1], (p[0] - g.anker[0]) * g.normaal[0] + (p[1] - g.anker[1]) * g.normaal[1]];
  const P = volgorde.map((i) => loc(fp ? fp[i] : i)), n = P.length; // volgorde = indices in de footprint, of (bag = null) wereldpunten
  const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
  const E = P.map((p, i) => { const n1 = nrm(P[(i + n - 1) % n], p), n2 = nrm(p, P[(i + 1) % n]), f = uit / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * f, p[1] + (n1[1] + n2[1]) * f]; });
  const xs = E.map((e) => e[0]), zs = E.map((e) => e[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), zc = (Math.min(...zs) + Math.max(...zs)) / 2, D = Math.max(...zs) - Math.min(...zs);
  const xm = (x0 + x1) / 2, h = Math.max(0, (x1 - x0 - D) / 2);
  const pts = [...E.map((e) => [e[0], y0, e[1]]), [xm - h, y1, zc], [xm + h, y1, zc]], R1 = n, R2 = n + 1;
  const faces = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ra = E[i][0] < xm ? R1 : R2, rb = E[j][0] < xm ? R1 : R2;
    if (ra === rb) faces.push([ra, j, i]); else faces.push([rb, j, i], [ra, rb, i]);
  }
  k.mat('dak').add(pts, faces, col);
}

// ── Hoendiep 211/212 'Makelaardij John Schokker' (voorheen Café Reijer; BAG 0014100010917409; gevel zuid 12,91 m): rode baksteen, crème gebosseerd pleisterwerk beneden,
//    twee deuren in een blauwgrijs portaal, crème fries met opschrift, schilddak met twee schoorstenen. Frontaal gezien: Commons 2013 (straatzicht).
//    Kleur gemeten (straatzicht, --zon, geen wit/neutraal vak in dezelfde zon): baksteen vak 428,500,32,85 → #897467; crème fries vak 82,456,75,15 → #c4af7f; crème beneden vak 80,628,50,10 → #b6a591;
//    portaal blauwgrijs vak 354,630,14,90 → #5e605d; dak vak 130,360,200,50 → #34373c (schaduw/leien; als zon-hex).
const SK_BR = '897467', SK_CR = 'b6a591', SK_FR = 'c4af7f', SK_PO = '5e605d', SLEI = '34373c';
const gSk = gevel('0014100010917409', [-4385, 363.9], [-4372.3, 361.6]);
{
  const W = gSk.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('sk-voor');
  const up = [1.6, 3.82, 6.25, 8.23, 9.99, 11.70].map((m) => [m, 3.75, 5.72, 1.0]);
  const lo = [[1.7, 0.63, 2.54, 1.0], [3.84, 0.63, 2.54, 1.0], [10.0, 0.63, 2.54, 1.0], [11.7, 0.63, 2.54, 1.0], [6.27, 0, 2.6, 1.03], [8.2, 0, 2.6, 1.03]];
  plaat(L, R, 3.17, 6.15, SK_CR, SK_BR, lo, up);
  for (const [m, y0, y1, w] of up) raam(L, m, y0, y1, w, { omlijst: SK_FR, cols: 2, rows: 3 });
  for (const [m, y0, y1, w] of lo.slice(0, 4)) raam(L, m, y0, y1, w, { omlijst: SK_FR, cols: 2, rows: 3, dorpel: '6e7378' });
  k.mat('pleister').block(L - 0.02, 0, 0, R + 0.02, 0.45, WALL + 0.06, '6e7378'); // plint
  band(L, R, 3.17, 3.36, SK_CR, 0.14, 'pleister'); // lijst boven de beganegrond
  k.mat('pleister').block(s(5.35), 0.0, WALL, s(9.15), 3.17, WALL + 0.05, SK_PO); // blauwgrijs portaal om de twee deuren
  for (const m of [6.27, 8.2]) {
    k.mat('schrijnwerk').block(s(m) - 0.62, 0, WALL + 0.05, s(m) + 0.62, 2.72, WALL + 0.09, 'c4af7f'); // omlijsting
    k.block(s(m) - 0.48, 0, WALL + 0.09, s(m) + 0.48, 2.55, WALL + 0.13, '1f2b27'); // deur
    k.pane(s(m), 2.6, 3.05, 0.95, { z: WALL + 0.05, frame: 0.05, depth: 0.05, colour: '27342f', glass: '151c1d', cols: 2, rows: 1 }); // bovenlicht
  }
  k.mat('pleister'); // fries met omlijsting
  k.block(L - 0.06, 6.15, 0, R + 0.06, 6.62, WALL + 0.1, SK_FR);
  k.block(L - 0.18, 6.62, 0, R + 0.18, 6.92, WALL + 0.34, SK_FR);
  merkBord(k, 'MAKELAARDIJ JOHN SCHOKKER', { x: 0.2, y: 6.26, z: WALL + 0.1, w: W * 0.88, h: 0.3, tekst: 'MAKELAARDIJ JOHN SCHOKKER', bord: false, fg: '2c2a26', font: 'playfair', frac: 0.9, depth: 0.02 });
  schilddak(gSk, null, [[-4385, 363.9], [-4372.3, 361.6], [-4373.8, 353.2], [-4386.5, 355.5]], 6.92, 9.9, SLEI, 0.45); // één schilddak over voor- en westgevel
  schoorsteen(s(3.4), 8.7, 11.0, -3.6, SK_BR); schoorsteen(s(10.8), 8.7, 11.0, -3.6, SK_BR);
}
// westgevel (Kerkstraatzijde, 7,30 m; links = noord): twee assen, geschat uit Commons 2014 (Café Reijer (left)), schuin gezien
const gSkW = gevel('0014100010917409', [-4386.2, 356.7], [-4385, 363.9]);
{
  const W = gSkW.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('sk-west');
  const up = [2.4, 5.4].map((m) => [m, 3.75, 5.72, 1.0]);
  const lo = [[2.3, 0.63, 2.54, 0.95], [5.2, 0.63, 2.54, 1.0]];
  plaat(L, R, 3.17, 6.15, SK_CR, SK_BR, lo, up);
  for (const [m, y0, y1, w] of up) raam(L, m, y0, y1, w, { omlijst: SK_FR, cols: 2, rows: 3 });
  for (const [m, y0, y1, w] of lo) raam(L, m, y0, y1, w, { omlijst: SK_FR, cols: 2, rows: 3, dorpel: '6e7378' });
  k.mat('pleister').block(L - 0.02, 0, 0, R + 0.02, 0.45, WALL + 0.06, '6e7378');
  band(L, R, 3.17, 3.36, SK_CR, 0.14, 'pleister');
  k.mat('pleister').block(L - 0.06, 6.15, 0, R + 0.06, 6.62, WALL + 0.1, SK_FR);
  k.block(L - 0.18, 6.62, 0, R + 0.18, 6.92, WALL + 0.34, SK_FR);
}

// ── winkelstrookje naast Hoendiep 211 (zelfde BAG 0014100010917409; 6,39 m): donkerder bruine baksteen, winkelpui met luifel, twee bovenramen, zwart bord JOHN SCHOKKER op de gevel.
//    Kleur gemeten (straatzicht, --zon): baksteen vak 840,545,60,40 → #86756d. Pui, luifel, bord geschat uit dezelfde foto.
const gWi = gevel('0014100010917409', [-4371.3, 360.1], [-4365, 359]);
{
  const W = gWi.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('sk-winkel');
  const up = [[1.22, 4.2, 5.75, 1.2], [4.7, 4.2, 5.75, 2.2]];
  const lo = [[2.55, 0.5, 2.9, 3.9]];
  k.mat('baksteen').slab(rect(L, 0, R, 6.93), 0, WALL, '86756d', { holes: [...up, ...lo].map(([m, y0, y1, w]) => rect(s(m) - w / 2, y0, s(m) + w / 2, y1)) });
  raam(L, 1.22, 4.2, 5.75, 1.2, { omlijst: 'a39a8c', cols: 2, rows: 3 }); raam(L, 4.7, 4.2, 5.75, 2.2, { omlijst: 'a39a8c', cols: 4, rows: 3 });
  k.pane(s(2.55), 0.5, 2.9, 3.9, { z: WALL - 0.06, frame: 0.08, depth: 0.08, colour: '27342f', glass: '1d2a2c', cols: 4, rows: 2 });
  k.mat('schrijnwerk').block(s(0.5), 2.95, WALL - 0.02, s(4.6), 3.45, WALL + 0.6, '2d3b33'); // luifel
  k.mat('schrijnwerk').block(s(5.35), 0, WALL, s(5.95), 2.5, WALL + 0.06, '1f2b27'); // zijdeur
  k.mat('pleister').block(L - 0.02, 6.93, WALL - 0.02, R + 0.02, 7.15, WALL + 0.12, '9a8f80'); // deklijst
  merkBord(k, 'JOHN SCHOKKER', { x: s(5.05), y: 5.6, z: WALL + 0.02, w: 2.5, h: 2.1, tekst: 'JOHN SCHOKKER', bord: true, bg: '1e1d1c', fg: 'efece4', font: 'playfair', frac: 0.18, bordDiepte: 0.1 });
}

// ── Hoendiep 210 voormalig gemeentehuis (BAG 0014100010910111; gemeentelijk monument; 17,91 m): links het gemeentehuis (1898?, 5 assen, rode baksteen met witte banden, sierfries onder de dakrand, portaal met GEMEENTEHUIS),
//    rechts het smalle Jugendstil-aanbouwtje (oranje pijlers, getrapte topgevel, balustrade). Gemeentehuis frontaal-schuin uit Commons 2013 (straatzicht) en 2014 (links/rechts); aanbouw alleen schuin (2014) en geschat.
//    Kleur gemeten (straatzicht, --zon): baksteen vak 1156,610,28,100 → #856f63; (Commons 2014 rechts, bewolkt: #a98878, geschat); oranje pijler vak 898,430,20,400 (rechts, bewolkt) → #cf8f68 (geschat).
const GH_BR = '856f63', GH_WIT = 'd6d0c8', GH_OR = 'c98a62', GH_FR = 'a5623f';
const gGh = gevel('0014100010910111', [-4361.8, 358.3], [-4344.3, 354.5]);
{
  const W = gGh.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('gh-voor');
  const upG = [1.64, 3.8, 6.12, 8.31, 10.69].map((m) => [m, 4.3, 6.6, 1.1]);
  const loG = [1.64, 3.8, 8.31, 10.69].map((m) => [m, 0.65, 3.2, 1.1]);
  const upJ = [[13.35, 4.3, 6.6, 0.6], [14.9, 4.3, 6.6, 1.15], [16.2, 4.3, 6.6, 0.6]], loJ = [[13.35, 0.65, 3.2, 0.6], [14.9, 0.65, 3.2, 1.15], [16.2, 0.65, 3.2, 0.6]];
  const portaal = [6.12, 0, 3.05, 1.3, 0.5];
  k.mat('baksteen').slab(rect(L, 0, R, 7.22), 0, WALL, GH_BR, { holes: [...upG, ...loG, ...upJ, ...loJ, portaal].map(([m, y0, y1, w, arch]) => (arch ? [[s(m) - w / 2, y0], [s(m) + w / 2, y0], ...k.roundTop(s(m), y1 - arch, w, { rise: arch, n: 6 }).reverse()] : rect(s(m) - w / 2, y0, s(m) + w / 2, y1))) });
  for (const [m, y0, y1, w] of [...upG, ...loG]) raam(L, m, y0, y1, w, { omlijst: GH_WIT, kozijn: '2c3436', cols: 2, rows: 3, dorpel: 'a39e94' });
  for (const [m, y0, y1, w] of [...upJ, ...loJ]) raam(L, m, y0, y1, w, { omlijst: 'a39e94', kozijn: '2c3436', cols: 1, rows: 3, dorpel: 'a39e94' });
  // portaal: donkere deur in boog, cartouche met GEMEENTEHUIS
  k.mat('schrijnwerk').block(s(6.12) - 0.55, 0, WALL - 0.3, s(6.12) + 0.55, 2.55, WALL - 0.2, '1b2422');
  k.mat('natuursteen').block(s(6.12) - 0.95, 3.3, 0, s(6.12) + 0.95, 3.75, WALL + 0.07, 'cfc6b0');
  merkBord(k, 'GEMEENTEHUIS', { x: s(6.12), y: 3.34, z: WALL + 0.07, w: 1.7, h: 0.36, tekst: 'GEMEENTEHUIS', bord: false, fg: '8a7a52', font: 'alfaslab', frac: 0.9, depth: 0.02 });
  // witte banden (sponning/lateien) en sierfries
  for (const [y0, y1] of [[3.2, 3.32], [4.2, 4.3], [6.6, 6.72], [0.56, 0.65]]) band(L, s(12.4), y0, y1, GH_WIT, 0.05);
  k.mat('baksteen').block(L, 6.8, 0.03, s(12.4), 7.15, WALL + 0.03, GH_FR); // sierfries
  k.mat('pleister').block(L - 0.1, 7.2, 0.03, s(12.4) + 0.1, 7.45, WALL + 0.14, GH_WIT);
  k.block(L - 0.25, 7.45, 0.03, s(12.4) + 0.25, 7.95, WALL + 0.36, GH_WIT);
  dak(L, s(12.4), 7.95, 9.3, 5.0, SLEI, 0.4);
  schoorsteen(s(2.5), 8.4, 10.4, -2.6, GH_BR, '2c2f33'); schoorsteen(s(10.2), 8.4, 10.4, -2.6, GH_BR, '2c2f33');
  // Jugendstil-aanbouw: oranje pijlers, getrapte topgevel, balustrade
  k.mat('baksteen').block(s(12.45), 0, 0.03, s(12.95), 8.6, WALL + 0.05, GH_OR); k.block(s(16.45), 0, 0.03, s(16.95), 8.9, WALL + 0.05, GH_OR);
  k.mat('baksteen').slab([[s(12.95), 7.25], [s(16.45), 7.25], [s(16.45), 8.1], [s(15.9), 8.1], [s(15.9), 9.3], [s(14.5), 9.9], [s(13.8), 9.3], [s(13.8), 8.1], [s(12.95), 8.1]], 0, WALL, 'b87a58'); // getrapte topgevel
  k.mat('natuursteen').block(s(12.45), 7.15, 0, s(16.95), 7.3, WALL + 0.12, 'a39e94'); // band onder de balustrade
  k.mat('natuursteen').block(s(12.4), 8.55, 0, s(12.98), 8.75, WALL + 0.1, 'cfc6b0'); k.block(s(16.42), 8.85, 0, s(17.0), 9.05, WALL + 0.1, 'cfc6b0'); // pijlerkoppen
  k.mat('baksteen').block(s(12.95), 8.0, 0, s(13.8), 8.3, WALL + 0.05, 'd3bd8d'); k.block(s(15.9), 8.0, 0, s(16.45), 8.3, WALL + 0.05, 'd3bd8d'); // balustraderesten
}

// ── Café Welgelegen (BAG 0014100010929233; hoek Kerkstraat × Hoendiep, hoek afgeschuind; nu Hairstudio Marion): oranjerode baksteen met crème banden en tandlijsten, crème kozijnen, balkon op de hoek, mansardedak.
//    Kleur (Commons 2014 'café Welgelegen', bewolkt dus geschat): baksteen zuidwand vak 280,470,80,100 → #b9856e, oostwand vak 1220,470,100,120 → #9e6c58; gebruikt het gemiddelde #ab7863. Crème en dak geschat.
const WG_BR = 'ab7863', WG_CR = 'dccb9e', WG_DK = '3b3f45';
const gWz = gevel('0014100010929233', [-4410.1, 371.6], [-4399.7, 367.8]);
{
  const W = gWz.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('wg-zuid');
  const up = [[2.5, 4.15, 6.0, 1.7], [5.6, 4.0, 6.35, 0.95], [8.9, 4.15, 6.0, 1.9]];
  const lo = [[2.25, 0.85, 2.95, 3.0], [5.4, 0, 2.75, 0.9], [8.8, 0.85, 2.95, 3.1]];
  k.mat('baksteen').slab(rect(L, 0, R, 6.6), 0, WALL, WG_BR, { holes: [...up, ...lo].map(([m, y0, y1, w]) => rect(s(m) - w / 2, y0, s(m) + w / 2, y1)) });
  for (const [m, y0, y1, w] of up) raam(L, m, y0, y1, w, { omlijst: WG_CR, cols: w > 1.3 ? 2 : 1, rows: 3 });
  for (const [m, y0, y1, w] of lo.filter((q) => q[2] > 2.8 && q[3] > 1)) k.pane(s(m), y0, y1, w, { z: WALL - 0.06, frame: 0.07, depth: 0.07, colour: WG_CR, glass: '23282b', cols: 3, rows: 2 });
  k.pane(s(5.4), 0, 2.75, 0.9, { z: WALL - 0.06, frame: 0.07, depth: 0.07, colour: '27342f', glass: '27342f', cols: 1, rows: 2 }); // deur
  for (const y of [3.85, 4.1]) band(L, R, y, y + 0.1, WG_CR, 0.05); band(L, R, 6.15, 6.25, WG_CR, 0.05);
  k.mat('baksteen').block(L, 6.3, 0, R, 6.62, WALL + 0.04, 'c9b48a'); // tandlijst (crème, geschat)
  k.mat('natuursteen').block(L - 0.12, 6.62, 0, R + 0.12, 6.9, WALL + 0.3, WG_CR);
  for (const m of [2.25, 8.8]) { k.mat('schrijnwerk').block(s(m) - 1.6, 2.95, WALL, s(m) + 1.6, 3.2, WALL + 0.35, '2d3b33'); } // luifels
  // balkon bij de deur/balkondeur
  k.mat('natuursteen').block(s(5.6) - 0.85, 3.85, WALL, s(5.6) + 0.85, 3.97, WALL + 0.62, WG_CR);
  k.block(s(5.6) - 0.85, 3.97, WALL + 0.58, s(5.6) + 0.85, 4.85, WALL + 0.62, WG_CR);
  schilddak(gWz, '0014100010929233', [0, 5, 4, 3, 2, 1], 6.9, 8.8, WG_DK); // één dak over zuid-, schuine en oostgevel (geen wiggen per gevel)
}
const gWs = gevel('0014100010929233', [-4399.7, 367.8], [-4398.6, 366.3]);
{
  const W = gWs.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('wg-schuin');
  const up = [[0.9, 3.9, 6.4, 1.0]], lo = [[0.9, 0.85, 2.95, 1.0]];
  k.mat('baksteen').slab(rect(L, 0, R, 6.6), 0, WALL, WG_BR, { holes: [...up, ...lo].map(([m, y0, y1, w]) => rect(s(m) - w / 2, y0, s(m) + w / 2, y1)) });
  raam(L, 0.9, 3.9, 6.4, 1.0, { omlijst: WG_CR, cols: 2, rows: 4 });
  k.pane(s(0.9), 0.85, 2.95, 1.0, { z: WALL - 0.06, frame: 0.07, depth: 0.07, colour: WG_CR, glass: '23282b', cols: 1, rows: 2 });
  for (const y of [3.85, 4.1]) band(L, R, y, y + 0.1, WG_CR, 0.05); band(L, R, 6.15, 6.25, WG_CR, 0.05);
  k.mat('natuursteen').block(L - 0.1, 6.62, 0, R + 0.1, 6.9, WALL + 0.3, WG_CR);
  k.block(s(0.9) - 0.9, 3.85, WALL, s(0.9) + 0.9, 3.97, WALL + 0.62, WG_CR); k.block(s(0.9) - 0.9, 3.97, WALL + 0.58, s(0.9) + 0.9, 4.85, WALL + 0.62, WG_CR);
}
const gWo = gevel('0014100010929233', [-4398.6, 366.3], [-4398.6, 361.3]);
{
  const W = gWo.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('wg-oost');
  const up = [[1.1, 4.15, 6.0, 1.05], [3.8, 4.15, 6.0, 1.05]], lo = [[1.15, 0.85, 2.95, 1.1], [3.9, 0.85, 2.95, 1.1]];
  k.mat('baksteen').slab(rect(L, 0, R, 6.6), 0, WALL, WG_BR, { holes: [...up, ...lo].map(([m, y0, y1, w]) => rect(s(m) - w / 2, y0, s(m) + w / 2, y1)) });
  for (const [m, y0, y1, w] of up) raam(L, m, y0, y1, w, { omlijst: WG_CR, cols: 2, rows: 3 });
  for (const [m, y0, y1, w] of lo) k.pane(s(m), y0, y1, w, { z: WALL - 0.06, frame: 0.07, depth: 0.07, colour: WG_CR, glass: '23282b', cols: 2, rows: 2 });
  for (const y of [3.85, 4.1]) band(L, R, y, y + 0.1, WG_CR, 0.05); band(L, R, 6.15, 6.25, WG_CR, 0.05);
  k.mat('natuursteen').block(L - 0.1, 6.62, 0, R + 0.1, 6.9, WALL + 0.3, WG_CR);
  for (const m of [1.15, 3.9]) k.mat('schrijnwerk').block(s(m) - 0.8, 2.95, WALL, s(m) + 0.8, 3.2, WALL + 0.3, '2d3b33');
}

const delen = [
  { knoop: 'sk-voor', bag: '0014100010917409', gevel: gSk },
  { knoop: 'sk-west', bag: '0014100010917409', gevel: gSkW },
  { knoop: 'sk-winkel', bag: '0014100010917409', gevel: gWi },
  { knoop: 'gh-voor', bag: '0014100010910111', gevel: gGh },
  { knoop: 'wg-zuid', bag: '0014100010929233', gevel: gWz },
  { knoop: 'wg-schuin', bag: '0014100010929233', gevel: gWs },
  { knoop: 'wg-oost', bag: '0014100010929233', gevel: gWo },
];
save('hk-kerk-1', k, delen, { bron: 'docs/panden/hk-kerk-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
