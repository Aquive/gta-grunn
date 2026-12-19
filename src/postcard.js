// Ansichtkaart tekenen: kaderlaag (rand, titelstrook, postzegel, stempel) en samenstelling met een beeld.
// Eén bron voor Verken-capture, de kadermodus (src/ansicht.js, toets I) en de export: kader en kaart zijn gelijk.
import { t } from './strings.js';
import { CARD_W, CARD_BORDER, cardHeight, pictureRect } from './lib/ansicht.js';

/**
 * Kaderlaag op een canvas van breedte CARD_W × s: alles van de kaart behalve het beeld (het beeldvlak blijft transparant,
 * op de verloopstrook onderin na). Teken eerst het beeld in het beeldvlak en daarna deze laag erover.
 */
export function drawChrome(g, W, H, place, date, s = 1, B = CARD_BORDER) {
  g.save(); g.scale(s, s);
  const w0 = W / s, h0 = H / s, B0 = B;
  const pw = w0 - 2 * B0, ph = h0 - 2 * B0;
  g.fillStyle = '#f4efe2'; // krijtrand: vier stroken, het beeld blijft vrij
  g.fillRect(0, 0, w0, B0); g.fillRect(0, h0 - B0, w0, B0); g.fillRect(0, B0, B0, ph); g.fillRect(w0 - B0, B0, B0, ph);
  g.restore();
  g.save(); g.scale(s, s);
  const W_ = w0, H_ = h0, B_ = B0;
  const grad = g.createLinearGradient(0, B_ + ph * 0.55, 0, B_ + ph);
  grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.62)');
  g.fillStyle = grad; g.fillRect(B_, B_ + ph * 0.55, pw, ph * 0.45);
  g.strokeStyle = '#0b0e12'; g.lineWidth = 3; g.strokeRect(B_, B_, pw, ph);
  // "Groeten uit" + plaatsnaam
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = 'italic 600 46px Georgia, "Times New Roman", serif'; g.fillStyle = '#fff';
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.fillText(t('verken.pc.greet'), B_ + 40, H_ - B_ - 132); g.shadowBlur = 0;
  let size = 104; const name = place.toUpperCase();
  g.font = `900 ${size}px system-ui, sans-serif`;
  while (g.measureText(name).width > pw - 380 && size > 40) { size -= 4; g.font = `900 ${size}px system-ui, sans-serif`; }
  g.lineJoin = 'round'; g.lineWidth = Math.max(6, size / 9); g.strokeStyle = '#0b0e12';
  g.strokeText(name, B_ + 36, H_ - B_ - 40); g.fillStyle = '#f5c400'; g.fillText(name, B_ + 36, H_ - B_ - 40);
  // postzegel rechtsboven
  g.save(); g.translate(W_ - B_ - 120, B_ + 118); g.rotate(-0.07);
  g.fillStyle = '#fff'; g.fillRect(-82, -100, 164, 200);
  g.fillStyle = '#f5c400'; g.fillRect(-70, -88, 140, 176);
  g.fillStyle = '#0b0e12'; // Martinitoren-silhouet
  g.fillRect(-14, -30, 28, 86); g.fillRect(-10, -52, 20, 22); g.fillRect(-7, -66, 14, 14);
  g.beginPath(); g.moveTo(-6, -66); g.lineTo(0, -80); g.lineTo(6, -66); g.fill(); g.fillRect(-40, 40, 80, 16);
  g.font = '900 22px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('GRUNN', 0, 80);
  g.fillStyle = '#f4efe2'; // tandjes
  for (let i = -82; i <= 82; i += 14) { for (const y of [-100, 100]) { g.beginPath(); g.arc(i, y, 5, 0, Math.PI * 2); g.fill(); } }
  for (let i = -100; i <= 100; i += 14) { for (const xx of [-82, 82]) { g.beginPath(); g.arc(xx, i, 5, 0, Math.PI * 2); g.fill(); } }
  g.restore();
  // poststempel
  g.save(); g.translate(W_ - B_ - 250, B_ + 150); g.rotate(0.12);
  g.strokeStyle = 'rgba(20,20,20,.78)'; g.lineWidth = 4;
  g.beginPath(); g.arc(0, 0, 70, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(20,20,20,.82)'; g.textAlign = 'center'; g.font = '800 15px system-ui, sans-serif';
  g.fillText('GRONINGEN', 0, -14); g.font = '700 14px system-ui, sans-serif'; g.fillText(date, 0, 10);
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(80, -30 + i * 20); for (let s = 0; s <= 160; s += 10) g.lineTo(80 + s, -30 + i * 20 + Math.sin(s / 16) * 5); g.stroke(); }
  g.restore();
  g.textAlign = 'right'; g.font = '700 16px system-ui, sans-serif'; g.fillStyle = '#5a5448';
  g.fillText(`GTA Grunn · ${date}`, W_ - B_, H_ - 10);
  g.restore();
}

/** Kaart met beeld: `src` (canvas/img) wordt met `crop` {x,y,w,h} in het beeldvlak getekend (cover als crop ontbreekt). */
export function composePostcard(src, place, date, { aspect = null, scale = 1, crop = null } = {}) {
  const sw = src.width, sh = src.height;
  const ratio = aspect ?? 1 / Math.min(0.75, Math.max(0.56, sh / sw)); // zonder aspect: volgt het beeld (Verken-capture)
  const W = Math.round(CARD_W * scale), H = cardHeight(W, ratio);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const p = pictureRect(W, ratio, CARD_BORDER);
  g.fillStyle = '#f4efe2'; g.fillRect(0, 0, W, H);
  let { x, y, w, h } = crop ?? { x: 0, y: 0, w: sw, h: sh };
  if (!crop) { const ar = p.w / p.h; let cw = sw, ch = sw / ar; if (ch > sh) { ch = sh; cw = sh * ar; } x = (sw - cw) / 2; y = (sh - ch) / 2; w = cw; h = ch; }
  g.drawImage(src, x, y, w, h, p.x, p.y, p.w, p.h);
  drawChrome(g, W, H, place, date, scale);
  return c;
}

/** Alleen de kaderlaag als canvas (voor het scherm: het beeld schijnt erdoorheen). */
export function chromeCanvas(place, date, aspect, scale = 1) {
  const W = Math.round(CARD_W * scale), H = cardHeight(W, aspect);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  drawChrome(c.getContext('2d'), W, H, place, date, scale);
  return c;
}
