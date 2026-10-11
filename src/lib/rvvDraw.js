/**
 * Zelf getekende verkeersbordafbeeldingen in de stijl van de RVV-borden (geen overgenomen afbeeldingen): canvas-2D-tekenfuncties per
 * tegelsleutel (zie lib/verkeersborden.js) en de indeling van het atlas. Geen three; `g` is een CanvasRenderingContext2D.
 * Tegels: 'sq' 128×128 px (0,6 m rond/vierkant, driehoeken en zonetegels in dezelfde cel), 'wide' 256×128 (plaatsnaam/fietspad),
 * onderborden 's:<tekst>|<iconen>' in 'sub1' 256×96 (0,6×0,2 m) of 'sub2' 256×160 (0,6×0,33 m).
 */
import { parseKey } from './verkeersborden.js';
import { parseLines } from './wegwijzers.js';
import { createShelfPacker } from './signAtlas.js';

export const RED = '#c8161d', BLUE = '#0b5aa6', WHITE = '#f4f4ef', BLACK = '#181a1d', YELLOW = '#f2c200', GREY = '#a3a6a8';
const FONT = 'Arial, Helvetica, sans-serif';
const PI = Math.PI;

/** Celmaten (px) en echte afmetingen (m) per tegelklasse. */
export const CLASSES = {
  sq: { cw: 128, ch: 128 },
  wide: { cw: 256, ch: 128 },
  sub1: { cw: 256, ch: 96, w: 0.6, h: 0.2 },
  sub2: { cw: 256, ch: 160, w: 0.6, h: 0.33 },
  // wegwijzers (lib/wegwijzers.js): W = autowegwijzer 1-3 regels, F = fietswegwijzer 1-2 regels
  wg1: { cw: 308, ch: 80 }, wg2: { cw: 308, ch: 150 }, wg3: { cw: 308, ch: 220 },
  fg1: { cw: 240, ch: 72 }, fg2: { cw: 240, ch: 132 },
};

const ROUND = new Set(['A01', 'C01', 'C02', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'D01', 'D04', 'D05', 'D06', 'E01', 'E02', 'E03', 'F01', 'F02', 'F05', 'F07', 'F08', 'G07', 'G11', 'G12', 'G12E']);

/** Plaat-afmeting (m) en logische tekenmaat (px) voor een tegelsleutel. */
export function tileSpec(key) {
  if (/^[WF]:/.test(key)) {
    const n = Math.max(1, Math.min(key[0] === 'W' ? 3 : 2, parseLines(key.slice(2)).length));
    const cls = (key[0] === 'W' ? 'wg' : 'fg') + n, c = CLASSES[cls];
    return key[0] === 'W' ? { cls, w: 1.5, h: 0.34 * n + 0.05, W: c.cw, H: c.ch } : { cls, w: 1.0, h: 0.25 * n + 0.05, W: c.cw, H: c.ch };
  }
  if (key.startsWith('K:')) return { cls: 'sq', w: 0.35, h: 0.35, W: 128, H: 128 };
  if (key.startsWith('s:')) {
    const cls = subClass(key.slice(2));
    const c = CLASSES[cls];
    return { cls, w: c.w, h: c.h, W: cls === 'sub1' ? 300 : 300, H: cls === 'sub1' ? 100 : 165 };
  }
  const { code, zone } = parseKey(key);
  if (code === 'A02' || code === 'E10' || code === 'E11' || zone) return { cls: 'sq', w: 0.6, h: 0.84, W: 91, H: 128 };
  if (code === 'H01' || code === 'H02') return { cls: 'wide', w: 1.2, h: 0.5, W: 307, H: 128 };
  if (code === 'G13' || code === 'G14') return { cls: 'wide', w: 0.8, h: 0.4, W: 256, H: 128 };
  if (code === 'B01' || code === 'B02') return { cls: 'sq', w: 0.7, h: 0.7, W: 128, H: 128 };
  if (['B03', 'B04', 'B05', 'B06'].includes(code) || /^J\d\d$/.test(code)) return { cls: 'sq', w: 0.72, h: 0.64, W: 128, H: 114 };
  return { cls: 'sq', w: 0.6, h: 0.6, W: 128, H: 128 };
}

/** Eénregelig onderbord of tweeregelig (met pictogrammen of lange tekst). */
export function subClass(sub) {
  const [text, icons = ''] = sub.split('|');
  return icons || text.length > 22 ? 'sub2' : 'sub1';
}

// ---- vormen -------------------------------------------------------------------------------------------------------------------

const disc = (g, cx, cy, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(cx, cy, r, 0, PI * 2); g.fill(); };
const rrect = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const line = (g, x1, y1, x2, y2, w, col, cap = 'round') => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = cap; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
const ring = (g, cx, cy, r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, PI * 2); g.stroke(); };

