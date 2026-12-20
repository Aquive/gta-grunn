// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Museumstraat, plak 1 (docs/panden/museumstraat-1.md):
//  · Museumstraat 2/2a (BAG 0014100010937450): gemeentelijk monument 1902, trapgevel met erker (Commons 2010-04-15, Wutsje);
//  · Museumstraat 3/3a (BAG 0014100010951711): hoog herenhuis, lichte baksteen met rode banden (zelfde foto, uitsnede);
//  · Museumstraat 1/1a (BAG 0014100010951710): rode baksteen, gele erker en gele boogkap (Commons 2010 + Mapillary 2020-06-09);
//  · Museumstraat 4 e.o. (BAG 0014100010937451): bruin hoekhuis met dakkapel en het noordelijke stuk (geschat);
//  · Praediniussingel 59 (BAG 0014100010919599): het Oude Natuurmuseum/Groninger Museum, oostgevel aan de Museumstraat
//    (gevelvleugel met topgevel, ingangspartij en vier traveeën met luiken).
// Bakken: node scripts/bake/museumstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, gableOutline, steppedProfile, polygonNormal } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
// zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar; bogen met weinig segmenten
{ const b0 = k.block, a0 = k.arch;
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o });
  k.arch = (x, y, span, rise, band, z0, z1, c, o = {}) => a0(x, y, span, rise, band, z0, z1, c, { n: 6, ...o }); }
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);


/** Gesloten lichaam: vlakken zo draaien dat de normaal van het zwaartepunt af wijst (dakprisma's, luifels). */
function solid(P, faces, col) {
  const c = [0, 1, 2].map((a) => P.reduce((s, p) => s + p[a], 0) / P.length);
  const fx = faces.map((f) => {
    const pts = f.map((i) => P[i]), n = polygonNormal(pts), m = [0, 1, 2].map((a) => pts.reduce((s, p) => s + p[a], 0) / pts.length);
    return n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) + n[2] * (m[2] - c[2]) < 0 ? [...f].reverse() : f;
  });
  k.add(P, fx, col);
}

/** Dubbel licht (twee smalle ruiten naast elkaar): voorkomt de etalage-shader op grote ruiten. */
function twin(x, y0, y1, w, o) {
  const h = w / 2;
  const { transom, top, ...r } = o; // één raster per licht: weinig driehoeken
  for (const dx of [-h / 2, h / 2]) k.pane(x + dx, y0, y1, h, { ...r, cols: 1, rows: 2, bar: 0.04, arched: o.arched ? o.arched * 0.7 : 0 });
}

/** Gat met boogtop: onderkant y0, aanzet y1, breedte w, pijl rise (segment- of rondboog). */
function gatBoog(xc, y0, y1, w, rise, n = 10) {
  const arc = k.roundTop(xc, y1, w, { n, rise });
  return [[xc - w / 2, y0], [xc + w / 2, y0], ...[...arc].reverse()];
}

/** Dakprisma met twee vlakken (nokrichting x): voorvlak vanaf y0 op de gevel naar de nok op diepte d; kopse kanten dicht. */
function dak(L, R, y0, ridge, col, { d = 3.5, uit = 0.3, back = d } = {}) {
  const f = WALL + uit;
  const P = [[L, y0, f], [R, y0, f], [R, ridge, -d], [L, ridge, -d], [L, y0, -d - back], [R, y0, -d - back]];
  k.mat('dak'); solid(P, [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2], [0, 4, 5, 1]], col);
}

/** Steil schilddak (voor/achter + zijkanten) boven een gevelstuk: dikke prisma, nok in het midden (diepte d). */
function tent(L, R, y0, ridge, col, { d = 2.6, uit = 0.25 } = {}) {
  const f = WALL + uit, xm = (L + R) / 2;
  const P = [[L, y0, f], [R, y0, f], [R, y0, -d * 2], [L, y0, -d * 2], [xm - 0.1, ridge, -d], [xm + 0.1, ridge, -d]];
  k.mat('dak'); solid(P, [[0, 1, 5, 4], [1, 2, 5], [2, 3, 4, 5], [3, 0, 4], [3, 2, 1, 0]], col);
}

/** Zadeldak met topgevel naar de straat: driehoekige kop op de gevel (x0..x1, aanzet y0, top yt), diepte d. */
function zadel(x0, x1, y0, yt, col, { d = 6, z = 0.0 } = {}) {
  const xm = (x0 + x1) / 2;
  const P = [[x0, y0, z], [x1, y0, z], [xm, yt, z], [x0, y0, -d], [x1, y0, -d], [xm, yt, -d]];
  k.mat('dak'); solid(P, [[0, 2, 5, 3], [1, 4, 5, 2], [3, 5, 4], [0, 3, 4, 1], [0, 1, 2]], col);
}

/** Horizontale band (blok) van L tot R op hoogte y..y+h, met onderbrekingen waar vensters (`gaten` = [x0,x1,y0,y1]) overlappen. */
function band(L, R, y, h, z0, z1, col, gaten = []) {
  let segs = [[L, R]];
  for (const [a, b, c, d] of gaten) {
    if (y + h <= c || y >= d) continue;
    segs = segs.flatMap(([s, t]) => (b <= s || a >= t ? [[s, t]] : [[s, Math.min(a, t)], [Math.max(b, s), t]].filter(([p, q]) => q - p > 0.05)));
  }
  for (const [s, t] of segs) k.block(s, y, z0, t, y + h, z1, col, { skip: ['back', 'bottom'] });
}

/** Raam met kozijn, omlijsting (dorpel, stijlen) en strek (boog/latei). */
function raam(xc, y0, y1, w, o) {
  const { C, kop = 'boog', cols = 1, rows = 2, transom = null, trim = 0.1, kozijn = C.wit, arched = 0, bar = 0.03, frame = 0.065, topRows = 1, omlijst = C.crem, boogRise = 0.2, boogBand = 0.14, dorpel = true } = o;
  k.pane(xc, y0, y1, w, { z: WALL - 0.1, colour: kozijn, glass: C.glas, cols, rows, transom: transom ?? undefined, top: transom ? { cols, rows: topRows } : undefined, frame, bar, arched });
  k.mat('pleister');
  if (dorpel) k.block(xc - w / 2 - 0.08, y0 - 0.12, WALL - 0.01, xc + w / 2 + 0.08, y0, WALL + 0.09, omlijst);
  const top = arched ? y1 - 0.0 : y1;
  k.block(xc - w / 2 - trim, y0, WALL - 0.01, xc - w / 2, top, WALL + 0.045, omlijst);
  k.block(xc + w / 2, y0, WALL - 0.01, xc + w / 2 + trim, top, WALL + 0.045, omlijst);
  if (kop === 'boog') k.arch(xc, top + (arched ? arched : 0), w + 2 * trim, boogRise, boogBand, WALL - 0.01, WALL + 0.09, omlijst);
  else if (kop === 'latei') k.block(xc - w / 2 - trim - 0.03, top, WALL - 0.01, xc + w / 2 + trim + 0.03, top + 0.18, WALL + 0.1, omlijst);
}

