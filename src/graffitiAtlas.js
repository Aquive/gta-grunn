// Tekenwerk van de graffiti-atlas (alleen 2D-context, geen DOM/three): gedeeld door graffiti.js (terugval op de
// hoofdthread) en graffitiWorker.js (OffscreenCanvas, parallel aan het laden). Zelfde tekenopdrachten = zelfde pixels.
import { KINDS, hash32 } from './lib/graffiti.js';

export const ATLAS_W = 2048, ATLAS_H = 2240;
// pieces: 1024×448 (2 × 3), tags: 512×224 (4 × 2), throw-ups: 512×224 (4 × 2)
const LAYOUT = {
  piece: { cw: 1024, ch: 448, cols: 2, x: 0, y: 0 },
  tag: { cw: 512, ch: 224, cols: 4, x: 0, y: 1344 },
  throw: { cw: 512, ch: 224, cols: 4, x: 0, y: 1792 },
};
const WORDS = ['KLEM', 'ZUKO', 'RIBO', 'TAKO', 'PLUK', 'VEXO', 'DRIM', 'SNUF', 'MOKO', 'BRUUT', 'FLOR', 'KUIP', 'YOKA', 'NEBO', 'SPRIK', 'TRUM', 'LOZE', 'PIMO', 'WRAK', 'DUKO', 'FENZ', 'GROOT'];
const TAG_COLORS = ['#101010', '#e9e9e4', '#c1272d', '#2456d6', '#b9c2cc', '#6d28d9', '#12a150', '#e8458b'];
const THROW_PALETTES = [
  ['#f2c200', '#1a1a1a', '#ffffff'], ['#2bb3a3', '#0e2230', '#f4f1de'], ['#e9e9e4', '#c1272d', '#222222'], ['#ff6a2b', '#241a3a', '#6ad1ff'],
  ['#e8458b', '#2a0f33', '#ffe38a'], ['#4aa3ff', '#0b2a66', '#ffffff'], ['#9be15d', '#143d1a', '#ffffff'], ['#c1272d', '#f4f1de', '#101010'],
];
const PIECE_PALETTES = [
  { fill: ['#ffd23f', '#ff6a2b'], line: '#1a1020', shade: '#6a1b9a', glow: '#ff4d6d' },
  { fill: ['#6ad1ff', '#2456d6'], line: '#0b1633', shade: '#0b2a66', glow: '#b8f2ff' },
  { fill: ['#ff5d8f', '#c1272d'], line: '#240b14', shade: '#4a0f2e', glow: '#ffd1e3' },
  { fill: ['#b6f26b', '#12a150'], line: '#0d2412', shade: '#0d4d2b', glow: '#f5ff9e' },
  { fill: ['#f4f1de', '#9aa4b2'], line: '#101010', shade: '#c1272d', glow: '#ffffff' },
  { fill: ['#c79bff', '#6d28d9'], line: '#160b2e', shade: '#2a1166', glow: '#ffd1ff' },
];
const sprayFont = '"Arial Black","Impact","Helvetica Neue",sans-serif';
const handFont = '"Bradley Hand","Marker Felt","Segoe Script","Brush Script MT","Comic Sans MS",cursive';

/** Seeded RNG voor de atlas (geen Math.random). */
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function cellRect(kind, idx) {
  const L = LAYOUT[kind];
  return { x: L.x + (idx % L.cols) * L.cw, y: L.y + Math.floor(idx / L.cols) * L.ch, w: L.cw, h: L.ch };
}

function fitSize(g, text, family, px, maxW, weight = '') {
  g.font = `${weight} ${px}px ${family}`;
  const w = g.measureText(text).width;
  return w > maxW ? (px * maxW) / w : px;
}

