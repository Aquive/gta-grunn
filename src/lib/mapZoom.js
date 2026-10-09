// Pure zoom/pan-logica voor de grote kaart (en minimap-zoom): grenzen, pinch, centreren.
import { zoomAt } from './mapView.js';

export const ZOOM_STEP = 1.25;
export const MAP_MARGIN = 250; // m context buiten de rijgrens die je mag zien/pannen

/** Rechthoek (bounds) uitgebreid met marge m aan alle kanten. */
export function expandBounds(b, m) {
  return { minX: b.minX - m, maxX: b.maxX + m, minZ: b.minZ - m, maxZ: b.maxZ + m };
}

/** Schaal waarbij de rechthoek precies in een canvas w x h past. */
export function fitScale(b, w, h) {
  return Math.min(w / (b.maxX - b.minX), h / (b.maxZ - b.minZ));
}

/** Zoomgrenzen: uit tot de hele (verruimde) kaart past, in tot maxScale. */
export function scaleLimits(bounds, w, h, margin = MAP_MARGIN, maxScale = 8) {
  const min = fitScale(expandBounds(bounds, margin), w, h);
  return { min: Math.min(min, maxScale), max: maxScale };
}

/**
 * Houdt de view binnen de verruimde bounds: de schaal binnen limieten, en het zichtbare venster
 * mag nergens verder dan de verruimde rand uitsteken (past het venster niet, dan gecentreerd).
 */
export function clampView(view, bounds, w, h, margin = MAP_MARGIN, maxScale = 8) {
  const { min, max } = scaleLimits(bounds, w, h, margin, maxScale);
  const scale = Math.min(max, Math.max(min, view.scale));
  const e = expandBounds(bounds, margin);
  const halfW = w / 2 / scale, halfH = h / 2 / scale;
  const axis = (c, lo, hi, half) => (hi - lo <= 2 * half ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, c)));
  return { scale, cx: axis(view.cx, e.minX, e.maxX, halfW), cz: axis(view.cz, e.minZ, e.maxZ, halfH) };
}

/** Zoom met stapfactor rond canvaspunt, daarna geklemd. */
export function zoomClamped(view, factor, px, py, w, h, bounds, margin = MAP_MARGIN) {
  const { min, max } = scaleLimits(bounds, w, h, margin);
  return clampView(zoomAt(view, factor, px, py, w, h, min, max), bounds, w, h, margin);
}

/** Pan in pixels, geklemd. */
export function panClamped(view, dxPx, dyPx, w, h, bounds, margin = MAP_MARGIN) {
  return clampView({ ...view, cx: view.cx - dxPx / view.scale, cz: view.cz - dyPx / view.scale }, bounds, w, h, margin);
}

/** View gecentreerd op een punt (speler) met gegeven schaal, geklemd. */
export function centerOn(x, z, scale, w, h, bounds, margin = MAP_MARGIN) {
  return clampView({ cx: x, cz: z, scale }, bounds, w, h, margin);
}

/** Pinch: afstand en midden van twee touchpunten. */
export function pinchMetrics(a, b) {
  return { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
}
/** Schaalfactor + pan-verschuiving tussen twee pinch-toestanden. */
export function pinchDelta(prev, next) {
  return { factor: prev.dist > 0 ? next.dist / prev.dist : 1, dx: next.mx - prev.mx, dy: next.my - prev.my };
}

/** Rechthoek (wereld) naar canvas: [x, y, breedte, hoogte]. */
export function rectToCanvas(b, view, w, h) {
  const x0 = (b.minX - view.cx) * view.scale + w / 2, y0 = (b.minZ - view.cz) * view.scale + h / 2;
  return [x0, y0, (b.maxX - b.minX) * view.scale, (b.maxZ - b.minZ) * view.scale];
}

/** Minimap-bereik (m): dir=+1 zoomt in, -1 uit; begrensd. */
export function stepMinimapRange(range, dir, min = 80, max = 800) {
  return Math.min(max, Math.max(min, Math.round(range / Math.pow(ZOOM_STEP, dir))));
}