function text(g, s, cx, cy, maxW, px, col = BLACK, weight = 'bold') {
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${weight} ${px}px ${FONT}`;
  const w = g.measureText(s).width;
  if (w > maxW) g.font = `${weight} ${Math.max(6, px * maxW / w)}px ${FONT}`;
  g.fillText(s, cx, cy);
}

/** Rood-witte rand rond: rode ring (verbod), pictogram in de witte kern (straal r0). */
function prohibit(g, W, H, pic) {
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 1;
  disc(g, cx, cy, R, WHITE); disc(g, cx, cy, R * 0.965, RED); disc(g, cx, cy, R * 0.71, WHITE);
  g.save(); g.beginPath(); g.arc(cx, cy, R * 0.71, 0, PI * 2); g.clip();
  pic(g, cx, cy, R * 0.71, BLACK); g.restore();
}
function blueDisc(g, W, H, pic) {
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 1;
  disc(g, cx, cy, R, WHITE); disc(g, cx, cy, R * 0.93, BLUE);
  pic(g, cx, cy, R * 0.93, WHITE);
}
function blueSquare(g, W, H, pic, wide = false) {
  rrect(g, 1, 1, W - 2, H - 2, W * 0.07, WHITE); rrect(g, 1 + W * 0.035, 1 + H * 0.035, W - 2 - W * 0.07, H - 2 - H * 0.07, W * 0.04, BLUE);
  pic(g, W / 2, H / 2, Math.min(W, H) * 0.46, WHITE);
}
function triangle(g, W, H, pic, down = false) {
  const m = 3, pts = down ? [[m, m], [W - m, m], [W / 2, H - m]] : [[W / 2, m], [W - m, H - m], [m, H - m]];
  const inset = (k) => { const cx = W / 2, cy = down ? H * 0.38 : H * 0.62; return pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]); };
  g.lineJoin = 'round';
  poly(g, pts, RED); g.strokeStyle = RED; g.lineWidth = 8; g.stroke();
  const ip = inset(0.7); poly(g, ip, WHITE);
  g.save(); g.beginPath(); ip.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
  pic(g, W / 2, down ? H * 0.4 : H * 0.62, H * 0.3, BLACK); g.restore();
}

// ---- pictogrammen (middelpunt cx,cy, "straal" u) ------------------------------------------------------------------------------

function car(g, cx, cy, u, col) {
  poly(g, [[cx - 0.55 * u, cy - 0.05 * u], [cx - 0.3 * u, cy - 0.45 * u], [cx + 0.35 * u, cy - 0.45 * u], [cx + 0.6 * u, cy - 0.05 * u]], col);
  rrect(g, cx - 0.85 * u, cy - 0.1 * u, 1.7 * u, 0.5 * u, 0.12 * u, col);
  disc(g, cx - 0.5 * u, cy + 0.4 * u, 0.2 * u, col); disc(g, cx + 0.5 * u, cy + 0.4 * u, 0.2 * u, col);
  g.fillStyle = WHITE; g.globalAlpha = 0.9; g.beginPath(); g.arc(cx - 0.5 * u, cy + 0.4 * u, 0.08 * u, 0, PI * 2); g.arc(cx + 0.5 * u, cy + 0.4 * u, 0.08 * u, 0, PI * 2); g.fill(); g.globalAlpha = 1;
}
function truck(g, cx, cy, u, col) {
  rrect(g, cx - 0.9 * u, cy - 0.5 * u, 1.15 * u, 0.85 * u, 0.04 * u, col);
  poly(g, [[cx + 0.3 * u, cy - 0.3 * u], [cx + 0.65 * u, cy - 0.3 * u], [cx + 0.9 * u, cy + 0.05 * u], [cx + 0.9 * u, cy + 0.35 * u], [cx + 0.3 * u, cy + 0.35 * u]], col);
  for (const x of [-0.55, 0.05, 0.65]) { disc(g, cx + x * u, cy + 0.42 * u, 0.17 * u, col); disc(g, cx + x * u, cy + 0.42 * u, 0.07 * u, WHITE); }
}
function tractor(g, cx, cy, u, col) {
  disc(g, cx - 0.35 * u, cy + 0.15 * u, 0.5 * u, col); disc(g, cx - 0.35 * u, cy + 0.15 * u, 0.2 * u, WHITE);
  disc(g, cx + 0.62 * u, cy + 0.4 * u, 0.25 * u, col);
  rrect(g, cx - 0.2 * u, cy - 0.1 * u, 1.05 * u, 0.3 * u, 0.05 * u, col);
  rrect(g, cx - 0.35 * u, cy - 0.65 * u, 0.55 * u, 0.6 * u, 0.06 * u, col);
  line(g, cx + 0.7 * u, cy - 0.1 * u, cx + 0.7 * u, cy - 0.5 * u, 0.1 * u, col);
}
function trailer(g, cx, cy, u, col) {
  rrect(g, cx - 0.7 * u, cy - 0.45 * u, 1.4 * u, 0.7 * u, 0.04 * u, col);
  disc(g, cx, cy + 0.3 * u, 0.25 * u, col); disc(g, cx, cy + 0.3 * u, 0.1 * u, WHITE);
  line(g, cx - 0.7 * u, cy + 0.15 * u, cx - 1.0 * u, cy + 0.15 * u, 0.1 * u, col);
}
function bicycle(g, cx, cy, u, col, lw = 0.1) {
  const wr = 0.38 * u, w = lw * u;
  ring(g, cx - 0.62 * u, cy + 0.3 * u, wr, w, col); ring(g, cx + 0.62 * u, cy + 0.3 * u, wr, w, col);
  const bb = [cx - 0.05 * u, cy + 0.3 * u], seat = [cx - 0.22 * u, cy - 0.25 * u], head = [cx + 0.42 * u, cy - 0.28 * u];
  line(g, cx - 0.62 * u, cy + 0.3 * u, bb[0], bb[1], w, col); line(g, bb[0], bb[1], head[0], head[1], w, col);
  line(g, bb[0], bb[1], seat[0], seat[1], w, col); line(g, seat[0], seat[1], head[0], head[1], w, col);
  line(g, head[0], head[1], cx + 0.62 * u, cy + 0.3 * u, w, col);
  line(g, seat[0] - 0.12 * u, seat[1] - 0.05 * u, seat[0] + 0.12 * u, seat[1] - 0.05 * u, w * 1.2, col);
  line(g, head[0], head[1], head[0] - 0.08 * u, head[1] - 0.2 * u, w, col); line(g, head[0] - 0.08 * u, head[1] - 0.2 * u, head[0] + 0.12 * u, head[1] - 0.2 * u, w, col);
}
function moped(g, cx, cy, u, col) {
  ring(g, cx - 0.6 * u, cy + 0.32 * u, 0.3 * u, 0.1 * u, col); ring(g, cx + 0.62 * u, cy + 0.32 * u, 0.3 * u, 0.1 * u, col);
  rrect(g, cx - 0.55 * u, cy - 0.02 * u, 1.0 * u, 0.3 * u, 0.1 * u, col);
  rrect(g, cx - 0.5 * u, cy - 0.18 * u, 0.55 * u, 0.14 * u, 0.06 * u, col);
  line(g, cx + 0.5 * u, cy + 0.3 * u, cx + 0.38 * u, cy - 0.2 * u, 0.1 * u, col); line(g, cx + 0.28 * u, cy - 0.22 * u, cx + 0.5 * u, cy - 0.22 * u, 0.1 * u, col);
}
function motorcycle(g, cx, cy, u, col) {
  ring(g, cx - 0.6 * u, cy + 0.38 * u, 0.32 * u, 0.1 * u, col); ring(g, cx + 0.62 * u, cy + 0.38 * u, 0.32 * u, 0.1 * u, col);
  rrect(g, cx - 0.35 * u, cy + 0.0 * u, 0.85 * u, 0.3 * u, 0.1 * u, col);
  line(g, cx + 0.55 * u, cy + 0.38 * u, cx + 0.4 * u, cy - 0.15 * u, 0.1 * u, col); line(g, cx + 0.3 * u, cy - 0.18 * u, cx + 0.5 * u, cy - 0.2 * u, 0.1 * u, col);
  disc(g, cx - 0.05 * u, cy - 0.62 * u, 0.15 * u, col); // berijder
  line(g, cx - 0.05 * u, cy - 0.45 * u, cx - 0.12 * u, cy - 0.02 * u, 0.2 * u, col); line(g, cx - 0.05 * u, cy - 0.35 * u, cx + 0.4 * u, cy - 0.18 * u, 0.1 * u, col);
}
function pedestrian(g, cx, cy, u, col, s = 1) {
  const k = u * s;
  disc(g, cx, cy - 0.7 * k, 0.16 * k, col);
  line(g, cx, cy - 0.5 * k, cx, cy + 0.05 * k, 0.28 * k, col);
  line(g, cx - 0.05 * k, cy - 0.45 * k, cx - 0.3 * k, cy + 0.05 * k, 0.1 * k, col); line(g, cx + 0.05 * k, cy - 0.45 * k, cx + 0.3 * k, cy + 0.05 * k, 0.1 * k, col);
  line(g, cx - 0.05 * k, cy + 0.05 * k, cx - 0.22 * k, cy + 0.72 * k, 0.12 * k, col); line(g, cx + 0.05 * k, cy + 0.05 * k, cx + 0.22 * k, cy + 0.72 * k, 0.12 * k, col);
}
/** Blokpijl naar boven met kop op (cx, cy-h/2). */
function arrowUp(g, cx, cy, h, w, col) {
  const hw = w / 2, head = h * 0.45;
  poly(g, [[cx, cy - h / 2], [cx + hw * 1.9, cy - h / 2 + head], [cx + hw * 0.55, cy - h / 2 + head], [cx + hw * 0.55, cy + h / 2], [cx - hw * 0.55, cy + h / 2], [cx - hw * 0.55, cy - h / 2 + head], [cx - hw * 1.9, cy - h / 2 + head]], col);
}
const rotated = (g, cx, cy, ang, fn) => { g.save(); g.translate(cx, cy); g.rotate(ang); fn(); g.restore(); };
/** Pijl met een bocht (rechts = +1, links = -1): schacht omhoog, dan opzij met pijlpunt. */
function turnArrow(g, cx, cy, u, col, dir) {
  const w = 0.3 * u;
  g.save(); g.translate(cx, cy); g.scale(dir, 1);
  line(g, -0.15 * u, 0.85 * u, -0.15 * u, -0.1 * u, w, col, 'butt');
  line(g, -0.15 * u, -0.1 * u, 0.3 * u, -0.1 * u, w, col, 'butt');
  poly(g, [[0.25 * u, -0.5 * u], [0.85 * u, -0.1 * u], [0.25 * u, 0.3 * u]], col);
  g.restore();
}
function plateP(g, cx, cy, u, col, dy = 0, s = 1) {
  g.fillStyle = col; g.font = `bold ${1.5 * u * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', cx, cy + dy * u);
}
function wheelchair(g, cx, cy, u, col) {
  disc(g, cx - 0.1 * u, cy - 0.7 * u, 0.13 * u, col);
  line(g, cx - 0.1 * u, cy - 0.5 * u, cx - 0.1 * u, cy + 0.05 * u, 0.18 * u, col); line(g, cx - 0.1 * u, cy + 0.05 * u, cx + 0.4 * u, cy + 0.05 * u, 0.14 * u, col);
  line(g, cx + 0.4 * u, cy + 0.05 * u, cx + 0.5 * u, cy + 0.6 * u, 0.14 * u, col); line(g, cx - 0.1 * u, cy - 0.3 * u, cx + 0.3 * u, cy - 0.2 * u, 0.1 * u, col);
  g.strokeStyle = col; g.lineWidth = 0.12 * u; g.beginPath(); g.arc(cx - 0.05 * u, cy + 0.3 * u, 0.42 * u, -PI * 0.15, PI * 1.05); g.stroke();
}
function slash(g, W, H, col, w = 0.13) {
  const m = Math.min(W, H); const cx = W / 2, cy = H / 2, r = m * 0.46;
  line(g, cx + r * 0.7, cy - r * 0.7, cx - r * 0.7, cy + r * 0.7, m * w, col, 'butt');
}

/** Pictogrammen: ('naam') → fn(g, cx, cy, u, col) voor de verbodsrondjes (zwart op wit). */
const PICS = { car, truck, tractor, trailer, moped, motorcycle, bicycle, pedestrian };

// ---- tegels per code ----------------------------------------------------------------------------------------------------------------

const tw = (g, W, H, s, px, col) => text(g, s, W / 2, H / 2, W * 0.78, px, col);

/** Basistekeningen op een vierkant/rond vlak van W×H (de zonewrapper en kale tegels gebruiken ze). */
const BASE = {
  A01: (g, W, H, p) => prohibit(g, W, H, (g2, cx, cy, u) => text(g2, p, cx, cy + u * 0.02, u * 1.7, u * (p.length > 2 ? 1.05 : 1.35))),
  C01: (g, W, H) => prohibit(g, W, H, () => {}),
  C02: (g, W, H) => { const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 1; disc(g, cx, cy, R, WHITE); disc(g, cx, cy, R * 0.965, RED); rrect(g, cx - R * 0.72, cy - R * 0.14, R * 1.44, R * 0.28, 2, WHITE); },
  C06: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => car(g2, cx, cy, u * 0.95, c)),
  C07: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => truck(g2, cx, cy, u * 0.95, c)),
  C08: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => tractor(g2, cx, cy, u * 0.95, c)),
  C09: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => { tractor(g2, cx, cy - 0.45 * u, u * 0.5, c); moped(g2, cx, cy + 0.0 * u, u * 0.5, c); bicycle(g2, cx, cy + 0.5 * u, u * 0.5, c); }),
  C10: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => trailer(g2, cx, cy, u * 0.95, c)),
  C11: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => motorcycle(g2, cx, cy, u * 0.95, c)),
  C12: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => { car(g2, cx, cy - 0.38 * u, u * 0.62, c); bicycle(g2, cx, cy + 0.4 * u, u * 0.6, c); }),
  C13: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => moped(g2, cx, cy, u * 0.95, c)),
  C14: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => bicycle(g2, cx, cy, u * 0.95, c)),
  C15: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => { moped(g2, cx, cy - 0.38 * u, u * 0.6, c); bicycle(g2, cx, cy + 0.4 * u, u * 0.6, c); }),
  C16: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => pedestrian(g2, cx, cy, u * 0.95, c)),
  E01: (g, W, H) => noPark(g, W, H, false),
  E02: (g, W, H) => noPark(g, W, H, true),
  E03: (g, W, H) => noPark(g, W, H, false, (g2, cx, cy, u, c) => bicycle(g2, cx, cy + 0.2 * u, u * 0.5, c)),
  F01: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u) => { car(g2, cx - 0.5 * u, cy, u * 0.55, RED); car(g2, cx + 0.5 * u, cy, u * 0.55, BLACK); }),
  F02: (g, W, H) => endRound(g, W, H, (g2, cx, cy, u) => { car(g2, cx - 0.5 * u, cy, u * 0.55, '#6d7073'); car(g2, cx + 0.5 * u, cy, u * 0.55, '#6d7073'); }),
  F03: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u) => { truck(g2, cx - 0.5 * u, cy, u * 0.55, RED); car(g2, cx + 0.5 * u, cy, u * 0.55, BLACK); }),
  F04: (g, W, H) => endRound(g, W, H, (g2, cx, cy, u) => { truck(g2, cx - 0.5 * u, cy, u * 0.55, '#6d7073'); car(g2, cx + 0.5 * u, cy, u * 0.55, '#6d7073'); }),
  F05: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u) => { arrowUp(g2, cx - 0.4 * u, cy, 1.5 * u, 0.4 * u, RED); rotated(g2, cx + 0.4 * u, cy, PI, () => arrowUp(g2, 0, 0, 1.5 * u, 0.4 * u, BLACK)); }),
  F07: (g, W, H) => prohibit(g, W, H, (g2, cx, cy, u, c) => {
    g2.strokeStyle = c; g2.lineWidth = 0.28 * u; g2.lineCap = 'butt'; g2.beginPath(); g2.moveTo(cx + 0.35 * u, cy + 0.75 * u); g2.lineTo(cx + 0.35 * u, cy - 0.2 * u); g2.arc(cx, cy - 0.2 * u, 0.35 * u, 0, -PI, true); g2.lineTo(cx - 0.35 * u, cy + 0.25 * u); g2.stroke();
    poly(g2, [[cx - 0.75 * u, cy + 0.2 * u], [cx + 0.05 * u, cy + 0.2 * u], [cx - 0.35 * u, cy + 0.75 * u]], c);
  }),
  F08: (g, W, H) => endRound(g, W, H, () => {}),
  D01: (g, W, H) => blueDisc(g, W, H, (g2, cx, cy, u, c) => {
    for (let k = 0; k < 3; k++) {
      const a0 = k * 2 * PI / 3 + 0.25, a1 = a0 + 1.45;
      g2.strokeStyle = c; g2.lineWidth = 0.17 * u; g2.lineCap = 'butt'; g2.beginPath(); g2.arc(cx, cy, 0.55 * u, a0, a1); g2.stroke();
      const ax = cx + Math.cos(a1) * 0.55 * u, ay = cy + Math.sin(a1) * 0.55 * u;
      rotated(g2, ax, ay, a1 + PI / 2, () => poly(g2, [[-0.22 * u, 0], [0.22 * u, 0], [0, 0.32 * u]], c));
    }
  }),
  D04: (g, W, H) => blueDisc(g, W, H, (g2, cx, cy, u, c) => arrowUp(g2, cx, cy, 1.55 * u, 0.42 * u, c)),
  G07: (g, W, H) => blueDisc(g, W, H, (g2, cx, cy, u, c) => { pedestrian(g2, cx - 0.28 * u, cy - 0.05 * u, u * 0.72, c); pedestrian(g2, cx + 0.34 * u, cy + 0.2 * u, u * 0.45, c); }),
  G11: (g, W, H) => blueDisc(g, W, H, (g2, cx, cy, u, c) => bicycle(g2, cx, cy, u * 0.95, c)),
  G12: (g, W, H) => blueDisc(g, W, H, (g2, cx, cy, u, c) => { moped(g2, cx, cy - 0.38 * u, u * 0.6, c); bicycle(g2, cx, cy + 0.4 * u, u * 0.6, c); }),
  E04: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => plateP(g2, cx, cy, u, c)),
  E05: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { plateP(g2, cx, cy, u, c, -0.25, 0.85); text(g2, 'taxi', cx, cy + 0.65 * u, u * 1.5, u * 0.5, c); }),
  E06: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { plateP(g2, cx - 0.3 * u, cy, u, c, -0.2, 0.9); wheelchair(g2, cx + 0.45 * u, cy + 0.45 * u, u * 0.5, c); }),
  E07: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { plateP(g2, cx, cy, u, c, -0.3, 0.9); truck(g2, cx, cy + 0.6 * u, u * 0.45, c); }),
  E08: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { plateP(g2, cx, cy, u, c, -0.3, 0.9); car(g2, cx - 0.1 * u, cy + 0.62 * u, u * 0.4, c); poly(g2, [[cx + 0.5 * u, cy + 0.35 * u], [cx + 0.3 * u, cy + 0.65 * u], [cx + 0.45 * u, cy + 0.65 * u], [cx + 0.35 * u, cy + 0.95 * u], [cx + 0.65 * u, cy + 0.55 * u], [cx + 0.5 * u, cy + 0.55 * u]], c); }),
  E09: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { plateP(g2, cx, cy, u, c, -0.25, 0.9); text(g2, 'vergunning-', cx, cy + 0.55 * u, u * 1.6, u * 0.3, c); text(g2, 'houders', cx, cy + 0.85 * u, u * 1.6, u * 0.3, c); }),
  E12: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u) => { rrect(g2, cx - 0.9 * u, cy - 0.5 * u, 1.8 * u, 1.0 * u, 0.12 * u, WHITE); text(g2, 'P+R', cx, cy, u * 1.6, u * 0.95, BLACK); }),
  E13: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { plateP(g2, cx, cy, u, c, -0.25, 0.9); text(g2, 'carpool', cx, cy + 0.7 * u, u * 1.7, u * 0.4, c); }),
  C03: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => arrowUp(g2, cx, cy, 1.5 * u, 0.4 * u, c)),
  C05: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { arrowUp(g2, cx + 0.45 * u, cy, 1.5 * u, 0.36 * u, c); rotated(g2, cx - 0.45 * u, cy, PI, () => arrowUp(g2, 0, 0, 1.5 * u, 0.36 * u, c)); }),
  F06: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { arrowUp(g2, cx + 0.45 * u, cy, 1.5 * u, 0.36 * u, c); rotated(g2, cx - 0.45 * u, cy, PI, () => arrowUp(g2, 0, 0, 1.5 * u, 0.36 * u, RED)); }),
  G01: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { poly(g2, [[cx - 0.25 * u, cy - 0.8 * u], [cx + 0.25 * u, cy - 0.8 * u], [cx + 0.8 * u, cy + 0.85 * u], [cx - 0.8 * u, cy + 0.85 * u]], c); line(g2, cx, cy - 0.7 * u, cx, cy + 0.8 * u, 0.08 * u, BLUE); rrect(g2, cx - 0.85 * u, cy - 0.25 * u, 1.7 * u, 0.12 * u, 0, BLUE); }),
  G02: (g, W, H) => { BASE.G01(g, W, H); slash(g, W, H, RED, 0.1); },
  G03: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => car(g2, cx, cy, u * 0.95, c)),
  G04: (g, W, H) => { BASE.G03(g, W, H); slash(g, W, H, RED, 0.1); },
  G05: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => {
    pedestrian(g2, cx - 0.65 * u, cy + 0.1 * u, u * 0.55, c); pedestrian(g2, cx - 0.2 * u, cy + 0.3 * u, u * 0.35, c); car(g2, cx + 0.15 * u, cy - 0.55 * u, u * 0.4, c);
    poly(g2, [[cx + 0.45 * u, cy - 0.1 * u], [cx + 0.8 * u, cy - 0.5 * u], [cx + 1.15 * u, cy - 0.1 * u]], c); rrect(g2, cx + 0.55 * u, cy - 0.1 * u, 0.5 * u, 0.55 * u, 0, c);
  }),
  G06: (g, W, H) => { BASE.G05(g, W, H); slash(g, W, H, RED, 0.1); },
  L02: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => {
    poly(g2, [[cx, cy - 0.85 * u], [cx + 0.95 * u, cy + 0.85 * u], [cx - 0.95 * u, cy + 0.85 * u]], WHITE);
    poly(g2, [[cx, cy - 0.6 * u], [cx + 0.72 * u, cy + 0.72 * u], [cx - 0.72 * u, cy + 0.72 * u]], BLUE);
    pedestrian(g2, cx, cy - 0.05 * u, u * 0.5, c);
    for (const x of [-0.5, -0.17, 0.17, 0.5]) poly(g2, [[cx + x * u - 0.08 * u, cy + 0.58 * u], [cx + x * u + 0.08 * u, cy + 0.58 * u], [cx + x * u * 1.12 + 0.1 * u, cy + 0.78 * u], [cx + x * u * 1.12 - 0.1 * u, cy + 0.78 * u]], c);
  }),
  L08: (g, W, H) => blueSquare(g, W, H, (g2, cx, cy, u, c) => { rrect(g2, cx - 0.14 * u, cy - 0.7 * u, 0.28 * u, 1.6 * u, 0, c); rrect(g2, cx - 0.7 * u, cy - 0.85 * u, 1.4 * u, 0.3 * u, 0, RED); }),
};

