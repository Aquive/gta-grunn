// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Uurwerkersplein, plak 1: De Uurwerker (BAG 0014100010918000, 1988), het binnenplein achter de Kleine Kromme Elleboog.
// (a) noordwand van het plein (footprintzijde 23→24, 26,3 m): links de onderdoorgang naar de Uurwerkersgang, dan de witte
//     gepleisterde bovenbouw met vijf rode bakstenen penanten, vier etalageruiten en de entreetravee met het zwarte bord
//     UURWERKER. (b) westwand (zijde 0→1) met UURWERKERTJE en de gebogen erker (zijden 1→2→3→4).
// Let op: de spec/vorige agent dacht 949393 rand 4; de foto's (Mapillary 2018 + 2021) tonen dat de pui op 918000 staat.
// Niet gebakken (geen bruikbare foto): 930448 (Harmoniegebouw), 926382, 017055, 949393.
// Bakken: node scripts/bake/uurwerkersplein-1.mjs. Assen per knoop: x rechts gezien vanaf het plein, y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { loadMerkFonts, letters, measure } from './merk.mjs';
import { save, bagPand } from './pandData.mjs';
import { loadBakeFont } from './ttf.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
await loadMerkFonts();
const bebas = await loadBakeFont('bebas');
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const BAG = '0014100010918000';
const fp = bagPand(BAG).footprint;
/** Gevelvlak tussen twee footprinthoeken, 12 cm naar buiten. Niet gevel(): de westarm ligt 8 m vóór de noordwand,
 *  dan zou gevel() het model zo ver naar voren schuiven. */
const vlak = (a, b, uit = 0.12) => {
  const pl = edgePlacement(a, b, fp);
  const anker = [+(pl.anker[0] + pl.normaal[0] * uit).toFixed(3), +(pl.anker[1] + pl.normaal[1] * uit).toFixed(3)];
  return { ...pl, anker, uit };
};
// De schil van 918000 is een U: delen vóór een gevellijn (oostarm, westarm) zou het standaardvlak omlaagdrukken
// (helling 0,25 ook naar voren). Daarom één vast vlak op de nokhoogte van de BAG-schil (14,8): geen verlaging.
const SCHIL = { hoogte: 15, helling: 0 };