// ═══════════════ Museumstraat 2 (BAG 0014100010937450): trapgevel 1902 ═══════════════
// Commons 20100415 Ganzevoortsingel 59 (Wutsje, CC BY-SA 3.0): frontaal, 132,5 px/m op de BAG-breedte 5,9 m. Donkerrode baksteen met
// crème banden, groen-zwart schrijnwerk, erker met zinken luifel, trapgevel met smalle spleet en schoorsteenblok.
const g2 = gevel('0014100010937450', [-427, 476.9], [-427, 482.8]);
{
  k.node('m2-voor');
  const W = g2.breedte, L = -W / 2, R = W / 2, s = (u) => L + u;
  const C = { brick: '532620', brickD: '2b2a33', crem: 'c8ba8c', wit: 'd8d2b8', groen: '183228', glas: '27313a', zink: '5b6268' };
  const GT = 8.9; // aanzet topgevel
  const dL = s(0.88), dR = s(5.11); // deurmiddens
  const holes = [
    gatBoog(dL, 0.1, 2.5, 0.86, 0.38), gatBoog(dR, 0.1, 2.4, 0.8, 0.4),
    rect(s(1.97), 0.64, s(4.14), 2.79),
    rect(s(2.16), 4.08, s(4.4), 6.56),
    gatBoog(s(0.86), 4.08, 6.1, 0.64, 0.3), gatBoog(s(5.05), 3.95, 5.95, 0.54, 0.26),
    gatBoog(s(2.66), 7.47, 8.5, 0.6, 0.3), gatBoog(s(3.37), 7.47, 8.5, 0.6, 0.3),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, GT), 0, WALL, C.brick, { holes });
  const gaten = holes.map((h) => { const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]); return [Math.min(...xs) - 0.12, Math.max(...xs) + 0.12, Math.min(...ys) - 0.1, Math.max(...ys) + 0.25]; });
  gaten.push([s(1.4), s(4.9), 3.0, 7.4]); // erker met luifel en consoles
  k.mat('pleister');
  for (let y = 0.9; y < GT - 0.2; y += 0.8) band(L - 0.02, R + 0.02, y, 0.2, WALL - 0.02, WALL + 0.03, C.crem, gaten); // crème banden
  band(L - 0.02, R + 0.02, 7.0, 0.3, WALL - 0.01, WALL + 0.08, C.crem, gaten); // waterlijst onder de bovenverdieping
  band(L - 0.02, R + 0.02, 3.5, 0.14, WALL - 0.01, WALL + 0.08, C.crem, gaten); // lijst onder de erker
  k.mat('baksteen'); band(L - 0.02, R + 0.02, 0, 0.42, WALL - 0.01, WALL + 0.04, C.brickD, [[dL - 0.5, dL + 0.5, 0, 1], [dR - 0.5, dR + 0.5, 0, 1]]); // plint (blauwzwart)
  // deuren (donkergroen met smalle ruit), bovenlicht met boog
  for (const [x, w, top] of [[dL, 0.86, 2.5], [dR, 0.8, 2.4]]) {
    k.pane(x, 0.1, top + 0.38, w, { z: WALL - 0.1, colour: C.groen, glass: C.glas, cols: 1, rows: 1, transom: top - 0.1, panel: top - 0.35, panelColour: C.groen, frame: 0.07, arched: 0.34 });
    k.mat('pleister'); k.arch(x, top + 0.38, w + 0.3, 0.2, 0.17, WALL - 0.01, WALL + 0.09, C.crem);
  }
  // etalage-achtig groot raam begane grond (drie vakken) met kopstuk en consoles
  for (const dx of [-0.74, 0, 0.74]) k.pane(s(3.05) + dx, 0.64, 2.79, 0.72, { z: WALL - 0.1, colour: C.wit, glass: '8a8f93', cols: 1, rows: 1, frame: 0.05, bar: 0.04 });
  k.mat('pleister');
  k.block(s(1.35), 3.04, WALL - 0.01, s(4.85), 3.32, WALL + 0.38, C.crem); // luifel/kroonstuk boven het raam
  for (const x of [1.55, 4.65]) k.block(s(x) - 0.12, 2.3, WALL - 0.01, s(x) + 0.12, 3.05, WALL + 0.2, C.crem); // consoles
  k.block(s(2.96), 3.62, WALL - 0.01, s(3.64), 3.9, WALL + 0.04, 'd9d3c0'); // gevelsteen 1902
  // erker: drie lichten, kopstuk met zinken luifel
  k.pane(s(3.28), 4.08, 6.56, 2.24, { z: WALL - 0.14, colour: C.groen, glass: C.glas, cols: 3, rows: 2, transom: 5.85, top: { cols: 3, rows: 1 }, frame: 0.07, bar: 0.035, depth: 0.1 });
  k.mat('pleister');
  k.block(s(2.16) - 0.12, 4.0, WALL - 0.01, s(4.4) + 0.12, 4.08, WALL + 0.12, C.crem);
  k.block(s(2.16) - 0.1, 4.08, WALL - 0.01, s(2.16), 6.56, WALL + 0.07, C.crem); k.block(s(4.4), 4.08, WALL - 0.01, s(4.4) + 0.1, 6.56, WALL + 0.07, C.crem);
  k.mat('dak'); solid([[s(1.5), 6.58, WALL + 0.5], [s(4.9), 6.58, WALL + 0.5], [s(4.9), 7.3, WALL], [s(1.5), 7.3, WALL], [s(1.5), 6.58, WALL], [s(4.9), 6.58, WALL]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2], [0, 4, 5, 1]], C.zink);
  // zijvensters eerste verdieping en bovenvenster
  raam(s(0.86), 4.08, 6.1, 0.64, { C, rows: 3, cols: 1, kozijn: C.groen, arched: 0.3, kop: 'geen', trim: 0.1 });
  raam(s(5.05), 3.95, 5.95, 0.54, { C, rows: 3, cols: 1, kozijn: C.groen, arched: 0.26, kop: 'geen', trim: 0.09 });
  for (const x of [2.66, 3.37]) raam(s(x), 7.47, 8.5, 0.6, { C, rows: 2, cols: 1, kozijn: C.groen, arched: 0.3, kop: 'geen', trim: 0.07, dorpel: false });
  k.mat('pleister');
  k.block(s(2.2), 7.35, WALL - 0.01, s(3.8), 7.47, WALL + 0.1, C.crem); // gemeenschappelijke dorpel
  k.arch(s(3.02), 8.8, 1.7, 0.42, 0.16, WALL - 0.01, WALL + 0.09, C.crem); // ontlastingsboog boven het paar
  // trapgevel: vier treden naar een smal blokje met spleetvenster
  const go = gableOutline('trap', { x0: L, x1: R, y0: GT, top: 12.35, neck: 0.8, steps: 4 });
  const gHole = gatBoog(s(3.03), 9.8, 10.95, 0.42, 0.2);
  k.mat('baksteen').slab(go, 0, WALL, C.brick, { holes: [gHole] });
  k.pane(s(3.03), 9.8, 11.2, 0.42, { z: WALL - 0.1, colour: C.wit, glass: C.glas, cols: 1, rows: 3, frame: 0.05, bar: 0.025, arched: 0.2 });
  k.mat('pleister');
  const dy = (12.35 - GT) / 5, xc = 0, nw = 0.8;
  const dx = (R - nw / 2 - L) / 4; // trede-breedte (links van de top)
  for (let i = 0; i < 4; i++) {
    const y = GT + (i + 1) * dy;
    k.block(L + i * dx - 0.06, y - 0.01, WALL - 0.02, L + (i + 1) * dx + (i === 3 ? 0.06 : 0.02), y + 0.12, WALL + 0.1, C.crem);
    k.block(R - (i + 1) * dx - (i === 3 ? 0.06 : 0.02), y - 0.01, WALL - 0.02, R - i * dx + 0.06, y + 0.12, WALL + 0.1, C.crem);
  }
  k.block(xc - 0.5, 12.35, WALL - 0.02, xc + 0.5, 12.5, WALL + 0.12, C.crem); // afdekker schoorsteenblok
  k.block(L - 0.04, GT - 0.1, WALL - 0.02, R + 0.04, GT + 0.1, WALL + 0.07, C.crem);
  k.mat('baksteen');
  k.mat('ijzer'); for (const [x, y] of [[0.4, 7.6], [5.55, 7.9], [1.0, 9.6], [4.8, 9.9]]) k.block(s(x) - 0.03, y, WALL + 0.0, s(x) + 0.03, y + 0.55, WALL + 0.12, '15161a'); // muurankers
  zadel(L + 0.2, R - 0.2, GT + 0.1, 11.0, '34363a', { d: 8, z: -0.2 });
}