// ---- afmetings- en gewichtsborden (C17-C21) --------------------------------------------------------------------------------------

/** Getal uit de NDW-tekst voor op het bord: '2.0' → '2', '4.80' → '4,8'. */
export const fmtNum = (p) => String(Number(p)).replace('.', ',');
function dimH(g, cx, y, half, u, col) {
  line(g, cx - half, y, cx + half, y, 0.09 * u, col, 'butt');
  for (const d of [-1, 1]) {
    line(g, cx + d * half, y - 0.2 * u, cx + d * half, y + 0.2 * u, 0.09 * u, col, 'butt');
    poly(g, [[cx + d * half, y], [cx + d * (half - 0.28 * u), y - 0.14 * u], [cx + d * (half - 0.28 * u), y + 0.14 * u]], col);
  }
}
function dimV(g, x, cy, half, u, col) {
  line(g, x, cy - half, x, cy + half, 0.09 * u, col, 'butt');
  for (const d of [-1, 1]) {
    line(g, x - 0.2 * u, cy + d * half, x + 0.2 * u, cy + d * half, 0.09 * u, col, 'butt');
    poly(g, [[x, cy + d * half], [x - 0.14 * u, cy + d * (half - 0.28 * u)], [x + 0.14 * u, cy + d * (half - 0.28 * u)]], col);
  }
}
/** Vooraanzicht van een voertuig (kast op twee wielen), linksboven (x, y) breedte w, hoogte h. */
function vehicleFront(g, x, y, w, h, col) {
  rrect(g, x, y, w, h * 0.82, w * 0.08, col);
  rrect(g, x + w * 0.12, y + h * 0.1, w * 0.76, h * 0.26, 0, WHITE);
  for (const f of [0.1, 0.62]) rrect(g, x + w * f, y + h * 0.78, w * 0.28, h * 0.22, 0, col);
}
/** Pictogram in de witte kern (straal u) voor C17 lengte, C18 breedte, C19 hoogte, C20 aslast, C21 massa. */
function limitPic(g, cx, cy, u, col, code, param) {
  const n = fmtNum(param);
  if (code === 'C17') { truck(g, cx, cy - 0.5 * u, u * 0.6, col); dimH(g, cx, cy + 0.0 * u, 0.82 * u, u, col); text(g, `${n}m`, cx, cy + 0.55 * u, u * 1.4, u * 0.72, col); }
  else if (code === 'C18') { vehicleFront(g, cx - 0.5 * u, cy - 0.85 * u, 1.0 * u, 0.7 * u, col); dimH(g, cx, cy - 0.0 * u, 0.82 * u, u, col); text(g, `${n}m`, cx, cy + 0.55 * u, u * 1.4, u * 0.72, col); }
  else if (code === 'C19') { vehicleFront(g, cx - 0.9 * u, cy - 0.3 * u, 0.7 * u, 0.9 * u, col); dimV(g, cx - 0.05 * u, cy, 0.78 * u, u, col); text(g, `${n}m`, cx + 0.5 * u, cy, u * 0.85, u * 0.7, col); }
  else if (code === 'C20') {
    for (const d of [-1, 1]) rrect(g, cx + d * 0.5 * u - 0.14 * u, cy - 0.38 * u, 0.28 * u, 0.62 * u, 0.03 * u, col);
    line(g, cx - 0.5 * u, cy - 0.07 * u, cx + 0.5 * u, cy - 0.07 * u, 0.1 * u, col, 'butt');
    rotated(g, cx, cy - 0.68 * u, PI, () => arrowUp(g, 0, 0, 0.5 * u, 0.2 * u, col));
    text(g, `${n}t`, cx, cy + 0.58 * u, u * 1.4, u * 0.72, col);
  } else { truck(g, cx, cy - 0.35 * u, u * 0.62, col); text(g, `${n}t`, cx, cy + 0.5 * u, u * 1.5, u * 0.85, col); }
}

