// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 1 (oostelijk uiteinde, bij de Kijk in 't Jatbrug).
// Oneven (noordwand, gevels kijken naar het zuiden): 3 (grijsgroen gepleisterd, drie assen, schilddak) en 5 (gepleisterd,
// vier assen, omlijste ingang, wisteria; BAG 10,9 m). Even (zuidwand, gevels kijken naar het noorden): 4 (wederopbouw-
// achtig bakstenen blok 1940 met boogramen), 6 (rijksmonumentale baksteen, zes traveeën, crème kroonlijst) en Oude Kijk in
// 't Jatstraat 66 (mosterdgeel gepleisterd, winkelpui; oostgevel aan de Oude Kijk in 't Jatstraat). Noorderhaven 2 heeft
// geen foto's en is niet gebakken (zie docs/panden/noorderhaven-1.md).
// Bakken: node scripts/bake/noorderhaven-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/noorderhaven-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord, letters, schijf } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Opening van een venster (rechthoek of met segmentboog). */
const hole = (o) => (o.arch
  ? [[o.x - o.w / 2, o.y0], [o.x + o.w / 2, o.y0], [o.x + o.w / 2, o.y1 - o.arch], ...k.roundTop(o.x, o.y1 - o.arch, o.w, { rise: o.arch, n: 8 }).slice(1, -1).reverse(), [o.x - o.w / 2, o.y1 - o.arch]]
  : rect(o.x - o.w / 2, o.y0, o.x + o.w / 2, o.y1));
/** Venster met kozijn en witte/crème omlijsting en dorpel. */
const win = (o) => {
  const { x, y0, y1, w, fr = '262c31', glass = '2a3338', sur = null, surW = 0.1, sill = null, sillCol = sur, ...rest } = o;
  k.pane(x, y0, y1 - (o.arch || 0), w, { colour: fr, glass, frame: 0.07, arched: o.arch || 0, ...rest });
  if (sur) {
    k.mat('pleister');
    const top = o.arch ? y1 - o.arch : y1 + surW;
    k.block(x - w / 2 - surW, y0, WALL - 0.03, x - w / 2, top, WALL + 0.035, sur);
    k.block(x + w / 2, y0, WALL - 0.03, x + w / 2 + surW, top, WALL + 0.035, sur);
    if (!o.arch) k.block(x - w / 2 - surW, y1, WALL - 0.03, x + w / 2 + surW, y1 + surW, WALL + 0.035, sur);
    else k.arch(x, y1 - o.arch, w + 2 * surW, o.arch, surW, WALL - 0.03, WALL + 0.035, sur, { n: 8 });
  }
  if (sill) { k.mat('natuursteen'); k.block(x - w / 2 - surW - 0.04, y0 - 0.07, WALL - 0.04, x + w / 2 + surW + 0.04, y0, WALL + 0.09, sillCol ?? sill); }
};

