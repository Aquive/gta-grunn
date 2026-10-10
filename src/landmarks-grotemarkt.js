import * as THREE from 'three';
import { principalFrame, toLocal, clipRingX, bays, packAtlas, MARTINI_TIERS, MARTINI_CROWN } from './lib/landmarkShapes.js';

/**
 * Martinitoren, Martinikerk en Stadhuis: handgemaakte low-poly modellen op de 3D BAG-footprints.
 *
 * Alles gebruikt één procedurele textuuratlas (canvas) en één materiaal, zodat elk gebouw na mergeByMaterial
 * één draw call is. Geometrie voor het silhouet (geledingen, open lantaarns, pinakels, koepel, zuilen, fronton),
 * de atlas voor het fijne werk (baksteen, banden, nissen, galmgaten, ramen met roedeverdeling, leien).
 * De emissiveMap is een tweede beschildering van dezelfde atlas: gevels zacht aangelicht, ramen warm; de
 * daycycle zet de intensiteit (registerEmissive via landmarkEmissives()).
 */

// ---------------------------------------------------------------------------------------------------------------
// Kleuren. In 'glow'-modus (emissiveMap) wordt metselwerk gedimd en gloeit glas warm.

const P = {
  brick: '#8b5641', brickDark: '#6e4031', brickJoint: '#a88a72', kerkBrick: '#8e4a35', kerkJoint: '#a78670',
  sand: '#d8c8a2', sandLight: '#e6dcc2', sandDark: '#b9a67f', stoneJoint: '#c6b591',
  niche: '#5e3a2c', opening: '#1b1d22', louvre: '#3c3f44', door: '#3b2a1f',
  copper: '#5f9d84', copperDark: '#467a66', copperLight: '#86b9a2', gold: '#d6a92e', goldDark: '#9c7720',
  dial: '#1f3d82', slate: '#4b515a', slateDark: '#393e46', lead: '#6b7077',
  plaster: '#efe8d8', plasterShade: '#d9d0bc', plasterDark: '#c4b99f', plinth: '#cdc0a2',
  glass: '#33414f', glassDark: '#1f2933', frame: '#f4f1ea', kerkGlass: '#2c3640', lead2: '#8d949b',
};
const GLOW = { glass: '#9a7240', glassDark: '#7a5630', kerkGlass: '#9b6d3d', opening: '#000000', louvre: '#050505', door: '#2a1a0c', niche: '#20130d', dial: '#22314f', gold: '#c49a30', goldDark: '#7a5c18' };
const DIM = { slate: 0.12, slateDark: 0.1, lead: 0.15, lead2: 0.15, copper: 0.35, copperDark: 0.3, copperLight: 0.35 };

function scaleHex(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.min(255, v * k)));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
const palette = (glow) => Object.fromEntries(Object.entries(P).map(([k, v]) => [k, glow ? GLOW[k] ?? scaleHex(v, DIM[k] ?? 0.55) : v]));

/** Deterministische ruis 0..1 per (i, j). */
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------------------------------------------------------
// Atlas: cellen in meters (breedte, hoogte, px per meter) met een tekenfunctie in meters, y omhoog.

const SWATCHES = ['sand', 'sandLight', 'sandDark', 'brick', 'kerkBrick', 'copper', 'copperDark', 'gold', 'goldDark', 'slate', 'lead', 'plaster', 'plasterShade', 'plinth', 'opening', 'door', 'dial', 'white'];
const T = MARTINI_TIERS;
const OCT = (w) => w * Math.tan(Math.PI / 8); // zijde van een achthoek met breedte w over de platte zijden

function drawHelpers(g, C) {
  const R = (c, x, y, w, h) => { g.fillStyle = C[c] ?? c; g.fillRect(x, y, w, h); };
  /** Spitsboog: breedte w, voet op y0, top op y0 + h; `k` = straal / breedte (1 = gelijkzijdig). */
  const lancet = (c, cx, y0, w, h, k = 0.85) => {
    const r = k * w, rise = Math.sqrt(r * r - (r - w / 2) ** 2), ys = y0 + h - rise;
    g.fillStyle = C[c] ?? c;
    g.beginPath();
    g.moveTo(cx - w / 2, y0); g.lineTo(cx - w / 2, ys);
    const a = Math.acos((r - w / 2) / r); // hoek van de top t.o.v. het middelpunt
    g.arc(cx - w / 2 + r, ys, r, Math.PI, Math.PI - a, true);
    g.arc(cx + w / 2 - r, ys, r, a, 0, true);
    g.lineTo(cx + w / 2, y0);
    g.closePath(); g.fill();
  };
  const circle = (c, cx, cy, r) => { g.fillStyle = C[c] ?? c; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); };
  /** Metselverband 0,22 x 0,055 m (gestapeld in lagen van 0,25 m: 4 stenen), met kleurvariatie per steen. */
  const bricks = (x, y, w, h, base, joint) => {
    R(joint, x, y, w, h);
    const course = 0.25, bw = 0.9;
    for (let j = 0, yy = y; yy < y + h; j++, yy += course) {
      const off = (j % 2) * bw / 2;
      for (let i = -1, xx = x - off; xx < x + w; i++, xx += bw) {
        const n = hash(i + 7 * j, j);
        g.fillStyle = C[base]; g.globalAlpha = 1;
        g.fillRect(Math.max(x, xx + 0.03), yy + 0.03, Math.min(bw - 0.06, x + w - xx - 0.03), course - 0.06);
        if (n > 0.55) { g.fillStyle = n > 0.8 ? '#000' : '#fff'; g.globalAlpha = n > 0.8 ? 0.12 : 0.06; g.fillRect(Math.max(x, xx + 0.03), yy + 0.03, Math.min(bw - 0.06, x + w - xx - 0.03), course - 0.06); }
      }
    }
    g.globalAlpha = 1;
  };
  /** Natuursteen in lagen van `course` m met stootvoegen om de 0,9–1,3 m. */
  const ashlar = (x, y, w, h, base, joint, course = 0.45) => {
    R(base, x, y, w, h);
    g.fillStyle = C[joint];
    for (let j = 0, yy = y; yy < y + h; j++, yy += course) {
      g.fillRect(x, yy, w, 0.03);
      for (let xx = x + hash(j, 3) * 1.1; xx < x + w; xx += 0.9 + hash(j, xx) * 0.4) g.fillRect(xx, yy, 0.03, course);
      if (hash(j, 9) > 0.6) { g.fillStyle = '#000'; g.globalAlpha = 0.04; g.fillRect(x, yy, w, course); g.globalAlpha = 1; g.fillStyle = C[joint]; }
    }
  };
  return { R, lancet, circle, bricks, ashlar };
}

/** Getraceerd spitsboogvenster: stenen omlijsting, glas, montants, roeden, bovenin een rondje maaswerk. */
function traceryWindow(d, cx, y0, w, h, glass, frame) {
  d.lancet(frame, cx, y0 - 0.15, w + 0.36, h + 0.3);
  d.lancet(glass, cx, y0, w, h);
  const m = Math.max(1, Math.round(w / 1.1));
  for (let i = 1; i <= m; i++) if (i < m + 1 && m > 1 && i < m) d.R(frame, cx - w / 2 + (i * w) / m - 0.05, y0, 0.1, h - w * 0.75);
  for (let y = y0 + 1.1; y < y0 + h - w * 0.8; y += 1.1) d.R('lead2', cx - w / 2, y, w, 0.05);
  d.circle(frame, cx, y0 + h - w * 0.55, w * 0.24);
  d.circle(glass, cx, y0 + h - w * 0.55, w * 0.17);
}

