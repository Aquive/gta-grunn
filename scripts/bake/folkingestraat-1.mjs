// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Folkingestraat, plak 1 (noordelijk stuk, Vismarkt → Haddingedwarsstraat). Westwand (oneven, gevels kijken naar het O):
// 3 (grijs-blauw gepleisterd, twee lagen), 5 (idem met crème omlijstingen, etalage + rondboogdeur), 7 (witte houten
// pilasterpui, donkere baksteen erboven), 9 (rode baksteen met ruitmozaïek, glazen pui). Oostwand (kijkt naar het W):
// Vismarkt 56 (944521, lage baksteenmuur met bakgoot op klossen) en Folkingestraat 2-aa (idem, lamellendeur).
// Projectregel (2026-12): echte zaaknamen zoals op de foto (of OSM als die recenter is), in huiskleur; logo's als eenvoudige vorm.
// Bakken: node scripts/bake/folkingestraat-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/folkingestraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat, y = hoogte.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

/** Bakgoot op klossen (houten overstek) langs een lage baksteenmuur: lijst + klosjes om de `step` m. */
function bakgoot(L, R, y, s, { step = 0.9, col = 'a89c7c', kloscol = '968a6c' } = {}) {
  k.mat('schrijnwerk').ledge(L - 0.04, R + 0.04, y, prof([[0.1, 0.1], [0.18, 0.2]]), col);
  for (let x = step / 2; x < R - L - 0.2; x += step) k.block(s(x) - 0.035, y - 0.3, 0, s(x) + 0.035, y, WALL + 0.17, kloscol);
}

// ── Folkingestraat 3, 3a (BAG 0014100010927698): klein gepleisterd pand, twee bouwlagen, 4,4 m. Pui: donkerblauwe deur met
//    crème omlijsting rechts (Mapillary 792959648009938, 486114505972740: alleen de rand van het beeld); verder geschat naar
//    nr. 5 (zelfde grijsblauw met crème omlijstingen). OSM: café (2024), geen naam. ──
const g3 = gevel('0014100010927698', [-159.6, 326], [-161.4, 322]);
{
  k.node('f3-voor');
  const W = g3.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: '8b8ea3', trim: 'dcd5bb', frame: 'dcd5bb', glass: '2b3238', door: '1b2535', plint: '1f2022' };
  const PUI = 3.6, F1 = [4.1, 6.4], CB = 7.1, AX = [1.4, 3.0];
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: AX.map((x) => rect(s(x) - 0.5, F1[0], s(x) + 0.5, F1[1])) });
  for (const x of AX) {
    k.pane(s(x), F1[0], F1[1], 1.0, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.55, frame: 0.07 });
    k.mat('pleister');
    k.block(s(x) - 0.64, F1[0] - 0.1, 0, s(x) + 0.64, F1[0], WALL + 0.08, C.trim);
    k.block(s(x) - 0.62, F1[1], 0, s(x) + 0.62, F1[1] + 0.2, WALL + 0.08, C.trim);
    for (const sx of [-1, 1]) k.block(s(x) + sx * 0.55 - 0.07, F1[0], 0, s(x) + sx * 0.55 + 0.07, F1[1], WALL + 0.06, C.trim);
  }
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.12, 0.1], [0.3, 0.2], [0.45, 0.3]]), C.trim);
  k.mat('dak').add([[L, CB + 0.5, WALL + 0.3], [R, CB + 0.5, WALL + 0.3], [R, 8.4, WALL - 1.0], [L, 8.4, WALL - 1.0], [L, CB + 0.5, -3.0], [R, CB + 0.5, -3.0]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], '3d3a3a');
  // pui: crème fries, zwarte plint, donkerblauwe deur (rechts) met crème omlijsting, etalageraam links
  k.mat('pleister').block(L, 3.0, 0, R, PUI, WALL + 0.12, C.trim);
  k.block(R - 0.4, 0, 0, R, 3.0, WALL + 0.1, C.trim);
  k.mat('natuursteen').block(L, 0, 0, R, 0.7, WALL + 0.07, C.plint);
  k.mat('schrijnwerk');
  k.pane(s(1.0), 0.75, 2.95, 1.6, { z: WALL - 0.02, colour: C.trim, glass: '3a4247', frame: 0.07, cols: 2, transom: 2.4 });
  k.pane(s(2.9), 0.05, 2.95, 1.1, { z: WALL - 0.04, colour: C.door, glass: '1e2630', frame: 0.07, panel: 1.0, panelColour: C.door, transom: 2.4 });
}