// ═══════════════ Noorderhaven 3 (BAG 0014100010921078, 1650, gemeentelijk monument): grijsgroen (saliegrijs) gepleisterd
//   huis met blokvoegen, twee lagen, drie assen, schilddak. Begane grond: deur links met bovenlicht, twee hoge ramen met
//   zonwering; verdieping: drie ramen met bovenlicht; witte omlijstingen, donkere kozijnen; witte lijstgevel met brede
//   kroonlijst; donkere (bruingrijze) plint. Gezien: Commons 'Groningen - Noorderhaven 3.jpg' (hardscarf, 2018-05-12,
//   CC BY-SA 3.0), RCE 20094058/62 (1967), Mapillary 2020. Maten: foto geschaald op de BAG-breedte 6,9 m (108,7 px/m),
//   hoogte op de goot 8,76 m (3D BAG). ═══
const g3 = gevel('0014100010921078', [-406.4, -171.4], [-412.6, -168.3]);
{
  k.node('nh3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'b9b7a6', plinth: 'a29783', white: 'f3f2ee', dark: '262c31', glass: '2b343a', door: '1c2926', roof: '32343a' };
  const GY = [0.82, 3.6], UY = [4.55, 6.9];
  const ground = [{ x: s(3.26), y0: GY[0], y1: GY[1], w: 1.2, rows: 3, transom: GY[1] - 0.7, top: { cols: 2, rows: 1 } },
    { x: s(5.28), y0: GY[0], y1: GY[1], w: 1.2, rows: 3, transom: GY[1] - 0.7, top: { cols: 2, rows: 1 } }];
  const upper = [1.42, 3.29, 5.24].map((c) => ({ x: s(c), y0: UY[0], y1: UY[1], w: 1.18, cols: 2, rows: 1, transom: UY[1] - 0.75, top: { cols: 2, rows: 1 } }));
  const DOOR = { x: s(1.39), y0: 0, y1: 3.6, w: 0.98 };
  k.mat('pleister').slab(rect(L, 0.0, R, 7.18), 0, WALL, C.wall, { holes: [...ground, ...upper, DOOR].map(hole) });
  for (const o of ground) win({ ...o, fr: C.dark, glass: C.glass, sur: C.white, surW: 0.12, sill: C.white });
  for (const o of upper) win({ ...o, fr: C.dark, glass: C.glass, sur: C.white, surW: 0.12, sill: C.white });
  // deur met bovenlicht, wit omlijst; de deurstijl (boogvormig ijzerwerk) is te fijn: een kruisgevormd raampje
  k.pane(DOOR.x, 0, DOOR.y1, DOOR.w, { z: WALL - 0.03, colour: C.dark, glass: C.glass, frame: 0.07, transom: 2.75, panel: 2.7, panelColour: C.door, top: { cols: 1, rows: 1 } });
  k.mat('pleister');
  k.block(DOOR.x - DOOR.w / 2 - 0.12, 0, WALL - 0.03, DOOR.x - DOOR.w / 2, DOOR.y1 + 0.12, WALL + 0.035, C.white);
  k.block(DOOR.x + DOOR.w / 2, 0, WALL - 0.03, DOOR.x + DOOR.w / 2 + 0.12, DOOR.y1 + 0.12, WALL + 0.035, C.white);
  k.block(DOOR.x - DOOR.w / 2 - 0.12, DOOR.y1, WALL - 0.03, DOOR.x + DOOR.w / 2 + 0.12, DOOR.y1 + 0.12, WALL + 0.035, C.white);
  // plint (taupe) en witte lijstgevel: fries en kroonlijst
  k.block(L, 0, 0, R, 0.8, WALL + 0.025, C.plinth);
  k.block(L, 7.15, 0, R, 7.55, WALL + 0.035, C.white);
  k.ledge(L - 0.45, R + 0.45, 7.55, prof([[0.14, 0.08], [0.32, 0.1], [0.5, 0.25], [0.56, 0.12]]), C.white);
  k.block(L - 0.45, 7.45, 0, R + 0.45, 7.56, WALL + 0.12, C.white);
  roofBack(L - 0.3, R + 0.3, 8.1, 11.2, 2.9, C.roof, { inset: 1.3, uit: 0.56 });
}

// ═══════════════ Noorderhaven 5 (BAG 0014100010949455, 1640, RCE 18586): wit-grijs gepleisterd woonhuis, twee lagen onder
//   een zadeldak evenwijdig aan de straat, vier assen, omlijste middeningang met bovenlicht (kroonlijstje, twee gaslantaarns),
//   tweede deur aan de oostkant; wisteria over de gevel (niet nagebouwd); dakkapel boven de ingang; donkere plint. Gezien:
//   Commons 'Groningen - Noorderhaven 5-7.jpg' (hardscarf, 2018-05-12) en 'Groningen Noorderhaven 5.jpg' (CWKramer, 2010),
//   Mapillary 828829794426251 en 2805144976465123 (2020-03-20). Maten: foto op de BAG-breedte 10,9 m (64 px/m). ═══
const g5 = gevel('0014100010949455', [-412.6, -168.3], [-422.3, -163.3]);
{
  k.node('nh5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'd3cec2', plinth: '6b706c', white: 'f4f3ee', dark: '1f2a38', glass: '2a343c', door: '1b2530', cream: 'ece6d6', roof: '2f3136' };
  const UY = [3.95, 6.3], GY = [0.6, 3.15];
  const upper = [1.2, 3.25, 5.55, 8.4].map((c) => ({ x: s(c), y0: UY[0], y1: UY[1], w: 1.3, cols: 2, rows: 1, transom: UY[1] - 0.6, top: { cols: 2, rows: 1 } }));
  const ground = [1.1, 5.65, 8.55].map((c) => ({ x: s(c), y0: GY[0], y1: GY[1], w: 1.3, cols: 2, rows: 2, transom: GY[1] - 0.55, top: { cols: 4, rows: 1 } }));
  const D1 = { x: s(3.35), y0: 0, y1: 3.1, w: 1.0 }, D2 = { x: s(10.5), y0: 0, y1: 3.05, w: 0.86 };
  k.mat('pleister').slab(rect(L, 0, R, 7.08), 0, WALL, C.wall, { holes: [...upper, ...ground, D1, D2].map(hole) });
  for (const o of upper) win({ ...o, fr: C.dark, glass: C.glass, sur: C.white, surW: 0.1, sill: C.white });
  for (const o of ground) win({ ...o, fr: C.dark, glass: C.glass, sur: C.white, surW: 0.1, sill: C.white });
  // middeningang: crème omlijsting met kroonlijstje en gaslantaarns, deur met bovenlicht
  for (const [D, lant] of [[D1, true], [D2, false]]) {
    k.pane(D.x, 0, D.y1, D.w, { z: WALL - 0.03, colour: C.dark, glass: C.glass, frame: 0.07, transom: 2.35, panel: 2.3, panelColour: C.door, top: { cols: 3, rows: 1 } });
    k.mat('pleister');
    const e = lant ? 0.16 : 0.1;
    k.block(D.x - D.w / 2 - e, 0, WALL - 0.03, D.x - D.w / 2, D.y1 + e, WALL + (lant ? 0.07 : 0.035), C.cream);
    k.block(D.x + D.w / 2, 0, WALL - 0.03, D.x + D.w / 2 + e, D.y1 + e, WALL + (lant ? 0.07 : 0.035), C.cream);
    k.block(D.x - D.w / 2 - e, D.y1, WALL - 0.03, D.x + D.w / 2 + e, D.y1 + e, WALL + (lant ? 0.07 : 0.035), C.cream);
    if (lant) {
      k.ledge(D.x - D.w / 2 - 0.3, D.x + D.w / 2 + 0.3, D.y1 + e, prof([[0.1, 0.06], [0.2, 0.08], [0.26, 0.1]]), C.cream);
      k.mat('ijzer');
      for (const sg of [-1, 1]) {
        const lx = D.x + sg * (D.w / 2 + 0.55);
        k.block(lx - 0.012, 3.05, WALL, lx + 0.012, 3.2, WALL + 0.32, '1c1e20'); // beugel
        k.block(lx - 0.09, 2.78, WALL + 0.24, lx + 0.09, 3.1, WALL + 0.4, '25282b'); // lantaarn
        k.mat('neon').block(lx - 0.07, 2.82, WALL + 0.26, lx + 0.07, 3.06, WALL + 0.38, 'c9b87a');
        k.mat('ijzer');
      }
    }
  }
  k.mat('pleister');
  k.block(L, 0, 0, R, 0.4, WALL + 0.03, C.plinth);
  k.block(L, 6.95, 0, R, 7.15, WALL + 0.05, C.white);
  k.ledge(L - 0.05, R + 0.05, 7.15, prof([[0.14, 0.06], [0.28, 0.14], [0.36, 0.16]]), C.white);
  // dakkapel boven de ingang (witte wangen, vierruits raam), dak met schoorsteen
  const dx = s(3.0);
  k.block(dx - 0.78, 7.5, WALL - 0.04, dx + 0.78, 8.95, WALL + 0.34, C.white);
  k.pane(dx, 7.7, 8.7, 1.25, { z: WALL + 0.355, colour: C.white, glass: C.glass, cols: 2, rows: 1, frame: 0.06 });
  k.mat('pleister').block(dx - 0.9, 8.95, WALL - 0.04, dx + 0.9, 9.1, WALL + 0.5, C.white);
  roofBack(L - 0.05, R + 0.05, 7.4, 9.9, 3.2, C.roof, { uit: 0.38 });
  k.mat('baksteen').block(s(7.2), 8.0, -0.4, s(7.8), 10.5, 0.2, '7a3b2e');
  k.mat('natuursteen').block(s(7.14), 10.5, -0.46, s(7.86), 10.65, 0.26, 'bdb8ad');
}

// ═══════════════ Noorderhaven 6 (BAG 0014100010907035, 1850, RCE 18592): zes traveeën breed, twee lagen baksteen
//   (bruinrood met oranje strekken boven de ramen), crème kozijnen met zwarte binnenramen, ingang in de derde as met
//   crème omlijsting en gesneden deur, brede crème kroonlijst met gouden rozetten aan de uiteinden, twee evenwijdige
//   dwarse zadeldaken met dakkapel, lage smeedijzeren hekken voor de ramen. Gezien: Commons 'Groningen Noorderhaven 6.jpg'
//   (CWKramer, 2010-09-29, CC BY-SA 3.0) en RCE 20094067/68 (1967, CC BY-SA 4.0). Maten: RCE 20094067 (vrijwel frontaal) op de
//   BAG-breedte 9,5 m (74,5 px/m), kroonlijst op de goot (7,5 m). ═══
const g6 = gevel('0014100010907035', [-389.1, -108.3], [-397.2, -103.3]);
{
  k.node('nh6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8c4535', arch: 'b9553a', cream: 'e6dfc6', dark: '1b2020', glass: '2c3438', door: '15181a', roof: '3a3d42', plinth: '4a3430', gold: 'c9a43a' };
  const AX = [0, 1, 2, 3, 4, 5].map((i) => s(1.1 + i * 1.46)), WW = 0.98;
  const UY = [2.85, 5.05], GY = [0.55, 2.4], PUI = 2.75;
  const upper = AX.map((x) => ({ x, y0: UY[0], y1: UY[1], w: WW, cols: 2, rows: 2, transom: UY[1] - 0.7, top: { cols: 2, rows: 1 } }));
  const ground = [0, 1, 3, 4, 5].map((i) => ({ x: AX[i], y0: GY[0], y1: GY[1], w: WW, cols: 2, rows: 2, transom: GY[1] - 0.7, top: { cols: 2, rows: 1 } }));
  const DOOR = { x: AX[2], y0: 0, y1: 2.55, w: 0.95 };
  k.mat('baksteen').slab(rect(L, 0, R, 5.42), 0, WALL, C.brick, { holes: [...upper, ...ground, DOOR].map(hole) });
  for (const o of [...upper, ...ground]) {
    win({ ...o, fr: C.dark, glass: C.glass, sur: C.cream, surW: 0.07, sill: C.cream });
    k.mat('baksteen').block(o.x - o.w / 2 - 0.2, o.y1 + 0.07, WALL - 0.02, o.x + o.w / 2 + 0.2, o.y1 + 0.4, WALL + 0.025, C.arch); // oranje strek
  }
  // ingang: gesneden zwarte deur met bovenlicht, crème omlijsting met kroonlijstje
  k.pane(DOOR.x, 0, DOOR.y1, DOOR.w, { z: WALL - 0.03, colour: C.door, glass: C.glass, frame: 0.07, transom: 1.95, panel: 1.9, panelColour: C.door, top: { cols: 2, rows: 1 } });
  k.mat('pleister');
  k.block(DOOR.x - DOOR.w / 2 - 0.2, 0, WALL - 0.03, DOOR.x - DOOR.w / 2, DOOR.y1 + 0.25, WALL + 0.08, C.cream);
  k.block(DOOR.x + DOOR.w / 2, 0, WALL - 0.03, DOOR.x + DOOR.w / 2 + 0.2, DOOR.y1 + 0.25, WALL + 0.08, C.cream);
  k.block(DOOR.x - DOOR.w / 2 - 0.2, DOOR.y1, WALL - 0.03, DOOR.x + DOOR.w / 2 + 0.2, DOOR.y1 + 0.25, WALL + 0.08, C.cream);
  k.ledge(DOOR.x - DOOR.w / 2 - 0.32, DOOR.x + DOOR.w / 2 + 0.32, DOOR.y1 + 0.25, prof([[0.12, 0.05], [0.2, 0.08]]), C.cream);
  k.mat('natuursteen').block(DOOR.x - 0.7, 0, WALL, DOOR.x + 0.7, 0.1, WALL + 0.45, '8a8780'); // stoepje
  k.mat('baksteen').block(L, 0, 0, R, 0.35, WALL + 0.03, C.plinth);
  // kroonlijst: crème fries en brede lijst; gouden rozetten aan de uiteinden
  k.mat('pleister');
  k.block(L, 5.42, 0, R, 6.5, WALL + 0.06, C.cream);
  k.ledge(L - 0.06, R + 0.06, 6.5, prof([[0.14, 0.08], [0.26, 0.1], [0.4, 0.14], [0.5, 0.12], [0.56, 0.06]]), C.cream);
  k.mat('neon');
  schijf(k, L + 0.12, 5.95, WALL + 0.075, 0.17, C.gold, 0.02, 12);
  schijf(k, R - 0.12, 5.95, WALL + 0.075, 0.17, C.gold, 0.02, 12);
  // dak (twee evenwijdige dwarse zadeldaken) met dakkapel van vier ruiten
  roofBack(L - 0.05, R + 0.05, 7.1, 12.3, 4.0, C.roof, { uit: 0.58 });
  const dk = s(3.8);
  k.mat('pleister').block(dk - 1.15, 7.2, WALL + 0.05, dk + 1.15, 8.95, WALL + 0.82, C.cream);
  k.pane(dk, 7.45, 8.6, 1.9, { z: WALL + 0.83, colour: C.cream, glass: C.glass, cols: 4, rows: 1, frame: 0.05 });
  k.block(dk - 1.25, 8.95, WALL, dk + 1.25, 9.15, WALL + 1.0, C.cream);
  // lage smeedijzeren hekken voor de ramen (voortuin, 0,45 m vóór de gevel)
  k.mat('ijzer');
  const fz = WALL + 0.5, fy = 0.9;
  k.block(L, fy - 0.03, fz - 0.012, R, fy, fz + 0.012, '15181a');
  k.block(L, 0.18, fz - 0.012, R, 0.2, fz + 0.012, '15181a');
  for (let x = L + 0.1; x < R; x += 0.28) if (Math.abs(x - DOOR.x) > 0.75) k.block(x - 0.01, 0.2, fz - 0.01, x + 0.01, fy, fz + 0.01, '15181a');
}

// ═══════════════ Noorderhaven 4, 4a, 4b, 4c (BAG 0014100010928101, 1940): bakstenen blok, hoge begane grond (4,7 m, donkere
//   plint met oranje klinkerbanden, zwarte dubbele deuren, ingang met zesruits bovenlicht en deurbellen) en twee lagen
//   met brede segmentboogramen in crème kozijnen. Gezien alleen schuin en van een stukje: Commons 'Groningen Noorderhaven
//   6.jpg' (links) en RCE 20094067 (1967). Verdeling (twee assen), dakopbouw en bovenste laag geschat; goot 12,8 m (3D BAG). ═══
const g4 = gevel('0014100010928101', [-383.3, -111.8], [-389.1, -108.3]);
{
  k.node('nh4-voor');
  const W = g4.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '87463a', dark: '4a302b', stripe: 'b5603d', cream: 'ece6d4', black: '181a1c', glass: '2c3438', roof: '3a3430' };
  const A = [2.6, 5.3];
  const f1 = A.map((x) => ({ x, y0: 6.1, y1: 9.7, w: 1.85, arch: 0.45, cols: 2, rows: 3, transom: 8.9, top: { cols: 2, rows: 1 } }));
  const f2 = A.map((x) => ({ x, y0: 10.65, y1: 12.35, w: 1.85, arch: 0.3, cols: 2, rows: 2 }));
  const GARAGE = { x: s(1.6), y0: 0, y1: 4.1, w: 3.0 }, DOOR = { x: s(5.3), y0: 0, y1: 3.4, w: 1.1 };
  k.mat('baksteen').slab(rect(L, 0, R, 12.8), 0, WALL, C.brick, { holes: [...f1, ...f2].map((o) => hole({ ...o, x: s(o.x) })).concat([hole(GARAGE), hole(DOOR)]) });
  for (const o of [...f1, ...f2]) win({ ...o, x: s(o.x), fr: C.cream, glass: C.glass, sur: null, sill: C.cream, sillCol: 'cfc8b4', surW: 0.1 });
  // donkere plint met oranje klinkerbanden
  k.mat('baksteen').block(L, 0, 0, R, 4.7, WALL + 0.025, C.dark);
  for (let y = 0.6; y < 4.6; y += 0.5) k.block(L, y, 0, R, y + 0.07, WALL + 0.04, C.stripe);
  k.block(L, 4.7, 0, R, 4.85, WALL + 0.08, C.cream);
  // zwarte dubbele deuren en ingang
  k.pane(GARAGE.x, 0, GARAGE.y1, GARAGE.w, { z: WALL - 0.03, colour: C.black, glass: '1a1d20', frame: 0.08, cols: 2, rows: 1, panel: 2.7, panelColour: C.black, top: { cols: 4, rows: 1 }, transom: 2.8 });
  k.pane(DOOR.x, 0, DOOR.y1, DOOR.w, { z: WALL - 0.03, colour: C.black, glass: C.glass, frame: 0.07, transom: 2.55, panel: 1.5, panelColour: C.black, cols: 2, rows: 3, top: { cols: 3, rows: 2 } });
  // brede dakrand en dak
  k.mat('pleister').block(L, 12.3, 0, R, 12.8, WALL + 0.1, C.cream);
  k.ledge(L - 0.05, R + 0.05, 12.8, prof([[0.14, 0.06], [0.28, 0.1]]), C.cream);
  roofBack(L, R, 13.0, 15.4, 2.4, C.roof, { uit: 0.3, inset: 0.6 });
}

// ═══════════════ Oude Kijk in 't Jatstraat 66 (BAG 0014100010956475, hoek Noorderhaven; 3D BAG: 'Oude Kijk in 't Jatstraat 64,
//   66'): mosterdgeel gepleisterde lijstgevel aan de Oude Kijk in 't Jatstraat (oostmuur van het BAG-pand, 6,1 m, drie
//   assen), antracietgrijze winkelpui met pilasters en kroonlijst, crème omlijste ramen, crème kroonlijst, dak met schoorsteen;
//   nu Vin Natuur (OSM: shop=wine; op de foto van 2014 stond de winkel leeg). Gezien: Commons 'Groningen - Oude Kijk in 't
//   Jatstraat 66.jpg' (Hardscarf, 2014-04-11, CC BY-SA 3.0 nl), schuin van links onder (verhoudingen herberekend). ═══
const g66 = gevel('0014100010956475', [-365.1, -114.5], [-367.9, -119.9]);
{
  k.node('ok66-voor');
  const W = g66.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'd6a72c', pui: '3c4348', cream: 'eadfc2', dark: '20272c', glass: '2b343a', roof: '33353a', stone: '8c887e' };
  const AX = [1.25, 3.05, 4.85];
  const F1 = [4.35, 6.65], F2 = [7.35, 8.55], TOP = 9.2;
  const w1 = AX.map((x) => ({ x: s(x), y0: F1[0], y1: F1[1], w: 1.05, cols: 2, rows: 2, transom: F1[1] - 0.6, top: { cols: 2, rows: 1 } }));
  const w2 = AX.map((x) => ({ x: s(x), y0: F2[0], y1: F2[1], w: 0.9, cols: 2, rows: 1 }));
  k.mat('pleister').slab(rect(L, 3.7, R, TOP), 0, WALL, C.wall, { holes: [...w1, ...w2].map(hole) });
  for (const o of [...w1, ...w2]) win({ ...o, fr: C.dark, glass: C.glass, sur: C.cream, surW: 0.1, sill: C.cream });
  // winkelpui: pilasters, kroonlijst, etalage links, glazen deur, etalage rechts, onderpaneel
  k.mat('schrijnwerk');
  const PW = 0.5;
  k.block(L, 0, 0, s(PW), 3.7, WALL + 0.12, C.pui);
  k.block(s(W - PW), 0, 0, R, 3.7, WALL + 0.12, C.pui);
  k.block(L, 3.45, 0, R, 3.85, WALL + 0.16, C.pui);
  k.ledge(L - 0.02, R + 0.02, 3.85, prof([[0.08, 0.06], [0.2, 0.1]]), C.pui);
  k.block(s(PW), 0, 0, s(W - PW), 0.9, WALL + 0.04, C.pui);
  k.pane(s(1.3), 0.9, 3.45, 1.4, { z: WALL - 0.02, colour: C.pui, glass: '3a444a', frame: 0.05 });
  k.pane(s(2.5), 0.0, 3.45, 0.85, { z: WALL - 0.02, colour: C.pui, glass: '3a444a', frame: 0.05, transom: 2.7, panel: 0.9, panelColour: C.pui, top: { cols: 1, rows: 1 } });
  k.pane(s(4.0), 0.9, 3.45, 1.55, { z: WALL - 0.02, colour: C.pui, glass: '3a444a', frame: 0.05 });
  merkBord(k, 'Vin Natuur', { x: s(W / 2), y: 3.55, z: WALL + 0.16, w: W - 1.2, h: 0.27, tekst: 'VIN NATUUR', bg: C.pui, fg: 'efe6cf', font: 'archivo', bord: false, frac: 0.8 });
  k.mat('pleister');
  // crème fries en kroonlijst, dak met schoorsteen
  k.block(L, 8.75, 0, R, TOP, WALL + 0.05, C.cream);
  k.ledge(L - 0.05, R + 0.05, TOP, prof([[0.1, 0.06], [0.22, 0.14], [0.34, 0.2]]), C.cream);
  roofBack(L, R, TOP + 0.4, TOP + 2.3, 3.0, C.roof, { uit: 0.38, inset: 0.4 });
  k.mat('baksteen').block(s(0.7), TOP + 0.5, -0.3, s(1.1), TOP + 2.55, 0.1, '7d6a5d');
  k.block(s(0.65), TOP + 2.55, -0.35, s(1.15), TOP + 2.67, 0.15, 'a29d93');
  k.mat('pleister');
  for (let x = L + 0.12; x < R; x += 0.24) k.block(x - 0.05, TOP - 0.22, WALL + 0.05, x + 0.05, TOP - 0.1, WALL + 0.16, C.cream); // tandlijst
}

save('noorderhaven-1', k, [
  { knoop: 'nh3-voor', bag: '0014100010921078', gevel: g3 },
  { knoop: 'nh5-voor', bag: '0014100010949455', gevel: g5 },
  { knoop: 'nh6-voor', bag: '0014100010907035', gevel: g6 },
  { knoop: 'nh4-voor', bag: '0014100010928101', gevel: g4 },
  { knoop: 'ok66-voor', bag: '0014100010956475', gevel: g66 },
], { bron: 'docs/panden/noorderhaven-1.md', append: true });
for (const [n, g] of Object.entries({ g3, g5, g6, g4, g66 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(2)).join(','));