// ═══════════════ Museumstraat 3 (BAG 0014100010951711): hoog herenhuis ═══════════════
// Dezelfde foto, uitsnede (71,8 px/m): lichtgrijze baksteen met rode banden, strekken en zijpilasters, drie traveeën,
// ingangsnis rechts met trap, crème kantwerk-fries met kroonlijst, dakkapel met wit fronton.
const g3 = gevel('0014100010951711', [-427, 470.8], [-427, 476.9]);
{
  k.node('m3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (u) => L + u;
  const C = { pale: '7a7060', red: '65281f', crem: 'bdb494', wit: 'd2ccb4', glas: '2a343c', deur: '1c3b3d' };
  const cx = [1.2, 2.97, 4.8];
  const holes = [
    rect(s(0.66), 1.48, s(1.74), 3.87), rect(s(2.44), 1.48, s(3.53), 3.87),
    gatBoog(s(4.9), 0.3, 3.1, 1.2, 0.55),
    ...cx.map((x) => rect(s(x - 0.55), 4.9, s(x + 0.55), 7.3)), ...cx.map((x) => rect(s(x - 0.55), 8.36, s(x + 0.55), 10.6)),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, 11.1), 0, WALL, C.pale, { holes });
  const gaten = holes.map((h) => { const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]); return [Math.min(...xs) - 0.1, Math.max(...xs) + 0.1, Math.min(...ys) - 0.1, Math.max(...ys) + 0.45]; });
  // rode banden/pilasters/plint
  k.mat('baksteen');
  k.block(L, 0, WALL - 0.01, R, 0.9, WALL + 0.03, C.red); // plint (rood met lichte stippen)
  for (const [a, b] of [[0, 0.55], [W - 0.55, W]]) k.block(s(a), 0.9, WALL - 0.01, s(b), 11.1, WALL + 0.025, C.red); // zijpilasters
  for (const y of [4.45, 7.9, 11.0]) band(L, R, y, 0.14, WALL - 0.01, WALL + 0.035, C.red, gaten);
  for (const y of [3.95, 1.1]) band(L, R, y, 0.1, WALL - 0.01, WALL + 0.03, '3a2a28', gaten); // donkere voegbanden
  for (const x of cx) { // strekken: rode rollagen in boog boven elk venster
    k.mat('pleister');
    for (const [y0, y1] of [[3.87, 3.87], [7.3, 7.3]]) k.arch(s(x), y0, 1.3, 0.16, 0.16, WALL - 0.01, WALL + 0.05, C.red);
    k.arch(s(x), 10.6, 1.3, 0.16, 0.16, WALL - 0.01, WALL + 0.05, C.red);
  }
  k.arch(s(0.66 + 0.54), 3.87, 1.3, 0.16, 0.16, WALL - 0.01, WALL + 0.05, C.red); k.arch(s(2.98), 3.87, 1.3, 0.16, 0.16, WALL - 0.01, WALL + 0.05, C.red);
  k.arch(s(4.9), 3.1, 1.5, 0.55, 0.16, WALL - 0.01, WALL + 0.06, C.red);
  // ramen: ground (2), verdiepingen (3 + 3), witte kozijnen
  for (const x of [1.2, 2.98]) raam(s(x), 1.48, 3.87, 1.09, { C, rows: 3, cols: 1, kozijn: C.wit, kop: 'geen', trim: 0.05, transom: 3.0 });
  for (const x of cx) { raam(s(x), 4.9, 7.3, 1.1, { C, rows: 2, cols: 1, kozijn: C.wit, kop: 'geen', trim: 0.05, transom: 6.4 }); raam(s(x), 8.36, 10.6, 1.1, { C, rows: 2, cols: 1, kozijn: C.wit, kop: 'geen', trim: 0.05, transom: 9.7 }); }
  // deur in de nis + stoep
  k.pane(s(4.9), 0.3, 3.1, 1.12, { z: WALL - 0.1, colour: C.deur, glass: C.glas, cols: 1, rows: 1, transom: 2.5, panel: 2.5, panelColour: C.deur, frame: 0.07, arched: 0.5 });
  k.mat('natuursteen'); k.block(s(4.2), 0, WALL - 0.01, s(5.6), 0.15, WALL + 0.75, '8b8877'); k.block(s(4.3), 0.15, WALL - 0.01, s(5.5), 0.3, WALL + 0.45, '8b8877');
  // fries met kantwerk en kroonlijst
  k.mat('pleister');
  k.block(L - 0.02, 11.1, WALL - 0.02, R + 0.02, 12.05, WALL + 0.03, C.wit);
  for (let x = L + 0.08; x < R - 0.1; x += 0.4) k.block(x, 11.1, WALL, x + 0.2, 11.35, WALL + 0.07, C.wit);
  k.ledge(L - 0.12, R + 0.12, 12.05, prof([[0.18, 0.12], [0.38, 0.16], [0.52, 0.17]]), C.wit);
  // dak met dakkapel (bakstenen wangen, wit fronton)
  dak(L, R, 12.55, 13.7, '33363a', { d: 3.0, uit: 0.35 });
  k.mat('baksteen').block(s(2.15), 12.5, 0.1, s(3.75), 14.0, 0.7, C.pale);
  k.pane(s(2.95), 12.65, 13.75, 0.85, { z: 0.7, colour: C.wit, glass: C.glas, cols: 1, rows: 2, frame: 0.05, bar: 0.03, depth: 0.05 });
  k.mat('pleister'); k.add([[s(2.05), 14.0, 0.8], [s(3.85), 14.0, 0.8], [s(2.95), 14.6, 0.6], [s(2.05), 14.0, 0.1], [s(3.85), 14.0, 0.1]], [[0, 1, 2], [0, 3, 2]], C.wit);
  k.mat('dak').block(s(2.1), 14.0, 0.05, s(3.8), 14.12, 0.82, '33363a');
}