/** Torengeleding-gevels: baksteen met natuurstenen banden, nissen en galmgaten (onder), zandsteen (boven). */
const CELLS = {
  tw1: [T[0].w, T[0].y1 - T[0].y0, 20, (d, w) => {
    d.bricks(0, 0, w, 18, 'brick', 'brickJoint');
    d.ashlar(0, 0, w, 1.2, 'sandDark', 'stoneJoint', 0.4);
    for (const s of [-1, 1]) {
      d.lancet('sand', w / 2 + s * 3.7, 1.8, 3.6, 14.6);
      d.lancet('niche', w / 2 + s * 3.7, 2.0, 3.1, 14.1);
      d.lancet('opening', w / 2 + s * 3.7, 9.5, 0.55, 5.2);
    }
    d.R('sand', 0, 8.6, w, 0.35); d.R('sand', 0, 17.2, w, 0.8);
  }],
  tw1f: [T[0].w, T[0].y1 - T[0].y0, 20, (d, w) => {
    d.bricks(0, 0, w, 18, 'brick', 'brickJoint');
    d.ashlar(0, 0, w, 1.2, 'sandDark', 'stoneJoint', 0.4);
    for (const s of [-1, 1]) { d.lancet('sand', w / 2 + s * 5.4, 1.8, 2.4, 14.6); d.lancet('niche', w / 2 + s * 5.4, 2.0, 2.0, 14.1); }
    d.lancet('sand', w / 2, 0, 5.6, 10.6); // portaal naar de Grote Markt
    d.lancet('sandDark', w / 2, 0, 4.8, 9.9);
    d.lancet('door', w / 2, 0, 3.6, 8.8);
    d.R('goldDark', w / 2 - 0.05, 0, 0.1, 7.2);
    d.lancet('sand', w / 2, 11.4, 2.6, 5.4);
    d.lancet('opening', w / 2, 11.6, 2.1, 5.0);
    d.R('sand', 0, 17.2, w, 0.8);
  }],
  tw2: [T[1].w, T[1].y1 - T[1].y0, 20, (d, w) => {
    d.bricks(0, 0, w, 15, 'brick', 'brickJoint');
    d.R('sand', 0, 0, w, 0.45);
    for (const s of [-1, 1]) {
      const cx = w / 2 + s * 3.4;
      d.lancet('sand', cx, 1.2, 3.3, 12.6);
      d.lancet('niche', cx, 1.4, 2.8, 12.1);
      d.lancet('opening', cx - 0.65, 5.0, 0.6, 6.4); d.lancet('opening', cx + 0.65, 5.0, 0.6, 6.4);
      d.circle('sand', cx, 12.0, 0.45);
    }
    d.R('sand', 0, 7.4, w, 0.3); d.R('sand', 0, 14.3, w, 0.7);
  }],
  tw3: [T[2].w, T[2].y1 - T[2].y0, 20, (d, w) => {
    d.bricks(0, 0, w, 18, 'brick', 'brickJoint');
    d.R('sand', 0, 0, w, 0.45);
    for (const s of [-1, 1]) {
      const cx = w / 2 + s * 3.5;
      d.lancet('sand', cx, 1.0, 2.9, 9.6);
      d.lancet('opening', cx, 1.2, 2.4, 9.1);
      for (let y = 1.6; y < 8.6; y += 0.38) d.R('louvre', cx - 1.2, y, 2.4, 0.12); // galmborden
      d.R('sand', cx - 0.07, 1.2, 0.14, 7.4);
    }
    d.ashlar(w / 2 - 3.6, 9.9, 7.2, 7.2, 'sand', 'stoneJoint', 0.6); // natuurstenen veld achter de wijzerplaat
    d.R('sandDark', 0, 11.0, w / 2 - 3.6, 0.25); d.R('sandDark', w / 2 + 3.6, 11.0, w / 2 - 3.6, 0.25);
    d.R('sand', 0, 17.3, w, 0.7);
  }],
  tw4: [T[3].w, T[3].y1 - T[3].y0, 22, (d, w) => {
    d.ashlar(0, 0, w, 13, 'sandLight', 'stoneJoint', 0.5);
    for (const s of [-1, 1]) {
      const cx = w / 2 + s * 2.6;
      d.lancet('sand', cx, 0.6, 2.6, 11.4);
      d.lancet('opening', cx, 0.8, 2.1, 10.9);
      d.R('sandLight', cx - 0.08, 0.8, 0.16, 9.2);
      d.circle('sandLight', cx, 10.0, 0.45); d.circle('opening', cx, 10.0, 0.3);
    }
    for (let x = 0.3; x < w; x += 0.7) d.lancet('sand', x + 0.3, 12.1, 0.45, 0.7); // boogfries
    d.R('sand', 0, 12.0, w, 0.12);
  }],
  oct5: [OCT(T[4].w), 2.6, 32, (d, w) => {
    d.ashlar(0, 0, w, 2.6, 'sandLight', 'stoneJoint', 0.65);
    d.lancet('opening', w / 2, -0.01, w - 1.15, 2.1, 0.7);
  }],
  oct6: [OCT(T[5].w), 2.0, 32, (d, w) => {
    d.ashlar(0, 0, w, 2.0, 'sandLight', 'stoneJoint', 0.5);
    d.lancet('opening', w / 2, -0.01, w - 0.85, 1.6, 0.7);
  }],
  clock: [5.6, 5.6, 40, (d, w) => {
    const c = w / 2;
    d.circle('gold', c, c, c);
    d.circle('dial', c, c, c - 0.28);
    d.circle('gold', c, c, c - 1.15);
    d.circle('dial', c, c, c - 1.25);
    for (let i = 0; i < 12; i++) { // uurtekens (Romeinse cijfers als gouden staafjes)
      const a = (i / 12) * Math.PI * 2, r = c - 0.72;
      d.g.save(); d.g.translate(c + Math.sin(a) * r, c + Math.cos(a) * r); d.g.rotate(-a);
      const n = [1, 2, 3, 2, 1, 2, 3, 4, 2, 1, 2, 3][i];
      for (let k = 0; k < n; k++) d.R('gold', (k - (n - 1) / 2) * 0.16 - 0.04, -0.3, 0.08, 0.6);
      d.g.restore();
    }
    const hand = (a, len, wd) => { d.g.save(); d.g.translate(c, c); d.g.rotate(-a); d.R('gold', -wd / 2, -0.25, wd, len); d.g.restore(); };
    hand((10 / 12) * Math.PI * 2, 1.5, 0.2); hand((2 / 12) * Math.PI * 2, 2.25, 0.14);
    d.circle('gold', c, c, 0.28);
  }],
  church: [6, 15, 14, (d, w) => {
    d.bricks(0, 0, w, 15, 'kerkBrick', 'kerkJoint');
    d.ashlar(0, 0, w, 0.8, 'sandDark', 'stoneJoint', 0.4);
    traceryWindow(d, w / 2, 3.0, 2.8, 10.4, 'kerkGlass', 'sand');
    d.R('sand', 0, 14.5, w, 0.5);
  }],
  choir: [6, 20, 14, (d, w) => {
    d.bricks(0, 0, w, 20, 'kerkBrick', 'kerkJoint');
    d.ashlar(0, 0, w, 0.9, 'sandDark', 'stoneJoint', 0.45);
    d.R('sand', 0, 2.6, w, 0.25);
    traceryWindow(d, w / 2, 3.2, 3.2, 15.2, 'kerkGlass', 'sand');
    d.R('sand', 0, 19.4, w, 0.6);
  }],
  clere: [6, 5, 14, (d, w) => {
    d.bricks(0, 0, w, 5, 'kerkBrick', 'kerkJoint');
    d.lancet('sand', w / 2, 1.0, 1.7, 3.3); d.lancet('kerkGlass', w / 2, 1.15, 1.35, 3.0);
    d.R('sand', 0, 4.6, w, 0.4);
  }],
  brick: [4, 4, 16, (d, w) => d.bricks(0, 0, w, 4, 'kerkBrick', 'kerkJoint')],
  stone: [4, 4, 16, (d, w) => d.ashlar(0, 0, w, 4, 'sandLight', 'stoneJoint', 0.5)],
  slate: [8, 14, 12, (d, w) => {
    d.R('slate', 0, 0, w, 14);
    for (let j = 0, y = 0; y < 14; j++, y += 0.32) {
      d.R('slateDark', 0, y, w, 0.05);
      for (let x = (j % 2) * 0.25; x < w; x += 0.5) d.R('slateDark', x, y, 0.03, 0.32);
      if (hash(j, 1) > 0.7) { d.g.globalAlpha = 0.08; d.R('#ffffff', 0, y, w, 0.32); d.g.globalAlpha = 1; }
    }
  }],
  copper: [4, 4, 16, (d, w) => {
    d.R('copper', 0, 0, w, 4);
    for (let x = 0; x < w; x += 0.5) d.R('copperDark', x, 0, 0.05, 4); // felsnaden
    for (let i = 0; i < 18; i++) { d.g.globalAlpha = 0.25; d.R('copperLight', hash(i, 2) * w, hash(i, 5) * 4, 0.12, 0.6 + hash(i, 7)); }
    d.g.globalAlpha = 1;
  }],
  stad: [3.4, 17.5, 24, (d, w) => stadhuisBay(d, w, 'window')],
  stadR: [2.9, 17.5, 24, (d, w) => stadhuisBay(d, w, 'balcony')],
  stadD: [2.9, 17.5, 24, (d, w) => stadhuisBay(d, w, 'door')],
  tymp: [14.8, 3.6, 24, (d, w) => {
    d.R('plasterShade', 0, 0, w, 3.6);
    d.R('plaster', 0, 0, w, 0.45);
    d.g.fillStyle = d.C.plaster; d.g.beginPath(); // geprofileerde schuine lijsten
    d.g.moveTo(0, 0.45); d.g.lineTo(w / 2, 3.6); d.g.lineTo(w, 0.45); d.g.lineTo(w - 0.6, 0.45); d.g.lineTo(w / 2, 2.95); d.g.lineTo(0.6, 0.45); d.g.closePath(); d.g.fill();
  }],
  balus: [4, 1, 40, (d, w) => {
    d.R('plaster', 0, 0, w, 1);
    for (let x = 0.12; x < w - 0.1; x += 0.28) { d.R('opening', x + 0.04, 0.12, 0.2, 0.7); d.R('plaster', x + 0.1, 0.12, 0.08, 0.7); d.circle('plaster', x + 0.14, 0.3, 0.07); d.circle('plaster', x + 0.14, 0.6, 0.06); }
    d.R('plasterShade', 0, 0.84, w, 0.16); d.R('plasterShade', 0, 0, w, 0.12);
  }],
};