// ---- waarschuwingsborden (J) --------------------------------------------------------------------------------------------------------
// Pictogrammen in een vak van ±u rond (cx, cy), zwart op het witte vlak van de rode driehoek.

const stroke = (g, pts, w, col, cap = 'butt') => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const mirrored = (g, cx, cy, dir, fn) => { g.save(); g.translate(cx, cy); g.scale(dir, 1); fn(); g.restore(); };
const tilted = (g, x, y, ang, fn) => rotated(g, x, y, ang, fn);
function bendSign(g, cx, cy, u, col, dir) {
  mirrored(g, cx, cy, dir, () => {
    g.strokeStyle = col; g.lineWidth = 0.3 * u; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-0.35 * u, 0.95 * u); g.lineTo(-0.35 * u, -0.05 * u); g.quadraticCurveTo(-0.35 * u, -0.6 * u, 0.1 * u, -0.6 * u); g.stroke();
    poly(g, [[0.05 * u, -0.98 * u], [0.75 * u, -0.6 * u], [0.05 * u, -0.22 * u]], col);
  });
}
function doubleBend(g, cx, cy, u, col, dir) {
  mirrored(g, cx, cy, dir, () => {
    g.strokeStyle = col; g.lineWidth = 0.26 * u; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-0.35 * u, 0.95 * u); g.bezierCurveTo(-0.35 * u, 0.3 * u, 0.35 * u, 0.5 * u, 0.35 * u, -0.1 * u); g.lineTo(0.35 * u, -0.3 * u); g.stroke();
    poly(g, [[0.35 * u, -0.98 * u], [0.72 * u, -0.28 * u], [-0.02 * u, -0.28 * u]], col);
  });
}
function slopeSign(g, cx, cy, u, col, dir) {
  mirrored(g, cx, cy, dir, () => {
    poly(g, [[-1 * u, 0.75 * u], [1 * u, 0.75 * u], [1 * u, -0.55 * u]], col);
    tilted(g, 0.1 * u, 0.1 * u, -0.56, () => car(g, 0, -0.2 * u, u * 0.5, WHITE));
  });
}
function crossBars(g, cx, cy, u, col, len, w) {
  for (const a of [PI / 4, -PI / 4]) rotated(g, cx, cy, a, () => { rrect(g, -len, -w / 2, len * 2, w, 0, col); rrect(g, -len + w * 0.35, -w * 0.12, len * 2 - w * 0.7, w * 0.24, 0, WHITE); });
}
function wave(g, x0, x1, y, amp, n, w, col) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i <= 24; i++) { const t = i / 24, x = x0 + (x1 - x0) * t, yy = y + Math.sin(t * n * PI * 2) * amp; i ? g.lineTo(x, yy) : g.moveTo(x, yy); }
  g.stroke();
}
function roadNarrow(g, cx, cy, u, col, left, right) {
  const w = 0.2 * u;
  stroke(g, left ? [[cx - 0.65 * u, cy + 0.95 * u], [cx - 0.65 * u, cy + 0.3 * u], [cx - 0.25 * u, cy - 0.2 * u], [cx - 0.25 * u, cy - 0.95 * u]] : [[cx - 0.55 * u, cy + 0.95 * u], [cx - 0.55 * u, cy - 0.95 * u]], w, col);
  stroke(g, right ? [[cx + 0.65 * u, cy + 0.95 * u], [cx + 0.65 * u, cy + 0.3 * u], [cx + 0.25 * u, cy - 0.2 * u], [cx + 0.25 * u, cy - 0.95 * u]] : [[cx + 0.55 * u, cy + 0.95 * u], [cx + 0.55 * u, cy - 0.95 * u]], w, col);
}
function deer(g, cx, cy, u, col) {
  g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy + 0.05 * u, 0.55 * u, 0.28 * u, 0, 0, PI * 2); g.fill();
  for (const x of [-0.42, -0.2, 0.25, 0.47]) line(g, cx + x * u, cy + 0.2 * u, cx + x * u, cy + 0.85 * u, 0.1 * u, col, 'butt');
  line(g, cx + 0.42 * u, cy - 0.05 * u, cx + 0.62 * u, cy - 0.5 * u, 0.18 * u, col); disc(g, cx + 0.7 * u, cy - 0.58 * u, 0.13 * u, col);
  for (const [x1, y1, x2, y2] of [[0.66, -0.68, 0.5, -0.98], [0.66, -0.68, 0.9, -0.98], [0.58, -0.84, 0.3, -0.84]]) line(g, cx + x1 * u, cy + y1 * u, cx + x2 * u, cy + y2 * u, 0.06 * u, col);
  line(g, cx - 0.55 * u, cy - 0.05 * u, cx - 0.7 * u, cy - 0.2 * u, 0.1 * u, col);
}
function cow(g, cx, cy, u, col) {
  rrect(g, cx - 0.62 * u, cy - 0.28 * u, 1.15 * u, 0.55 * u, 0.1 * u, col);
  for (const x of [-0.5, -0.25, 0.2, 0.42]) line(g, cx + x * u, cy + 0.2 * u, cx + x * u, cy + 0.85 * u, 0.1 * u, col, 'butt');
  rrect(g, cx + 0.45 * u, cy - 0.38 * u, 0.42 * u, 0.4 * u, 0.06 * u, col);
  line(g, cx + 0.5 * u, cy - 0.38 * u, cx + 0.44 * u, cy - 0.6 * u, 0.06 * u, col); line(g, cx + 0.8 * u, cy - 0.38 * u, cx + 0.86 * u, cy - 0.6 * u, 0.06 * u, col);
  line(g, cx - 0.6 * u, cy - 0.2 * u, cx - 0.78 * u, cy + 0.2 * u, 0.07 * u, col);
}
function plane(g, cx, cy, u, col) {
  g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, 0.2 * u, 0.9 * u, 0, 0, PI * 2); g.fill();
  poly(g, [[cx - 0.15 * u, cy - 0.1 * u], [cx - 0.95 * u, cy + 0.3 * u], [cx - 0.95 * u, cy + 0.45 * u], [cx - 0.15 * u, cy + 0.25 * u]], col);
  poly(g, [[cx + 0.15 * u, cy - 0.1 * u], [cx + 0.95 * u, cy + 0.3 * u], [cx + 0.95 * u, cy + 0.45 * u], [cx + 0.15 * u, cy + 0.25 * u]], col);
  poly(g, [[cx - 0.1 * u, cy + 0.65 * u], [cx - 0.5 * u, cy + 0.9 * u], [cx + 0.5 * u, cy + 0.9 * u], [cx + 0.1 * u, cy + 0.65 * u]], col);
}
function snowflake(g, cx, cy, u, col) {
  for (let k = 0; k < 3; k++) rotated(g, cx, cy, k * PI / 3, () => {
    line(g, 0, -0.95 * u, 0, 0.95 * u, 0.1 * u, col, 'butt');
    for (const s of [-1, 1]) for (const y of [0.55, -0.55]) line(g, 0, y * u, 0.28 * u, (y + s * 0.28) * u, 0.07 * u, col, 'butt');
  });
}