// ═══════════════ (a) Noordwand van het plein. Gezien: Mapillary 524676402042316 (2021-04-20, frontaal),
//   1840470762804918 (2021, door de steeg), 294607408787832 en 377863773537209 (2018-09-04, onderdoorgang + eerste ruit).
//   Maten: travee-ritme 4,5 m en ruit 3,96 × 3,0 (verhouding 1,31 op de foto) en verdiepingshoogte 2,8 (verhouding
//   verdieping/travee 0,62 op twee foto's) zijn geschat uit fotoverhoudingen; breedte uit BAG. ═══
const gN = vlak(fp[23], fp[24]);
const C = {
  wit: 'e2ddd0', brick: '7a3a2a', kozijn: '24272a', glas: '1d2326', glasPui: '161b1d', plint: '3b3c3e', bord: '141414',
  letter: 'f4f4f0', groen: '7dc243', deco: 'eeeeea', tunnel: '30261f', tunnelPlafond: '4a3f33', licht: 'e9dca0',
  muur: 'b08a52', uitgang: 'c9c8c0', lamp: '2a2a28', lampGlas: 'f1d58a',
};
{
  k.node('uw-noord');
  const W = gN.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 12.9, PEN = 0.55, BAY = 3.96, PAS = [0.5, 3.6], PAS_H = 3.1;
  const GL = [0.15, 3.15];
  const FL = [[4.8, 6.7], [7.6, 9.5], [10.4, 12.3]]; // vensterbanden 1e–3e verdieping
  // penanten vanaf het eind van de onderdoorgang: 6 penanten, 5 traveeën (4 ruiten + entree)
  const pen = [], bays = [];
  for (let i = 0, x = PAS[1]; i < 6; i++) { pen.push([x, x + PEN]); if (i < 5) bays.push([x + PEN, x + PEN + BAY]); x += PEN + BAY; }
  const scale = (W - PAS[1]) / (pen[5][1] - PAS[1]); // passend maken op de BAG-breedte
  const sc = (v) => PAS[1] + (v - PAS[1]) * scale;
  for (const p of pen) { p[0] = sc(p[0]); p[1] = sc(p[1]); }
  for (const b of bays) { b[0] = sc(b[0]); b[1] = sc(b[1]); }
  // gaten: onderdoorgang, puien, vensters (twee per travee per verdieping; ook boven de onderdoorgang)
  const holes = [rect(s(PAS[0]), 0, s(PAS[1]), PAS_H)];
  const ramen = [];
  for (const [a, b] of bays) {
    holes.push(rect(s(a), GL[0], s(b), GL[1]));
    const m = (a + b) / 2;
    for (const [y0, y1] of FL) for (const dx of [-0.92, 0.92]) ramen.push([m + dx, y0, y1]);
  }
  for (const [y0, y1] of FL) ramen.push([(PAS[0] + PAS[1]) / 2, y0, y1]);
  for (const [x, y0, y1] of ramen) holes.push(rect(s(x - 0.58), y0, s(x + 0.58), y1));
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, C.wit, { holes });
  // penanten: rode baksteen, iets naar voren, tot boven de goot; hoekpenant links (baksteen van het westblok)
  k.mat('baksteen');
  k.block(L, 0, 0, s(PAS[0]), EAVE + 0.25, WALL + 0.12, C.brick);
  for (const [a, b] of pen) k.block(s(a), 0, 0, s(b), EAVE + 0.25, WALL + 0.12, C.brick);
  // dakrand
  k.mat('pleister').block(L, EAVE, 0, R, EAVE + 0.25, WALL + 0.06, C.wit);
  // vensters: donker kozijn, bovenlicht in twee ruitjes
  for (const [x, y0, y1] of ramen) {
    k.pane(s(x), y0, y1, 1.16, { colour: C.kozijn, glass: C.glas, cols: 1, rows: 1, transom: y1 - 0.42, top: { cols: 2, rows: 1 }, frame: 0.06 });
    k.mat('pleister').block(s(x) - 0.62, y0 - 0.05, 0, s(x) + 0.62, y0, WALL + 0.05, C.deco);
  }
  // etalageruiten (zwarte stalen pui) op een donkere plint
  for (const [i, [a, b]] of bays.entries()) {
    const m = (a + b) / 2, w = b - a;
    k.mat('natuursteen').block(s(a), 0, 0, s(b), GL[0], WALL - 0.02, C.plint);
    if (i < 4) k.pane(s(m), GL[0], GL[1], w, { z: 0.04, colour: C.kozijn, glass: C.glasPui, cols: 1, rows: 1, frame: 0.07 });
  }
  // ruit 1: UURWERKER drie keer op het glas (groengeel, 2021); ruit 4: klokhuisjes (witte vierkantjes, schuin)
  {
    const [a, b] = bays[0], m = s((a + b) / 2);
    k.mat('neon');
    for (const [j, y] of [1.15, 1.75, 2.35].entries()) letters(k, 'UURWERKER', m, y, 0.1, (b - a) * 0.78, 0.5, { font: 'bebas', colour: j === 1 ? 'c7d84a' : 'a9c83c', depth: 0.005 });
    const [c, d] = bays[3];
    k.mat('neon');
    const deco = [[0.25, 2.5, 0.35, 20], [0.45, 2.1, 0.3, -15], [0.62, 2.7, 0.28, 35], [0.7, 1.7, 0.45, 10], [0.85, 2.4, 0.55, -8], [0.38, 1.6, 0.32, 40], [0.55, 1.2, 0.3, -30]];
    for (const [f, y, r, rot] of deco) {
      const cx = s(c + (d - c) * f);
      k.at({ x: cx, y, z: 0.1, roll: (rot * Math.PI) / 180 }, () => {
        const t = 0.035;
        k.block(-r / 2, -r / 2, 0, r / 2, -r / 2 + t, 0.006, C.deco).block(-r / 2, r / 2 - t, 0, r / 2, r / 2, 0.006, C.deco)
          .block(-r / 2, -r / 2, 0, -r / 2 + t, r / 2, 0.006, C.deco).block(r / 2 - t, -r / 2, 0, r / 2, r / 2, 0.006, C.deco)
          .block(-r * 0.2, -r * 0.2, 0, r * 0.2, r * 0.2, 0.006, C.deco);
      });
    }
  }
  // entreetravee: zwarte deuren tussen witte siersmeedwerk-panelen (wijzerplaat-motief), bord UURWERKER erboven
  {
    const [a, b] = bays[4], m = s((a + b) / 2), w = b - a;
    k.pane(m, GL[0], GL[1] - 0.25, 1.9, { z: -0.0, colour: C.kozijn, glass: C.glasPui, cols: 2, rows: 1, frame: 0.07 });
    k.mat('schrijnwerk').block(s(a), GL[1] - 0.25, 0.0, s(b), GL[1], 0.06, C.kozijn);
    for (const sx of [-1, 1]) {
      const x0 = m + sx * 0.95, x1 = m + sx * (w / 2);
      k.mat('glas').add([[Math.min(x0, x1), GL[0], 0.02], [Math.max(x0, x1), GL[0], 0.02], [Math.max(x0, x1), GL[1] - 0.25, 0.02], [Math.min(x0, x1), GL[1] - 0.25, 0.02]], [[0, 1, 2, 3]], C.glasPui);
      k.mat('schrijnwerk');
      const xa = Math.min(x0, x1), xb = Math.max(x0, x1);
      k.block(xa, GL[0], 0.03, xa + 0.08, GL[1] - 0.25, 0.09, C.deco).block(xb - 0.08, GL[0], 0.03, xb, GL[1] - 0.25, 0.09, C.deco);
      k.block(xa, 1.7, 0.03, xb, 1.76, 0.09, C.deco);
      k.at({ x: (xa + xb) / 2, y: 2.25, z: 0.03, roll: sx * 0.6 }, () => k.block(-0.03, -0.45, 0, 0.03, 0.45, 0.06, C.deco));
    }
    // bord: zwarte kast, witte Bebas-letters, de W groen
    const BY = 3.3, BH = 1.15, BW = Math.min(w - 0.2, 3.3), BD = 0.35;
    k.mat('schrijnwerk').block(m - BW / 2, BY, WALL, m + BW / 2, BY + BH, WALL + BD, C.bord);
    const segs = [['UUR', C.letter], ['W', C.groen], ['ERKER', C.letter]];
    const tot = measure(bebas, 'UURWERKER').adv, hT = BH * 0.48, sT = Math.min((BW * 0.84) / tot, hT / 0.7);
    let x = m - (tot * sT) / 2;
    k.mat('neon');
    for (const [t, col] of segs) { const wS = measure(bebas, t).adv * sT; letters(k, t, x, BY + BH / 2, WALL + BD, wS, hT, { font: 'bebas', colour: col, align: 'left', depth: 0.03 }); x += wS; }
  }
  // wandlantaarns op de penanten (≈ 3,3 m)
  for (const [a, b] of pen.slice(0, 5)) {
    const x = s((a + b) / 2);
    k.mat('ijzer').block(x - 0.11, 3.0, WALL + 0.12, x + 0.11, 3.42, WALL + 0.34, C.lamp);
    k.mat('neon').block(x - 0.08, 3.05, WALL + 0.15, x + 0.08, 3.37, WALL + 0.35, C.lampGlas);
  }
  // onderdoorgang Uurwerkersgang: de BAG-schil is hier dicht, dus als 'tunnelbeeld' getekend: donker gat, plafond met
  // lichtvlakken, de muurschildering (chef met koekoeksklok) links en het licht van de uitgang achterin.
  {
    const x0 = s(PAS[0]), x1 = s(PAS[1]), z = 0.01;
    k.mat('pleister').add([[x0, 0, z], [x1, 0, z], [x1, PAS_H, z], [x0, PAS_H, z]], [[0, 1, 2, 3]], C.tunnel);
    k.mat('pleister').add([[x0, PAS_H - 0.55, z + 0.004], [x1, PAS_H - 0.55, z + 0.004], [x1, PAS_H, z + 0.004], [x0, PAS_H, z + 0.004]], [[0, 1, 2, 3]], C.tunnelPlafond);
    const cx = (x0 + x1) / 2;
    k.mat('neon');
    for (const [dy, f] of [[0.12, 0.8], [0.32, 0.55], [0.46, 0.38]]) k.add([[cx - f * 0.6, PAS_H - dy - 0.06, z + 0.008], [cx + f * 0.6, PAS_H - dy - 0.06, z + 0.008], [cx + f * 0.6, PAS_H - dy, z + 0.008], [cx - f * 0.6, PAS_H - dy, z + 0.008]], [[0, 1, 2, 3]], C.licht);
    k.mat('pleister').add([[cx - 0.35, 0, z + 0.006], [cx + 0.35, 0, z + 0.006], [cx + 0.35, 2.3, z + 0.006], [cx - 0.35, 2.3, z + 0.006]], [[0, 1, 2, 3]], C.uitgang);
    k.add([[x0, 0.3, z + 0.006], [cx - 0.45, 0.45, z + 0.006], [cx - 0.45, 2.2, z + 0.006], [x0, 2.45, z + 0.006]], [[0, 1, 2, 3]], C.muur);
    // binnenkant van de dagkanten (baksteen), 35 cm diep, zodat het gat diepte heeft
    k.mat('baksteen').block(x0, 0, -0.04, x0 + 0.08, PAS_H, 0.02, C.brick).block(x1 - 0.08, 0, -0.04, x1, PAS_H, 0.02, C.brick);
  }
}