/** Stadhuis-travee (neoclassicistisch, Husly 1810): plint, rustica bel-etage, gladde verdieping, fries, kroonlijst. */
function stadhuisBay(d, w, kind) {
  const c = w / 2;
  d.R('plaster', 0, 0, w, 17.5);
  d.ashlar(0, 0, w, 1.8, 'plinth', 'plasterDark', 0.45);
  d.R('plasterDark', 0, 1.75, w, 0.1);
  for (let y = 2.4; y < 8.6; y += 0.55) d.R('plasterShade', 0, y, w, 0.05); // rustica
  d.R('plasterShade', 0, 8.6, w, 0.45); d.R('plasterDark', 0, 8.6, w, 0.06); // waterlijst
  d.R('plasterShade', 0, 15.0, w, 0.08); d.R('plasterShade', 0, 16.3, w, 1.2); // fries + kroonlijst
  for (let x = 0.05; x < w; x += 0.3) d.R('plasterDark', x, 16.35, 0.14, 0.2); // tandlijst
  d.R('plasterDark', 0, 17.3, w, 0.2);
  const win = (y, h, ww) => {
    d.R('plasterShade', c - ww / 2 - 0.22, y - 0.25, ww + 0.44, h + 0.5);
    d.R('frame', c - ww / 2, y, ww, h);
    d.R('glass', c - ww / 2 + 0.1, y + 0.1, ww - 0.2, h - 0.2);
    const cols = 3, rows = Math.round(h / 0.6);
    for (let i = 1; i < cols; i++) d.R('frame', c - ww / 2 + (i * ww) / cols - 0.03, y, 0.06, h);
    for (let j = 1; j < rows; j++) d.R('frame', c - ww / 2, y + (j * h) / rows - 0.03, ww, 0.06);
    d.R('plasterDark', c - ww / 2 - 0.35, y + h + 0.3, ww + 0.7, 0.18); // kap
    d.R('plasterShade', c - ww / 2 - 0.3, y - 0.4, ww + 0.6, 0.15); // lekdorpel
  };
  if (kind === 'door') {
    d.R('plasterShade', c - 1.15, 1.8, 2.3, 5.0);
    d.R('door', c - 0.9, 1.8, 1.8, 4.4);
    d.R('glassDark', c - 0.75, 5.2, 1.5, 0.85);
    d.R('plasterDark', c - 0.03, 1.8, 0.06, 3.3);
  } else win(3.3, 3.6, 1.5);
  if (kind === 'window') d.R('glassDark', c - 0.45, 0.55, 0.9, 0.75); // kelderraam
  if (kind === 'balcony' || kind === 'door') win(9.7, 4.3, 1.4); // balkondeuren boven de portiek
  else win(10.2, 3.4, 1.5);
}

const ATLAS_W = 2048, GUTTER = 4, SW_PX = 12;
let atlas = null;

