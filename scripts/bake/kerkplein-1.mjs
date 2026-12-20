// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Kerkplein, plak 1: de Doopsgezinde Kerk (Oude Boteringestraat 33, ingangspartij 1815 aan het voorplein) met de twee
// gelijke herenhuizen uit 1898 die het voorplein flankeren: nr. 35 (noord, BAG 941655) en nr. 31 (zuid, BAG 927601).
// Assen per knoop: x rechts gezien vanaf de straat/het plein, y omhoog, z naar buiten.
// Maten: kerkgevel uit Commons 11694729 (frontaal; 110,7 px/m op de BAG-breedte, verticaal 118 px/m zodat de
// balustrade op de BAG-hoogte 10,5 m uitkomt); huizen 35/31 uit Commons 28215836 (schuin door de poort), 28215786 en
// 28215778 (tweede/derde bouwlaag geschat uit verhoudingen). Zie docs/panden/kerkplein-1.md.
// Bakken: node scripts/bake/kerkplein-1.mjs
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const prof = (layers) => steppedProfile(layers, WALL);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Gat met een boog bovenin (links → rechts onder, daarna de boog van rechts terug naar links). */
const roundHole = (x, y0, y1, w, rise, n = 10) => {
  const top = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI - (Math.PI * i) / n; top.push([x + (Math.cos(a) * w) / 2, y1 + Math.sin(a) * rise]); }
  return [[x - w / 2, y0], [x + w / 2, y0], ...top.reverse()];
};
/** Dak als piramide-/zadelvlak achter de gevel: van gootlijn (y0, z = WALL+uit) naar nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

// ═══════════════ Oude Boteringestraat 33: ingangspartij van de Doopsgezinde Kerk (BAG 0014100010932668) ═══════════════
// Gezien (Commons 11694729, CWKramer 2010-10-05, CC BY-SA 3.0 nl; RCE 20093194): rode baksteen, grijsgroen geschilderde
// natuurstenen omlijsting van deur (rondboog, dubbele deur) en hoog venster (rondboog, roeden, ovaal), loden luifel op
// consoles, witte kroonlijst met tandlijst, balustrade, laag pannendak. Geschat: dakhelling en -diepte, bakstenen kleur.
const gK = gevel('0014100010932668', [-144.4, -57.6], [-141.1, -50.9]);
{
  k.node('kp33-voor');
  const W = gK.breedte, L = -W / 2, R = W / 2, S = W / 7.5;
  const X = (px) => ((px - 640) / 110.7) * S, Y = (py) => (1480 - py) / 118;
  const C = { brick: '66291f', grey: '555950', greyD: '3e413b', white: 'dcd9ce', frame: 'c9c8bc', glass: '1f2a30', door: '17251f', doorP: '1f2f28',
    lead: '45484a', lamp: '24272a', lampGlass: 'e8c46a', roof: '43474c', step: '8b8a85' };
  const doorX = X(637), doorW = X(735) - X(540), doorTop = Y(1165), doorSpr = doorTop - doorW / 2;
  const winX = X(639), winW = X(718) - X(560), winY0 = Y(1000), winTop = Y(575), winRise = winW / 2 * 0.9, winSpr = winTop - winRise;
  const holes = [roundHole(winX, winY0, winSpr, winW, winRise, 12), roundHole(doorX, 0.2, doorSpr, doorW, doorW / 2, 12)];
  const brickTop = Y(490);
  k.mat('baksteen').slab(rect(L, 0, R, brickTop), 0, WALL, C.brick, { holes });
  // deuromlijsting (grijs): rondboog met breed lijstwerk, tot onder de luifel
  {
    const sx0 = X(470), sx1 = X(800), top = Y(1095);
    k.mat('natuursteen').slab(rect(sx0, 0, sx1, top), 0, WALL + 0.07, C.grey, { holes: [roundHole(doorX, 0.2, doorSpr, doorW, doorW / 2, 12)] });
    k.block(doorX - 0.12, doorTop + 0.02, 0, doorX + 0.12, doorTop + 0.34, WALL + 0.12, C.greyD); // sluitsteen
    // trede
    k.mat('natuursteen').block(X(445), 0, 0, X(825), 0.14, WALL + 0.55, C.step).block(X(465), 0.14, 0, X(805), 0.26, WALL + 0.2, C.step);
    // dubbele deur (donker, twee gevelde panelen), in de dagkant
    k.mat('schrijnwerk').slab(roundHole(doorX, 0.26, doorSpr, doorW - 0.1, doorW / 2 - 0.05, 12), 0, WALL - 0.04, C.door);
    for (const sx of [-1, 1]) {
      const x0 = doorX + sx * 0.06, x1 = doorX + sx * (doorW / 2 - 0.2);
      k.block(Math.min(x0, x1), 0.5, WALL - 0.04, Math.max(x0, x1), 1.45, WALL, C.doorP).block(Math.min(x0, x1), 1.6, WALL - 0.04, Math.max(x0, x1), doorSpr + 0.2, WALL, C.doorP);
    }
    // luifel (lood) met twee consoles en de hoofdlijst
    k.mat('ijzer').block(X(435), Y(1035), 0, X(840), Y(1075), WALL + 0.5, C.lead);
    k.block(X(435) - 0.04, Y(1035) - 0.05, 0, X(840) + 0.04, Y(1035), WALL + 0.52, C.lead);
    k.mat('natuursteen');
    for (const px of [490, 780]) k.block(X(px) - 0.1, Y(1135), 0, X(px) + 0.1, Y(1075), WALL + 0.36, C.greyD);
  }
  // hoog venster: omlijsting met pilasters en kroonlijstje, rondboogruit met roeden
  {
    k.mat('natuursteen');
    k.block(X(520), Y(1020), 0, X(560), Y(550), WALL + 0.06, C.grey).block(X(718), Y(1020), 0, X(765), Y(550), WALL + 0.06, C.grey);
    k.block(X(492), Y(555), 0, X(790), Y(525), WALL + 0.2, C.grey);
    k.block(X(510), Y(1000), 0, X(775), Y(1020), WALL + 0.14, C.grey);
    // frontaal getekend venster: roeden 6 × 9, boogvelden met waaier en ovaal
    const rows = 8, y0 = winY0, y1 = winSpr;
    k.pane(winX, y0, y1, winW, { z: WALL - 0.05, colour: C.frame, glass: C.glass, cols: 6, rows, frame: 0.05, bar: 0.026, arched: winRise });
    k.mat('schrijnwerk');
    k.arch(winX, y1, winW - 0.08, winRise * 0.82, 0.025, WALL - 0.04, WALL - 0.005, C.frame);
    k.arch(winX, y1, winW * 0.5, winRise * 0.5, 0.025, WALL - 0.04, WALL - 0.005, C.frame);
    k.block(winX - 0.014, y1, WALL - 0.04, winX + 0.014, y1 + winRise * 0.85, WALL - 0.005, C.frame);
    for (const f of [-0.45, 0.45]) k.block(winX + f * winW * 0.5 - 0.012, y1, WALL - 0.04, winX + f * winW * 0.5 + 0.012, y1 + winRise * 0.7, WALL - 0.005, C.frame);
  }
  // wandlantaarns links en rechts van de deur
  for (const px of [400, 873]) {
    const x = X(px), y = Y(1175);
    k.mat('ijzer').block(x - 0.03, y - 0.04, WALL, x + 0.03, y + 0.38, WALL + 0.16, C.lamp);
    k.block(x - 0.1, y + 0.36, WALL + 0.08, x + 0.1, y + 0.4, WALL + 0.3, C.lamp);
    k.mat('neon').block(x - 0.08, y + 0.02, WALL + 0.1, x + 0.08, y + 0.35, WALL + 0.27, C.lampGlass);
  }
  // kroonlijst (wit): architraaf, tandlijst, hoofdgestel; iets breder dan de baksteen aan de rechterkant (buurhuis)
  {
    const e0 = L - 0.05, e1 = R + 0.35, yb = brickTop;
    k.mat('pleister');
    k.ledge(e0, e1, yb, prof([[0.1, 0.12], [0.15, 0.4]]), C.white);
    const yd = yb + 0.52;
    for (let x = e0 + 0.12; x < e1 - 0.1; x += 0.28) k.block(x, yd, 0, x + 0.14, yd + 0.2, WALL + 0.3, C.white);
    k.ledge(e0 - 0.02, e1 + 0.02, yd + 0.2, prof([[0.34, 0.07], [0.42, 0.1], [0.5, 0.12]]), C.white);
    const yt = yd + 0.2 + 0.29; // bovenkant hoofdlijst
    // balustrade: hoeksokkels, balusters, middenpaneel
    k.block(L - 0.02, yt, WALL - 0.12, L + 0.4, Y(225), WALL + 0.34, C.white);
    k.block(R - 0.4, yt, WALL - 0.12, R + 0.02, Y(225), WALL + 0.34, C.white);
    k.block(X(480), yt, WALL - 0.1, X(805), Y(225), WALL + 0.34, C.white);
    k.block(X(500), yt + 0.2, WALL + 0.34, X(785), Y(225) - 0.2, WALL + 0.37, 'd2cfc3'); // verdiept paneel
    for (const [a, b] of [[300, 465], [820, 1010]]) {
      const n = Math.round((X(b) - X(a)) / 0.22);
      k.block(X(a), yt, WALL - 0.04, X(b), yt + 0.12, WALL + 0.26, C.white);
      k.block(X(a), Y(225) - 0.12, WALL - 0.04, X(b), Y(225), WALL + 0.26, C.white);
      for (let i = 0; i <= n; i++) k.turned(X(a) + 0.08 + ((X(b) - X(a) - 0.16) * i) / n, yt + 0.12, WALL + 0.11, [[0, 0.05], [0.05, 0.07], [0.2, 0.045], [0.35, 0.075], [0.5, 0.05], [Y(225) - yt - 0.24, 0.05]], C.white, { n: 6 });
    }
    // dak: laag pyramidedak achter de balustrade
    roofBack(L + 0.2, R - 0.2, Y(225) - 0.1, Y(225) + 1.9, 3.8, C.roof, { uit: -0.3 });
  }
}

// ═══════════════ Oude Boteringestraat 31 en 35: de twee gelijke herenhuizen van 1898 ═══════════════
// Gezien (Commons 28215836 Effeietsanders 2013-09-08, CC BY-SA 3.0 nl; 28215786 en 28215778 zelfde auteur): twee
// traveeën, begane grond in donkere bruine baksteen met hoge boogramen en hardstenen plint, daarboven oranjerode
// baksteen met gele zandsteenbanden en segmentbogen (zandsteen en rood), kozijnen oxbloedrood met geel, kroonlijst.
// 35 (noord): deur links met bovenlicht, boograam rechts, gele/witte markiezen (2013). 31 (zuid): boograam links,
// deur rechts (gespiegeld om het voorplein; deur zelf niet gezien: geschat). Zijgevels aan het plein: beige stuc met
// schijnvoegen en smalle boogvensters met gele kozijnen.
const C2 = {
  brickG: '40261d', brickU: '653024', brickArch: '7c3f2b', stone: '8f866b', stoneD: '776f58', frame: '7a2b1d', frameIn: 'a88a3c',
  glass: '262d31', curtain: '8d8b84', granite: '5c5c58', door: '8a5524', doorD: '6e421a', ink: '24201c', roof: '3f4348',
  side: '958a6e', sideFrame: 'c49f3c', awnY: 'e5bf3a', awnW: 'ecebe2', iron: '262626',
};
/** Eén herenhuisgevel. deurLinks = deur in de linker travee (gezien vanaf de straat). */
function huis(naam, g, { deurLinks, markiezen }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, cx = [-W / 4, W / 4];
  const SILL = [1.0, 5.75, 10.45], WH = [3.1, 2.5, 2.5], FW = 1.56;
  const doorBay = deurLinks ? 0 : 1, doorW = 1.2, doorY0 = 0.5, doorY1 = 3.45, doorSpr = 3.95, doorRise = 0.45;
  const holes = [];
  for (let b = 0; b < 2; b++) {
    if (b === doorBay) holes.push(roundHole(cx[b], doorY0, doorSpr, doorW, doorRise, 8));
    else holes.push(roundHole(cx[b], SILL[0], SILL[0] + WH[0], FW, 0.38, 10));
    for (const f of [1, 2]) holes.push(rect(cx[b] - FW / 2, SILL[f], cx[b] + FW / 2, SILL[f] + WH[f]));
  }
  const TOP = 13.95;
  // gevel: onder donker (begane grond), daarboven oranjerood
  k.mat('baksteen');
  k.slab(rect(L, 0, R, 4.75), 0, WALL, C2.brickG, { holes: holes.filter((h) => h[0][1] < 4.6) });
  k.slab(rect(L, 4.75, R, TOP), 0, WALL, C2.brickU, { holes: holes.filter((h) => h[0][1] >= 4.6) });
  // plint (hardsteen) en banden / lijsten (zandsteen)
  k.mat('natuursteen');
  k.block(L, 0, 0, R, 0.55, WALL + 0.06, C2.granite);
  for (const y of [4.75, 9.5]) { k.block(L, y, 0, R, y + 0.16, WALL + 0.07, C2.stone); }
  k.block(L - 0.05, 13.4, 0, R + 0.05, 13.52, WALL + 0.1, C2.stone);
  for (let b = 0; b < 2; b++) {
    const x = cx[b];
    // begane grond: boogvenster of deur, in zandsteen opgelegde bogen
    if (b === doorBay) {
      k.mat('schrijnwerk').pane(x, doorY0, doorY1, doorW, { z: WALL - 0.06, colour: C2.door, glass: C2.glass, panel: 2.5, panelColour: C2.doorD, transom: 3.05, top: { cols: 2 }, frame: 0.07, depth: 0.08 });
      k.mat('natuursteen').arch(x, doorSpr - 0.02, doorW + 0.5, doorRise + 0.1, 0.2, WALL - 0.02, WALL + 0.06, C2.stone);
      k.block(x - doorW / 2 - 0.2, 0.55, 0, x - doorW / 2 - 0.02, 3.5, WALL + 0.05, C2.stone).block(x + doorW / 2 + 0.02, 0.55, 0, x + doorW / 2 + 0.2, 3.5, WALL + 0.05, C2.stone);
      for (let i = 0; i < 2; i++) k.block(x - doorW / 2 - 0.15 - i * 0.12, 0, WALL, x + doorW / 2 + 0.15 + i * 0.12, 0.28 - i * 0.14 + 0.14, WALL + 0.32 + i * 0.25, '8d8b86');
    } else {
      k.mat('schrijnwerk').pane(x, SILL[0], SILL[0] + WH[0], FW, { z: WALL - 0.06, colour: C2.frame, glass: C2.curtain, cols: 2, transom: SILL[0] + 2.2, top: { cols: 2 }, frame: 0.08, arched: 0.38, depth: 0.08 });
      k.mat('natuursteen').block(x - FW / 2 - 0.1, SILL[0] - 0.14, 0, x + FW / 2 + 0.1, SILL[0], WALL + 0.12, C2.stone);
      k.mat('baksteen').arch(x, SILL[0] + WH[0] + 0.02, FW + 0.02, 0.38, 0.24, WALL - 0.01, WALL + 0.06, C2.brickArch);
      k.mat('natuursteen').block(x - 0.12, SILL[0] + WH[0] + 0.5, WALL, x + 0.12, SILL[0] + WH[0] + 0.66, WALL + 0.09, C2.stone);
    }
    // verdiepingen: hoge schuiframen, segmentboog van rode baksteen met zandstenen sluit- en aanzetstenen
    for (const f of [1, 2]) {
      const y0 = SILL[f], y1 = y0 + WH[f];
      k.mat('schrijnwerk').pane(x, y0, y1, FW, { z: WALL - 0.06, colour: C2.frame, glass: f === 1 ? C2.curtain : C2.glass, cols: 2, rail: y0 + 1.25, transom: y1 - 0.55, top: { cols: 2 }, frame: 0.07, depth: 0.08 });
      k.mat('natuursteen').block(x - FW / 2 - 0.12, y0 - 0.14, 0, x + FW / 2 + 0.12, y0, WALL + 0.12, C2.stone);
      k.mat('baksteen').arch(x, y1 + 0.02, FW + 0.2, 0.14, 0.26, WALL - 0.01, WALL + 0.06, C2.brickArch);
      k.mat('natuursteen');
      k.block(x - 0.11, y1 + 0.14, WALL, x + 0.11, y1 + 0.4, WALL + 0.09, C2.stone);
      for (const s of [-1, 1]) k.block(x + s * (FW / 2 + 0.01) - 0.1, y1 - 0.12, WALL, x + s * (FW / 2 + 0.01) + 0.1, y1 + 0.1, WALL + 0.08, C2.stone);
    }
  }
  // markiezen (geel/wit gestreept, 2013) op 1e en 2e verdieping
  if (markiezen) {
    for (let b = 0; b < 2; b++) for (const f of [1, 2]) {
      const x = cx[b], yt = SILL[f] + WH[f] + 0.1, w = FW + 0.2, n = 6;
      k.mat('schrijnwerk');
      for (let i = 0; i < n; i++) {
        const xa = x - w / 2 + (w * i) / n, xb = x - w / 2 + (w * (i + 1)) / n, col = i % 2 ? C2.awnW : C2.awnY;
        k.add([[xa, yt, WALL + 0.04], [xb, yt, WALL + 0.04], [xb, yt - 0.7, WALL + 0.55], [xa, yt - 0.7, WALL + 0.55]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
      }
    }
  }
  // kroonlijst: baksteen consoles + zandstenen lijst
  k.mat('baksteen');
  for (let i = 0; i < 12; i++) { const x = L + 0.25 + ((W - 0.5) * i) / 11; k.block(x - 0.1, 13.5, 0, x + 0.1, 13.95, WALL + 0.14, C2.brickArch); }
  k.mat('natuursteen').ledge(L - 0.08, R + 0.08, TOP, prof([[0.18, 0.1], [0.34, 0.12], [0.48, 0.14]]), C2.stone);
  roofBack(L, R, TOP + 0.36, 15.45, 5.5, C2.roof, { uit: 0.2 });
}
const g35 = gevel('0014100010941655', [-162.2, -55.4], [-159.2, -49.9]);
const g31 = gevel('0014100010927601', [-155.5, -43.9], [-152.3, -38.5]);
huis('kp35-voor', g35, { deurLinks: true, markiezen: true });
huis('kp31-voor', g31, { deurLinks: false, markiezen: false });

// ── Zijgevels aan het voorplein: beige stuc met schijnvoegen, smalle boogvensters (gele kozijnen) ──
const g35z = gevel('0014100010941655', [-159.2, -49.9], [-145.4, -55.9]);
const g31z = gevel('0014100010927601', [-142.6, -50.2], [-155.5, -43.9]);
function zijgevel(naam, g, { eerste }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, H = 13.95;
  const cols = Math.floor((W - 2.4) / 2.5) + 1, x0 = -((cols - 1) * 2.5) / 2;
  const holes = [];
  for (let i = 0; i < cols; i++) {
    const x = x0 + i * 2.5;
    holes.push(roundHole(x, 1.2, 3.4, 0.8, 0.4, 8), roundHole(x, 6.0, 7.9, 0.72, 0.36, 8), rect(x - 0.36, 10.7, x + 0.36, 12.5));
  }
  k.mat('pleister').slab(rect(L, 0, R, H), 0, WALL, C2.side, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.05, C2.granite);
  // schijnvoegen: lichte horizontale banden
  k.mat('pleister');
  for (let y = 1.0; y < H - 0.5; y += 1.0) k.block(L, y, WALL, R, y + 0.025, WALL + 0.012, '7a7159');
  for (let i = 0; i < cols; i++) {
    const x = x0 + i * 2.5;
    k.mat('schrijnwerk');
    k.pane(x, 1.2, 3.4, 0.8, { z: WALL - 0.06, colour: C2.sideFrame, glass: C2.glass, cols: 2, transom: 2.4, top: { cols: 2 }, frame: 0.07, arched: 0.4, depth: 0.08 });
    k.pane(x, 6.0, 7.9, 0.72, { z: WALL - 0.06, colour: C2.sideFrame, glass: C2.glass, cols: 2, transom: 7.0, top: { cols: 2 }, frame: 0.05, arched: 0.36, depth: 0.06 });
    k.pane(x, 10.7, 12.5, 0.72, { z: WALL - 0.06, colour: C2.sideFrame, glass: C2.glass, cols: 2, transom: 11.8, top: { cols: 2 }, frame: 0.05, depth: 0.06 });
  }
  k.mat('pleister').ledge(L - 0.05, R + 0.05, H, prof([[0.2, 0.12], [0.36, 0.14]]), 'c9ae5a');
}
zijgevel('kp35-plein', g35z, { eerste: true });
zijgevel('kp31-plein', g31z, { eerste: false });

save('kerkplein-1', k, [
  { knoop: 'kp33-voor', bag: '0014100010932668', gevel: gK },
  { knoop: 'kp35-voor', bag: '0014100010941655', gevel: g35 },
  { knoop: 'kp31-voor', bag: '0014100010927601', gevel: g31 },
  { knoop: 'kp35-plein', bag: '0014100010941655', gevel: g35z, schil: false },
  { knoop: 'kp31-plein', bag: '0014100010927601', gevel: g31z, schil: false },
], { bron: 'docs/panden/kerkplein-1.md', append: true });
for (const [n, g] of Object.entries({ gK, g35, g31, g35z, g31z })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