// ── Folkingestraat 5, 5a (BAG 0014100010910974): grijsblauw gepleisterd (lavendelgrijs) pand met crème omlijstingen, twee
//    verdiepingen boven een etalagepui met crème fries en kroonlijst; links smalle donkere deur, midden etalage (witte
//    vakkenkast), rechts rondboogdeur met kantelicht en crème pilaster met huisnummers; rechtsonder crème touwpilaster.
//    Maten: Mapillary 792959648009938 / 315823786734172 / 2949117335410191 (2020), 9,3 m rooilijn. Naam: in 2020 'ascoli'
//    (blauwe kleine letters op het glas, ruitvormig bord); OSM 2026 (mei): Lily & Rose (gift) → die naam, huisstijl geschat. ──
const g5 = gevel('0014100010910974', [-155.7, 334.4], [-159.6, 326]);
{
  k.node('f5-voor');
  const W = g5.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: '8d90a6', trim: 'dcd5bb', glass: '2c343a', frame: 'dcd5bb', door: '1b2535', plint: '1f2022', roof: '3a3a3d' };
  const PUI = 4.2, F1 = [4.7, 7.1], F2 = [7.55, 9.1], CB = 9.7, AX = [1.45, 3.9, 6.35], WW = 1.1;
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: AX.flatMap((x) => [rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1]), rect(s(x) - WW / 2 + 0.05, F2[0], s(x) + WW / 2 - 0.05, F2[1])]) });
  for (const x of AX) {
    k.pane(s(x), F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.6, frame: 0.07 });
    k.pane(s(x), F2[0], F2[1], WW - 0.1, { colour: C.frame, glass: C.glass, cols: 2, transom: F2[1] - 0.45, frame: 0.07 });
    k.mat('pleister');
    for (const [F, w] of [[F1, WW], [F2, WW - 0.1]]) {
      for (const sx of [-1, 1]) k.block(s(x) + sx * (w / 2 + 0.1) - 0.1, F[0] - 0.05, 0, s(x) + sx * (w / 2 + 0.1) + 0.1, F[1] + 0.12, WALL + 0.07, C.trim);
      k.block(s(x) - w / 2 - 0.34, F[1], 0, s(x) + w / 2 + 0.34, F[1] + 0.26, WALL + 0.1, C.trim);
      k.block(s(x) - w / 2 - 0.26, F[0] - 0.14, 0, s(x) + w / 2 + 0.26, F[0], WALL + 0.09, C.trim);
    }
  }
  k.mat('pleister').ledge(L - 0.05, R + 0.05, CB, prof([[0.12, 0.1], [0.3, 0.2], [0.5, 0.3], [0.62, 0.34]]), C.trim);
  k.mat('dak').add([[L, CB + 0.62, WALL + 0.34], [R, CB + 0.62, WALL + 0.34], [R, 11.0, WALL - 1.0], [L, 11.0, WALL - 1.0], [L, CB + 0.62, -3.5], [R, CB + 0.62, -3.5]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C.roof);
  // pui: crème fries met kroonlijst, zwarte plint, smalle deur, etalage, rondboogdeur, pilaster met nummers, touwpilaster
  k.mat('pleister');
  k.block(L, 3.6, 0, R, PUI, WALL + 0.14, C.trim);
  k.ledge(L - 0.03, R + 0.03, PUI, prof([[0.1, 0.06], [0.2, 0.12]]), C.trim);
  k.block(s(0.0), 0.8, 0, s(0.2), 3.6, WALL + 0.12, C.trim);
  k.block(s(1.3), 0.8, 0, s(1.42), 3.6, WALL + 0.1, C.trim);
  k.block(s(5.3), 0.8, 0, s(5.42), 3.6, WALL + 0.1, C.trim);
  k.block(s(7.1), 0.8, 0, s(8.0), 3.6, WALL + 0.1, C.trim); // brede pilaster met huisnummers
  k.block(s(8.0), 0.8, 0, R, 3.6, WALL + 0.1, '7e8197'); // grijze strook
  k.block(s(8.8), 0, 0, R - 0.05, 3.6, WALL + 0.12, C.trim); // touwpilaster
  k.mat('natuursteen').block(L, 0, 0, R, 0.85, WALL + 0.1, C.plint);
  k.mat('schrijnwerk');
  k.pane(s(0.75), 0.9, 3.55, 0.7, { z: WALL - 0.02, colour: C.door, glass: '1e2630', frame: 0.06, panel: 2.2, panelColour: C.door });
  k.pane(s(3.35), 0.9, 3.55, 3.8, { z: WALL - 0.02, colour: C.frame, glass: '56626a', frame: 0.06, cols: 3, transom: 3.0 });
  const arcRise = 0.45;
  k.pane(s(6.2), 0.05, 3.55, 1.5, { z: WALL - 0.04, colour: C.door, glass: '27323a', frame: 0.08, panel: 1.05, panelColour: C.door, transom: 2.55, arched: arcRise });
  // naam op de crème fries (OSM 2026: Lily & Rose; huisstijl geschat: wijnrood, schreef)
  merkBord(k, 'Lily & Rose', { x: s(3.35), y: 3.62, z: WALL + 0.14, w: 2.8, h: 0.36, tekst: 'Lily & Rose', bord: false, fg: '8c3550', font: 'playfair', depth: 0.02 });
}