function buildAtlas() {
  const cells = Object.entries(CELLS).map(([id, [mw, mh, ppm]]) => ({ id, w: Math.ceil(mw * ppm), h: Math.ceil(mh * ppm) }));
  cells.push({ id: 'sw', w: SWATCHES.length * SW_PX, h: SW_PX });
  const { rects, height } = packAtlas(cells, ATLAS_W, GUTTER);
  // glow-atlas (emissiveMap) op halve resolutie: alleen zacht licht, scheelt 3/4 van het geheugen
  const paint = (glow, k = 1) => {
    if (typeof document === 'undefined') return null;
    const C = palette(glow);
    C.white = glow ? '#8a8a86' : '#f6f3ec';
    const canvas = document.createElement('canvas');
    canvas.width = ATLAS_W * k; canvas.height = height * k;
    const g = canvas.getContext('2d');
    g.scale(k, k);
    for (const [id, [mw, mh, , fn]] of Object.entries(CELLS)) {
      const r = rects[id];
      g.save();
      g.beginPath(); g.rect(r.x - GUTTER / 2, r.y - GUTTER / 2, r.w + GUTTER, r.h + GUTTER); g.clip();
      g.transform(r.w / mw, 0, 0, -r.h / mh, r.x, r.y + r.h); // meters, y omhoog
      // rand doortrekken in de goot: eerst een geschaalde kopie van de cel eromheen is overbodig, schilder iets ruimer
      const d = { g, C, ...drawHelpers(g, C) };
      fn(d, mw, mh);
      g.restore();
    }
    const s = rects.sw;
    SWATCHES.forEach((k, i) => { g.fillStyle = C[k]; g.fillRect(s.x + i * SW_PX - (i ? 0 : GUTTER / 2), s.y - GUTTER / 2, SW_PX + (i === SWATCHES.length - 1 || !i ? GUTTER / 2 : 0), SW_PX + GUTTER); });
    return canvas;
  };
  const tex = (canvas) => {
    if (!canvas) return null;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const map = tex(paint(false)), emissiveMap = tex(paint(true, 0.5));
  const material = new THREE.MeshLambertMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0 });
  material.name = 'grotemarkt-landmarks';
  return { rects, H: height, material };
}
function getAtlas() { if (!atlas) atlas = buildAtlas(); return atlas; }

/** Materialen die 's nachts aangelicht worden: [material, intensiteit bij nacht]; voor day.registerEmissive. */
export function landmarkEmissives() { return atlas ? [[atlas.material, 0.9]] : []; }

// ---------------------------------------------------------------------------------------------------------------
// Mesher: driehoeken met vlakke normalen en atlas-uv, in een stapel van transformaties.