/** Pictogrammen per J-code (RVV 1990, bijlage 1). */
const JPICS = {
  J01: (g, cx, cy, u, c) => { tilted(g, cx - 0.25 * u, cy - 0.35 * u, 0.12, () => car(g, 0, 0, u * 0.55, c)); wave(g, cx - 0.95 * u, cx + 0.95 * u, cy + 0.6 * u, 0.2 * u, 2, 0.14 * u, c); },
  J02: (g, cx, cy, u, c) => bendSign(g, cx, cy, u, c, 1),
  J03: (g, cx, cy, u, c) => bendSign(g, cx, cy, u, c, -1),
  J04: (g, cx, cy, u, c) => doubleBend(g, cx, cy, u, c, 1),
  J05: (g, cx, cy, u, c) => doubleBend(g, cx, cy, u, c, -1),
  J06: (g, cx, cy, u, c) => slopeSign(g, cx, cy, u, c, 1),
  J07: (g, cx, cy, u, c) => slopeSign(g, cx, cy, u, c, -1),
  J08: (g, cx, cy, u, c) => { rrect(g, cx - 0.15 * u, cy - 0.95 * u, 0.3 * u, 1.9 * u, 0, c); rrect(g, cx - 0.95 * u, cy - 0.15 * u, 1.9 * u, 0.3 * u, 0, c); },
  J09: (g, cx, cy, u, c) => {
    for (let k = 0; k < 3; k++) {
      const a0 = k * 2 * PI / 3 + 0.25, a1 = a0 + 1.45;
      g.strokeStyle = c; g.lineWidth = 0.2 * u; g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, 0.62 * u, a0, a1); g.stroke();
      rotated(g, cx + Math.cos(a1) * 0.62 * u, cy + Math.sin(a1) * 0.62 * u, a1 + PI / 2, () => poly(g, [[-0.27 * u, 0], [0.27 * u, 0], [0, 0.4 * u]], c));
    }
  },
  J10: (g, cx, cy, u, c) => {
    rrect(g, cx - 0.95 * u, cy - 0.9 * u, 0.22 * u, 1.8 * u, 0, c);
    rrect(g, cx - 0.73 * u, cy - 0.3 * u, 1.68 * u, 0.3 * u, 0, c);
    for (const x of [-0.5, -0.05, 0.4, 0.8]) poly(g, [[cx + x * u, cy - 0.3 * u], [cx + (x + 0.14) * u, cy - 0.3 * u], [cx + (x + 0.02) * u, cy], [cx + (x - 0.12) * u, cy]], WHITE);
    disc(g, cx - 0.84 * u, cy - 0.65 * u, 0.1 * u, WHITE);
  },
  J11: (g, cx, cy, u, c) => {
    rrect(g, cx - 0.95 * u, cy - 0.1 * u, 1.3 * u, 0.55 * u, 0.1 * u, c); rrect(g, cx - 0.75 * u, cy - 0.55 * u, 0.2 * u, 0.5 * u, 0, c);
    rrect(g, cx + 0.2 * u, cy - 0.55 * u, 0.6 * u, 1.0 * u, 0.03 * u, c); rrect(g, cx + 0.35 * u, cy - 0.4 * u, 0.3 * u, 0.28 * u, 0, WHITE);
    for (const x of [-0.65, -0.2, 0.55]) { disc(g, cx + x * u, cy + 0.55 * u, 0.22 * u, c); disc(g, cx + x * u, cy + 0.55 * u, 0.08 * u, WHITE); }
  },
  J12: (g, cx, cy, u, c) => { crossBars(g, cx, cy - 0.1 * u, u, c, 0.95 * u, 0.32 * u); line(g, cx, cy + 0.4 * u, cx, cy + 0.95 * u, 0.14 * u, c, 'butt'); },
  J13: (g, cx, cy, u, c) => { crossBars(g, cx, cy - 0.45 * u, u, c, 0.7 * u, 0.26 * u); crossBars(g, cx, cy + 0.5 * u, u, c, 0.7 * u, 0.26 * u); },
  J14: (g, cx, cy, u, c) => {
    rrect(g, cx - 0.85 * u, cy - 0.15 * u, 1.7 * u, 0.85 * u, 0.12 * u, c);
    for (const x of [-0.65, -0.2, 0.25]) rrect(g, cx + x * u, cy + 0.0 * u, 0.35 * u, 0.3 * u, 0, WHITE);
    stroke(g, [[cx, cy - 0.15 * u], [cx - 0.3 * u, cy - 0.6 * u], [cx + 0.3 * u, cy - 0.6 * u]], 0.07 * u, c);
    line(g, cx - 0.95 * u, cy - 0.78 * u, cx + 0.95 * u, cy - 0.78 * u, 0.05 * u, c);
  },
  J15: (g, cx, cy, u, c) => {
    stroke(g, [[cx - 1 * u, cy + 0.25 * u], [cx - 0.3 * u, cy + 0.25 * u]], 0.2 * u, c);
    stroke(g, [[cx - 0.3 * u, cy + 0.25 * u], [cx + 0.35 * u, cy - 0.75 * u]], 0.2 * u, c);
    stroke(g, [[cx + 0.55 * u, cy + 0.25 * u], [cx + 1 * u, cy + 0.25 * u]], 0.2 * u, c);
    wave(g, cx - 0.9 * u, cx + 0.9 * u, cy + 0.75 * u, 0.1 * u, 2.5, 0.09 * u, c);
  },
  J16: (g, cx, cy, u, c) => {
    poly(g, [[cx - 1 * u, cy + 0.8 * u], [cx - 0.1 * u, cy + 0.8 * u], [cx - 0.55 * u, cy + 0.1 * u]], c);
    pedestrian(g, cx + 0.3 * u, cy - 0.05 * u, u * 0.68, c);
    line(g, cx + 0.25 * u, cy + 0.15 * u, cx - 0.1 * u, cy + 0.7 * u, 0.08 * u, c); poly(g, [[cx - 0.2 * u, cy + 0.55 * u], [cx + 0.0 * u, cy + 0.72 * u], [cx - 0.12 * u, cy + 0.9 * u]], c);
  },
  J17: (g, cx, cy, u, c) => roadNarrow(g, cx, cy, u, c, true, true),
  J18: (g, cx, cy, u, c) => roadNarrow(g, cx, cy, u, c, false, true),
  J19: (g, cx, cy, u, c) => roadNarrow(g, cx, cy, u, c, true, false),
  J20: (g, cx, cy, u, c) => { tilted(g, cx, cy - 0.35 * u, -0.15, () => car(g, 0, 0, u * 0.7, c)); wave(g, cx - 0.65 * u, cx + 0.65 * u, cy + 0.5 * u, 0.12 * u, 2, 0.1 * u, c); wave(g, cx - 0.65 * u, cx + 0.65 * u, cy + 0.8 * u, 0.12 * u, 2, 0.1 * u, c); },
  J21: (g, cx, cy, u, c) => { pedestrian(g, cx - 0.4 * u, cy + 0.05 * u, u * 0.78, c); pedestrian(g, cx + 0.45 * u, cy + 0.3 * u, u * 0.55, c); line(g, cx - 0.2 * u, cy - 0.1 * u, cx + 0.3 * u, cy + 0.1 * u, 0.07 * u, c); },
  J22: (g, cx, cy, u, c) => { pedestrian(g, cx, cy - 0.25 * u, u * 0.62, c); for (const y of [0.55, 0.85]) rrect(g, cx - 0.95 * u, cy + y * u - 0.07 * u, 1.9 * u, 0.14 * u, 0, c); },
  J23: (g, cx, cy, u, c) => { pedestrian(g, cx - 0.4 * u, cy, u * 0.7, c); pedestrian(g, cx + 0.45 * u, cy + 0.05 * u, u * 0.7, c); },
  J25: (g, cx, cy, u, c) => { car(g, cx - 0.2 * u, cy + 0.1 * u, u * 0.7, c); for (const [x, y] of [[0.65, 0.05], [0.8, -0.25], [0.9, 0.3], [0.55, -0.4], [0.35, -0.6]]) disc(g, cx + x * u, cy + y * u, 0.07 * u, c); },
  J26: (g, cx, cy, u, c) => {
    poly(g, [[cx - 1 * u, cy + 0.25 * u], [cx - 0.05 * u, cy + 0.25 * u], [cx - 0.05 * u, cy + 0.95 * u], [cx - 1 * u, cy + 0.95 * u]], c);
    tilted(g, cx + 0.35 * u, cy - 0.2 * u, 0.55, () => car(g, 0, 0, u * 0.6, c));
    wave(g, cx + 0.1 * u, cx + 0.95 * u, cy + 0.8 * u, 0.08 * u, 2, 0.08 * u, c);
  },
  J27: (g, cx, cy, u, c) => deer(g, cx - 0.05 * u, cy + 0.05 * u, u * 0.95, c),
  J28: (g, cx, cy, u, c) => cow(g, cx - 0.05 * u, cy - 0.05 * u, u * 0.95, c),
  J29: (g, cx, cy, u, c) => { arrowUp(g, cx - 0.42 * u, cy, 1.7 * u, 0.4 * u, c); rotated(g, cx + 0.42 * u, cy, PI, () => arrowUp(g, 0, 0, 1.7 * u, 0.4 * u, c)); },
  J30: (g, cx, cy, u, c) => plane(g, cx, cy, u, c),
  J31: (g, cx, cy, u, c) => {
    line(g, cx - 0.4 * u, cy + 0.95 * u, cx - 0.4 * u, cy - 0.5 * u, 0.12 * u, c, 'butt');
    poly(g, [[cx - 0.4 * u, cy - 0.5 * u], [cx + 0.95 * u, cy - 0.2 * u], [cx + 0.95 * u, cy + 0.1 * u], [cx - 0.4 * u, cy - 0.15 * u]], c);
    for (const x of [0.15, 0.5]) poly(g, [[cx + x * u, cy - 0.38 * u], [cx + (x + 0.15) * u, cy - 0.35 * u], [cx + (x + 0.15) * u, cy - 0.04 * u], [cx + x * u, cy - 0.07 * u]], WHITE);
  },
  J32: (g, cx, cy, u, c) => { rrect(g, cx - 0.4 * u, cy - 0.95 * u, 0.8 * u, 1.9 * u, 0.14 * u, c); disc(g, cx, cy - 0.58 * u, 0.22 * u, '#d4211c'); disc(g, cx, cy, 0.22 * u, '#f2b705'); disc(g, cx, cy + 0.58 * u, 0.22 * u, '#1f9d4d'); },
  J33: (g, cx, cy, u, c) => { for (const x of [-0.68, 0, 0.68]) car(g, cx + x * u, cy + 0.1 * u, u * 0.36, c); },
  J34: (g, cx, cy, u, c) => {
    tilted(g, cx - 0.45 * u, cy + 0.2 * u, -0.45, () => car(g, 0, 0, u * 0.5, c)); tilted(g, cx + 0.5 * u, cy + 0.2 * u, 0.45, () => car(g, 0, 0, u * 0.5, c));
    for (const a of [-0.7, 0, 0.7]) line(g, cx, cy - 0.35 * u, cx + Math.sin(a) * 0.5 * u, cy - 0.35 * u - Math.cos(a) * 0.5 * u, 0.07 * u, c);
  },
  J35: (g, cx, cy, u, c) => { car(g, cx, cy + 0.45 * u, u * 0.6, c); for (const y of [-0.8, -0.5, -0.2]) wave(g, cx - 0.9 * u, cx + 0.9 * u, cy + y * u, 0.07 * u, 2, 0.09 * u, c); },
  J36: (g, cx, cy, u, c) => snowflake(g, cx, cy, u, c),
  J37: (g, cx, cy, u, c) => { rrect(g, cx - 0.17 * u, cy - 0.95 * u, 0.34 * u, 1.3 * u, 0.08 * u, c); disc(g, cx, cy + 0.72 * u, 0.2 * u, c); },
  J38: (g, cx, cy, u, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(cx - 1 * u, cy + 0.6 * u); g.lineTo(cx - 0.65 * u, cy + 0.6 * u); g.quadraticCurveTo(cx, cy - 0.7 * u, cx + 0.65 * u, cy + 0.6 * u); g.lineTo(cx + 1 * u, cy + 0.6 * u); g.lineTo(cx + 1 * u, cy + 0.8 * u); g.lineTo(cx - 1 * u, cy + 0.8 * u); g.closePath(); g.fill(); },
  J39: (g, cx, cy, u, c) => {
    rrect(g, cx - 1 * u, cy + 0.65 * u, 2 * u, 0.2 * u, 0, c);
    rrect(g, cx - 0.55 * u, cy - 0.45 * u, 0.5 * u, 1.1 * u, 0.12 * u, c); rrect(g, cx - 0.55 * u, cy - 0.15 * u, 0.5 * u, 0.2 * u, 0, WHITE);
    arrowUp(g, cx + 0.55 * u, cy - 0.1 * u, 1.1 * u, 0.3 * u, c);
  },
};
export const J_CODES = Object.keys(JPICS);