// ═══════════════ (b1) Westwand van het plein (zijde 0→1, 8,3 m): rode baksteen, vier lagen, witte kozijnen met blauw
//   glas; begane grond met klimop op de penanten, donkere ruiten en de deur van UURWERKERTJE bij de hoek.
//   Gezien: Mapillary 240097504583368 + 925285538014678 (2021-04-20), 377863773537209 (2018-09-04, links).
//   Raamassen en hoogtes geschat (zelfde verdiepingen als de noordwand; vensterbanken lijnen op de foto). ═══
const gW = vlak(fp[0], fp[1]);
const CB = { brick: '74382a', kozijn: 'eeeeea', glas: '1f2a44', klimop: '1f2f1a', klimop2: '27391f', pui: '1a1d1f', bord: '1b1b1b' };
const FLW = [[4.8, 6.7], [7.6, 9.5], [10.4, 12.3]];
const EAVE_W = 12.9;
{
  k.node('uw-west');
  const W = gW.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const COLS = [1.9, 3.5, 5.6, 7.1]; // vensterassen vanaf de erker (zuid) naar de hoek (noord)
  const GROUND = [[0.35, 2.35], [2.85, 4.85], [5.25, 6.3]], DOOR = [6.65, 7.65];
  const holes = [];
  for (const c of COLS) for (const [y0, y1] of FLW) holes.push(rect(s(c - 0.53), y0, s(c + 0.53), y1));
  for (const [a, b] of GROUND) holes.push(rect(s(a), 0.25, s(b), 3.2));
  holes.push(rect(s(DOOR[0]), 0, s(DOOR[1]), 3.0));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE_W), 0, WALL, CB.brick, { holes });
  k.mat('baksteen').block(L, EAVE_W, 0, R, EAVE_W + 0.25, WALL + 0.06, CB.brick);
  for (const c of COLS) for (const [y0, y1] of FLW) {
    k.pane(s(c), y0, y1, 1.06, { colour: CB.kozijn, glass: CB.glas, cols: 1, rows: 1, transom: y1 - 0.42, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.mat('natuursteen').block(s(c) - 0.6, y0 - 0.06, 0, s(c) + 0.6, y0, WALL + 0.06, '8a8580');
  }
  for (const [a, b] of GROUND) k.pane(s((a + b) / 2), 0.25, 3.2, b - a, { colour: CB.kozijn, glass: CB.pui, cols: 2, rows: 1, transom: 2.5, frame: 0.07 });
  k.pane(s((DOOR[0] + DOOR[1]) / 2), 0, 3.0, DOOR[1] - DOOR[0], { z: -0.02, colour: '161616', glass: CB.pui, cols: 1, rows: 3, transom: 2.4, frame: 0.07 });
  // klimop op de penanten (tot ~4,2 m) en als band onder de eerste verdieping
  const ivy = [[0, 0.35], [2.35, 2.85], [4.85, 5.25], [6.3, 6.65], [7.65, W]];
  k.mat('schrijnwerk');
  for (const [i, [a, b]] of ivy.entries()) k.block(s(a) - 0.05, 0, WALL, s(b) + 0.05, 3.6 + (i % 2) * 0.5, WALL + 0.12, i % 2 ? CB.klimop : CB.klimop2);
  k.block(L, 3.3, WALL, R, 3.95, WALL + 0.1, CB.klimop);
  // bord UURWERKERTJE boven de deur (donker, witte letters)
  const bx = s((DOOR[0] + DOOR[1]) / 2) - 0.3;
  k.mat('schrijnwerk').block(bx - 1.0, 3.2, WALL + 0.1, bx + 1.0, 3.75, WALL + 0.16, CB.bord);
  k.mat('neon');
  letters(k, 'UURWERKERTJE', bx, 3.475, WALL + 0.16, 1.8, 0.34, { font: 'bebas', colour: 'f2f2ee', depth: 0.02 });
}

// ═══════════════ (b2) Gebogen erker op de zuidpunt van de westarm (zijden 1→2→3→4, koorde 7,4 m, bol 2,4 m).
//   Gezien: Mapillary 240097504583368 (2021): rode baksteen, doorlopende vensterbanden met witte stijlen per laag,
//   witte gebogen band (luifelrand) boven de donkere, glazen begane grond. Kromming (superellips) geschat uit de
//   BAG-hoeken; hoogtes als de westwand. ═══
const gE = vlak(fp[4], fp[1]);
{
  k.node('uw-erker');
  const W = gE.breedte, H = W / 2, Z = 2.48, P = 3, N = 18;
  const curve = [];
  for (let i = 0; i <= N; i++) {
    const t = -1 + (2 * i) / N, x = t * H;
    curve.push([x, Z * Math.max(0, 1 - Math.abs(t) ** P) ** (1 / P)]);
  }
  /** Band langs de kromming van y0 tot y1, `off` m naar buiten (langs de x-z-normaal). */
  const norm = (i) => {
    const a = curve[Math.max(0, i - 1)], b = curve[Math.min(N, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    return [dz / l, -dx / l];
  };
  const band = (y0, y1, off, col, { from = 0, to = N } = {}) => {
    const pts = [], faces = [];
    for (let i = from; i <= to; i++) {
      const [nx, nz] = norm(i), [x, z] = curve[i];
      pts.push([x + nx * off, y0, z + nz * off], [x + nx * off, y1, z + nz * off]);
    }
    for (let i = 0; i < to - from; i++) faces.push([i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1]);
    k.add(pts, faces, col);
  };
  // begane grond: donker glas iets terug, witte gebogen luifelrand, baksteen erboven met vensterbanden
  k.mat('glas'); band(0, 3.2, -0.25, '1a1d1f');
  k.mat('schrijnwerk');
  for (let i = 1; i < N; i += 3) { const [x, z] = curve[i], [nx, nz] = norm(i); k.block(x - 0.04 - nx * 0.25, 0, z - 0.04 - nz * 0.25, x + 0.04 - nx * 0.25, 3.2, z + 0.04 - nz * 0.25, '2a2c2e'); }
  k.mat('pleister'); band(3.2, 4.05, 0.12, 'ecebe4');
  k.mat('baksteen'); band(4.05, 4.8, 0, CB.brick);
  for (const [i, [y0, y1]] of FLW.entries()) {
    k.mat('glas'); band(y0, y1, -0.06, CB.glas, { from: 2, to: N - 2 });
    k.mat('baksteen'); band(y1, i < 2 ? FLW[i + 1][0] : EAVE_W, 0, CB.brick);
    band(y0, y1, 0, CB.brick, { from: 0, to: 2 }); band(y0, y1, 0, CB.brick, { from: N - 2, to: N });
    // witte stijlen, onder- en bovendorpel, bovenlicht-regel
    k.mat('schrijnwerk');
    for (let j = 2; j <= N - 2; j += 2) { const [x, z] = curve[j]; k.block(x - 0.05, y0, z - 0.06, x + 0.05, y1, z + 0.04, CB.kozijn); }
    band(y0, y0 + 0.08, 0.02, CB.kozijn, { from: 2, to: N - 2 }); band(y1 - 0.08, y1, 0.02, CB.kozijn, { from: 2, to: N - 2 });
    band(y1 - 0.5, y1 - 0.44, 0.0, CB.kozijn, { from: 2, to: N - 2 });
  }
  k.mat('baksteen'); band(EAVE_W, EAVE_W + 0.25, 0.06, CB.brick);
  // dakvlak over de bol (de schil blijft eronder)
  const cap = [...curve.map(([x, z]) => [x, EAVE_W + 0.25, z + 0.06]), [H, EAVE_W + 0.25, -0.2], [-H, EAVE_W + 0.25, -0.2]];
  k.mat('dak').add(cap, [cap.map((_, i) => i)], '4a4a48');
}

save('uurwerkersplein-1', k, [
  { knoop: 'uw-noord', bag: BAG, gevel: gN, schil: SCHIL },
  { knoop: 'uw-west', bag: BAG, gevel: gW, schil: SCHIL },
  { knoop: 'uw-erker', bag: BAG, gevel: gE, schil: SCHIL },
], { bron: 'docs/panden/uurwerkersplein-1.md', append: true });
console.log('westwand', gW.breedte.toFixed(2), gW.richting, 'erker', gE.breedte.toFixed(2), gE.richting);
console.log('noordwand', gN.breedte.toFixed(2), 'richting', gN.richting);