class Mesher {
  constructor() {
    this.A = getAtlas();
    this.pos = []; this.nor = []; this.uv = [];
    this.stack = [new THREE.Matrix4()];
    this._v = new THREE.Vector3(); this._n = new THREE.Vector3(); this._nm = new THREE.Matrix3();
  }
  get m() { return this.stack[this.stack.length - 1]; }
  push(mat) { this.stack.push(this.m.clone().multiply(mat)); return this; }
  pop() { this.stack.pop(); return this; }
  /** uv voor (fu, fv) ∈ [0,1]² binnen cel `id` (een halve texel ingesprongen). */
  cuv(id, fu, fv) {
    const r = this.A.rects[id], W = ATLAS_W, H = this.A.H;
    fu = Math.min(1, Math.max(0, fu)); fv = Math.min(1, Math.max(0, fv)); // nooit in een buurcel lezen
    return [(r.x + 0.5 + fu * (r.w - 1)) / W, 1 - (r.y + 0.5 + (1 - fv) * (r.h - 1)) / H];
  }
  sw(name) {
    const r = this.A.rects.sw, i = SWATCHES.indexOf(name);
    if (i < 0) throw new Error(`swatch ${name}`);
    return [(r.x + i * SW_PX + SW_PX / 2) / ATLAS_W, 1 - (r.y + SW_PX / 2) / this.A.H];
  }
  /** spec: 'swatch' | {cell, u0?, u1?, v0?, v1?}; fu/fv binnen het (deel)bereik van de cel. */
  uvOf(spec, fu, fv) {
    if (typeof spec === 'string') return this.sw(spec);
    const u0 = spec.u0 ?? 0, u1 = spec.u1 ?? 1, v0 = spec.v0 ?? 0, v1 = spec.v1 ?? 1;
    return this.cuv(spec.cell, u0 + fu * (u1 - u0), v0 + fv * (v1 - v0));
  }
  /** Convex vlak (3+ punten); omgedraaid als de normaal niet met `hint` meewijst. uvs: [[fu, fv], ...]. */
  face(pts, fuv, spec, hint) {
    const p = pts.map((q) => new THREE.Vector3(...q).applyMatrix4(this.m));
    let uvs = fuv.map(([a, b]) => this.uvOf(spec, a, b));
    const n = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
    if (hint) {
      this._nm.getNormalMatrix(this.m);
      const h = new THREE.Vector3(...hint).applyMatrix3(this._nm);
      if (n.dot(h) < 0) { p.reverse(); uvs = uvs.reverse(); n.negate(); }
    }
    n.normalize();
    for (let i = 1; i < p.length - 1; i++) {
      for (const k of [0, i, i + 1]) {
        this.pos.push(p[k].x, p[k].y, p[k].z); this.nor.push(n.x, n.y, n.z); this.uv.push(...uvs[k]);
      }
    }
  }
  /** Verticale muur A→B (lokale [x, z]) van y0 tot y1, buitennormaal `n` [nx, nz]; links/rechts volgt uit n. */
  wall(A, B, y0, y1, n, spec) {
    const rx = n[1], rz = -n[0]; // rechts = up × n
    if ((B[0] - A[0]) * rx + (B[1] - A[1]) * rz < 0) [A, B] = [B, A];
    this.face([[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]], spec, [n[0], 0, n[1]]);
  }
  /** Muur in traveeën van ~bayW m die elk de hele cel tonen. */
  bayWall(A, B, y0, y1, n, cell, bayW, v0 = 0, v1 = 1) {
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const { n: k } = bays(len, bayW);
    for (let i = 0; i < k; i++) {
      const a = [A[0] + ((B[0] - A[0]) * i) / k, A[1] + ((B[1] - A[1]) * i) / k];
      const b = [A[0] + ((B[0] - A[0]) * (i + 1)) / k, A[1] + ((B[1] - A[1]) * (i + 1)) / k];
      this.wall(a, b, y0, y1, n, { cell, v0, v1 });
    }
  }
  /** Doos (midden x, onderkant y, midden z) met zijvlakken `side` (hele cel per vlak) en boven/onder `top`. */
  box(x, y, z, w, h, d, side, top = side, bottom = false) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
    const sideSpec = (s) => (typeof side === 'function' ? side(s) : side);
    this.wall([x0, z1], [x1, z1], y, y1, [0, 1], sideSpec('+z'));
    this.wall([x0, z0], [x1, z0], y, y1, [0, -1], sideSpec('-z'));
    this.wall([x1, z0], [x1, z1], y, y1, [1, 0], sideSpec('+x'));
    this.wall([x0, z0], [x0, z1], y, y1, [-1, 0], sideSpec('-x'));
    const q = [[0, 0], [1, 0], [1, 1], [0, 1]];
    this.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], q, top, [0, 1, 0]);
    if (bottom) this.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], q, bottom, [0, -1, 0]);
  }
  /** Regelmatig n-hoekig prisma, straal R (hoekpunten), vlakken via spec(k) (k = zijde), optioneel deksel. */
  prism(n, R, y0, y1, spec, { start = Math.PI / n, top = null, bottom = null, cx = 0, cz = 0, inward = false } = {}) {
    const P = (k) => { const a = start + (k * 2 * Math.PI) / n; return [cx + R * Math.sin(a), cz + R * Math.cos(a)]; };
    const sgn = inward ? -1 : 1;
    for (let k = 0; k < n; k++) {
      const a = P(k), b = P(k + 1), mid = start + ((k + 0.5) * 2 * Math.PI) / n;
      this.wall(a, b, y0, y1, [sgn * Math.sin(mid), sgn * Math.cos(mid)], typeof spec === 'function' ? spec(k, mid) : spec);
    }
    const ring = Array.from({ length: n }, (_, k) => P(k));
    const cap = (y, s, up) => this.face(ring.map(([x, z]) => [x, y, z]), ring.map(() => [0.5, 0.5]), s, [0, up, 0]);
    if (top) cap(y1, top, 1);
    if (bottom) cap(y0, bottom, -1);
  }
  /** Piramide (n zijden) op y0 met straal R, top op y1. */
  pyramid(n, R, y0, y1, spec, { start = Math.PI / n, cx = 0, cz = 0 } = {}) {
    for (let k = 0; k < n; k++) {
      const a0 = start + (k * 2 * Math.PI) / n, a1 = start + ((k + 1) * 2 * Math.PI) / n, mid = (a0 + a1) / 2;
      this.face([[cx + R * Math.sin(a0), y0, cz + R * Math.cos(a0)], [cx + R * Math.sin(a1), y0, cz + R * Math.cos(a1)], [cx, y1, cz]],
        [[0, 0], [1, 0], [0.5, 1]], spec, [Math.sin(mid), 0.5, Math.cos(mid)]);
    }
  }
  /** Draaivlak: profiel [[r, y], ...] van onder naar boven, n segmenten; vlakke facetten (koper per baan). */
  lathe(profile, n, spec, { start = Math.PI / n, cx = 0, cz = 0 } = {}) {
    for (let k = 0; k < n; k++) {
      const a0 = start + (k * 2 * Math.PI) / n, a1 = start + ((k + 1) * 2 * Math.PI) / n, mid = (a0 + a1) / 2;
      for (let j = 0; j < profile.length - 1; j++) {
        const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
        const pts = [[cx + r0 * Math.sin(a0), y0, cz + r0 * Math.cos(a0)], [cx + r0 * Math.sin(a1), y0, cz + r0 * Math.cos(a1)],
          [cx + r1 * Math.sin(a1), y1, cz + r1 * Math.cos(a1)], [cx + r1 * Math.sin(a0), y1, cz + r1 * Math.cos(a0)]];
        const fv0 = j / (profile.length - 1), fv1 = (j + 1) / (profile.length - 1);
        const hint = [Math.sin(mid) * (y1 - y0), r0 - r1, Math.cos(mid) * (y1 - y0)];
        if (r1 < 1e-6) this.face([pts[0], pts[1], pts[2]], [[0, fv0], [1, fv0], [0.5, fv1]], spec, hint);
        else this.face(pts, [[0, fv0], [1, fv0], [1, fv1], [0, fv1]], spec, hint);
      }
    }
  }
  /** THREE-geometrie toevoegen (uv 0..1 van de geometrie → spec). */
  geometry(geo, spec) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(this.m);
    const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.uv.push(...this.uvOf(spec, t ? t.getX(i) : 0.5, t ? t.getY(i) : 0.5));
    }
  }
  /** Schuin dakvlak (trapezium bl, br, tr, tl) in stroken van ~8 m leien. */
  roofFace(bl, br, tr, tl, hint, cell = 'slate') {
    const len = Math.hypot(br[0] - bl[0], br[2] - bl[2]);
    const k = Math.max(1, Math.round(len / 8));
    const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (let i = 0; i < k; i++) {
      const t0 = i / k, t1 = (i + 1) / k;
      const pts = [lerp(bl, br, t0), lerp(bl, br, t1), lerp(tl, tr, t1), lerp(tl, tr, t0)];
      if (Math.hypot(pts[2][0] - pts[3][0], pts[2][2] - pts[3][2]) < 1e-6) this.face([pts[0], pts[1], pts[2]], [[0, 0], [1, 0], [0.5, 1]], { cell }, hint);
      else this.face(pts, [[0, 0], [1, 0], [1, 1], [0, 1]], { cell }, hint);
    }
  }
  /**
   * Schilddak / zadeldak over de rechthoek x∈[x0,x1], z∈[z0,z1] (nok langs x) van y0 met nokhoogte rise.
   * hipW/hipE: afgewolfd aan de west-/oostkant (anders topgevel met `gable`-spec).
   */
  roof(x0, x1, z0, z1, y0, rise, { hipW = false, hipE = false, gable = { cell: 'brick' }, cell = 'slate' } = {}) {
    const zc = (z0 + z1) / 2, half = (z1 - z0) / 2, y1 = y0 + rise;
    const rx0 = hipW ? x0 + half : x0, rx1 = hipE ? x1 - half : x1;
    const k = rise / half;
    this.roofFace([x0, y0, z1], [x1, y0, z1], [rx1, y1, zc], [rx0, y1, zc], [0, 1, k], cell); // zuid (+z)
    this.roofFace([x1, y0, z0], [x0, y0, z0], [rx0, y1, zc], [rx1, y1, zc], [0, 1, -k], cell); // noord (−z)
    if (hipE) this.face([[x1, y0, z0], [x1, y0, z1], [rx1, y1, zc]], [[0, 0], [1, 0], [0.5, 1]], { cell }, [k, 1, 0]);
    else this.face([[x1, y0, z0], [x1, y0, z1], [x1, y1, zc]], [[0, 0], [1, 0], [0.5, 1]], gable, [1, 0, 0]);
    if (hipW) this.face([[x0, y0, z1], [x0, y0, z0], [rx0, y1, zc]], [[0, 0], [1, 0], [0.5, 1]], { cell }, [-k, 1, 0]);
    else this.face([[x0, y0, z1], [x0, y0, z0], [x0, y1, zc]], [[0, 0], [1, 0], [0.5, 1]], gable, [-1, 0, 0]);
  }
  /** Lessenaarsdak langs x: van (zLow, yLow) omhoog naar (zHigh, yHigh). */
  leanTo(x0, x1, zLow, zHigh, yLow, yHigh) {
    const hint = [0, 1, Math.sign(zLow - zHigh)];
    this.roofFace([x0, yLow, zLow], [x1, yLow, zLow], [x1, yHigh, zHigh], [x0, yHigh, zHigh], hint);
  }
  /** Vlak dak over een (lokale) ring op hoogte y. */
  cap(ring, y, spec) {
    const pts = ring.slice(0, -1).map(([x, z]) => new THREE.Vector2(x, z));
    if (pts.length < 3) return;
    const tris = THREE.ShapeUtils.triangulateShape(pts, []);
    for (const [a, b, c] of tris) this.face([a, b, c].map((i) => [pts[i].x, y, pts[i].y]), [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], spec, [0, 1, 0]);
  }
  /** Muren langs een (lokale) ring in traveeën; zijden korter dan `minBay` krijgen `shortCell` (steunberen). */
  ringWalls(ring, y0, y1, cell, bayW, shortCell, v1 = 1) {
    let a2 = 0;
    for (let i = 0; i < ring.length - 1; i++) a2 += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
    const s = a2 > 0 ? 1 : -1; // buitennormaal van zijde (dx, dz) = s·(dz, −dx)/len (a2 > 0: binnenkant links)
    for (let i = 0; i < ring.length - 1; i++) {
      const A = ring[i], B = ring[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const n = [(s * dz) / len, (-s * dx) / len];
      if (len < bayW * 0.45) { // korte zijde (steunbeer): baksteen in blokken van 4 m, zonder uitrekken
        for (let y = y0; y < y1 - 1e-6; y += 4) this.wall(A, B, y, Math.min(y + 4, y1), n, { cell: shortCell, u1: Math.min(1, len / 4), v1: (Math.min(y + 4, y1) - y) / 4 });
      }
      else this.bayWall(A, B, y0, y1, n, cell, bayW, 0, v1);
    }
  }
  /** Balustrade langs x (midden xc, z), in stukken van hoogstens 4 m zodat de cel niet uitrekt. */
  rail(xc, y, z, len, h, thick, top = 'plaster') {
    const k = Math.ceil(len / 4 - 1e-6), seg = len / k;
    for (let i = 0; i < k; i++) this.box(xc - len / 2 + (i + 0.5) * seg, y, z, seg, h, thick, { cell: 'balus', u1: seg / 4 }, top);
  }
  build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.computeBoundingSphere();
    return geo;
  }
  mesh() {
    const m = new THREE.Mesh(this.build(), this.A.material);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
}