// ── Folkingestraat 7, 7a (BAG 0014100010906587): witte houten (gietijzeren) pilasterpui met geprofileerde
//    entablementlijst, grijsblauwe paneelplint, etalage links en donkergroene deur met kantelicht rechts; erboven donkere
//    baksteen met crème omlijste vensters en kroonlijst. Maten: Mapillary 315823786734172 / 159839379410310 / 479532563258326,
//    BAG 5,6 m. OSM 2026: Your Fashion Finds (kleding/gift): naam geschat. ──
const g7 = gevel('0014100010906587', [-153.5, 339.5], [-155.7, 334.4]);
{
  k.node('f7-voor');
  const W = g7.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '582c25', white: 'dedad0', plint: '747c88', trim: 'dcd5c0', frame: 'e6e2d6', glass: '2c3338', door: '24362c', roof: '3a3a3d' };
  const PUI = 4.0, F1 = [4.5, 6.9], F2 = [7.4, 9.0], CB = 9.55, AX = [1.4, 4.1], WW = 1.05;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: AX.flatMap((x) => [rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1]), rect(s(x) - WW / 2 + 0.05, F2[0], s(x) + WW / 2 - 0.05, F2[1])]) });
  for (const x of AX) {
    k.pane(s(x), F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.55, frame: 0.07 });
    k.pane(s(x), F2[0], F2[1], WW - 0.1, { colour: C.frame, glass: C.glass, cols: 2, transom: F2[1] - 0.45, frame: 0.07 });
    k.mat('pleister');
    for (const [F, w] of [[F1, WW], [F2, WW - 0.1]]) {
      for (const sx of [-1, 1]) k.block(s(x) + sx * (w / 2 + 0.08) - 0.08, F[0], 0, s(x) + sx * (w / 2 + 0.08) + 0.08, F[1] + 0.1, WALL + 0.05, C.trim);
      k.block(s(x) - w / 2 - 0.2, F[1], 0, s(x) + w / 2 + 0.2, F[1] + 0.22, WALL + 0.08, C.trim);
      k.block(s(x) - w / 2 - 0.2, F[0] - 0.12, 0, s(x) + w / 2 + 0.2, F[0], WALL + 0.07, C.trim);
    }
  }
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.12, 0.08], [0.3, 0.16], [0.46, 0.24]]), C.trim);
  k.mat('dak').add([[L, CB + 0.46, WALL + 0.24], [R, CB + 0.46, WALL + 0.24], [R, 11.2, WALL - 1.0], [L, 11.2, WALL - 1.0], [L, CB + 0.46, -3.5], [R, CB + 0.46, -3.5]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C.roof);
  // pui: witte houten pilasters (op voeten) en entablement met geprofileerde lijst, grijsblauwe panelen eronder
  k.mat('schrijnwerk');
  k.block(L, 3.45, 0, R, PUI, WALL + 0.2, C.white);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, PUI, prof([[0.1, 0.1], [0.2, 0.24], [0.3, 0.34]]), C.white);
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.0, 0.42], [0.5, 0.82], [3.1, 3.55], [4.7, 5.25], [5.25, W]]) {
    k.block(s(a), 0, 0, s(b), 3.45, WALL + 0.16, C.white);
    k.block(s(a) - 0.04, 0, 0, s(b) + 0.04, 0.45, WALL + 0.2, C.plint);
    k.block(s(a) - 0.05, 3.15, 0, s(b) + 0.05, 3.45, WALL + 0.22, C.white); // kapiteel
  }
  k.block(s(0.82), 0, 0, s(3.1), 0.95, WALL + 0.06, C.plint); // paneelplint onder de etalage
  k.mat('schrijnwerk');
  k.pane(s(1.96), 0.95, 3.1, 2.2, { z: WALL - 0.02, colour: C.white, glass: '5a6268', frame: 0.07, cols: 2, transom: 2.7 });
  k.pane(s(4.12), 0.05, 3.4, 1.15, { z: WALL - 0.04, colour: C.door, glass: '2a3a30', frame: 0.07, panel: 1.1, panelColour: C.door, transom: 2.7 });
  merkBord(k, 'Your Fashion Finds', { x: s(1.96), y: 3.5, z: WALL + 0.2, w: 2.6, h: 0.4, tekst: 'Your Fashion Finds', bord: false, fg: '3b3a38', font: 'archivo', depth: 0.015 });
}

