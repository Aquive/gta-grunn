// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westelijke noordwand van de Vismarkt: Vismarkt 33 (baksteen met natuurstenen boogreeksen, 1916), 35 (twee
// lijstgevels, west rood en oost crème met hoekblokken), 37 en 39 (wit plaatblok 1971 met zonwering-lamellen),
// 41/Stoeldraaierstraat (gele baksteen 1951, raamstroken, mansarde met twee dakkapellen); en twee panden zonder adres in
// de spec: Vismarkt 19 (BAG 0014100010927607, wit pleister met drie assen sierlijke omlijstingen) en Vismarkt 18 (BAG
// 0014100010919561, antraciet pleister, hoek Pelsterstraat, zuidwand).
// Opschriften: echte namen (Etos op 33, NEW YORKER op 35 (Scapino van 2012 vervangen, OSM 2025), XENOS op 37, INTERTOYS op 39, SCHUURMAN SCHOENEN
// op 41, VERO MODA op 19) in huisstijl via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/vismarkt-33-41.mjs. Bronnen, maten en gezien/geschat: docs/panden/vismarkt-33-41.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord, swoosh } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const plint = (L, R, d = WALL + 0.1) => k.mat('natuursteen').block(L, 0, 0, R, 0.05, d, '5f5d5a');

// ── Vismarkt 33 (BAG 0014100010911010): donkerrode baksteen tussen twee natuurstenen pilasters; brede bakstenen
//    penanten, middenvak met twee vensterrijen van vijf tussen natuurstenen zuiltjes, boven rondbogen met schelpkuiven,
//    medaillons en een kanteelachtige bekroning (1916). Maten: Commons 'Vismarkt 33.jpg' (2017, frontaal, 116,6 px/m). ──
const g33 = gevel('0014100010911010', [-132.7, 225.0], [-124.8, 220.7]);
{
  k.node('vm33-voor');
  const W = g33.breedte, L = -W / 2, R = W / 2;
  const C = { brick: '4d2e26', stone: 'a39b88', stone2: '8e8672', fascia: 'ebe8de', frame: 'efeee8', glass: '2b3236', pui: '3b4148', letters: '1f2a5a' };
  const PL = -4.09, CL = -2.38, CR = 2.5, PR = 3.85; // pilaster links tot -4,09; penant tot -2,38; middenvak; penant tot 3,85; pilaster
  const TOPP = 14.0, TOPC = 13.35, TOPS = 14.4; // penanten 14,0; middenvak (lijst) 13,35; rechter pilaster 14,4
  const PUI = 3.05, FAS = 5.58; // pui tot 3,05, gevelreclamebak 3,05–5,58
  const AX = [-1.89, -0.91, 0.06, 1.03, 2.0], WW = 0.72;
  const LOW = [6.05, 8.46], UP = [9.73, 11.47]; // dagmaten; bovenrij rondboog tot 11,8
  const holes = [];
  for (const x of AX) {
    holes.push(rect(x - WW / 2, LOW[0], x + WW / 2, LOW[1]));
    holes.push([...rect(x - WW / 2, UP[0], x + WW / 2, UP[1]).slice(0, 2), ...k.roundTop(x, UP[1], WW, { n: 6 }).reverse()]);
  }
  // baksteen: penanten tot 14,0, middenvak tot 13,35
  k.mat('baksteen').slab([[PL, FAS], [CR + 1.35, FAS], [PR, FAS], [PR, TOPP], [CR, TOPP], [CR, TOPC], [CL, TOPC], [CL, TOPP], [PL, TOPP]], 0, WALL, C.brick, { holes });
  // natuurstenen pilasters (hele hoogte, iets uit de gevel)
  k.mat('natuursteen');
  k.block(L, 0, 0, PL, TOPP + 0.1, WALL + 0.08, C.stone);
  k.block(PR, 0, 0, R, TOPS, WALL + 0.08, C.stone);
  k.block(L - 0.02, TOPP - 0.05, 0, PL + 0.04, TOPP + 0.15, WALL + 0.14, C.stone2); // kapje
  k.block(PR - 0.04, TOPS - 0.1, 0, R + 0.02, TOPS + 0.05, WALL + 0.14, C.stone2);
  // middenvak in natuursteen: borstweringen, zuiltjes, lateien, fries met tegels, bogen
  k.block(CL, FAS, 0, CR, LOW[0], WALL + 0.06, C.stone); // dorpelband onder
  k.block(CL - 0.1, 8.46, 0, CR + 0.1, 8.94, WALL + 0.1, C.stone); // latei/fries boven de onderrij
  k.block(CL, 9.55, 0, CR, UP[0], WALL + 0.07, C.stone); // dorpel bovenrij
  for (const x of [AX[0] - 0.49, ...AX.slice(0, 4).map((a) => a + 0.49), AX[4] + 0.49]) {
    k.block(x - 0.12, LOW[0], 0, x + 0.12, LOW[1], WALL + 0.1, C.stone2); // zuiltjes onderrij
    k.block(x - 0.15, LOW[1] - 0.18, 0, x + 0.15, LOW[1], WALL + 0.14, C.stone); // kapiteeltjes
    k.block(x - 0.1, UP[0], 0, x + 0.1, UP[1], WALL + 0.1, C.stone2); // zuiltjes bovenrij
    k.block(x - 0.13, UP[1] - 0.15, 0, x + 0.13, UP[1], WALL + 0.13, C.stone);
  }
  for (const x of AX) {
    k.block(x - 0.15, 9.1, 0, x + 0.15, 9.4, WALL + 0.04, C.stone); // vierkante tegels tussen de rijen
    k.arch(x, UP[1], WW, WW / 2, 0.14, 0, WALL + 0.09, C.stone, { n: 6 }); // rondboog
    k.block(x - 0.12, 12.4, 0, x + 0.12, 12.95, WALL + 0.05, C.stone); // medaillon (ruit)
    k.pane(x, LOW[0], LOW[1], WW, { colour: C.frame, glass: C.glass, transom: 7.52, top: { cols: 2, rows: 1 }, frame: 0.06 });
    k.pane(x, UP[0], UP[1], WW, { colour: C.frame, glass: C.glass, transom: 10.88, arched: WW / 2 - 0.06, frame: 0.06 });
  }
  k.ledge(CL, CR, 12.0, prof([[0.08, 0.12]]), C.stone2); // band met schelpkuiven (vereenvoudigd)
  // bekroning: lijst met kanteelachtige blokjes
  k.ledge(CL - 0.05, CR + 0.05, TOPC - 0.25, prof([[0.08, 0.1], [0.16, 0.15]]), C.stone2);
  for (let x = CL + 0.15; x < CR - 0.1; x += 0.45) k.block(x, TOPC, 0, x + 0.3, TOPC + 0.28, WALL + 0.06, C.stone2);
  // gevelreclamebak en pui
  k.mat('pleister').block(L + 0.15, PUI, 0, PR + 0.05, FAS, WALL + 0.25, C.fascia);
  k.mat('natuursteen').block(CL - 0.1, FAS, 0, CR + 0.1, FAS + 0.45, WALL + 0.12, C.stone); // waterlijst boven de bak
  merkBord(k, 'Etos', { x: 0.2, y: 3.85, z: WALL + 0.25, w: 2.6, h: 0.7, tekst: 'Etos', bord: false, fg: C.letters, depth: 0.04 });
  k.mat('neon');
  swoosh(k, 0.2, 3.78, WALL + 0.25, 1.6, C.letters, { t: 0.03 });
  k.pane(-0.1, 0.02, PUI, PR - L - 0.5, { z: 0.0, colour: C.pui, glass: '262c31', cols: 6, rows: 1, transom: 2.45, frame: 0.08, bar: 0.07 });
  plint(L, R);
}