const rotY = (a) => new THREE.Matrix4().makeRotationY(a);
const at = (x, y, z, a = 0) => new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z);
const largest = (rings) => rings.reduce((a, r) => (principalFrame(r).length * principalFrame(r).width > principalFrame(a).length * principalFrame(a).width ? r : a));

/** Wereld-frame met lokale +x = u (lengteas, naar het oosten) en +z = v; matrix voor Mesher. */
function eastFrame(ring) {
  let f = principalFrame(ring);
  if (Math.cos(f.theta) < 0) f = { ...f, theta: f.theta + Math.PI };
  return { f, matrix: at(f.cx, 0, f.cz, -f.theta) };
}
/** Rotatie φ zodat lokale +z naar de zijde van frame f wijst waarvan de wereldnormaal het meest op `dir` lijkt. */
function frontAngle(f, dir) {
  let best = -Infinity, phi = 0, k = 0;
  for (let i = 0; i < 4; i++) {
    const a = f.theta + (i * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a); // zijde-normaal in de wereld
    const d = nx * dir[0] + nz * dir[1];
    if (d > best) { best = d; phi = Math.atan2(nx, nz); k = i; }
  }
  return { phi, along: k % 2 ? f.length : f.width, depth: k % 2 ? f.width : f.length };
}

// ---------------------------------------------------------------------------------------------------------------
// Martinitoren

/** Paard (windvaan, Sint-Maartens paard) als zijaanzicht in meters, ~2,2 m lang. */
function horseShape() {
  const s = new THREE.Shape();
  const pts = [[-1.1, 0], [-0.95, 0.55], [-1.2, 0.75], [-1.05, 0.8], [-0.8, 0.7], [-0.6, 0.95], [0.4, 0.95], [0.75, 1.25], [0.95, 1.65],
    [1.15, 1.6], [1.1, 1.4], [0.9, 1.05], [0.8, 0.75], [0.95, 0.35], [0.85, 0], [0.7, 0], [0.7, 0.4], [0.45, 0.6], [-0.4, 0.6], [-0.75, 0.3], [-0.85, 0]];
  s.moveTo(...pts[0]);
  for (const p of pts.slice(1)) s.lineTo(...p);
  s.closePath();
  return s;
}