// ── Folkingestraat 9, 9a, 9b, 9c; Praediniussingel 8; Aweg 2b (BAG 0014100010955978): hoekpand van rode baksteen, plint van
//    donker natuursteen (grijs), borstweringen met mozaïek van ruiten (oranje, bruin, crème), crème lijsten; links (zuid) een
//    donkere deur en twee hoge vensters, rechts (noord) een glazen pui met houten stijlen en roestvrijstalen deurgrepen
//    (Mapillary 1607790532751914, 377848613550430, 159839379410310). OSM: Willem Tredgett (juwelier, 2023), De Holm (9b).
//    Verdiepingen erboven geschat; maten 10,0 m rooilijn (BAG), hoogte uit BAG (13,2 m) + 0,6. ──
const g9 = gevel('0014100010955978', [-149.3, 349.4], [-153.2, 340.2]);
{
  k.node('f9-voor');
  const W = g9.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '70372a', band: '4b2a24', cream: 'd9ccaa', plint: '2c3033', glass: '2d3a40', frame: 'e8e2d0', door: '1c2023', diaO: '9a4a30', diaB: '4a3b3a', diaC: 'cdc3a4', wood: '7a6850', roof: '3a3a3d' };
  const PLINT = 0.8, SILL = 1.45, F0 = [SILL + 0.1, 3.95], LINT = 4.35, F1 = [4.95, 7.1], F2 = [7.95, 10.1], F3 = [10.95, 12.55], CB = 13.6;
  const winA = 3.0, winB = 5.25, WW = 1.2, DOOR = 1.05, puiX0 = 6.6, puiX1 = 9.1;
  const holes = [];
  for (const x of [winA, winB]) holes.push(rect(s(x) - WW / 2, F0[0], s(x) + WW / 2, F0[1]), rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1]));
  // boven de pui: bakstenen borstwering met twee brede vensters per verdieping
  const puiAx = [(puiX0 + puiX1) / 2 - 0.85, (puiX0 + puiX1) / 2 + 0.85];
  for (const x of puiAx) holes.push(rect(s(x) - 0.55, F1[0], s(x) + 0.55, F1[1]));
  for (const x of [winA, winB, ...puiAx]) holes.push(rect(s(x) - 0.55, F2[0], s(x) + 0.55, F2[1]), rect(s(x) - 0.5, F3[0], s(x) + 0.5, F3[1]));
  // bakstenen muur (boven de plint); de pui en de deur worden later vooraan gezet, daarom bovenwand over de volle hoogte
  k.mat('baksteen').slab(rect(L, PLINT, R, CB), 0, WALL, C.brick, { holes: [
    ...holes,
    rect(s(0.5), PLINT, s(0.5 + DOOR), 3.95), // deur
    rect(s(puiX0), PLINT + 0.05, s(puiX1), 3.95), // glazen pui
  ] });
  k.mat('natuursteen').block(L, 0, 0, R, PLINT, WALL + 0.1, C.plint);
  // ruitmozaïek: borstweringen onder de vensters en op de penanten
  const mozaiek = (x0, x1, y0, y1) => {
    k.mat('pleister');
    const p = 0.36, r = p / 2 - 0.015;
    for (let j = 0; y0 + (j + 0.5) * p * 0.5 + r * 0.5 < y1; j++) {
      const cy = y0 + (j + 0.5) * p * 0.5 + r * 0.5;
      for (let i = 0; ; i++) {
        const cx = x0 + p * 0.5 + i * p + (j % 2 ? p / 2 : 0);
        if (cx + r > x1) break;
        const col = (i + j) % 3 === 0 ? C.diaC : (i + j) % 3 === 1 ? C.diaO : C.diaB;
        k.add([[s(cx), cy - r, WALL + 0.012], [s(cx) + r, cy, WALL + 0.012], [s(cx), cy + r, WALL + 0.012], [s(cx) - r, cy, WALL + 0.012]], [[0, 1, 2, 3]], col);
      }
    }
  };
  mozaiek(0.0, 0.5, PLINT, SILL);
  mozaiek(winA - WW / 2 - 0.05, winA + WW / 2 + 0.05, PLINT, SILL);
  mozaiek(winB - WW / 2 - 0.05, winB + WW / 2 + 0.05, PLINT, SILL);
  mozaiek(puiX0 - 0.8, puiX0, PLINT, 3.9);
  mozaiek(puiX1, W, PLINT, 3.9);
  // vensters met crème omlijsting
  const raam = (x, F, w, cols, extra = true) => {
    k.pane(s(x), F[0], F[1], w, { colour: C.frame, glass: C.glass, cols, transom: F[1] - 0.6, frame: 0.07 });
    if (extra) {
      k.mat('pleister');
      for (const sx of [-1, 1]) k.block(s(x) + sx * (w / 2 + 0.07) - 0.07, F[0], 0, s(x) + sx * (w / 2 + 0.07) + 0.07, F[1] + 0.06, WALL + 0.05, C.cream);
      k.block(s(x) - w / 2 - 0.22, F[0] - 0.12, 0, s(x) + w / 2 + 0.22, F[0], WALL + 0.09, C.cream); // dorpel
      k.block(s(x) - w / 2 - 0.12, F[1], 0, s(x) + w / 2 + 0.12, F[1] + 0.18, WALL + 0.07, C.cream);
    }
  };
  for (const x of [winA, winB]) { raam(x, F0, WW, 2); raam(x, F1, WW, 2); }
  for (const x of puiAx) raam(x, F1, 1.1, 2);
  for (const x of [winA, winB, ...puiAx]) { raam(x, F2, 1.1, 2); raam(x, F3, 1.0, 2); }
  // lijsten: waterlijst/hoofdlijst op de eerste bouwlaag, kroonlijst
  k.mat('pleister');
  k.block(L, LINT - 0.2, 0, R, LINT, WALL + 0.1, C.cream);
  k.ledge(L - 0.03, R + 0.03, LINT, prof([[0.1, 0.08], [0.2, 0.14]]), C.cream);
  k.block(L, 7.55, 0, R, 7.7, WALL + 0.05, C.cream);
  k.block(L, 10.55, 0, R, 10.7, WALL + 0.05, C.cream);
  k.ledge(L - 0.04, R + 0.04, CB, prof([[0.12, 0.08], [0.3, 0.16], [0.46, 0.26]]), C.cream);
  k.mat('dak').add([[L, CB + 0.46, WALL + 0.26], [R, CB + 0.46, WALL + 0.26], [R, 15.0, WALL - 1.0], [L, 15.0, WALL - 1.0], [L, CB + 0.46, -3.5], [R, CB + 0.46, -3.5]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C.roof);
  // deur (donker, kantelicht, crème omlijsting)
  k.mat('schrijnwerk');
  k.pane(s(0.5 + DOOR / 2), 0.05, 3.95, DOOR, { z: WALL - 0.04, colour: C.door, glass: '1e2528', frame: 0.07, panel: 1.1, panelColour: C.door, transom: 3.2 });
  k.mat('pleister');
  for (const sx of [-1, 1]) k.block(s(0.5 + DOOR / 2) + sx * (DOOR / 2 + 0.08) - 0.08, PLINT, 0, s(0.5 + DOOR / 2) + sx * (DOOR / 2 + 0.08) + 0.08, 3.95, WALL + 0.05, C.cream);
  k.block(s(0.5) - 0.25, 3.95, 0, s(0.5 + DOOR) + 0.25, 4.15, WALL + 0.08, C.cream);
  // glazen pui: houten stijlen en regels, groot glas, stalen deurgrepen
  k.mat('schrijnwerk');
  k.pane(s((puiX0 + puiX1) / 2), PLINT + 0.05, 3.95, puiX1 - puiX0, { z: WALL - 0.03, colour: C.wood, glass: '3b4a52', frame: 0.1, cols: 2, transom: 3.2, top: { cols: 4, rows: 1 } });
  k.mat('ijzer');
  for (const dx of [-0.05, 0.05]) k.block(s((puiX0 + puiX1) / 2) + dx - 0.015, 0.9, WALL + 0.02, s((puiX0 + puiX1) / 2) + dx + 0.015, 2.1, WALL + 0.07, '9aa2a6');
  merkBord(k, 'Willem Tredgett', { x: s((puiX0 + puiX1) / 2), y: 3.45, z: WALL + 0.06, w: 2.3, h: 0.3, tekst: 'Willem Tredgett', bord: false, fg: 'c9a44a', font: 'playfair', depth: 0.012 });
}