/** Druppels onder letters: smalle streep met druppelkop. */
function drips(g, r, xs, y, color, maxLen, n) {
  g.save();
  g.shadowBlur = 0;
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = xs[0] + r() * (xs[1] - xs[0]), len = maxLen * (0.25 + r() * 0.75), w = 2.5 + r() * 2.5;
    g.fillRect(x - w / 2, y, w, len);
    g.beginPath(); g.arc(x, y + len, w * 0.95, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

/** Onregelmatige dekking: de muur schemert door op losse plekken, plus fijne ruis in de rand. */
function worn(g, r, cell, amount) {
  g.save();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < amount; i++) {
    g.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.55})`;
    const rr = r() < 0.9 ? 0.6 + r() * 1.8 : 3 + r() * 7;
    g.beginPath(); g.arc(cell.x + r() * cell.w, cell.y + r() * cell.h, rr, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 5; i++) { // krasjes/afbladdering
    g.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.3})`;
    g.fillRect(cell.x + r() * cell.w, cell.y + r() * cell.h, 8 + r() * 30, 1 + r() * 2);
  }
  g.restore();
}

/** Zachte overspray achter een tekenactie: eerst brede wazige halo, dan scherp. */
function sprayed(g, color, halo, draw) {
  g.save();
  g.shadowColor = color; g.shadowBlur = halo * 2.2; g.globalAlpha = 0.35; draw(); g.restore();
  g.save();
  g.shadowColor = color; g.shadowBlur = halo * 0.6; draw(); g.restore();
}