export function buildMartinitoren(rings) {
  const ring = largest(rings);
  const f = principalFrame(ring);
  const { phi } = frontAngle(f, [-1, 0]); // portaal naar het westen (Grote Markt)
  const M = new Mesher().push(at(f.cx, 0, f.cz, phi));
  const k = Math.min(1.08, Math.max(0.9, (Math.min(f.length, f.width) - 0.8) / T[0].w)); // voet passend in de footprint
  const W = T.map((t) => t.w * k);

  // drie bakstenen geledingen: doos per geleding + natuurstenen waterlijsten; hoeklisenen op de voet
  for (let i = 0; i < 3; i++) {
    const t = T[i], w = W[i], h = t.y1 - t.y0, cell = `tw${i + 1}`;
    M.box(0, t.y0, 0, w, h, w, (side) => ({ cell: i === 0 && side === '+z' ? 'tw1f' : cell }), 'sandDark');
    M.box(0, t.y1 - 0.5, 0, w + 0.5, 0.5, w + 0.5, 'sand'); // waterlijst
    if (i < 2) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      M.box(sx * (w / 2 - 0.35), t.y0, sz * (w / 2 - 0.35), 1.2, h - 0.5, 1.2, 'brick', 'sand');
    }
  }
  // uurwerk: vier blauwe wijzerplaten met goud op de derde geleding
  const clockY = T[2].y0 + 13.5;
  for (let s = 0; s < 4; s++) {
    M.push(rotY((s * Math.PI) / 2));
    M.geometry(new THREE.CircleGeometry(2.8, 32).translate(0, clockY, W[2] / 2 + 0.12), { cell: 'clock' });
    M.pop();
  }
  // omloop met hoekpinakels boven het baksteen
  const t3 = T[2].y1, w3 = W[2];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    M.box(sx * (w3 / 2 - 0.5), t3, sz * (w3 / 2 - 0.5), 0.9, 2.6, 0.9, 'sand');
    M.pyramid(4, 0.75, t3 + 2.6, t3 + 4.6, 'sand', { cx: sx * (w3 / 2 - 0.5), cz: sz * (w3 / 2 - 0.5), start: Math.PI / 4 });
  }
  // vierde geleding: zandsteen, open galmgaten (geschilderd), hoekpinakels en balustrade
  const t4 = T[3], w4 = W[3];
  M.box(0, t4.y0, 0, w4, t4.y1 - t4.y0, w4, { cell: 'tw4' }, 'sandLight');
  M.box(0, t4.y1 - 0.4, 0, w4 + 0.5, 0.4, w4 + 0.5, 'sandLight');
  for (const s of [0, 1, 2, 3]) {
    M.push(rotY((s * Math.PI) / 2));
    M.rail(0, t4.y1, w4 / 2 - 0.1, w4 - 1.6, 1.0, 0.25, 'sandLight');
    M.pop();
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = sx * (w4 / 2 - 0.45), pz = sz * (w4 / 2 - 0.45);
    M.box(px, t4.y1 - 6, pz, 1.1, 8, 1.1, { cell: 'stone', v1: 1 }, 'sandLight');
    M.pyramid(4, 0.95, t4.y1 + 2, t4.y1 + 5.2, 'sandLight', { cx: px, cz: pz, start: Math.PI / 4 });
  }
  // vijfde en zesde geleding: achthoekige open lantaarns (pijlers, voet- en kopband met spitsbogen)
  const lantern = (t, w, pier, band, cell, pinn) => {
    const R = w / 2 / Math.cos(Math.PI / 8);
    M.prism(8, R, t.y0, t.y0 + 1.0, 'sandLight', { top: 'sandDark' }); // voetband / vloer
    for (let i = 0; i < 8; i++) { // pijlers op de hoeken, radiaal gericht
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      M.push(at(Math.sin(a) * (R - pier * 0.45), 0, Math.cos(a) * (R - pier * 0.45), a));
      M.box(0, t.y0 + 1.0, 0, pier, t.y1 - band - t.y0 - 1.0, pier, 'sandLight');
      M.pop();
    }
    M.prism(8, R, t.y1 - band, t.y1, { cell }, { top: 'sandLight', bottom: 'sandDark' });
    // binnenkant van kop- en voetband (door de open bogen zichtbaar aan de overkant)
    M.prism(8, R - 0.5, t.y1 - band, t.y1, 'sandDark', { inward: true });
    M.prism(8, R - 0.5, t.y0, t.y0 + 1.0, 'sandDark', { inward: true });
    M.prism(8, R + 0.25, t.y1 - 0.35, t.y1, 'sand', { top: 'sandLight' });
    if (pinn) for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      M.pyramid(4, pinn, t.y1, t.y1 + pinn * 4, 'sandLight', { cx: Math.sin(a) * (R - 0.2), cz: Math.cos(a) * (R - 0.2), start: Math.PI / 4 });
    }
    return R;
  };
  lantern(T[4], W[4], 1.15, 2.6, 'oct5', 0.4);
  const r6 = lantern(T[5], W[5], 0.85, 2.0, 'oct6', 0);
  // koperen koepel, lantaarntje, spits met bol en windvaan (paard)
  const [d0, d1] = MARTINI_CROWN.dome;
  const dh = d1 - d0;
  M.lathe([[r6 + 0.05, d0], [r6 * 0.98, d0 + dh * 0.12], [r6 * 0.88, d0 + dh * 0.32], [r6 * 0.66, d0 + dh * 0.55], [r6 * 0.4, d0 + dh * 0.78], [r6 * 0.2, d0 + dh * 0.95], [0.55, d1]], 8, { cell: 'copper' });
  const [l0, l1] = MARTINI_CROWN.lantern;
  M.prism(8, 0.75, l0, l1, { cell: 'copper', v1: 0.6 }, {});
  M.lathe([[0.95, l1], [0.6, l1 + 0.6], [0.18, l1 + 1.2], [0.0, l1 + 1.25]], 8, { cell: 'copper' });
  const [s0, s1] = MARTINI_CROWN.spire;
  M.pyramid(8, 0.18, s0, s1, 'copperDark');
  M.geometry(new THREE.SphereGeometry(0.32, 10, 6).translate(0, s0 + 0.9, 0), 'gold');
  M.box(0, s1 - 0.4, 0, 0.08, MARTINI_CROWN.vane[1] - s1 + 0.4, 0.08, 'goldDark');
  const horse = new THREE.ExtrudeGeometry(horseShape(), { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04);
  M.push(at(0, MARTINI_CROWN.vane[0], 0, Math.PI / 2)); M.geometry(horse, 'gold'); M.pop();

  const g = new THREE.Group();
  g.add(M.mesh());
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// Martinikerk: schip met zijbeuken (pseudobasiliek), hoger koor met afgewolfde oostkant, Noorderkapel.

export function buildMartinikerk(rings) {
  const ring = largest(rings);
  const { f, matrix } = eastFrame(ring);
  const M = new Mesher().push(matrix);
  const loc = ring.map(([x, z]) => toLocal(f, x, z));
  const uMin = Math.min(...loc.map((p) => p[0])), uMax = Math.max(...loc.map((p) => p[0]));
  const uc = uMin + 0.59 * (uMax - uMin); // schip ~48 m vanaf de toren, daarna het koor (~34 m)
  const swap = (r) => r.map(([a, b]) => [b, a]);
  const nave = clipRingX(loc, uc, false);
  const choirAll = clipRingX(loc, uc, true);
  // noord- en zuidmuur van het schip (mediaan van de muurpunten, zonder steunberen en portalen)
  const nv = nave.map((p) => p[1]).sort((a, b) => a - b);
  const vN = nv[Math.floor(nv.length * 0.2)], vS = nv[Math.ceil(nv.length * 0.8) - 1];
  // koor in het verlengde van de noordmuur; wat daarbuiten valt is de Noorderkapel
  const choir = swap(clipRingX(swap(choirAll), vN, true));
  const chapel = swap(clipRingX(swap(choirAll), vN, false));
  const HN = 15, HC = 20, HK = 12;
  M.ringWalls(nave, 0, HN, 'church', 6, 'brick');
  M.ringWalls(choir, 0, HC, 'choir', 6, 'brick');
  M.cap(nave, HN, 'lead');
  M.cap(choir, HC, 'lead');
  if (chapel.length) {
    M.ringWalls(chapel, 0, HK, 'church', 6, 'brick');
    M.cap(chapel, HK, 'lead');
    const cu = chapel.map((p) => p[0]), cv = chapel.map((p) => p[1]);
    const a = Math.min(...cu) + 0.2, b = Math.max(...cu) - 0.2, c0 = Math.min(...cv) + 0.2;
    M.roof(a, b, c0, vN, HK, Math.min(5, (vN - c0) * 0.7), { hipW: true, hipE: true });
  }
  // schip: middenschip 14 m breed met lichtbeuk tot 20 m en steile leien kap (nok 31 m); lessenaarsdaken op de zijbeuken
  const vMid = (vN + vS) / 2, half = 7, u0 = uMin + 0.2;
  for (const s of [-1, 1]) M.bayWall([u0, vMid + s * half], [uc, vMid + s * half], HN, 20, [0, s], 'clere', 6);
  M.wall([u0, vMid - half], [u0, vMid + half], HN, 20, [-1, 0], 'kerkBrick');
  M.roof(u0, uc + 0.5, vMid - half - 0.4, vMid + half + 0.4, 20, 11, { gable: 'kerkBrick' });
  M.leanTo(u0, uc, vN + 0.4, vMid - half, HN, 19.6);
  M.leanTo(u0, uc, vS - 0.4, vMid + half, HN, 19.6);
  // koor: hoger (muren 20 m, nok ~32 m), zadeldak dat boven de apsis in een veelhoekige kap overgaat
  const cvs = choir.map((p) => p[1]);
  const vcN = vN, vcS = Math.min(Math.max(...cvs), vS);
  const vc = (vcN + vcS) / 2, hc = (vcS - vcN) / 2, rise = Math.min(13, hc * 0.9);
  const uA = Math.max(uc + 4, uMax - hc * 0.8);
  M.roof(uc, uA, vcN - 0.3, vcS + 0.3, HC, rise, { hipE: false, gable: 'kerkBrick' });
  const apse = clipRingX(choir, uA, true);
  const apex = [uA, HC + rise, vc];
  for (let i = 0; i < apse.length - 1; i++) {
    const A = apse[i], B = apse[i + 1];
    if (Math.abs(A[0] - uA) < 1e-6 && Math.abs(B[0] - uA) < 1e-6) continue; // snijlijn
    const mid = [(A[0] + B[0]) / 2 - uA, (A[1] + B[1]) / 2 - vc];
    M.face([[A[0], HC, A[1]], [B[0], HC, B[1]], apex], [[0, 0], [1, 0], [0.5, 1]], { cell: 'slate', u1: 0.4 }, [mid[0], 1, mid[1]]);
  }
  // de oostkant van het zadeldak sluit op de apsiskap aan: driehoeken van de dakvoet naar de nok
  for (const vEdge of [vcN - 0.3, vcS + 0.3]) {
    const near = apse.filter((p) => Math.abs(p[0] - uA) < 1e-6).sort((a, b) => Math.abs(a[1] - vEdge) - Math.abs(b[1] - vEdge))[0];
    if (near) M.face([[uA, HC, vEdge], [near[0], HC, near[1]], apex], [[0, 0], [1, 0], [0.5, 1]], { cell: 'slate', u1: 0.2 }, [0, 1, 0]);
  }

  const g = new THREE.Group();
  g.add(M.mesh());
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// Stadhuis (Jacob Otten Husly, 1793–1810): neoclassicistisch, lichte pleister/zandsteen, middenrisaliet met
// zuilenportiek op een bordes met trap, balkon, driehoekig fronton op de kroonlijst, schilddak.

/**
 * Botsvlak van bordes + trap voor het Stadhuis (buiten de BAG-footprint): wereldpolygoon (gesloten ring) of null.
 * Zelfde maten en frame als buildStadhuis; de trap loopt 7 x 0,36 m vanaf het bordes naar de Grote Markt.
 */
export function stadhuisBordesPolygon(rings) {
  const f = principalFrame(largest(rings));
  const { phi, along, depth } = frontAngle(f, [1, 0]);
  const zF = depth / 2, RIS = Math.min(14.4, along * 0.4), zMain = zF - 1.8, bw = RIS + 1.2;
  const z0 = zMain, z1 = zF + 0.3 + 7 * 0.36, c = Math.cos(phi), s = Math.sin(phi);
  const w = (x, z) => [f.cx + x * c + z * s, f.cz - x * s + z * c];
  return [w(-bw / 2, z0), w(bw / 2, z0), w(bw / 2, z1), w(-bw / 2, z1), w(-bw / 2, z0)];
}

export function buildStadhuis(rings) {
  const ring = largest(rings);
  const f = principalFrame(ring);
  const { phi, along, depth } = frontAngle(f, [1, 0]); // voorgevel naar de Grote Markt (oost)
  const M = new Mesher().push(at(f.cx, 0, f.cz, phi));
  const W = along, D = depth;
  const zF = D / 2; // voorkant footprint (portiek)
  const RIS = Math.min(14.4, W * 0.4), MAIN = Math.min(27, W - 4), zMain = zF - 1.8, zWing = zF - 4.9, zBack = -D / 2 + 0.3;
  const H = 17.5, x0 = -W / 2, x1 = W / 2;
  // muren: zijkanten en achterkant in traveeën, voorgevel in drie vlakken (vleugels, hoofdgevel, middenrisaliet)
  M.bayWall([x0, zBack], [x1, zBack], 0, H, [0, -1], 'stad', 3.4);
  M.bayWall([x0, zBack], [x0, zWing], 0, H, [-1, 0], 'stad', 3.4);
  M.bayWall([x1, zBack], [x1, zWing], 0, H, [1, 0], 'stad', 3.4);
  for (const s of [-1, 1]) {
    M.bayWall([s * MAIN / 2, zWing], [s * W / 2, zWing], 0, H, [0, 1], 'stad', 3.4);
    M.wall([s * MAIN / 2, zWing], [s * MAIN / 2, zMain], 0, H, [s, 0], { cell: 'stad', u1: 0.4 });
    M.bayWall([s * RIS / 2, zMain], [s * MAIN / 2, zMain], 0, H, [0, 1], 'stad', 3.4);
  }
  // middendeel achter de portiek: vijf traveeën, de middelste met de ingang
  const nR = 5;
  for (let i = 0; i < nR; i++) {
    const a = -RIS / 2 + (i * RIS) / nR, b = a + RIS / nR;
    M.wall([a, zMain], [b, zMain], 0, H, [0, 1], { cell: i === 2 ? 'stadD' : 'stadR' });
  }
  // kroonlijst rondom en dak: schilddak over het hoofdblok, plat lood boven de voorbouw
  const cor = 'plasterShade';
  M.box(0, H - 0.6, (zBack + zWing) / 2, W + 0.9, 0.6, zWing - zBack + 0.9, cor);
  M.box(0, H - 0.6, (zWing + zMain) / 2 + 0.2, MAIN + 0.9, 0.6, zMain - zWing + 0.5, cor);
  M.roof(x0 - 0.2, x1 + 0.2, zBack - 0.2, zWing + 0.2, H, 5.6, { hipW: true, hipE: true });
  M.cap([[-MAIN / 2, zWing], [MAIN / 2, zWing], [MAIN / 2, zMain], [-MAIN / 2, zMain], [-MAIN / 2, zWing]], H, 'lead');
  // fronton boven het middenrisaliet: driehoek met geprofileerde lijst, dakvlakjes naar achteren
  const pw = RIS + 0.6, ph = 3.6, pz0 = zF - 0.1, pz1 = zWing;
  M.face([[-pw / 2, H, pz0], [pw / 2, H, pz0], [0, H + ph, pz0]], [[0, 0], [1, 0], [0.5, 1]], { cell: 'tymp' }, [0, 0, 1]);
  M.roofFace([pw / 2, H, pz0], [pw / 2, H, pz1], [0, H + ph, pz1], [0, H + ph, pz0], [1, 1, 0], 'slate');
  M.roofFace([-pw / 2, H, pz1], [-pw / 2, H, pz0], [0, H + ph, pz0], [0, H + ph, pz1], [-1, 1, 0], 'slate');
  M.box(0, H - 0.6, (zMain + zF) / 2, pw + 0.3, 0.6, zF - zMain + 0.3, cor);
  // risaliet-pilasters tussen de traveeën op de verdieping
  for (let i = 0; i <= nR; i++) M.box(-RIS / 2 + (i * RIS) / nR, 9.05, zMain + 0.12, 0.55, H - 9.65, 0.24, 'plaster');
  // bordes met trap (7 treden) en zes Ionische zuilen met hoofdgestel en balustrade (balkon)
  const BH = 1.8, bw = RIS + 1.2;
  M.box(0, 0, (zMain + zF) / 2 + 0.15, bw, BH, zF - zMain + 0.3, { cell: 'stone', v1: 0.45 }, 'plinth');
  for (let i = 0; i < 7; i++) {
    const h = BH - i * (BH / 7);
    M.box(0, 0, zF + 0.3 + i * 0.36 + 0.18, bw - 1.0, h, 0.36, 'plinth', 'plaster');
  }
  for (const s of [-1, 1]) M.box(s * (bw / 2 - 0.3), 0, zF + 1.4, 0.6, BH + 0.9, 2.6, 'plinth', 'plasterShade'); // trapwangen
  const colZ = zF - 0.45, cTop = 8.0;
  for (let i = 0; i < 6; i++) {
    const cx = -RIS / 2 + 0.7 + (i * (RIS - 1.4)) / 5;
    M.box(cx, BH, colZ, 1.05, 0.35, 1.05, 'plaster'); // basement
    M.geometry(new THREE.CylinderGeometry(0.36, 0.42, cTop - BH - 0.75, 12).translate(cx, BH + 0.35 + (cTop - BH - 0.75) / 2, colZ), 'white');
    M.box(cx, cTop - 0.4, colZ, 1.2, 0.28, 0.75, 'plaster'); // voluten
    M.box(cx, cTop - 0.12, colZ, 1.05, 0.12, 1.05, 'plasterShade'); // dekplaat
  }
  M.box(0, cTop, (zMain + zF) / 2 - 0.1, RIS + 0.4, 0.9, zF - zMain + 0.1, 'plaster', 'plasterShade', 'plasterShade'); // hoofdgestel
  M.rail(0, cTop + 0.9, zF - 0.15, RIS + 0.4, 0.95, 0.22);
  for (const s of [-1, 1]) M.box(s * (RIS / 2 + 0.05), cTop + 0.9, (zMain + zF) / 2, 0.22, 0.95, zF - zMain, { cell: 'balus', u1: (zF - zMain) / 4 }, 'plaster');

  const g = new THREE.Group();
  g.add(M.mesh());
  return g;
}