function noPark(g, W, H, cross, extra) {
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 1;
  disc(g, cx, cy, R, WHITE); disc(g, cx, cy, R * 0.965, RED); disc(g, cx, cy, R * 0.8, BLUE);
  if (cross) { line(g, cx - R * 0.58, cy - R * 0.58, cx + R * 0.58, cy + R * 0.58, R * 0.2, RED, 'butt'); line(g, cx + R * 0.58, cy - R * 0.58, cx - R * 0.58, cy + R * 0.58, R * 0.2, RED, 'butt'); }
  else { if (extra) extra(g, cx, cy, R * 0.8, WHITE); line(g, cx + R * 0.58, cy - R * 0.58, cx - R * 0.58, cy + R * 0.58, R * 0.2, RED, 'butt'); }
}
function endRound(g, W, H, pic) {
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 1;
  disc(g, cx, cy, R, WHITE); disc(g, cx, cy, R * 0.965, '#d8d9d6');
  g.save(); g.beginPath(); g.arc(cx, cy, R * 0.9, 0, PI * 2); g.clip(); pic(g, cx, cy, R * 0.8, '#6d7073');
  for (const o of [-0.22, 0, 0.22]) line(g, cx - R * 0.8 + o * R, cy + R * 0.8 + o * R * 0, cx + R * 0.8 + o * R, cy - R * 0.8, R * 0.07, '#222', 'butt');
  g.restore();
}