// ═══════════════ Museumstraat 1 (BAG 0014100010951710): rode baksteen met gele erker ═══════════════
// Commons 2010 (uitsnede, 79,6 px/m) en Mapillary 1688370931366603 (2020-06-09): rode baksteen, grijze steenbanden, twee gewelfde
// vensters, gele houten erker met zinken kap, gele boogkap boven de topgevel met dubbel boograam en smeedijzeren balkonhek, rood pannendak.
// Het deel rechts van de erker (ingang met gewelfde deur) is op de dashcam gezien, de rest geschat.
const g1 = gevel('0014100010951710', [-426.9, 482.8], [-426.9, 492.4]);
{
  k.node('m1-voor');
  const W = g1.breedte, L = -W / 2, R = W / 2, s = (u) => L + u;
  const C = { brick: '622a20', band: '8c8a80', geel: '8f7e34', geelD: '7a6a28', wit: 'd2ccb4', glas: '27313a', crem: 'bdb494', dak: '7a3a2a', deur: '40241f' };
  const EAVE = 7.25;
  const holes = [
    gatBoog(s(1.19), 0.82, 2.4, 1.0, 0.5), gatBoog(s(2.46), 0.82, 2.4, 1.0, 0.5),
    rect(s(0.7), 3.45, s(2.95), 6.4), // erker
    gatBoog(s(4.75), 0.2, 2.6, 1.2, 0.6), // gewelfde deur
    gatBoog(s(7.0), 0.9, 2.5, 1.0, 0.25), gatBoog(s(8.4), 0.9, 2.5, 1.0, 0.25),
    gatBoog(s(5.2), 4.4, 6.2, 1.0, 0.45), gatBoog(s(7.4), 4.4, 6.2, 1.0, 0.45), // geschat
  ];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  const gaten = holes.map((h) => { const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]); return [Math.min(...xs) - 0.1, Math.max(...xs) + 0.1, Math.min(...ys) - 0.1, Math.max(...ys) + 0.3]; });
  k.mat('baksteen'); k.block(L, 0, WALL - 0.01, R, 0.5, WALL + 0.04, '3b2c2a'); // plint
  k.mat('natuursteen');
  for (const y of [2.45, 4.4, 5.4, EAVE - 0.35]) band(L, R, y, 0.14, WALL - 0.01, WALL + 0.045, C.band, gaten); // grijze natuursteenbanden
  for (const x of [1.19, 2.46, 7.0, 8.4]) k.arch(s(x), 2.4, 1.0 + 0.24, 0.5, 0.14, WALL - 0.01, WALL + 0.06, C.band);
  k.arch(s(4.75), 2.6, 1.2 + 0.3, 0.6, 0.18, WALL - 0.01, WALL + 0.07, C.crem);
  // ramen ground (twee gewelfde, donker), deur, verdieping rechts
  for (const x of [1.19, 2.46, 7.0, 8.4]) raam(s(x), x < 5 ? 0.82 : 0.9, x < 5 ? 2.4 : 2.5, 1.0, { C, rows: 2, cols: 1, kozijn: C.wit, arched: x < 5 ? 0.5 : 0.25, kop: 'geen', trim: 0.05, dorpel: false });
  k.pane(s(4.75), 0.2, 2.6 + 0.6, 1.2, { z: WALL - 0.1, colour: C.geelD, glass: C.glas, cols: 1, rows: 1, transom: 2.0, panel: 2.0, panelColour: C.deur, frame: 0.1, arched: 0.6 });
  for (const x of [5.2, 7.4]) raam(s(x), 4.4, 6.2, 1.0, { C, rows: 3, cols: 1, kozijn: C.wit, arched: 0.45, kop: 'geen', trim: 0.06 });
  // erker (geel): onderpaneel, twee lichten, zinken kap
  const ex0 = s(0.7), ex1 = s(2.95), ef = 0.85;
  k.mat('schrijnwerk');
  k.block(ex0 + 0.1, 3.0, WALL - 0.01, ex1 - 0.1, 4.2, ef, C.geel); // onderbouw (gele panelen)
  k.block(ex0, 3.35, WALL - 0.01, ex0 + 0.12, 6.4, ef, C.geel); k.block(ex1 - 0.12, 3.35, WALL - 0.01, ex1, 6.4, ef, C.geel); // zijstijlen
  k.block(ex0, 4.1, ef - 0.1, ex1, 4.25, ef, C.geel);
  k.pane((ex0 + ex1) / 2, 4.25, 6.25, ex1 - ex0 - 0.3, { z: ef - 0.12, colour: C.geel, glass: C.glas, cols: 2, rows: 2, transom: 5.5, top: { cols: 2, rows: 1 }, frame: 0.07, bar: 0.04 });
  k.block((ex0 + ex1) / 2 - 0.05, 4.2, ef - 0.14, (ex0 + ex1) / 2 + 0.05, 6.3, ef - 0.04, C.geel);
  k.mat('dak'); solid([[ex0 - 0.1, 6.4, ef + 0.1], [ex1 + 0.1, 6.4, ef + 0.1], [ex1 + 0.1, 7.2, WALL], [ex0 - 0.1, 7.2, WALL], [ex0 - 0.1, 6.4, WALL], [ex1 + 0.1, 6.4, WALL]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2], [0, 4, 5, 1]], '33363a');
  // topgevel boven het gele deel: bakstenen kop met boog en dubbel boograam, gele boogkap, balkonhek
  const g0 = EAVE, gx0 = s(0.1), gx1 = s(3.85), gm = (gx0 + gx1) / 2, rise = 1.9;
  const arc = k.roundTop(gm, g0, gx1 - gx0, { rise, n: 18 });
  k.mat('baksteen').slab([[gx0, g0], ...arc, [gx1, g0]], 0, WALL, C.brick, { holes: [gatBoog(gm - 0.5, g0 + 0.7, g0 + 1.3, 0.8, 0.3), gatBoog(gm + 0.5, g0 + 0.7, g0 + 1.3, 0.8, 0.3)] });
  for (const dx of [-0.5, 0.5]) k.pane(gm + dx, g0 + 0.7, g0 + 1.55, 0.8, { z: WALL - 0.1, colour: C.wit, glass: C.glas, cols: 1, rows: 2, frame: 0.05, bar: 0.03, arched: 0.3 });
  k.mat('schrijnwerk'); k.arch(gm, g0, gx1 - gx0 + 0.3, rise, 0.32, WALL - 0.01, WALL + 0.2, C.geel, { n: 18 }); // gele boogkap
  k.mat('ijzer'); k.block(gm - 1.0, g0 + 0.22, WALL + 0.1, gm + 1.0, g0 + 0.3, WALL + 0.14, '1c1d20'); k.block(gm - 1.0, g0 + 0.62, WALL + 0.1, gm + 1.0, g0 + 0.68, WALL + 0.14, '1c1d20');
  for (let x = gm - 0.95; x < gm + 1.0; x += 0.13) k.block(x, g0 + 0.3, WALL + 0.11, x + 0.03, g0 + 0.62, WALL + 0.13, '1c1d20');
  tent(gx0, gx1, g0 + 0.1, 10.75, C.dak, { d: 2.0, uit: 0.0 });
  // rechter deel: kroonlijst en dak (geschat)
  k.mat('pleister'); k.ledge(s(3.95), R + 0.1, EAVE, prof([[0.14, 0.08], [0.3, 0.12], [0.42, 0.14]]), C.crem);
  dak(s(3.95), R, EAVE + 0.4, 9.7, C.dak, { d: 3.2, uit: 0.3 });
}

