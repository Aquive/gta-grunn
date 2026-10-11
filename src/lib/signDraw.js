// Tekenwerk van één gevelbord (alleen 2D-context, geen DOM/three): gedeeld door signs.js (meten + terugval op de hoofdthread)
// en atlasWorker.js (OffscreenCanvas, parallel aan het laden). Zelfde tekenopdrachten = zelfde pixels.
import { signPadding, TEXT_FRAC } from './brandStyles.js';

export function setFont(g, style, px) {
  g.font = `${style.weight} ${px.toFixed(1)}px ${style.fontFamily}`;
  if ('letterSpacing' in g) g.letterSpacing = `${(style.tracking * px).toFixed(2)}px`;
}

/** Tekstbreedte / lettergrootte, inclusief letterspatiëring. */
export function measureEm(g, text, style) {
  setFont(g, style, 100);
  let w = g.measureText(text).width;
  if ('letterSpacing' in g) w -= style.tracking * 100; // geen spatie na de laatste letter
  else w += style.tracking * 100 * Math.max(0, [...text].length - 1);
  return w / 100;
}

function shapePath(g, shape, x, y, w, h) {
  g.beginPath();
  if (shape === 'pill') g.roundRect(x, y, w, h, Math.min(h, w) / 2);
  else if (shape === 'oval') g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  else g.rect(x, y, w, h);
}

/** Splits in twee regels met zo gelijk mogelijke lengte (op spaties). */
function twoLines(text) {
  const words = text.split(' ');
  let best = null, bestD = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const d = Math.abs(a.length - b.length);
    if (d < bestD) { bestD = d; best = [a, b]; }
  }
  return best;
}

/**
 * Tekent één bord in cel (x0,y0,cw,ch). Getekend wordt in 'meter-ware' eenheden (1 eenheid = hM/ch m in beide richtingen);
 * de cel wordt horizontaal geschaald zodat het bord van wM×hM meter onvervormd op de gevel staat.
 */
export function drawSign(g, x0, y0, cw, ch, text, style, wM, hM) {
  const H = ch, L = (wM / hM) * ch;
  g.save();
  g.beginPath(); g.rect(x0, y0, cw, ch); g.clip();
  g.translate(x0, y0);
  g.scale(cw / L, 1);

  const { shape, accent } = style;
  const stripe = accent?.type === 'stripe' && shape !== 'letters' && shape !== 'oval';
  if (style.bg) {
    g.fillStyle = style.bg;
    shapePath(g, shape, 0, 0, L, H); g.fill();
  }
  // grafisch element
  let tx0 = 0;
  const tx1 = L; // tekstgebied
  if (stripe) {
    g.save(); shapePath(g, shape, 0, 0, L, H); g.clip();
    g.fillStyle = accent.color; g.fillRect(0, H * 0.84, L, H * 0.16);
    g.restore();
  } else if (accent?.type === 'frame' && shape !== 'letters') {
    const m = H * 0.09;
    g.strokeStyle = accent.color; g.lineWidth = Math.max(1.2, H * 0.035);
    shapePath(g, shape, m, m, L - 2 * m, H - 2 * m); g.stroke();
  } else if (accent?.type === 'block') {
    const s = H * (shape === 'letters' ? 0.9 : 0.74), m = (H - s) / 2;
    const bx = shape === 'pill' ? H * 0.3 : m;
    g.fillStyle = accent.color;
    g.beginPath(); g.roundRect(bx, m, s, s, s * 0.18); g.fill();
    if (accent.stripe) { g.fillStyle = accent.stripe; g.fillRect(bx + s / 2, m, s / 2, s); }
    if (accent.letter) {
      g.fillStyle = accent.fg ?? style.bg ?? '#ffffff';
      const px = s * (accent.letter.length > 1 ? 0.6 : 0.78);
      g.font = `${style.weight >= 700 ? 700 : 600} ${px.toFixed(1)}px ${style.fontFamily}`;
      if ('letterSpacing' in g) g.letterSpacing = '0px';
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const mm = g.measureText(accent.letter);
      const fit = Math.min(1, (s * 0.84) / mm.width);
      g.save(); g.translate(bx + s / 2, m + s / 2 + (mm.actualBoundingBoxAscent - mm.actualBoundingBoxDescent) / 2); g.scale(fit, 1);
      g.fillText(accent.letter, 0, 0); g.restore();
    }
    tx0 = bx + s;
  }

  // tekst
  const pad = (signPadding(style) - (accent?.type === 'block' ? 1.0 : 0)) * H;
  const avail = Math.max(H, tx1 - tx0 - pad);
  let px = H * (TEXT_FRAC[shape] ?? 0.58) * (style.caps === 'upper' ? 1 : 1.08);
  let lines = [text];
  let em = measureEm(g, text, style);
  let squeeze = 1;
  let need = (em * px) / avail; // >1: past niet
  if (need > 1.6 && text.includes(' ') && H >= 40) {
    lines = twoLines(text);
    em = Math.max(...lines.map((l) => measureEm(g, l, style)));
    px = Math.min(H * 0.4, px);
    need = (em * px) / avail;
  }
  if (need > 1) {
    squeeze = Math.max(0.8, 1 / need); // eerst iets smaller zetten, dan kleiner
    if (need * squeeze > 1) px /= need * squeeze;
  }
  setFont(g, style, px);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const cx = (tx0 + tx1) / 2 - (accent?.type === 'block' ? pad * 0.15 : 0);
  const lineH = px * 1.12;
  const metrics = g.measureText(lines.join(''));
  const asc = metrics.actualBoundingBoxAscent, desc = metrics.actualBoundingBoxDescent;
  const block = (lines.length - 1) * lineH;
  let baseY = H / 2 - block / 2 + (asc - desc) / 2 - (stripe ? H * 0.07 : 0);
  const trackShift = 'letterSpacing' in g ? (style.tracking * px) / 2 : 0;
  for (const line of lines) {
    g.save();
    g.translate(cx + trackShift * squeeze, baseY);
    g.scale(squeeze, 1);
    if (!style.bg) {
      g.lineJoin = 'round'; g.strokeStyle = style.fg; g.lineWidth = Math.max(1, px * 0.035); // iets voller i.v.m. alphaTest
      g.strokeText(line, 0, 0);
    }
    g.fillStyle = style.fg;
    g.fillText(line, 0, 0);
    g.restore();
    baseY += lineH;
  }
  if (accent?.type === 'underline' || (accent?.type === 'stripe' && !stripe)) {
    const tw = Math.min(avail, em * px * squeeze);
    const uy = Math.min(H * 0.9, H / 2 + block / 2 + (asc + desc) / 2 + H * 0.04);
    g.fillStyle = accent.color;
    g.fillRect(cx - tw / 2, uy, tw, Math.max(1.5, H * 0.05));
  }
  g.restore();
}


/** Tekent het hele gevelborden-atlas: smeedijzer-vlak + alle borden van `job` (zie signs.js). */
export function drawSignsAtlas(g, job) {
  const { iron } = job;
  g.fillStyle = iron.color; g.fillRect(iron.x, iron.y, iron.size, iron.size);
  for (const it of job.items) drawSign(g, it.x, it.y, it.cw, it.ch, it.text, it.style, it.wM, it.hM);
}
