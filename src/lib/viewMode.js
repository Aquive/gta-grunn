// Bekijkmodus (puur): overgangsgewicht 0..1 (~0,6 s, smoothstep), zoom binnen grenzen en de cameraframing voor een item.

export const VIEW_BLEND_S = 0.6;
export const ZOOM_MIN = 0.55, ZOOM_MAX = 1.9;
export const BASE_FOV = 60;

const smooth = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
export const clampZoom = (z) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));

/** Zoomfactor na een wielbeweging (deltaY > 0 = uitzoomen). */
export const zoomAfterWheel = (zoom, deltaY) => clampZoom(zoom * Math.exp(Math.max(-400, Math.min(400, deltaY)) * 0.0012));

/**
 * Cameraframing: staat `dist × zoom` m recht voor het object (langs de normaal; zonder normaal vanuit `fromX/fromZ`),
 * `height` m boven de grond, kijkt naar `lookY` m boven de grond.
 * @returns {{pos: number[], look: number[], fov: number}}
 */
export function framingPose(item, zoom = 1, from = null) {
  const f = item.framing ?? {};
  let nx = item.nx || 0, nz = item.nz || 0;
  if (!nx && !nz) {
    const dx = (from?.x ?? item.x) - item.x, dz = (from?.z ?? item.z) - item.z, d = Math.hypot(dx, dz) || 1;
    nx = from ? dx / d : 0; nz = from ? dz / d : 1;
  }
  const dist = (f.dist ?? 4) * clampZoom(zoom), y0 = item.y ?? 0;
  return { pos: [item.x + nx * dist, y0 + (f.height ?? 1.6), item.z + nz * dist], look: [item.x, y0 + (f.lookY ?? 1.5), item.z], fov: f.fov ?? BASE_FOV };
}

export function createViewState() {
  let item = null, t = 0, dir = 0, zoom = 1, from = null; // dir: +1 in, -1 uit
  return {
    get item() { return item; },
    /** Camera is (deels) overgenomen: ook tijdens in- en uitvloeien. */
    get engaged() { return item !== null; },
    /** Kijkt de speler nu (niet terugvloeiend)? */
    get active() { return item !== null && dir > 0; },
    get weight() { return smooth(t / VIEW_BLEND_S); },
    get zoom() { return zoom; },
    get from() { return from; },
    enter(it, fromPos = null) { item = it; dir = 1; zoom = 1; from = fromPos; },
    exit() { if (item) dir = -1; },
    zoomWheel(deltaY) { zoom = zoomAfterWheel(zoom, deltaY); },
    update(dt) {
      if (!item) return 0;
      t = Math.max(0, Math.min(VIEW_BLEND_S, t + dir * dt));
      if (dir < 0 && t <= 0) { item = null; dir = 0; }
      return smooth(t / VIEW_BLEND_S);
    },
  };
}