// ═══════════════ Museumstraat 4 e.o. (BAG 0014100010937451): bruin hoekhuis en noordelijk stuk ═══════════════
// Commons 2010 (uitsnede, 86 px/m): donkerbruine baksteen met crème banden, winkelraam en deur, twee ramen met strekken,
// kroonlijst met consolefries, oranje pannendak met dakkapel met trapgevel. Het noordelijke stuk (7,2 m) is schuin gezien: geschat.
const g4 = gevel('0014100010937451', [-427.2, 458.9], [-427, 470.8]);
const sub = (g, u0, u1) => { // deel van een gevel (u gemeten vanaf de linkerhoek) als eigen plaatsing
  const mid = (u0 + u1) / 2 - g.breedte / 2;
  return { ...g, anker: [g.anker[0] + g.rechts[0] * mid, g.anker[1] + g.rechts[1] * mid], breedte: u1 - u0 };
};
const g4h = sub(g4, g4.breedte - 4.7, g4.breedte), g4n = sub(g4, 0, g4.breedte - 4.7);
const C4 = { brick: '4a2a24', brickD: '2e1f1e', crem: 'bdb494', wit: 'd2ccb4', glas: '27313a', dak: '9a4a2c', deurk: '3a1e26', corn: '7c4a30', zink: '55595e' };
function huis4(W, o) {
  const L = -W / 2, s = (u) => L + u;
  const holes = [...o.ground.map(([a, b, y0, y1, r]) => (r ? gatBoog(s((a + b) / 2), y0, y1, b - a, r) : rect(s(a), y0, s(b), y1))), ...o.first.map(([a, b]) => rect(s(a), 4.2, s(b), 6.2))];
  k.mat('baksteen').slab(rect(L, 0, L + W, 7.0), 0, WALL, C4.brick, { holes });
  const gaten = holes.map((h) => { const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]); return [Math.min(...xs) - 0.12, Math.max(...xs) + 0.12, Math.min(...ys) - 0.1, Math.max(...ys) + 0.4]; });
  k.mat('baksteen'); k.block(L, 0, WALL - 0.01, L + W, 0.52, WALL + 0.04, C4.brickD);
  k.mat('pleister');
  for (const y of [0.87, 1.55, 2.3]) band(L, L + W, y, 0.14, WALL - 0.01, WALL + 0.04, C4.crem, gaten);
  band(L, L + W, 3.95, 0.13, WALL - 0.01, WALL + 0.07, C4.crem, gaten); // cordon
  for (const y of [4.73, 5.5]) band(L, L + W, y, 0.14, WALL - 0.01, WALL + 0.04, C4.crem, gaten);
  band(L, L + W, 6.55, 0.12, WALL - 0.01, WALL + 0.04, C4.crem, gaten);
  k.mat('baksteen'); k.block(L - 0.02, 6.78, WALL - 0.01, L + W + 0.02, 7.1, WALL + 0.1, C4.corn); // consolefries
  k.mat('pleister'); k.ledge(L - 0.12, L + W + 0.12, 7.1, prof([[0.14, 0.08], [0.3, 0.12], [0.42, 0.14]]), C4.crem);
  for (const [a, b] of o.first) { // eerste verdieping: crème omlijsting met strek
    raam(s((a + b) / 2), 4.2, 6.2, b - a, { C: C4, rows: 2, cols: 2, kozijn: C4.wit, kop: 'boog', transom: 5.4, trim: 0.14, boogRise: 0.2, boogBand: 0.16, glasOverride: null });
  }
  return { s, L };
}
{
  k.node('m4-hoek');
  const W = g4h.breedte;
  const { s, L } = huis4(W, { ground: [[0.64, 2.87, 0.52, 3.1], [3.55, 4.36, 0.1, 3.1]], first: [[1.02, 2.09], [2.97, 4.0]] });
  k.pane(s(1.755), 0.52, 3.1, 2.23, { z: WALL - 0.1, colour: C4.wit, glass: '70767a', cols: 2, rows: 2, transom: 2.5, top: { cols: 4, rows: 1 }, frame: 0.07, bar: 0.04 });
  k.pane(s(3.95), 0.1, 3.1, 0.81, { z: WALL - 0.1, colour: C4.deurk, glass: C4.glas, cols: 1, rows: 1, transom: 2.5, panel: 2.45, panelColour: C4.deurk, frame: 0.07, bar: 0.03 });
  k.mat('pleister'); k.block(s(0.5), 3.1, WALL - 0.01, s(3.0), 3.22, WALL + 0.1, C4.crem); k.block(s(3.45), 3.1, WALL - 0.01, s(4.46), 3.22, WALL + 0.1, C4.crem);
  // dak (oranje pannen) met dakkapel en trapgevel
  dak(L, L + W, 7.6, 8.9, C4.dak, { d: 3.4, uit: 0.35 });
  k.mat('baksteen').block(s(1.74), 7.5, 0.1, s(3.08), 8.95, 0.7, C4.brick);
  k.pane(s(2.41), 7.7, 8.85, 0.95, { z: 0.7, colour: C4.wit, glass: C4.glas, cols: 1, rows: 2, frame: 0.05, bar: 0.03, depth: 0.05 });
  k.slab(gableOutline('trap', { x0: s(1.74), x1: s(3.08), y0: 8.95, top: 10.1, neck: 0.4, steps: 2 }), 0.1, 0.7, C4.brick);
  k.mat('pleister'); k.block(s(2.41) - 0.2, 10.1, 0.08, s(2.41) + 0.2, 10.25, 0.72, C4.crem);
}
{
  k.node('m4-noord');
  const W = g4n.breedte;
  const { s, L } = huis4(W, { ground: [[0.5, 1.3, 0.9, 2.9, 0.4], [1.8, 2.6, 0.9, 2.9, 0.4], [3.1, 3.9, 0.9, 2.9, 0.4], [4.4, 6.4, 0.6, 3.0]], first: [[0.5, 1.3], [1.9, 2.7], [3.3, 4.1], [4.7, 5.5]] });
  k.pane(s(0.9), 0.9, 3.3, 0.8, { z: WALL - 0.1, colour: C4.wit, glass: C4.glas, cols: 1, rows: 3, frame: 0.06, bar: 0.03, arched: 0.4 });
  k.pane(s(2.2), 0.9, 3.3, 0.8, { z: WALL - 0.1, colour: C4.wit, glass: C4.glas, cols: 1, rows: 3, frame: 0.06, bar: 0.03, arched: 0.4 });
  k.pane(s(3.5), 0.9, 3.3, 0.8, { z: WALL - 0.1, colour: C4.wit, glass: C4.glas, cols: 1, rows: 3, frame: 0.06, bar: 0.03, arched: 0.4 });
  k.pane(s(5.4), 0.6, 3.0, 2.0, { z: WALL - 0.1, colour: C4.wit, glass: '70767a', cols: 2, rows: 2, transom: 2.4, top: { cols: 4, rows: 1 }, frame: 0.07, bar: 0.04 });
  dak(L, L + W, 7.6, 8.9, C4.dak, { d: 3.4, uit: 0.35 });
  for (const c of [1.9, 5.0]) { // twee dakkapellen met trapgevel
    k.mat('baksteen').block(s(c - 0.55), 7.5, 0.1, s(c + 0.55), 8.9, 0.7, C4.brick);
    k.pane(s(c), 7.7, 8.8, 0.7, { z: 0.7, colour: C4.wit, glass: C4.glas, cols: 1, rows: 2, frame: 0.05, bar: 0.03, depth: 0.05 });
    k.slab(gableOutline('trap', { x0: s(c - 0.55), x1: s(c + 0.55), y0: 8.9, top: 9.9, neck: 0.3, steps: 2 }), 0.1, 0.7, C4.brick);
  }
}