/** Zonebord: staand wit bord met 'ZONE' en de basistegel (/B begin of herhaling) of doorgestreept in grijs (/E einde). */
function zoneSign(g, W, H, base, end) {
  rrect(g, 1, 1, W - 2, H - 2, W * 0.06, BLACK); rrect(g, 3, 3, W - 6, H - 6, W * 0.05, WHITE);
  text(g, 'ZONE', W / 2, H * 0.13, W * 0.7, H * 0.1, BLACK);
  const S = W * 0.84, y0 = H * 0.2;
  g.save(); g.translate((W - S) / 2, y0); g.scale(S / 128, S / 128);
  base(g, 128, 128);
  if (end) { g.fillStyle = 'rgba(244,244,239,0.62)'; g.fillRect(0, 0, 128, 128); }
  g.restore();
  if (end) for (const o of [-6, 0, 6]) line(g, W * 0.12 + o, H * 0.86, W * 0.88 + o, H * 0.16, W * 0.045, BLACK, 'butt');
}

/**
 * Tekent de tegel voor `key` in een logische ruimte W×H (zie tileSpec) op ctx `g` (oorsprong linksboven).
 * @returns {boolean} false bij een onbekende sleutel
 */
export function drawTile(g, key) {
  const spec = tileSpec(key);
  const { W, H } = spec;
  if (key.startsWith('s:')) return drawSub(g, key.slice(2), W, H);
  if (/^[WF]:/.test(key)) return key[0] === 'W' ? drawWegwijzer(g, key.slice(2), W, H) : drawFietswegwijzer(g, key.slice(2), W, H);
  if (key.startsWith('K:')) return drawKnooppunt(g, key.slice(2), W, H);
  const { code, param, zone } = parseKey(key);
  if (code === 'A02') { zoneSign(g, W, H, (g2, w, h) => BASE.A01(g2, w, h, param), true); return true; }
  if (zone) {
    const base = BASE[code];
    if (!base) return false;
    zoneSign(g, W, H, (g2, w, h) => base(g2, w, h, param), zone === 'E'); return true;
  }
  if (code === 'E10' || code === 'E11') { zoneSign(g, W, H, BASE.E04, code === 'E11'); return true; }
  if (code === 'G12E') { BASE.G12(g, W, H); slash(g, W, H, RED); return true; }
  switch (code) {
    case 'A04': blueSquare(g, W, H, (g2, cx, cy, u, c) => { text(g2, param, cx, cy - 0.15 * u, u * 1.7, u * 1.25, c); text(g2, 'km/h', cx, cy + 0.7 * u, u * 1.5, u * 0.5, c); }); return true;
    case 'C04': blueSquare(g, W, H, (g2, cx, cy, u, c) => rotated(g2, cx, cy, param === 'R' ? PI / 2 : -PI / 2, () => arrowUp(g2, 0, 0, 1.5 * u, 0.4 * u, c))); return true;
    case 'D05': blueDisc(g, W, H, (g2, cx, cy, u, c) => turnArrow(g2, cx, cy, u * 0.95, c, param === 'R' ? 1 : -1)); return true;
    case 'D06': blueDisc(g, W, H, (g2, cx, cy, u, c) => { arrowUp(g2, cx, cy, 1.55 * u, 0.36 * u, c); poly(g2, [[cx + (param === 'R' ? 1 : -1) * 0.95 * u, cy - 0.2 * u], [cx + (param === 'R' ? 1 : -1) * 0.5 * u, cy - 0.5 * u], [cx + (param === 'R' ? 1 : -1) * 0.5 * u, cy + 0.1 * u]], c); line(g2, cx, cy + 0.1 * u, cx + (param === 'R' ? 1 : -1) * 0.5 * u, cy - 0.2 * u, 0.2 * u, c, 'butt'); }); return true;
    case 'B01': case 'B02': {
      const c = W / 2, r = W / 2 - 2; g.lineJoin = 'round';
      poly(g, [[c, 2], [W - 2, c], [c, H - 2], [2, c]], WHITE);
      poly(g, [[c, r * 0.16], [W - r * 0.16, c], [c, H - r * 0.16], [r * 0.16, c]], BLACK);
      poly(g, [[c, r * 0.26], [W - r * 0.26, c], [c, H - r * 0.26], [r * 0.26, c]], WHITE);
      poly(g, [[c, r * 0.4], [W - r * 0.4, c], [c, H - r * 0.4], [r * 0.4, c]], code === 'B01' ? YELLOW : YELLOW);
      if (code === 'B02') { g.save(); g.beginPath(); g.moveTo(c, r * 0.4); g.lineTo(W - r * 0.4, c); g.lineTo(c, H - r * 0.4); g.lineTo(r * 0.4, c); g.closePath(); g.clip(); for (const o of [-8, 0, 8]) line(g, c - r * 0.9, c + r * 0.7 + o, c + r * 0.9, c - r * 0.7 + o, 4, BLACK, 'butt'); g.restore(); }
      return true;
    }
    case 'B03': case 'B04': case 'B05': triangle(g, W, H, (g2, cx, cy, u) => {
      // voorrangsweg dik door het midden, zijwegen dun: B3 beide kanten, B4 zijweg links, B5 zijweg rechts (RVV 1990)
      const x0 = code === 'B05' ? 0 : -0.95 * u, x1 = code === 'B04' ? 0 : 0.95 * u;
      rrect(g2, cx + x0, cy - 0.07 * u, x1 - x0, 0.14 * u, 0, BLACK);
      rrect(g2, cx - 0.17 * u, cy - 0.95 * u, 0.34 * u, 1.9 * u, 0, BLACK);
    }); return true;
    case 'B06': triangle(g, W, H, () => {}, true); return true;
    case 'B07': {
      const c = W / 2, r = W / 2 - 2, pts = Array.from({ length: 8 }, (_, i) => [c + Math.cos(PI / 8 + i * PI / 4) * r, c + Math.sin(PI / 8 + i * PI / 4) * r]);
      poly(g, pts, WHITE); poly(g, pts.map(([x, y]) => [c + (x - c) * 0.92, c + (y - c) * 0.92]), RED);
      text(g, 'STOP', c, c, W * 0.74, W * 0.3, WHITE); return true;
    }
    case 'J24': triangle(g, W, H, (g2, cx, cy, u, c) => bicycle(g2, cx, cy + 0.15 * u, u * 0.95, c, 0.12)); return true;
    case 'C17': case 'C18': case 'C19': case 'C20': case 'C21': prohibit(g, W, H, (g2, cx, cy, u, c) => limitPic(g2, cx, cy, u, c, code, param)); return true;
    case 'D02': blueDisc(g, W, H, (g2, cx, cy, u, c) => rotated(g2, cx, cy, (param === 'LO' ? -3 : 3) * PI / 4, () => arrowUp(g2, 0, 0, 1.7 * u, 0.42 * u, c))); return true;
    case 'D03': blueDisc(g, W, H, (g2, cx, cy, u, c) => { for (const d of [-1, 1]) rotated(g2, cx + d * 0.42 * u, cy - 0.1 * u, d * 3 * PI / 4, () => arrowUp(g2, 0, 0, 1.2 * u, 0.34 * u, c)); }); return true;
    case 'H01': case 'H02': {
      rrect(g, 1, 1, W - 2, H - 2, 8, WHITE); rrect(g, 7, 7, W - 14, H - 14, 5, BLUE);
      const words = param.split(' '), main = words[0];
      if (words.length > 1 && param.includes(' gem. ')) { text(g, main, W / 2, H * 0.36, W * 0.84, H * 0.3, WHITE, 'normal'); text(g, param.slice(main.length + 1), W / 2, H * 0.7, W * 0.84, H * 0.2, WHITE, 'normal'); }
      else text(g, param, W / 2, H / 2, W * 0.84, H * 0.38, WHITE, 'normal');
      if (code === 'H02') line(g, W - 14, 12, 14, H - 12, H * 0.1, RED, 'butt');
      return true;
    }
    case 'G13': case 'G14':
      rrect(g, 1, 1, W - 2, H - 2, 8, WHITE); rrect(g, 7, 7, W - 14, H - 14, 5, BLUE); text(g, 'fietspad', W / 2, H / 2, W * 0.8, H * 0.46, WHITE, 'normal');
      if (code === 'G14') line(g, W - 14, 12, 14, H - 12, H * 0.1, RED, 'butt');
      return true;
    default: break;
  }
  if (BASE[code]) { BASE[code](g, W, H, param); return true; }
  if (JPICS[code]) { triangle(g, W, H, (g2, cx, cy, u, c) => JPICS[code](g2, cx, cy + 0.04 * u, u * 0.82, c)); return true; }
  return false;
}