// ════════════════════════════ oostwand (kijkt naar het westen) ════════════════════════════

// ── Vismarkt 56 / Folkingestraat zijde (BAG 0014100010944521, rijksmonument 18726): lage baksteenmuur van 15,4 m met vier
//    traveeën kleine hoge ramen onder een bakgoot op klossen, onderaan een natuurstenen plint; het diep onderkelderde pand
//    heeft verdieping en lage zolder onder een zadeldak met voorschild (RCE). Maten: Mapillary 223320822540209,
//    479532563258326, 792959648009938 (2020); goothoogte ~4,5 m op de foto, BAG-nok 10,3 m (dak erachter). ──
const g56 = gevel('0014100010944521', [-156.5, 315.8], [-150.3, 329.9]);
{
  k.node('vm56-zij');
  const W = g56.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '6f3626', plint: '56524c', shut: '2c382e', pipe: '6d7074' };
  const CBH = 4.55, WN = [1.9, 5.75, 9.6, 13.45];
  k.mat('baksteen').slab(rect(L, 0.5, R, CBH), 0, WALL, C.brick, { holes: WN.map((x) => rect(s(x) - 0.28, 3.25, s(x) + 0.28, 3.95)) });
  for (const x of WN) {
    k.pane(s(x), 3.25, 3.95, 0.56, { z: WALL - 0.04, colour: C.shut, glass: '1d2326', frame: 0.06, cols: 1 });
    k.mat('natuursteen').block(s(x) - 0.36, 3.17, 0, s(x) + 0.36, 3.25, WALL + 0.06, '8a847a');
  }
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.06, C.plint);
  // blinde spitse nis bij het noordeinde (zoals op de foto) en een kleine kelderluik-rooster
  k.mat('baksteen').block(s(0.45), 0.5, WALL, s(0.8), 2.5, WALL + 0.025, '6d3427');
  bakgoot(L, R, CBH, s);
  // regenpijp
  k.mat('ijzer').rod([s(7.7), 0.2, WALL + 0.06], [s(7.7), CBH - 0.1, WALL + 0.06], 0.05, C.pipe, { n: 8 });
  // dak: zadeldak met voorschild (hoge nok achter): schuin vlak naar achteren
  k.mat('dak').add([[L, CBH + 0.3, WALL + 0.42], [R, CBH + 0.3, WALL + 0.42], [R, 7.4, WALL - 2.2], [L, 7.4, WALL - 2.2], [L, CBH + 0.3, -3.5], [R, CBH + 0.3, -3.5]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], '4a3b3a');
}