// ── Vismarkt 35 (BAG 0014100010934630): twee lijstgevels van drie assen. West: 2020 rood geschilderd met witte
//    kroonlijst en kozijnen (2012 nog crème met gele hoekblokken); oost: crème met okergele hoekblokken en een fries
//    met consoles. Winkelpui over beide. Maten: Commons '20120220 Vismarkt 35 Groningen NL.jpg' (frontaal, 103,4 px/m),
//    kleur west uit Mapillary 1585125888339117 / 378858293479166 (2020-05). ──
const g35 = gevel('0014100010934630', [-146.1, 231.9], [-132.8, 225.1]);
{
  k.node('vm35-voor');
  const W = g35.breedte, L = -W / 2, R = W / 2, M = 0.2; // M = naad tussen de twee gevels
  const C = { red: 'a6463b', redTrim: 'ede9df', cream: 'ebe4cf', ochre: 'dcc583', frame: 'f2f0e8', glass: '2a3034', pui: '2e3236', letters: 'f4f2ec' };
  const PUI = 3.35;
  // west (rood): ramen 1,27 m, as -5,74/-3,54/-1,42; boven 8,9–11,12, onder 5,56–8,24; lijst tot 12,66
  {
    const AX = [-5.74 * W / 14.9, -3.54 * W / 14.9, -1.42 * W / 14.9], WW = 1.27, ROWS = [[5.56, 8.24], [8.9, 11.12]], TOP = 12.66;
    const holes = AX.flatMap((x) => ROWS.map(([a, b]) => rect(x - WW / 2, a, x + WW / 2, b)));
    k.mat('pleister').slab(rect(L, PUI, M, TOP - 0.55), 0, WALL, C.red, { holes });
    for (const x of AX) for (const [a, b] of ROWS) {
      k.pane(x, a, b, WW, { colour: C.frame, glass: C.glass, cols: 2, rows: 1, transom: b - 0.6, frame: 0.08 });
      k.mat('pleister').block(x - WW / 2 - 0.08, a - 0.1, 0, x + WW / 2 + 0.08, a, WALL + 0.06, C.redTrim);
    }
    k.mat('pleister');
    k.block(L, TOP - 1.1, 0, M, TOP - 0.55, WALL + 0.03, C.red); // fries
    k.ledge(L - 0.05, M, TOP - 0.55, prof([[0.06, 0.12], [0.18, 0.15], [0.3, 0.28]]), C.redTrim); // kroonlijst
    k.block(L, PUI, 0, M, PUI + 0.25, WALL + 0.16, C.redTrim); // puilijst
  }
  // oost (crème): ramen 1,2 m, as 1,82/3,69/5,57; boven 8,57–11,0, onder 5,09–7,57; fries 11,6–12,45, lijst tot 13,0
  {
    const s = W / 14.9, AX = [1.82 * s, 3.69 * s, 5.57 * s], WW = 1.2, ROWS = [[5.09, 7.57], [8.57, 11.0]], TOP = 13.0;
    const holes = AX.flatMap((x) => ROWS.map(([a, b]) => [...rect(x - WW / 2, a, x + WW / 2, b - 0.12).slice(0, 2), [x + WW / 2, b], [x - WW / 2, b]]));
    k.mat('pleister').slab(rect(M, PUI, R, 11.6), 0, WALL, C.cream, { holes });
    for (const x of AX) for (const [a, b] of ROWS) {
      k.pane(x, a, b, WW, { colour: C.frame, glass: C.glass, cols: 1, rows: 1, transom: b - 0.55, frame: 0.08 });
      k.mat('pleister').block(x - WW / 2 - 0.08, a - 0.1, 0, x + WW / 2 + 0.08, a, WALL + 0.06, C.frame);
    }
    k.mat('pleister');
    // hoekblokken (afwisselend lang/kort) links en rechts
    for (const [x0, x1] of [[M + 0.15, M + 0.75], [R - 0.68, R - 0.08]]) {
      for (let y = PUI + 0.1, i = 0; y < 11.4; y += 0.42, i++) {
        const ext = i % 2 ? 0.0 : 0.15, left = x0 < 0.5 + M;
        k.block(left ? x0 : x0 - ext, y, 0, left ? x1 + ext : x1, y + 0.34, WALL + 0.04, C.ochre);
      }
    }
    k.block(M, 11.6, 0, R, 12.45, WALL + 0.05, C.ochre); // fries
    for (let x = M + 0.5; x < R - 0.3; x += 0.95) k.block(x - 0.12, 11.65, 0, x + 0.12, 12.4, WALL + 0.12, C.cream); // consoles
    k.ledge(M, R + 0.05, 12.45, prof([[0.08, 0.1], [0.2, 0.15], [0.34, 0.3]]), C.cream);
    k.block(M, PUI, 0, R, PUI + 0.25, WALL + 0.16, C.cream);
  }
  // daken (pannen, donker): west schilddak met twee schoorstenen, oost tentdak (foto 2012; geschat 2–2,5 m hoog, 5 m diep)
  {
    const roof = (x0, x1, y0, y1, inset, col) => k.mat('dak').add([[x0, y0, WALL + 0.35], [x1, y0, WALL + 0.35], [x1 - inset, y1, -2.5], [x0 + inset, y1, -2.5], [x0, y0, -2.5], [x1, y0, -2.5]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
    roof(L, M, 12.66, 14.2, 1.6, '3b3937');
    roof(M, R, 13.0, 14.6, 3.0, '3a3634');
    k.mat('baksteen');
    for (const x of [-5.2 * W / 14.9, -1.9 * W / 14.9]) k.block(x - 0.3, 13.6, -1.2, x + 0.3, 15.3, -0.7, '5a4a42');
  }
  // pui: donker kozijn, letters NEW YORKER boven beide etalages, granieten voeten. Echte namen ronde 2: op de foto van
  // 2012 zat SCAPINO (goud, rood vlak) in de oosthelft; geen leesbare recentere foto, OSM (nov. 2025) heeft op
  // Vismarkt 35 alleen New Yorker. Tweede opschrift in de oosthelft (zwart huisstijlbord): geschat.
  merkBord(k, 'New Yorker', { x: -3.3 * W / 14.9, y: 4.1, z: WALL + 0.02, w: 2.6, h: 0.5, tekst: 'NEW YORKER', bord: false, fg: C.letters, depth: 0.04 });
  merkBord(k, 'New Yorker', { x: 3.7 * W / 14.9, y: 4.05, z: WALL + 0.02, w: 2.8, h: 0.6, tekst: 'NEW YORKER', depth: 0.03, bordDiepte: 0.04 }); // zwart bord, witte smalle letters (brandStyles): op de lichte gevel anders onleesbaar
  k.mat('natuursteen').block(M - 0.5, 0, 0, M + 0.5, PUI, WALL + 0.12, '4e4f50');
  k.pane((L + M - 0.5) / 2, 0.02, PUI, M - 0.5 - L - 0.3, { z: -0.05, colour: C.pui, glass: '2c2a2b', cols: 3, rows: 1, transom: 2.6, frame: 0.08, bar: 0.07 });
  k.pane((M + 0.5 + R) / 2, 0.02, PUI, R - M - 0.5 - 0.3, { z: -0.05, colour: C.pui, glass: '2c2a2b', cols: 3, rows: 1, transom: 2.6, frame: 0.08, bar: 0.07 });
  k.mat('pleister').block(L, 0, 0, L + 0.25, PUI, WALL + 0.08, C.red);
  k.block(R - 0.25, 0, 0, R, PUI, WALL + 0.08, C.cream);
  plint(L, R);
}

// ── Vismarkt 37 (BAG 0014100010930247) en 39 (BAG 0014100010946114): één wit plaatblok uit 1971 over twee panden;
//    pui met granieten kolommen en witte reclameband, twee verdiepingen met vaste zonwering-lamellen vóór de ramen,
//    daarboven twee verdiepingen met ramen en inpandige balkons (loggia's), terugliggende dakopbouw. Maten geschat op
//    Mapillary 1585125888339117 / 378858293479166 (2020-05, schuin over de markt) en 887624471794520 (lamellen). ──
function plaatblok(W, { plan = {}, sign, signTekst = sign.toUpperCase(), signCol, signFont, signBox }) {
  const L = -W / 2, R = W / 2;
  const C = { panel: 'dcdbd5', seam: 'c2c1bb', frame: '3a3f44', glass: '2e363c', fin: 'b5b9bb', granite: '6c6c6a', band: 'eceae4', rail: 'e8e8e6' };
  const PUI = 4.4, TOP = 16.0;
  const N = Math.round(W / 2.2), bw = W / N; // traveeën van ~2,2 m
  const FL = [[4.4, 7.2], [7.2, 10.0], [10.0, 12.8], [12.8, 15.6]];
  const holes = [];
  const kind = (f, i) => plan[f]?.[i] ?? 'raam'; // 'raam', 'breed' (raamstrook), 'loggia', 'terras' (terugliggende dakopbouw)
  const inset = (kd) => (kd === 'breed' ? 0.12 : 0.3);
  for (let f = 0; f < 4; f++) for (let i = 0; i < N; i++) {
    const xc = L + bw * (i + 0.5), [y0, y1] = FL[f], kd = kind(f, i);
    if (kd === 'terras') holes.push(rect(xc - bw / 2 + (i === 0 ? 0.25 : 0), y0 + 0.6, xc + bw / 2 - 0.0, TOP - 0.6));
    else holes.push(rect(xc - bw / 2 + inset(kd), y0 + (kd === 'loggia' ? 0.25 : 0.75), xc + bw / 2 - inset(kd), y1 - 0.35));
  }
  // samenvoegen van aangrenzende terras-gaten tot één gat
  const merged = []; let cur = null;
  for (const h of holes) {
    const isT = h[2][1] === TOP - 0.6;
    if (isT && cur && Math.abs(cur[1][0] - h[0][0]) < 0.01) { cur[1][0] = h[1][0]; cur[2][0] = h[2][0]; continue; }
    if (isT) { cur = h.map((p) => [...p]); merged.push(cur); } else merged.push(h);
  }
  k.mat('steenplaat').slab(rect(L, PUI, R, TOP), 0, WALL, C.panel, { holes: merged });
  // plaatnaden
  k.mat('ijzer');
  for (let i = 1; i < N; i++) k.block(L + bw * i - 0.012, PUI, WALL, L + bw * i + 0.012, TOP, WALL + 0.008, C.seam);
  for (const [y] of FL.slice(1)) k.block(L, y - 0.012, WALL, R, y + 0.012, WALL + 0.008, C.seam);
  k.block(L, TOP - 0.12, 0, R, TOP + 0.05, WALL + 0.05, C.seam); // dakrand
  for (let f = 0; f < 4; f++) for (let i = 0; i < N; i++) {
    const xc = L + bw * (i + 0.5), [y0, y1] = FL[f], kd = kind(f, i), w = bw - 2 * inset(kd);
    if (kd === 'terras') {
      if (f === 3) { // terugliggende dakopbouw: glas 2 m terug, borstwering met glas
        k.pane(xc, y0 + 0.6, TOP - 0.7, bw, { z: -2.0, colour: C.frame, glass: C.glass, cols: 2, rows: 1, frame: 0.06 });
        k.mat('ijzer').block(xc - bw / 2, y0 + 0.6, -2.0, xc + bw / 2, y0 + 0.62, 0, C.seam); // vloer
      }
      continue;
    }
    if (kd === 'loggia') {
      const ya = y0 + 0.25;
      k.pane(xc, ya, y1 - 0.35, w * 0.55, { z: -1.2, colour: C.frame, glass: C.glass, frame: 0.06 }); // balkondeur
      k.mat('steenplaat').block(xc - w / 2, ya, -1.2, xc + w / 2, ya + 0.02, 0, C.panel); // vloer
      k.mat('steenplaat').block(xc - w / 2, y1 - 0.37, -1.2, xc + w / 2, y1 - 0.35, 0, C.panel); // plafond
      k.mat('steenplaat').block(xc - w / 2, ya, -1.2, xc - w / 2 + 0.02, y1 - 0.35, 0, C.seam);
      k.mat('steenplaat').block(xc + w / 2 - 0.02, ya, -1.2, xc + w / 2, y1 - 0.35, 0, C.seam);
      k.mat('ijzer');
      k.block(xc - w / 2, ya + 1.0, 0.0, xc + w / 2, ya + 1.05, 0.05, C.rail); // balkonhek
      for (let x = xc - w / 2 + 0.1; x < xc + w / 2; x += 0.12) k.block(x - 0.01, ya, 0.01, x + 0.01, ya + 1.0, 0.03, C.rail);
      continue;
    }
    k.pane(xc, y0 + 0.75, y1 - 0.35, w, { z: 0.02, colour: C.frame, glass: C.glass, cols: kd === 'breed' ? 3 : 2, rows: 1, transom: y1 - 0.9, frame: 0.06, bar: 0.05 });
    if (f < 2) { // zonwering-lamellen: drie latten schuin vóór het bovenste deel van het raam, op twee consoles
      k.mat('ijzer');
      for (const sx of [xc - w / 2 + 0.05, xc + w / 2 - 0.05]) k.block(sx - 0.02, y1 - 0.45, WALL, sx + 0.02, y1 - 0.38, WALL + 0.8, C.fin);
      for (let j = 0; j < 4; j++) k.box(xc, y1 - 0.42 - j * 0.02, WALL + 0.2 + j * 0.18, w + 0.1, 0.03, 0.16, C.fin, { yaw: 0 });
    }
  }
  // pui: witte reclameband, granieten kolommen, glas
  k.mat('pleister').block(L, PUI - 0.9, 0, R, PUI, WALL + 0.15, C.band);
  k.mat('natuursteen');
  for (const x of [L + 0.3, 0, R - 0.3]) k.block(x - 0.3, 0, -0.6, x + 0.3, PUI - 0.9, -0.2, C.granite); // kolommen (onderdoorgang)
  k.pane(0, 0.02, PUI - 0.9, W - 1.2, { z: -1.0, colour: '2f3438', glass: '33393d', cols: 4, rows: 1, transom: 2.8, frame: 0.08, bar: 0.07 });
  k.mat('pleister').block(L, PUI - 0.95, -1.0, R, PUI - 0.9, 0, C.band); // plafond onderdoorgang
  if (signBox) k.mat('schrijnwerk').block(signBox[0], PUI - 0.85, WALL + 0.15, signBox[1], PUI - 0.1, WALL + 0.22, signBox[2]);
  merkBord(k, sign, { x: signBox ? (signBox[0] + signBox[1]) / 2 : -W * 0.15, y: PUI - 0.78, z: WALL + (signBox ? 0.22 : 0.15), w: signBox ? signBox[1] - signBox[0] - 0.3 : Math.min(3.2, W * 0.3), h: 0.55, tekst: signTekst, bord: false, fg: signCol, font: signFont, depth: 0.04 });
  k.mat('natuursteen').block(L, 0, -1.0, R, 0.05, WALL, '5f5d5a');
}
const g37 = gevel('0014100010930247', [-156.7, 236.2], [-146.2, 231.9]);
k.node('vm37-voor');
plaatblok(g37.breedte, { plan: { 2: { 3: 'loggia' }, 3: { 0: 'breed', 1: 'breed', 2: 'breed', 3: 'breed', 4: 'loggia' } }, sign: 'Xenos', signCol: 'f2c200', signFont: 'archivoBlack' });
const g39 = gevel('0014100010946114', [-167.3, 240.6], [-156.7, 236.2]);
k.node('vm39-voor');
plaatblok(g39.breedte, { plan: { 2: { 1: 'loggia', 2: 'loggia' }, 3: { 1: 'terras', 2: 'terras', 3: 'terras' } }, sign: 'Intertoys', signTekst: 'intertoys', signCol: 'd8262f', signFont: 'archivoBlack', signBox: [-g39.breedte / 2 + 0.6, -g39.breedte / 2 + 4.0, 'f5c400'] });

// ── Vismarkt 41 / Stoeldraaierstraat 1 (BAG 0014100010913481): gele baksteen (1951), witte winkelpui met vijf
//    etalages, drie raamstroken van negen ramen tussen penanten met betonnen lateibanden, tandlijst, zolder met kleine
//    ramen, gootlijst op consoles en een pannen mansarde met twee dakkapellen met segmentboog. Maten: Commons
//    '20120220 Vismarkt 41 Stoeldraaierstraat 1 (vm. modehuis Meijering) Groningen NL.jpg' (frontaal, 100 px/m). ──
const C41 = { brick: '74674f', lintel: '6f6c63', frame: '2e3434', glass: '2b3337', pui: 'edebe4', puiFrame: 'd9d8d2', roof: '2e3034', dorm: 'd5ccb5', letters: '4b5056' };
function raamstroken(W, n, { pitch = 1.29, ww = 0.88, ops = [] } = {}) {
  const ROWS = [[4.88, 6.59], [8.0, 9.6], [11.04, 12.72]];
  const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch);
  const holes = [];
  for (const [a, b] of ROWS) for (const x of xs) holes.push(rect(x - ww / 2, a, x + ww / 2, b));
  for (const x of [-4.0, -1.4, 1.4, 4.0].filter((x) => Math.abs(x) < W / 2 - 0.8)) holes.push(rect(x - 0.3, 14.05, x + 0.3, 14.9)); // zolderraampjes
  k.mat('baksteen').slab(rect(-W / 2, 4.55, W / 2, 15.6), 0, WALL, C41.brick, { holes });
  for (const [a, b] of ROWS) {
    for (const x of xs) k.pane(x, a, b, ww, { colour: C41.frame, glass: C41.glass, cols: 1, rows: 1, transom: b - 0.5, frame: 0.06 });
    k.mat('natuursteen').block(xs[0] - ww / 2 - 0.2, b, 0, xs[n - 1] + ww / 2 + 0.2, b + 0.12, WALL + 0.06, C41.lintel); // lateiband
    k.block(xs[0] - ww / 2 - 0.1, a - 0.08, 0, xs[n - 1] + ww / 2 + 0.1, a, WALL + 0.05, C41.lintel); // dorpel
  }
  for (const x of [-4.0, -1.4, 1.4, 4.0].filter((x) => Math.abs(x) < W / 2 - 0.8)) k.pane(x, 14.05, 14.9, 0.6, { colour: 'eeeeea', glass: C41.glass, frame: 0.06 });
  k.mat('baksteen').ledge(-W / 2, W / 2, 13.8, prof([[0.05, 0.12]]), '7a6648'); // tandlijst (vereenvoudigd)
  // gootlijst op consoles
  k.mat('natuursteen');
  for (let x = -W / 2 + 0.4; x < W / 2 - 0.2; x += 0.9) k.block(x - 0.06, 15.2, 0, x + 0.06, 15.6, WALL + 0.35, C41.dorm);
  k.ledge(-W / 2 - 0.1, W / 2 + 0.1, 15.6, prof([[0.45, 0.25]]), C41.dorm);
  // pui: wit met etalages en kleine borden
  k.mat('pleister').slab(rect(-W / 2 - 0.1, 0, W / 2 + 0.3, 4.55), 0, WALL + 0.12, C41.pui, { holes: ops.map(([a, b]) => rect(a, 0.02, b, 3.04)) });
  k.mat('natuursteen').ledge(-W / 2 - 0.15, W / 2 + 0.35, 4.48, prof([[0.18, 0.08]]), C41.lintel);
}
/** Pannen mansarde 15,85 → 17,3 m, 1,3 m terug, met dichte zijwangen (steekt boven de buren uit). */
function mansarde(W, { M0 = 15.85, M1 = 17.3, MD = 1.3 } = {}) {
  const zf = WALL + 0.3, zb = WALL - MD, xl = -W / 2 - 0.1, xr = W / 2 + 0.1;
  k.mat('dak').add([[xl, M0, zf], [xr, M0, zf], [xr - 0.6, M1, zb], [xl + 0.6, M1, zb], [xl, M0, zb], [xr, M0, zb]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C41.roof);
}
const g41 = gevel('0014100010913481', [-182.3, 246.4], [-167.3, 240.6]);
{
  k.node('vm41-voor');
  const W = g41.breedte;
  // etalages: vijf openingen (3,04 m hoog) in de witte pui; boven elk een klein bord
  const s = W / 16.08, ops = [[-7.13, -4.73], [-4.2, -1.74], [-1.24, 1.22], [1.75, 4.18], [4.71, 7.03]].map(([a, b]) => [a * s, b * s]);
  raamstroken(W, 9, { ops });
  for (const [a, b] of ops) {
    k.pane((a + b) / 2, 0.02, 3.04, b - a, { z: 0.06, colour: C41.puiFrame, glass: '2a2f33', frame: 0.06 });
    k.mat('schrijnwerk').block(a + 0.15, 3.15, WALL + 0.12, b - 0.15, 3.65, WALL + 0.16, 'e2e2de'); // borden boven de etalages
  }
  merkBord(k, 'Schuurman Schoenen', { x: -0.2, y: 3.7, z: WALL + 0.12, w: 4.6, h: 0.42, tekst: 'SCHUURMAN SCHOENEN', bord: false, fg: C41.letters, font: 'archivo', depth: 0.05 });
  // mansarde met twee dakkapellen (segmentboog, licht natuursteen)
  mansarde(W);
  for (const xc of [-2.9 * W / 15.5, 3.6 * W / 15.5]) {
    k.mat('natuursteen').block(xc - 0.75, 13.95, 0, xc + 0.75, 16.4, WALL + 0.12, C41.dorm);
    k.mat('natuursteen').arch(xc, 16.4, 1.5, 0.25, 0.2, -0.6, WALL + 0.12, C41.dorm, { n: 6 });
    k.pane(xc, 14.0, 16.15, 0.95, { z: WALL + 0.06, colour: C41.frame, glass: C41.glass, cols: 2, rows: 1, transom: 15.4, frame: 0.06 });
  }
  plint(-W / 2, W / 2);
}
// zijgevel aan de Stoeldraaierstraat: zelfde opbouw (geschat uit Mapillary 1575839109288587 / 903238043564441, schuin)
const g41z = gevel('0014100010913481', [-188.0, 232.6], [-182.3, 246.4]);
{
  k.node('vm41-zij');
  const W = g41z.breedte;
  const ops = Array.from({ length: 4 }, (_, i) => [-W / 2 + 1.2 + i * 3.2, -W / 2 + 3.8 + i * 3.2]);
  raamstroken(W, 9, { pitch: 1.3, ops });
  for (const [a, b] of ops) k.pane((a + b) / 2, 0.02, 3.04, b - a, { z: 0.06, colour: C41.puiFrame, glass: '2a2f33', frame: 0.06 });
  mansarde(W);
  plint(-W / 2, W / 2);
}

// ── Vismarkt 19 (BAG 0014100010927607, geen adres in de spec; foto: Vero Moda): wit gepleisterd, drie assen met
//    olijf-crème omlijstingen met kuif, twee vensterrijen, kroonlijst, pannen schilddak met twee schoorstenen; winkelpui
//    met letters (VERO MODA). Maten: Commons 'Groningen - Vismarkt 19.jpg' (2017, frontaal, 161 px/m). ──
const g19 = gevel('0014100010927607', [-86.7, 200.5], [-81.2, 197.7]);
{
  k.node('vm19-voor');
  const W = g19.breedte, L = -W / 2, R = W / 2, s = W / 6.2;
  const C = { wall: 'ebeae5', trim: 'cdc3a2', crest: 'b99b52', frame: 'f2f1ec', glass: '2a3136', letters: 'c9cbcc' };
  const AX = [-1.84 * s, -0.05 * s, 1.75 * s], WW = 1.09, ROWS = [[5.27, 7.89, 6.96], [8.75, 11.31, 10.41]];
  const holes = AX.flatMap((x) => ROWS.map(([a, b]) => [...rect(x - WW / 2, a, x + WW / 2, b - 0.2).slice(0, 2), ...k.roundTop(x, b - 0.2, WW, { n: 4, rise: 0.2 }).reverse()]));
  k.mat('pleister').slab(rect(L, 0, R, 13.04), 0, WALL, C.wall, { holes: [...holes, rect(-2.36 * s, 0.02, 2.39 * s, 3.6)] });
  for (const x of AX) for (const [a, b, t] of ROWS) {
    k.pane(x, a, b - 0.2, WW, { colour: C.frame, glass: C.glass, transom: t, frame: 0.07 });
    k.mat('glas').add([[x - WW / 2, b - 0.2, 0.03], [x + WW / 2, b - 0.2, 0.03], [x, b, 0.03]], [[0, 1, 2]], C.glass);
    k.mat('pleister');
    k.block(x - WW / 2 - 0.2, a - 0.12, 0, x - WW / 2, b, WALL + 0.06, C.trim); // omlijsting
    k.block(x + WW / 2, a - 0.12, 0, x + WW / 2 + 0.2, b, WALL + 0.06, C.trim);
    k.arch(x, b - 0.2, WW, 0.2, 0.2, 0, WALL + 0.06, C.trim, { n: 6 });
    k.block(x - WW / 2 - 0.25, a - 0.18, 0, x + WW / 2 + 0.25, a - 0.06, WALL + 0.1, C.trim); // dorpel
    k.mat('natuursteen').box(x, b + 0.18, WALL + 0.06, 0.4, 0.42, 0.12, C.crest); // kuif
  }
  k.mat('pleister');
  k.ledge(L, R, 4.85, prof([[0.04, 0.1]]), C.wall); // lijst boven de pui
  k.ledge(L - 0.05, R + 0.05, 13.04, prof([[0.1, 0.12], [0.25, 0.15], [0.38, 0.13]]), 'e4e2dc'); // kroonlijst
  // pannen schilddak (laag, 13,4 → 14,6 m) met twee bakstenen schoorstenen (foto: x -2,3…-1,3 en 0…1,0, top 14,9)
  {
    const y0 = 13.42, y1 = 14.6, zf = WALL + 0.3, zb = -3.0;
    k.mat('dak').add([[L, y0, zf], [R, y0, zf], [R - 1.2, y1, zb], [L + 1.2, y1, zb], [L, y0, zb], [R, y0, zb]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], '3a3634');
    k.mat('baksteen');
    for (const [a, b] of [[-2.3 * s, -1.33 * s], [0, 1.0 * s]]) k.block(a, 13.6, -1.8, b, 14.9, -1.2, '6b3a2c');
  }
  merkBord(k, 'Vero Moda', { x: 0.1, y: 3.8, z: WALL, w: 2.6, h: 0.42, tekst: 'VERO MODA', bord: false, fg: C.letters, font: 'archivo', depth: 0.04 });
  k.pane(0.015 * s, 0.02, 3.6, 4.75 * s, { z: 0.0, colour: '3a3f44', glass: '2c2f30', cols: 3, rows: 1, transom: 2.85, frame: 0.07, bar: 0.06 });
  plint(L, R);
}

// ── Vismarkt 18 (BAG 0014100010919561, geen adres in de spec; hoek Pelsterstraat, zuidwand): antraciet pleister
//    (1938, gerenoveerd); pui met drie hoge openingen, eerste verdieping drie brede ramen, daarboven links een smalle
//    vensterkolom en rechts een groot venster over twee verdiepingen (2×2). Bovenkant niet gezien (geschat 16 m).
//    Bronnen: Mapillary 824174541637086, 741053349905549, 216155660051522 (2020, schuin vanaf het oosten). ──
const g18 = gevel('0014100010919561', [-27.6, 215.3], [-36.4, 221.4]);
{
  k.node('vm18-voor');
  const W = g18.breedte, L = -W / 2, R = W / 2;
  const C = { wall: '4b4e50', frame: '25282a', glass: '2b3134', grille: '3a3d3f' };
  const TOP = 16.0;
  const holes = [];
  const pui = [[L + 3.9, L + 5.9], [L + 6.3, L + 8.3], [L + 8.7, R - 0.4]];
  const f1 = [[L + 1.2, L + 3.2], [L + 3.9, L + 5.9], [L + 6.3, L + 8.3], [L + 8.7, R - 0.4]];
  const big = [L + 5.4, R - 0.6];
  for (const [a, b] of pui) holes.push(rect(a, 0.3, b, 3.9));
  holes.push(rect(L + 1.2, 0.02, L + 3.2, 3.2)); // entree
  for (const [a, b] of f1) holes.push(rect(a, 4.7, b, 6.5));
  holes.push(rect(big[0], 7.3, big[1], 12.6));
  for (const y of [7.9, 10.9, 13.6]) holes.push(rect(L + 3.0, y, L + 3.9, y + 1.4));
  for (const x of [L + 6.4, L + 8.6]) holes.push(rect(x - 0.45, 13.6, x + 0.45, 15.0));
  k.mat('pleister').slab(rect(L, 0, R, TOP), 0, WALL, C.wall, { holes });
  for (const [a, b] of pui) {
    k.pane((a + b) / 2, 0.3, 3.9, b - a, { z: -0.1, colour: C.frame, glass: '2a2c2c', frame: 0.06 });
    k.mat('ijzer');
    for (let y = 0.5; y < 3.8; y += 0.22) k.block(a + 0.06, y, -0.04, b - 0.06, y + 0.03, -0.02, C.grille); // rolluik
  }
  k.pane(L + 2.2, 0.02, 3.2, 2.0, { z: -0.1, colour: C.frame, glass: '2a2c2c', cols: 2, frame: 0.07 });
  for (const [a, b] of f1) k.pane((a + b) / 2, 4.7, 6.5, b - a, { z: -0.05, colour: C.frame, glass: C.glass, frame: 0.06 });
  k.pane((big[0] + big[1]) / 2, 7.3, 12.6, big[1] - big[0], { z: -0.05, colour: C.frame, glass: C.glass, cols: 2, rows: 1, transom: 9.95, frame: 0.08, bar: 0.07 });
  for (const y of [7.9, 10.9, 13.6]) k.pane(L + 3.45, y, y + 1.4, 0.9, { z: -0.05, colour: C.frame, glass: C.glass, frame: 0.06 });
  for (const x of [L + 6.4, L + 8.6]) k.pane(x, 13.6, 15.0, 0.9, { z: -0.05, colour: C.frame, glass: C.glass, frame: 0.06 });
  k.mat('pleister');
  for (const [a, b] of f1) k.block(a - 0.05, 4.62, 0, b + 0.05, 4.7, WALL + 0.06, '55585a'); // dorpels
  k.block(big[0] - 0.05, 7.22, 0, big[1] + 0.05, 7.3, WALL + 0.06, '55585a');
  k.block(L, TOP - 0.1, 0, R, TOP + 0.05, WALL + 0.04, '434648'); // dakrand
  plint(L, R);
}

save('vismarkt-33-41', k, [
  { knoop: 'vm33-voor', bag: '0014100010911010', gevel: g33 },
  { knoop: 'vm35-voor', bag: '0014100010934630', gevel: g35 },
  { knoop: 'vm37-voor', bag: '0014100010930247', gevel: g37 },
  { knoop: 'vm39-voor', bag: '0014100010946114', gevel: g39 },
  { knoop: 'vm41-voor', bag: '0014100010913481', gevel: g41 },
  { knoop: 'vm41-zij', bag: '0014100010913481', gevel: g41z },
  { knoop: 'vm19-voor', bag: '0014100010927607', gevel: g19 },
  { knoop: 'vm18-voor', bag: '0014100010919561', gevel: g18 },
], { bron: 'docs/panden/vismarkt-33-41.md', append: true });
for (const [n, g] of Object.entries({ g33, g35, g37, g39, g41, g41z, g19, g18 })) console.log(n, g.breedte, 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
