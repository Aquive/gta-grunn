// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westerkade, plak 4: nr. 16 (Noordnederlands Effektenkantoor) en nr. 15 (Pakhuis Bremen-De Lauwers, ronde voorkant in zes gevelvlakken). Bronnen en kleuren: docs/panden/westerkade-4.md.
// Assen per knoop: x rechts gezien vanaf het plein (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// ── Westerkade 16 (BAG 0014100010906878, 8,03 m, 1891; BAG h 15,7): bakstenen pakhuisgevel met trapeziumvormige topgevel, twee pilasters, drie erkers met marineblauwe kozijnen en witte banden, opschrift NOORDNEDERLANDS EFFEKTENKANTOOR (3D-letters), garagedeur en twee vierkante raampjes beneden.
//    Kleur gemeten: Commons 'Groningen - Westerkade 16 (3).jpg' (2017-08-22, CC BY-SA 4.0, zon, ProPhoto→sRGB), baksteen vak 735,1000,70,800 --zon → #82736f (9 % overbelicht door de witte voegen: GESCHAT); blauw (gangdeur ernaast) vak 1530,2400,150,150 --zon → #1f2847; rolluik vak 540,2310,60,150 --zon → #71706a.
//    Frontaal gezien (Commons (2): 124 px/m op 8,03 m). Hoogtes uit de foto (top 17,0 m; BAG meet lager). ──
const g16 = gevel('0014100010906878', [-581.5, 492], [-573.5, 492.7]);
const BR16 = '82736f', BLAUW = '1f2847', WIT = 'e8e6dd', GLAS = '1d2328';
{
  const W = g16.breedte;
  huis(k, {
    knoop: 'wk16-voor', W, mat: 'baksteen', col: BR16, eave: 14.6, winCol: BLAUW, glass: GLAS,
    rows: [{ y0: 0.9, y1: 1.85, cols: [W / 2 - 0.6, W / 2 + 0.56], w: 0.62, rows: 2, paneO: { colour: BLAUW } }],
    extra: (c) => {
      const mid = c.s(W / 2);
      // topgevel (driehoek boven de pilasters) en dak erachter
      k.mat('baksteen').slab([[mid - 2.85, 14.6], [mid + 2.85, 14.6], [mid, 17.0]], 0, WALL, BR16);
      k.mat('dak');
      for (const sg of [-1, 1]) k.add([[mid, 17.0, WALL - 0.05], [mid, 17.0, -9], [mid + sg * (W / 2 - 0.05), 14.6, -9], [mid + sg * (W / 2 - 0.05), 14.6, WALL - 0.05]], [[0, 1, 2, 3], [3, 2, 1, 0]], '6d757e');
      // pilasters met kapje
      k.mat('baksteen');
      for (const sg of [-1, 1]) {
        k.block(mid + sg * 3.275 - 0.43, 0, 0, mid + sg * 3.275 + 0.43, 14.4, WALL + 0.08, BR16);
        k.block(mid + sg * 3.275 - 0.5, 14.4, 0, mid + sg * 3.275 + 0.5, 14.9, WALL + 0.14, BR16);
      }
      // zolderluik met boog
      k.pane(mid + 0.1, 14.7, 16.0, 0.8, { z: WALL - 0.05, colour: BLAUW, glass: GLAS, arched: 0.35, cols: 1, rows: 1 });
      // erkers (links, midden, rechts) met witte banden en blauwe kozijnen
      const erker = (xm, w, d, y1) => {
        k.mat('schrijnwerk').block(mid + xm - w / 2, 2.7, WALL, mid + xm + w / 2, y1, WALL + d, BLAUW);
        const bands = [2.7, 5.6, 8.4, 11.0, y1 - 0.15];
        for (const y of bands) k.block(mid + xm - w / 2 - 0.05, y, WALL, mid + xm + w / 2 + 0.05, y + 0.15, WALL + d + 0.05, WIT);
        const secs = [[2.85, 5.6], [5.75, 8.4], [8.55, 11.0], [11.15, y1 - 0.15]];
        for (const [a, b] of secs) k.pane(mid + xm, a + 0.05, b - 0.05, w - 0.12, { z: WALL + d - 0.02, colour: BLAUW, glass: GLAS, cols: w > 1.4 ? 3 : 2, rows: 2, frame: 0.06, depth: 0.05 });
      };
      erker(-2.16, 1.1, 0.35, 13.5); erker(0.02, 1.7, 0.5, 14.0); erker(2.28, 1.0, 0.35, 13.5);
      // beneden: garagedeur met rolluik, etalage rechts
      k.mat('schrijnwerk').block(mid - 2.29 - 0.9, 0, WALL, mid - 2.29 + 0.9, 2.1, WALL + 0.05, BLAUW);
      k.block(mid - 2.29 - 0.78, 0, WALL + 0.05, mid - 2.29 + 0.78, 2.0, WALL + 0.07, '71706a');
      k.block(mid + 1.4, 0, WALL, mid + 3.25, 2.05, WALL + 0.05, BLAUW);
      k.pane(mid + 2.32, 0.1, 1.95, 1.7, { z: WALL + 0.03, colour: BLAUW, glass: GLAS, cols: 3, rows: 2, frame: 0.06, depth: 0.05 });
      // opschrift (3D-letters, lichtgrijs)
      k.mat('schrijnwerk');
      letters(k, 'NOORDNEDERLANDS', mid + 0.07, 14.25, WALL, 5.1, 0.45, { font: 'alfaslab', colour: 'd8d6d0', depth: 0.06 });
      letters(k, 'EFFEKTENKANTOOR', mid + 0.07, 13.7, WALL, 5.1, 0.45, { font: 'alfaslab', colour: 'd8d6d0', depth: 0.06 });
    },
  });
}