// ── Folkingestraat 2-aa (BAG 0014100010905388): lage baksteenschuur van 7,5 m, bakgoot op klossen, in het zuidstuk een
//    donkergroene lamellendeur (nutsruimte) en twee kleine ramen; platte aflopende dak. Maten: Mapillary 881518805730678,
//    4654499854576861, 792959648009938 (2020), BAG-hoogte 5,1 m (goot ~4,3 m op de foto). ──
const g2 = gevel('0014100010905388', [-150.3, 329.9], [-147.3, 336.8]);
{
  k.node('f2aa-voor');
  const W = g2.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '6f3626', plint: '56524c', lam: '2d382f' };
  const CBH = 4.3;
  k.mat('baksteen').slab(rect(L, 0.4, R, CBH), 0, WALL, C.brick, { holes: [rect(s(1.4), 3.05, s(1.9), 3.7), rect(s(6.0), 3.05, s(6.5), 3.7), rect(s(3.55), 0.4, s(4.75), 2.75)] });
  k.pane(s(1.65), 3.05, 3.7, 0.5, { z: WALL - 0.04, colour: '2c382e', glass: '1d2326', frame: 0.05 });
  k.pane(s(6.25), 3.05, 3.7, 0.5, { z: WALL - 0.04, colour: '2c382e', glass: '1d2326', frame: 0.05 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.4, WALL + 0.06, C.plint);
  // lamellendeur: donkergroen kozijn met horizontale lamellen
  k.mat('ijzer');
  k.block(s(3.5), 0.0, WALL - 0.05, s(4.8), 2.8, WALL + 0.03, C.lam);
  for (let y = 0.15; y < 2.7; y += 0.1) k.block(s(3.55), y, WALL + 0.03, s(4.75), y + 0.035, WALL + 0.06, '1f2922');
  bakgoot(L, R, CBH, s);
  k.mat('ijzer').rod([s(2.8), 0.2, WALL + 0.06], [s(2.8), CBH - 0.1, WALL + 0.06], 0.05, '6d7074', { n: 8 });
  k.mat('dak').add([[L, CBH + 0.2, WALL + 0.42], [R, CBH + 0.2, WALL + 0.42], [R, 5.0, WALL - 1.5], [L, 5.0, WALL - 1.5], [L, CBH + 0.2, -3.0], [R, CBH + 0.2, -3.0]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], '4a3b3a');
}

save('folkingestraat-1', k, [
  { knoop: 'f3-voor', bag: '0014100010927698', gevel: g3 },
  { knoop: 'f5-voor', bag: '0014100010910974', gevel: g5 },
  { knoop: 'f7-voor', bag: '0014100010906587', gevel: g7 },
  { knoop: 'f9-voor', bag: '0014100010955978', gevel: g9 },
  { knoop: 'vm56-zij', bag: '0014100010944521', gevel: g56 },
  { knoop: 'f2aa-voor', bag: '0014100010905388', gevel: g2 },
], { bron: 'docs/panden/folkingestraat-1.md', append: true });
for (const [n, g] of Object.entries({ g3, g5, g7, g9, g56, g2 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