function drawTag(g, cell, idx) {
  const r = rng(hash32(`tag${idx}`));
  const color = TAG_COLORS[idx % TAG_COLORS.length];
  const word = WORDS[Math.floor(r() * WORDS.length)].slice(0, 4);
  g.save();
  g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip();
  g.translate(cell.x + cell.w / 2, cell.y + cell.h * 0.48);
  g.rotate(-0.16 - r() * 0.1);
  g.transform(1, 0, -0.28, 1, 0, 0); // schuin
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const px = fitSize(g, word, handFont, 200, cell.w * 0.9, 'italic bold');
  g.font = `italic bold ${px}px ${handFont}`;
  sprayed(g, color, 7, () => {
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = Math.max(7, px * 0.13);
    g.strokeText(word, 0, 0); g.fillText(word, 0, 0);
  });
  // snelle onderstreping met uitloop, en een tweede dunne streep
  sprayed(g, color, 5, () => {
    g.strokeStyle = color; g.lineWidth = 6;
    g.beginPath(); g.moveTo(-cell.w * 0.34, px * 0.38); g.bezierCurveTo(-cell.w * 0.1, px * 0.52, cell.w * 0.15, px * 0.28, cell.w * 0.38, px * 0.4); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(-cell.w * 0.2, px * 0.5); g.lineTo(cell.w * 0.2, px * 0.44); g.stroke();
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  drips(g, r, [cell.x + cell.w * 0.3, cell.x + cell.w * 0.65], cell.y + cell.h * 0.68, color, cell.h * 0.28, 1 + Math.floor(r() * 2));
  g.restore();
  worn(g, r, cell, 140);
}

function drawThrow(g, cell, idx) {
  const r = rng(hash32(`throw${idx}`));
  const [fill, line, hi] = THROW_PALETTES[idx % THROW_PALETTES.length];
  const word = WORDS[Math.floor(r() * WORDS.length)].slice(0, 4);
  g.save();
  g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip();
  g.translate(cell.x + cell.w / 2, cell.y + cell.h * 0.46);
  g.rotate(-0.03 - r() * 0.04);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const px = fitSize(g, word, sprayFont, 210, cell.w * 0.86, 'bold');
  g.font = `bold ${px}px ${sprayFont}`;
  // bubbelletters: brede outline (contrast), vulkleur, glans
  sprayed(g, line, 8, () => { g.strokeStyle = line; g.lineWidth = px * 0.2; g.strokeText(word, 0, 0); });
  sprayed(g, fill, 6, () => { g.strokeStyle = fill; g.lineWidth = px * 0.07; g.strokeText(word, 0, 0); g.fillStyle = fill; g.fillText(word, 0, 0); });
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = hi; g.globalAlpha = 0.5; g.fillRect(-cell.w / 2, -px * 0.45, cell.w, px * 0.1);
  g.restore();
  g.save(); g.strokeStyle = hi; g.globalAlpha = 0.55; g.lineWidth = 3; g.shadowBlur = 0;
  g.translate(-px * 0.03, -px * 0.05); g.strokeText(word, 0, 0); g.restore();
  drips(g, r, [-cell.w * 0.35, cell.w * 0.35].map((v) => cell.x + cell.w / 2 + v), cell.y + cell.h * 0.46 + px * 0.42, line, cell.h * 0.3, 2 + Math.floor(r() * 2));
  g.restore();
  worn(g, r, cell, 220);
}

function drawPiece(g, cell, idx) {
  const r = rng(hash32(`piece${idx}`));
  const pal = PIECE_PALETTES[idx % PIECE_PALETTES.length];
  const word = WORDS[(idx * 5 + 3) % WORDS.length].slice(0, 5);
  g.save();
  g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip();
  // wazige achtergrondvlek (burner-achtergrond)
  g.save(); g.globalAlpha = 0.5; g.shadowColor = pal.glow; g.shadowBlur = 40;
  g.fillStyle = pal.glow; g.beginPath(); g.ellipse(cell.x + cell.w / 2, cell.y + cell.h * 0.5, cell.w * 0.4, cell.h * 0.3, 0, 0, Math.PI * 2); g.fill(); g.restore();
  g.translate(cell.x + cell.w / 2, cell.y + cell.h * 0.46);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const px = fitSize(g, word, sprayFont, 340, cell.w * 0.88, 'bold');
  const letters = [...word];
  const adv = (ch) => { g.font = `bold ${px}px ${sprayFont}`; return g.measureText(ch).width * 0.97; };
  const total = letters.reduce((s, ch) => s + adv(ch), 0);
  let x = -total / 2;
  const lay = letters.map((ch) => { const w = adv(ch); const o = { ch, x: x + w / 2, dy: (r() - 0.5) * px * 0.14, rot: (r() - 0.5) * 0.2, sc: 0.92 + r() * 0.2 }; x += w; return o; });
  g.transform(1, 0, -0.22, 1, 0, 0); // wildstyle-helling
  const each = (fn) => lay.forEach((o) => { g.save(); g.translate(o.x, o.dy); g.rotate(o.rot); g.scale(1, o.sc); g.font = `bold ${px}px ${sprayFont}`; fn(o.ch); g.restore(); });
  // 3D-schaduw: diagonaal gestapeld
  g.save(); g.shadowBlur = 0;
  for (let k = 22; k >= 1; k--) { g.save(); g.translate(k * 1.5, k * 1.3); each((ch) => { g.fillStyle = pal.shade; g.strokeStyle = pal.shade; g.lineWidth = px * 0.12; g.strokeText(ch, 0, 0); g.fillText(ch, 0, 0); }); g.restore(); }
  g.restore();
  // outline, vulling met verloop, highlights
  sprayed(g, pal.line, 7, () => each((ch) => { g.strokeStyle = pal.line; g.lineWidth = px * 0.17; g.strokeText(ch, 0, 0); }));
  const grad = g.createLinearGradient(0, -px * 0.5, 0, px * 0.5);
  grad.addColorStop(0, pal.fill[0]); grad.addColorStop(1, pal.fill[1]);
  sprayed(g, pal.fill[1], 5, () => each((ch) => { g.fillStyle = grad; g.fillText(ch, 0, 0); }));
  g.save(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4;
  each((ch) => { g.translate(-px * 0.035, -px * 0.04); g.strokeText(ch, 0, 0); });
  g.restore();
  g.save(); g.shadowBlur = 0; g.strokeStyle = pal.line; g.lineWidth = 3; // dunne binnenlijn
  each((ch) => { g.translate(px * 0.025, px * 0.03); g.globalAlpha = 0.5; g.strokeText(ch, 0, 0); });
  g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0);
  const cx = cell.x + cell.w / 2;
  drips(g, r, [cx - total * 0.4, cx + total * 0.4], cell.y + cell.h * 0.46 + px * 0.42, pal.fill[1], cell.h * 0.2, 3 + Math.floor(r() * 3));
  g.restore();
  worn(g, r, cell, 520);
}

/** De hele atlas (pieces, tags, throw-ups) op context `g` van ATLAS_W × ATLAS_H. */
export function drawGraffitiAtlas(g) {
  for (let i = 0; i < KINDS.piece.count; i++) drawPiece(g, cellRect('piece', i), i);
  for (let i = 0; i < KINDS.tag.count; i++) drawTag(g, cellRect('tag', i), i);
  for (let i = 0; i < KINDS.throw.count; i++) drawThrow(g, cellRect('throw', i), i);
}