/** Kleur van het vakje bij een wegnummer: A = rood, N = geel, E = groen, S = blauw (zoals de nummerborden). */
function refStyle(ref) {
  const c = ref[0];
  if (c === 'A') return { bg: RED, fg: WHITE };
  if (c === 'N') return { bg: YELLOW, fg: BLACK };
  if (c === 'E') return { bg: '#1d7a3a', fg: WHITE };
  return { bg: WHITE, fg: BLUE };
}

/** Richtingspijl op een wegwijzer: 's' omhoog, 'l' naar links, 'r' naar rechts; (cx,cy) = midden, u = grootte. */
function signArrow(g, cx, cy, u, dir) {
  g.save(); g.translate(cx, cy); g.rotate(dir === 'l' ? -Math.PI / 2 : dir === 'r' ? Math.PI / 2 : 0);
  g.fillStyle = WHITE; g.beginPath();
  g.moveTo(0, -u); g.lineTo(u * 0.62, -u * 0.12); g.lineTo(u * 0.22, -u * 0.12); g.lineTo(u * 0.22, u); g.lineTo(-u * 0.22, u); g.lineTo(-u * 0.22, -u * 0.12); g.lineTo(-u * 0.62, -u * 0.12);
  g.closePath(); g.fill(); g.restore();
}

/** ANWB-achtige autowegwijzer: blauw met witte rand, bestemmingen links, wegnummervakje rechts. */
function drawWegwijzer(g, param, W, H) {
  const lines = parseLines(param);
  rrect(g, 1, 1, W - 2, H - 2, 7, WHITE); rrect(g, 5, 5, W - 10, H - 10, 4, BLUE);
  const lh = (H - 10) / lines.length;
  lines.forEach((l, i) => {
    const cy = 5 + lh * (i + 0.5);
    if (i) line(g, 12, 5 + lh * i, W - 12, 5 + lh * i, 1.5, 'rgba(255,255,255,0.45)', 'butt');
    const box = l.ref ? Math.min(lh * 0.72, 64) : 0, bw = l.ref ? Math.max(box * 1.1, box * 0.45 + l.ref.length * box * 0.33) : 0;
    const aw = l.dir ? lh * 0.62 : 0, au = lh * 0.3; // pijlvak: links bij 'l', anders rechts (naast het nummervakje)
    const tx = 13 + (l.dir === 'l' ? aw : 0);
    if (l.dir === 'l') signArrow(g, 13 + au, cy, au, 'l');
    else if (l.dir) signArrow(g, W - 13 - (bw ? bw + 10 : 0) - au, cy, au, l.dir);
    if (l.name) {
      g.fillStyle = WHITE; g.textAlign = 'left'; g.textBaseline = 'middle';
      const px = lh * 0.5, avail = W - 13 - tx - 13 - (bw ? bw + 10 : 0) - (l.dir && l.dir !== 'l' ? aw : 0);
      g.font = `bold ${px}px ${FONT}`;
      const w = g.measureText(l.name).width;
      if (w > avail) g.font = `bold ${Math.max(8, px * avail / w)}px ${FONT}`;
      g.fillText(l.name, tx, cy + 1);
    }
    if (l.ref) {
      const st = refStyle(l.ref);
      rrect(g, W - 13 - bw, cy - box / 2, bw, box, 4, st.bg);
      text(g, l.ref, W - 13 - bw / 2, cy + 1, bw - 8, box * 0.62, st.fg);
    }
  });
  return true;
}

/** Fietswegwijzer: wit met rode rand en rode letters, afstand (km) rechts. */
function drawFietswegwijzer(g, param, W, H) {
  const lines = parseLines(param);
  rrect(g, 1, 1, W - 2, H - 2, 7, RED); rrect(g, 6, 6, W - 12, H - 12, 4, WHITE);
  const lh = (H - 12) / lines.length;
  lines.forEach((l, i) => {
    const cy = 6 + lh * (i + 0.5);
    if (i) line(g, 12, 6 + lh * i, W - 12, 6 + lh * i, 1.5, RED, 'butt');
    const kmW = l.ref ? lh * 1.1 : 0;
    g.fillStyle = RED; g.textAlign = 'left'; g.textBaseline = 'middle';
    const px = lh * 0.55, avail = W - 26 - kmW;
    g.font = `bold ${px}px ${FONT}`;
    const w = g.measureText(l.name).width;
    if (w > avail) g.font = `bold ${Math.max(8, px * avail / w)}px ${FONT}`;
    g.fillText(l.name, 13, cy + 1);
    if (l.ref) { g.textAlign = 'right'; g.font = `${lh * 0.46}px ${FONT}`; g.fillText(`${l.ref} km`, W - 12, cy + 1); }
  });
  return true;
}

/** Fietsknooppuntbordje: rood vierkant met wit nummer in een witte rand. */
function drawKnooppunt(g, nr, W, H) {
  rrect(g, 1, 1, W - 2, H - 2, 14, WHITE); rrect(g, 9, 9, W - 18, H - 18, 8, RED);
  text(g, nr, W / 2, H / 2 + 2, W * 0.6, H * 0.55, WHITE);
  return true;
}

/** Onderbord: wit met zwarte rand en tekst; 'sub2' met pictogrammen onder de tekst of in twee regels. */
function drawSub(g, sub, W, H) {
  const [txt, icons = ''] = sub.split('|');
  rrect(g, 1, 1, W - 2, H - 2, 6, BLACK); rrect(g, 4, 4, W - 8, H - 8, 4, WHITE);
  if (H <= 100) { text(g, txt, W / 2, H / 2 + 1, W * 0.9, H * 0.5, BLACK, 'normal'); return true; }
  if (icons) {
    text(g, txt, W / 2, H * 0.24, W * 0.9, H * 0.28, BLACK, 'normal');
    const n = icons.length, step = 74, x0 = W / 2 - ((n - 1) * step) / 2;
    [...icons].forEach((ic, i) => (ic === 'b' ? moped : bicycle)(g, x0 + i * step, H * 0.66, 34, BLACK, 0.11));
    return true;
  }
  // twee regels (op een spatie rond het midden)
  const words = txt.split(' ');
  let best = [txt, ''], bd = Infinity;
  for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), d = Math.abs(a.length - b.length); if (d < bd) { bd = d; best = [a, b]; } }
  text(g, best[0], W / 2, H * 0.3, W * 0.9, H * 0.25, BLACK, 'normal'); text(g, best[1], W / 2, H * 0.7, W * 0.9, H * 0.25, BLACK, 'normal');
  return true;
}

// ---- atlas --------------------------------------------------------------------------------------------------------------------------

export const ATLAS_W = 2048;
const pow2 = (n) => 2 ** Math.ceil(Math.log2(Math.max(64, n)));

/**
 * Indeling van het atlas voor de gebruikte sleutels (hoofdtegels en 's:'-onderborden); vaste volgorde (gesorteerd) → stabiel.
 * @returns {{width:number, height:number, cells: Record<string, {x:number,y:number,w:number,h:number}>, missing: string[]}}
 */
export function layoutAtlas(keys, maxHeight = 4096) {
  const packer = createShelfPacker(ATLAS_W, maxHeight);
  const cells = {}, missing = [];
  for (const key of [...new Set(keys)].sort()) {
    const { cls } = tileSpec(key);
    const c = CLASSES[cls];
    const at = packer.alloc(c.cw, c.ch);
    if (!at) { missing.push(key); continue; }
    cells[key] = { x: at.x, y: at.y, w: c.cw, h: c.ch };
  }
  return { width: ATLAS_W, height: pow2(packer.used), cells, missing };
}

/** Tekent alle cellen van `layout` op `g` (canvas van layout.width × layout.height); geeft de niet-getekende sleutels terug. */
export function drawAtlas(g, layout) {
  const failed = [];
  for (const [key, cell] of Object.entries(layout.cells)) {
    const { W, H } = tileSpec(key);
    g.save();
    g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip();
    g.translate(cell.x, cell.y); g.scale(cell.w / W, cell.h / H);
    let ok = false;
    try { ok = drawTile(g, key); } catch { ok = false; }
    g.restore();
    if (!ok) failed.push(key);
  }
  return failed;
}