// ── Westerkade 15 (BAG 0014100010939133, 1891, BAG h 17,7): Pakhuis Bremen-De Lauwers, gemeentelijk monument: donkerbruine baksteen, vier lagen kleine boogramen, middenerker met boogbekroning en jaarsteen 1891, aan beide uiteinden een torentje met rode luiken, wit gepleisterde etalagelijst beneden, leien mansarde.
//    Kleur gemeten: Commons '20100604 Westerkade 15 (Pakhuis Bremen-De Lauwers) Groningen NL.jpg' (2010-06-04, CC BY-SA 3.0, zon, cilinderpanorama), `--zon --wb 1065,1030,14,130` (wit etalagekader in dezelfde zon): baksteen rechtervleugel vak 1175,420,45,400 → #716767; pijler vak 1010,400,30,400 → #675f5f; luiken vak 1538,330,14,60 → #865b5e; leien vak 770,120,200,40 → #494a4b; erker (kozijn) vak 760,620,12,120 (zelfde wb) → #2e3139; entree vak 800,1020,180,160 → #363531; wit kader klemt (#ffffff) → #f2f2f2.
//    Panorama: de ronde voorkant (R = 23,2 m, middelpunt −581,4 / 469,1) is in vier BAG-vlakken + twee kopgevels gebakken; vensterassen uit de panoramax (55,5 px/m, boog s = (x−245)/55,5 vanaf de westelijke hoek). Hoogtes uit de foto; kleine afwijking in de plaatsing van de erker (ligt op de knik) is geschat. ──
const BR15 = '716767', PIJLER = '675f5f', LUIK = '865b5e', LEI = '494a4b', ERKER = '2e3139', ENTREE = '363531', WIT15 = 'f2f2f2';
const ids = '0014100010939133';
const C = [-603.8, 475.1], D = [-600.7, 481.9], B = [-597.5, 485.8], E = [-591.4, 490.1], A = [-587.8, 491.4];
const facetten = [
  { knoop: 'wk15-w', a: [-604.5, 467.3], b: C, s0: -7.83, toren: true },
  { knoop: 'wk15-dc', a: C, b: D, s0: 0 },
  { knoop: 'wk15-bd', a: D, b: B, s0: 7.47, bay: 'l' },
  { knoop: 'wk15-eb', a: B, b: E, s0: 12.51, bay: 'r' },
  { knoop: 'wk15-ea', a: E, b: A, s0: 19.97 },
  { knoop: 'wk15-s', a: A, b: [-581.5, 491.8], s0: 23.8, toren: true },
];
const WRAMEN = [1.7, 3.1, 5.0, 6.8, 16.2, 18.0, 20.3, 21.7];
const RIJEN = [[4.8, 5.9], [7.8, 8.9], [11.0, 11.9], [14.3, 15.2]];
const gev15 = [];
for (const f of facetten) {
  // gevel(): a = links, b = rechts gezien vanaf buiten. Het W-vlak loopt van noord naar C; de rest van west naar oost: sleutels zo gekozen dat links = lagere s.
  const g = gevel(ids, f.a, f.b);
  const W = g.breedte;
  gev15.push({ knoop: f.knoop, bag: ids, gevel: g });
  const cols = WRAMEN.map((s) => s - f.s0).filter((x) => x > 0.45 && x < W - 0.45);
  const rows = f.toren ? [] : RIJEN.map(([y0, y1]) => ({ y0, y1, cols, w: 0.8, arch: 0.18, rows: 2, sill: false, paneO: { colour: '2a2e33', cols: 1 } })).filter((r) => r.cols.length);
  huis(k, {
    knoop: f.knoop, W, mat: 'baksteen', col: BR15, eave: 16.6, winCol: '2a2e33', glass: GLAS,
    rows,
    roof: { y0: 16.7, y1: 18.0, diep: 6, col: LEI, uit: 0.3 },
    extra: (c) => {
      // witte etalagelijst beneden (drie vensters per vleugel) met donkere ruiten
      k.mat('pleister');
      const wl = (x0, x1) => { k.block(c.s(x0), 0.1, 0, c.s(x1), 3.2, WALL + 0.06, WIT15); k.pane(c.s((x0 + x1) / 2), 0.55, 2.7, x1 - x0 - 0.5, { z: WALL + 0.05, colour: '33383f', glass: '2a2e33', cols: 3, rows: 1, frame: 0.06, depth: 0.05 }); };
      const lo = (a, b) => [Math.max(0.0, a - f.s0), Math.min(W, b - f.s0)];
      if (!f.toren) for (const [a, b] of [[0.7, 7.9], [14.7, 22.6]]) { const [x0, x1] = lo(a, b); if (x1 - x0 > 1.2) wl(x0, x1); }
      // pijlers van de erker en entree
      if (f.bay) {
        k.mat('baksteen');
        const pil = (a, b) => { const [x0, x1] = lo(a, b); if (x1 - x0 > 0.1) k.block(c.s(x0), 0, 0, c.s(x1), 17.4, WALL + 0.1, PIJLER); };
        pil(8.1, 9.2); pil(13.5, 14.7);
        k.mat('schrijnwerk');
        const [x0, x1] = lo(9.2, 13.5);
        if (x1 - x0 > 0.1) {
          k.block(c.s(x0), 3.2, WALL, c.s(x1), 14.7, WALL + 0.5, ERKER);       // erker boven de entree
          for (let y = 3.6; y < 14.5; y += 2.9) k.pane(c.s((x0 + x1) / 2), y, y + 2.6, x1 - x0 - 0.2, { z: WALL + 0.48, colour: ERKER, glass: '2a3a48', cols: 3, rows: 2, frame: 0.06, depth: 0.05 });
          k.block(c.s(x0), 0, WALL, c.s(x1), 3.1, WALL + 0.08, ENTREE);        // entree
        }
        if (f.bay === 'l') { k.mat('natuursteen').block(c.s(3.0), 16.2, WALL, c.s(4.6), 17.0, WALL + 0.06, '9b9a94'); letters(k, '1891', c.s(3.8), 16.6, WALL + 0.06, 1.1, 0.5, { font: 'alfaslab', colour: '4d484d', depth: 0.03 }); }
      }
      if (f.toren) {
        // torentje: pilasters, luiken en een smal wit venster
        k.mat('baksteen'); k.block(c.L - 0.01, 0, 0, c.s(0.7), 17.3, WALL + 0.1, PIJLER); k.block(c.s(W - 0.7), 0, 0, c.R + 0.01, 17.3, WALL + 0.1, PIJLER);
        const xm = W / 2;
        k.mat('pleister').block(c.s(xm - 0.5), 0.5, WALL, c.s(xm + 0.5), 16.0, WALL + 0.05, WIT15);
        k.mat('schrijnwerk');
        for (const sg of [-1, 1]) k.block(c.s(xm + sg * 0.95 - 0.28), 0.5, WALL, c.s(xm + sg * 0.95 + 0.28), 16.0, WALL + 0.08, LUIK);
        for (const [y0, y1] of [[3.4, 4.9], [6.4, 7.9], [9.4, 10.9], [12.4, 13.9]]) k.pane(c.s(xm), y0, y1, 0.7, { z: WALL + 0.06, colour: 'e8e6dd', glass: '2a3a48', cols: 1, rows: 2, frame: 0.05, depth: 0.04 });
        k.mat('dak').block(c.s(xm - 1.3), 16.6, 0, c.s(xm + 1.3), 17.9, WALL + 0.2, LUIK);
      }
    },
  });
}

const delen = [{ knoop: 'wk16-voor', bag: '0014100010906878', gevel: g16 }, ...gev15];
save('westerkade-4', k, delen, { bron: 'docs/panden/westerkade-4.md', append: true, dakKleur: '#494a4b' });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
