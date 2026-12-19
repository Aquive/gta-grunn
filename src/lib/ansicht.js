// Ansichtkaart-kadermodus (toets I): zuivere logica voor kader, uitsnede en camerabegrenzing (src/ansicht.js).
// Het kader en de export gebruiken dezelfde maten: wat in het kader staat is pixel voor pixel wat in de kaart komt.

export const CARD_W = 1600;          // basisbreedte van de kaart (px); export schaalt hiermee (×1 .. ×2)
export const CARD_ASPECT = 3 / 2;    // vaste beeldverhouding van de kaart (breed : hoog)
export const CARD_BORDER = 34;       // krijtrand rondom het beeld (px bij CARD_W)
export const FOV_MIN = 22, FOV_MAX = 80;
export const PITCH_MAX = 1.45;

/** Hoogte van de kaart bij breedte W. */
export function cardHeight(W = CARD_W, aspect = CARD_ASPECT) { return Math.round(W / aspect); }

/** Beeldvlak binnen de kaart (px, bij breedte W): rand B rondom. */
export function pictureRect(W = CARD_W, aspect = CARD_ASPECT, B = CARD_BORDER) {
  const H = cardHeight(W, aspect), s = W / CARD_W, b = B * s;
  return { x: b, y: b, w: W - 2 * b, h: H - 2 * b, W, H };
}

/**
 * Kader op het scherm: de hele kaart, gecentreerd in een viewport vw×vh, met marge (fractie) en een strook onderaan
 * voor de knoppen. Geeft {x, y, w, h} in CSS-px.
 */
export function frameRect(vw, vh, { aspect = CARD_ASPECT, margin = 0.05, reserve = 64 } = {}) {
  const availW = Math.max(40, vw * (1 - 2 * margin)), availH = Math.max(40, vh * (1 - 2 * margin) - reserve);
  let w = availW, h = w / aspect;
  if (h > availH) { h = availH; w = h * aspect; }
  return { x: (vw - w) / 2, y: (vh - reserve - h) / 2, w, h };
}

/** Beeldvlak (waar de wereld doorheen schijnt) binnen een kader, in CSS-px. */
export function holeRect(frame, aspect = CARD_ASPECT) {
  const p = pictureRect(CARD_W, aspect), k = frame.w / CARD_W;
  return { x: frame.x + p.x * k, y: frame.y + p.y * k, w: p.w * k, h: p.h * k };
}

/** Uitsnede van het canvas (px) die bij een beeldvlak op het scherm hoort. canvasW/H = bufferafmeting; vw/vh = CSS-afmeting. */
export function cropRect(canvasW, canvasH, vw, vh, hole) {
  const kx = canvasW / vw, ky = canvasH / vh;
  const x = Math.max(0, Math.round(hole.x * kx)), y = Math.max(0, Math.round(hole.y * ky));
  const w = Math.min(canvasW - x, Math.round(hole.w * kx)), h = Math.min(canvasH - y, Math.round(hole.h * ky));
  return { x, y, w, h };
}

/** Exportschaal: 1 bij een klein scherm, tot 2 als de uitsnede genoeg pixels heeft (kaartbreedte = CARD_W × schaal). */
export function exportScale(cropW, aspect = CARD_ASPECT) {
  const base = pictureRect(CARD_W, aspect).w;
  return Math.min(2, Math.max(1, Math.floor((cropW / base) * 4) / 4));
}

/** Slepen → nieuwe kijkrichting. Naar rechts slepen draait de wereld mee (zoals het beeld pakken). */
export function dragLook(yaw, pitch, dx, dy, fov = 60, vh = 800) {
  const per = ((fov * Math.PI) / 180) / Math.max(200, vh); // radialen per pixel: ~ het beeld volgt de vinger
  return { yaw: yaw + dx * per, pitch: Math.max(-PITCH_MAX, Math.min(PITCH_MAX, pitch + dy * per)) };
}

/** Zoom: wiel (deltaY > 0 = uitzoomen) of knijpfactor (> 1 = inzoomen) naar een nieuwe fov. */
export function wheelFov(fov, deltaY) { return clampFov(fov * Math.exp(Math.max(-300, Math.min(300, deltaY)) * 0.0015)); }
export function pinchFov(fov, factor) { return clampFov(fov / Math.max(0.2, Math.min(5, factor))); }
export function clampFov(fov) { return Math.max(FOV_MIN, Math.min(FOV_MAX, fov)); }