// ═══════════════ Praediniussingel 59 (BAG 0014100010919599): Oud Natuurmuseum ═══════════════
// Commons 20100416 Praediniussingel 59 (Wutsje, CC BY-SA 3.0), 3000 px, en Mapillary 2020-06-09 (1610199802487134, 315945036712228):
// gevelvleugel met topgevel (3 traveeën), ingangspartij met gewelfde porch en drie smalle vensters, rechtervleugel met vier traveeën
// (rond-/segmentbogen, luiken op de begane grond), kelderramen, consolefries, leistenen dak met dakkapelletjes.
// Opbouw vanaf de zuidhoek (links gezien vanaf de Museumstraat); de BAG-vlakken liggen 0,6 m verspringend: drie knopen.
const M = { brick: '4a2a26', oranje: '84361f', crem: 'bfb08a', stone: '9c9482', glas: '3a4650', wit: 'cdc8b0', dak: '3a3d42', luik: '6a3d45', deur: '4a2220', corn: '7d3a22' };
const gZ = gevel('0014100010919599', [-434.8, 496.8], [-434.9, 488.1]);
const gM = gevel('0014100010919599', [-435.4, 486.7], [-435.4, 472.6]);
// de BAG-nis bij z 472,7 steekt 0,9 m uit: het model blijft op de rechte gevellijn (12 cm ervoor)
{ const d = gM.uit - 0.12; gM.anker = [gM.anker[0] - gM.normaal[0] * d, gM.anker[1] - gM.normaal[1] * d]; gM.uit = 0.12; }
const gN = gevel('0014100010919599', [-435, 472.2], [-435.1, 463]);
const BASE = 1.45; // hoogte kelderverdieping
const EAVE_M = 13.7;
/** Decor van een museumvlak: basis-slab met gaten, kelderramen, banden, pilasters en consolefries. */
function museumvlak(W, { gatenL, kelder, pil }) {
  const L = -W / 2, s = (u) => L + u;
  const holes = gatenL;
  k.mat('baksteen').slab(rect(L, 0, L + W, EAVE_M - 0.45), 0, WALL, M.brick, { holes });
  const gaten = holes.map((h) => { const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]); return [Math.min(...xs) - 0.2, Math.max(...xs) + 0.2, Math.min(...ys) - 0.2, Math.max(...ys) + 0.9]; });
  // oranje pilasters naast de vensters (lagen), crème banden
  k.mat('baksteen');
  for (const [a, b] of pil) k.block(s(a), BASE + 0.2, WALL - 0.01, s(b), EAVE_M - 0.5, WALL + 0.03, M.oranje);
  k.mat('pleister');
  for (let y = BASE + 0.45; y < EAVE_M - 0.6; y += 0.95) band(L, L + W, y, 0.18, WALL - 0.01, WALL + 0.05, M.crem, gaten);
  k.mat('natuursteen'); band(L, L + W, BASE - 0.05, 0.3, WALL - 0.01, WALL + 0.1, M.stone, []); // plintband
  k.mat('baksteen'); k.block(L, 0, WALL - 0.01, L + W, BASE - 0.05, WALL + 0.06, '3d2a28'); // kelder (donkere baksteen)
  for (const [a, b] of kelder) { // kelderramen (drie smalle lichten per travee)
    k.mat('schrijnwerk'); k.block(s(a), 0.25, WALL - 0.02, s(b), 1.2, WALL + 0.02, '1c2a24'); for (const f of [1 / 3, 2 / 3]) k.block(s(a + (b - a) * f) - 0.02, 0.25, WALL + 0.02, s(a + (b - a) * f) + 0.02, 1.2, WALL + 0.04, '6a7068');
  }
  k.mat('baksteen'); k.block(L - 0.02, EAVE_M - 0.75, WALL - 0.01, L + W + 0.02, EAVE_M - 0.3, WALL + 0.11, M.corn); // consolefries (oranje)
  k.mat('pleister'); k.ledge(L - 0.1, L + W + 0.1, EAVE_M - 0.3, prof([[0.2, 0.1], [0.42, 0.14], [0.55, 0.22]]), M.crem);
  return { L, s };
}
/** Vleugelvenster: begane grond met segmentboog + luiken, verdieping met rondboog en kruiskozijn. */
function vleugelramen(s, c, w = 2.4, luiken = true) {
  const g0 = 2.65, g1 = 6.2, f0 = 8.0, f1 = 11.6;
  twin(s(c), g0, g1 + 0.65, w, { z: WALL - 0.1, colour: M.wit, glass: '5c6a74', cols: 2, rows: 1, transom: 4.6, top: { cols: 2, rows: 1 }, frame: 0.07, bar: 0.045, arched: 0.35 });
  twin(s(c), f0, f1 + 0.5, w - 0.05, { z: WALL - 0.1, colour: M.wit, glass: '3d4a56', cols: 2, rows: 1, transom: 10.2, top: { cols: 2, rows: 1 }, frame: 0.07, bar: 0.045, arched: 0.5 });
  k.mat('pleister');
  for (const [y0, y1, rise] of [[g0, g1 + 0.65, 0.35], [f0, f1 + 0.5, 0.5]]) {
    k.block(s(c - w / 2 - 0.12), y0 - 0.14, WALL - 0.01, s(c + w / 2 + 0.12), y0, WALL + 0.11, M.crem);
    k.block(s(c - w / 2 - 0.1), y0, WALL - 0.01, s(c - w / 2), y1, WALL + 0.05, M.crem); k.block(s(c + w / 2), y0, WALL - 0.01, s(c + w / 2 + 0.1), y1, WALL + 0.05, M.crem);
    k.arch(s(c), y1, w + 0.2, rise * 0.9, 0.28, WALL - 0.01, WALL + 0.09, M.oranje);
  }
  if (luiken) {
    k.mat('schrijnwerk');
    for (const sx of [-1, 1]) k.block(s(c) + sx * (w / 2 + 0.12) - (sx < 0 ? 0.75 : 0), g0 - 0.05, WALL + 0.0, s(c) + sx * (w / 2 + 0.12) + (sx > 0 ? 0.75 : 0), g1 + 0.1, WALL + 0.07, M.luik);
  }
}
{ // — gevelvleugel (zuid), 3 traveeën onder een topgevel —
  k.node('mus-zuid');
  const W = gZ.breedte, L = -W / 2, s = (u) => L + u;
  const cx = [2.45, 5.0, 7.55].map((u) => u * (W / 8.9));
  const gatenL = [
    ...cx.map((c) => gatBoog(s(c), 2.65, 6.1, 1.5, 0.35)), ...cx.map((c) => gatBoog(s(c), 7.9, 11.0, 1.5, 0.55)),
  ];
  museumvlak(W, { gatenL, kelder: cx.map((c) => [c - 0.6, c + 0.6]), pil: [[0, 0.7], [W - 0.7, W], ...cx.slice(0, 2).map((c, i) => [c + 0.9, cx[i + 1] - 0.9])] });
  for (const c of cx) {
    twin(s(c), 2.65, 6.45, 1.5, { z: WALL - 0.1, colour: M.wit, glass: '5c6a74', cols: 2, rows: 1, transom: 4.7, top: { cols: 2, rows: 1 }, frame: 0.06, bar: 0.04, arched: 0.35 });
    twin(s(c), 7.9, 11.55, 1.5, { z: WALL - 0.1, colour: M.wit, glass: '3d4a56', cols: 2, rows: 1, transom: 9.9, top: { cols: 2, rows: 1 }, frame: 0.06, bar: 0.04, arched: 0.55 });
    k.mat('pleister'); k.arch(s(c), 6.45, 1.75, 0.3, 0.26, WALL - 0.01, WALL + 0.09, M.oranje); k.arch(s(c), 11.55, 1.75, 0.45, 0.28, WALL - 0.01, WALL + 0.09, M.oranje);
    k.block(s(c) - 0.85, 2.52, WALL - 0.01, s(c) + 0.85, 2.65, WALL + 0.11, M.crem); k.block(s(c) - 0.85, 7.77, WALL - 0.01, s(c) + 0.85, 7.9, WALL + 0.11, M.crem);
    k.mat('schrijnwerk');
    for (const sx of [-1, 1]) k.block(s(c) + sx * 0.88 - (sx < 0 ? 0.55 : 0), 2.6, WALL + 0.0, s(c) + sx * 0.88 + (sx > 0 ? 0.55 : 0), 6.1, WALL + 0.06, M.luik);
  }
  // topgevel: schuine kop met vensterspleten, bakstenen band, pinakel
  const base = EAVE_M, top = 19.9;
  const out = [[L, base - 0.45], [L + W, base - 0.45], [L + W, base], [s(W / 2 + 0.45), top - 0.1], [s(W / 2 + 0.3), top + 0.45], [s(W / 2 - 0.3), top + 0.45], [s(W / 2 - 0.45), top - 0.1], [L, base]];
  const slits = [W / 2 - 1.1, W / 2, W / 2 + 1.1].map((c) => gatBoog(c - W / 2 + (L + W / 2), 14.4, 16.4, 0.4, 0.2));
  k.mat('baksteen').slab(out, 0, WALL, M.brick, { holes: slits });
  for (const h of slits) { const xm = (h[0][0] + h[1][0]) / 2; k.pane(xm, 14.4, 16.6, 0.4, { z: WALL - 0.1, colour: M.wit, glass: '3d4a56', cols: 1, rows: 3, frame: 0.045, bar: 0.03, arched: 0.2 }); }
  k.mat('pleister');
  for (let y = base + 0.5; y < top - 0.8; y += 0.7) { // crème banden in de kop (versmallend)
    const half = ((top - y) / (top - base)) * (W / 2) * 0.95;
    k.block(s(W / 2) - half, y, WALL - 0.01, s(W / 2) + half, y + 0.12, WALL + 0.04, M.crem);
  }
  k.block(s(W / 2 - 0.5), top + 0.45, WALL - 0.02, s(W / 2 + 0.5), top + 0.75, WALL + 0.1, M.crem); // pinakel
  k.mat('dak'); zadel(L + 0.3, L + W - 0.3, base, top - 0.1, M.dak, { d: 8, z: -0.3 });
}
{ // — ingangspartij + eerste twee traveeën —
  k.node('mus-midden');
  const W = gM.breedte, L = -W / 2, s = (u) => L + u;
  const ENT = 5.4, c1 = 5.4 + 1.76 + 0.05, c2 = c1 + 4.45;
  const gatenL = [
    gatBoog(s(2.7), 1.45, 5.7, 3.6, 1.4), // portiek (gewelfde nis)
    ...[1.1, 2.7, 4.3].map((u) => gatBoog(s(u), 8.3, 12.0, 0.9, 0.45)),
    gatBoog(s(c1), 2.65, 6.1, 2.4, 0.65), gatBoog(s(c2), 2.65, 6.1, 2.4, 0.65),
    gatBoog(s(c1), 8.0, 11.5, 2.35, 0.5), gatBoog(s(c2), 8.0, 11.5, 2.35, 0.5),
  ];
  museumvlak(W, { gatenL, kelder: [[c1 - 1.0, c1 + 1.0], [c2 - 1.0, c2 + 1.0]], pil: [[ENT - 0.25, ENT + 0.4], [c1 + 1.5, c2 - 1.5], [c2 + 1.5, W]] });
  // portiek: diepe gewelfde ingang, tweedelige deur met waaier, trap
  k.mat('pleister');
  for (let i = 0; i < 3; i++) k.arch(s(2.7), 5.7, 3.6 + 0.4 + i * 0.4, 1.4 + i * 0.15, 0.2, WALL - 0.01, WALL + 0.06 + i * 0.01, i % 2 ? M.oranje : M.crem);
  k.pane(s(2.7), 1.45, 4.3, 1.9, { z: WALL - 0.45, colour: M.deur, glass: M.glas, cols: 2, rows: 1, transom: 3.1, panel: 3.0, panelColour: M.deur, frame: 0.09, bar: 0.05, arched: 0.5 });
  k.mat('natuursteen');
  for (let i = 0; i < 5; i++) k.block(s(1.0 - i * 0.0) - 0.1 - i * 0.0, 0, WALL + 0.0, s(4.4) + 0.1, 0.27 * (5 - i), WALL + 0.35 + i * 0.28, '8f897a');
  k.block(s(0.85), 1.45, WALL, s(4.55), 1.6, WALL + 1.5, '8f897a');
  // plaquette Natuurhistorisch Museum + drie smalle vensters erboven
  k.mat('baksteen'); k.block(s(0.0), 7.1, WALL - 0.01, s(5.4), 7.8, WALL + 0.05, '4a2020');
  for (const u of [1.1, 2.7, 4.3]) {
    k.pane(s(u), 8.3, 12.35, 0.9, { z: WALL - 0.1, colour: M.wit, glass: '3d4a56', cols: 1, rows: 3, frame: 0.055, bar: 0.035, arched: 0.45 });
    k.mat('pleister'); k.arch(s(u), 12.35, 1.1, 0.4, 0.22, WALL - 0.01, WALL + 0.09, M.oranje);
  }
  vleugelramen(s, c1); vleugelramen(s, c2);
  k.mat('dak'); dak(L, L + W, EAVE_M, 17.5, M.dak, { d: 5.0, uit: 0.2 });
  k.mat('dak'); for (const c of [7.05]) { // dakkapelletje
    k.block(s(c) - 0.5, EAVE_M + 0.2, 0.0, s(c) + 0.5, EAVE_M + 1.9, 0.45, M.dak);
    k.pane(s(c), EAVE_M + 0.5, EAVE_M + 1.6, 0.6, { z: 0.45, colour: M.luik, glass: '121a1c', cols: 1, rows: 2, frame: 0.05, bar: 0.03, depth: 0.05 });
    k.mat('dak'); solid([[s(c) - 0.6, EAVE_M + 1.9, 0.5], [s(c) + 0.6, EAVE_M + 1.9, 0.5], [s(c), EAVE_M + 2.8, 0.2], [s(c) - 0.6, EAVE_M + 1.9, -0.2], [s(c) + 0.6, EAVE_M + 1.9, -0.2]], [[0, 1, 2], [0, 3, 2], [1, 4, 2], [3, 4, 2]], M.dak);
  }
}
{ // — noordelijke twee traveeën —
  k.node('mus-noord');
  const W = gN.breedte, L = -W / 2, s = (u) => L + u;
  const c3 = 1.8, c4 = 6.25;
  const gatenL = [gatBoog(s(c3), 2.65, 6.1, 2.4, 0.65), gatBoog(s(c4), 2.65, 6.1, 2.4, 0.65), gatBoog(s(c3), 8.0, 11.5, 2.35, 0.5), gatBoog(s(c4), 8.0, 11.5, 2.35, 0.5)];
  museumvlak(W, { gatenL, kelder: [[c3 - 1.0, c3 + 1.0], [c4 - 1.0, c4 + 1.0]], pil: [[0, 0.3], [c3 + 1.5, c4 - 1.5], [c4 + 1.5, W]] });
  vleugelramen(s, c3); vleugelramen(s, c4);
  k.mat('dak'); dak(L, L + W, EAVE_M, 17.5, M.dak, { d: 5.0, uit: 0.2 });
  k.mat('baksteen'); k.block(s(W - 0.5), EAVE_M + 0.2, -0.2, s(W), 16.2, 0.5, '5a3a30'); // gevelhoek met kapje
  k.mat('dak'); for (const c of [0.95, 6.9]) {
    k.block(s(c) - 0.5, EAVE_M + 0.2, 0.0, s(c) + 0.5, EAVE_M + 1.9, 0.45, M.dak);
    k.pane(s(c), EAVE_M + 0.5, EAVE_M + 1.6, 0.6, { z: 0.45, colour: M.luik, glass: '121a1c', cols: 1, rows: 2, frame: 0.05, bar: 0.03, depth: 0.05 });
    k.mat('dak'); solid([[s(c) - 0.6, EAVE_M + 1.9, 0.5], [s(c) + 0.6, EAVE_M + 1.9, 0.5], [s(c), EAVE_M + 2.8, 0.2], [s(c) - 0.6, EAVE_M + 1.9, -0.2], [s(c) + 0.6, EAVE_M + 1.9, -0.2]], [[0, 1, 2], [0, 3, 2], [1, 4, 2], [3, 4, 2]], M.dak);
  }
}

const delen = [
  { knoop: 'm2-voor', bag: '0014100010937450', gevel: g2 },
  { knoop: 'm3-voor', bag: '0014100010951711', gevel: g3 },
  { knoop: 'm1-voor', bag: '0014100010951710', gevel: g1 },
  { knoop: 'm4-hoek', bag: '0014100010937451', gevel: g4h },
  { knoop: 'm4-noord', bag: '0014100010937451', gevel: g4n },
  { knoop: 'mus-zuid', bag: '0014100010919599', gevel: gZ },
  { knoop: 'mus-midden', bag: '0014100010919599', gevel: gM },
  { knoop: 'mus-noord', bag: '0014100010919599', gevel: gN },
];
save('museumstraat-1', k, delen, { bron: 'docs/panden/museumstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
