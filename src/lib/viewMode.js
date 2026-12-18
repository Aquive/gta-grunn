// Bekijkmodus (puur): overgangsgewicht 0..1 (~0,6 s, smoothstep), zoom binnen grenzen en de cameraframing voor een item.

export const VIEW_BLEND_S = 0.6;
export const ZOOM_MIN = 0.55, ZOOM_MAX = 1.9;
export const BASE_FOV = 60;
export const SPEED_FOV = 18; // graden extra bij 100 km/u (28 m/s): gevoel van snelheid

/** Beeldhoek tijdens het rijden; kwadratisch, zodat de stad op lage snelheid vrijwel gelijk in beeld blijft. */
export const drivingFov = (speed) => BASE_FOV + SPEED_FOV * Math.min(Math.abs(speed) / 28, 1) ** 2;

const smooth = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
export const clampZoom = (z) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));

/** Zoomfactor na een wielbeweging (deltaY > 0 = uitzoomen). */
export const zoomAfterWheel = (zoom, deltaY) => clampZoom(zoom * Math.exp(Math.max(-400, Math.min(400, deltaY)) * 0.0012));

/**
 * Cameraframing: staat `dist × zoom` m recht voor het object (langs de normaal; zonder normaal vanuit `fromX/fromZ`),
 * `height` m boven de grond, kijkt naar `lookY` m boven de grond.
 * `clear` (optioneel) kort de afstand in tot vóór de eerste gevel; `framing.topY` verbreedt de beeldhoek tot de top past.
 * @returns {{pos: number[], look: number[], fov: number}}
 */
export function framingPose(item, zoom = 1, from = null, clear = null) {
  const f = item.framing ?? {};
  let nx = item.nx || 0, nz = item.nz || 0;
  if (!nx && !nz) {
    const dx = (from?.x ?? item.x) - item.x, dz = (from?.z ?? item.z) - item.z, d = Math.hypot(dx, dz) || 1;
    nx = from ? dx / d : 0; nz = from ? dz / d : 1;
  }
  let dist = (f.dist ?? 4) * clampZoom(zoom);
  // smalle straat: camera blijft vóór de eerste gevel (clear(x, z, dx, dz, max) → vrije afstand)
  if (clear) dist = Math.max(Math.min(dist, MIN_DIST), Math.min(dist, clear(item.x, item.z, nx, nz, dist)));
  const y0 = item.y ?? 0, camH = f.height ?? 1.6, lookY = f.lookY ?? 1.5;
  let fov = f.fov ?? BASE_FOV;
  if (f.topY) fov = fovForHeight(dist, camH, lookY, f.topY, fov);
  return { pos: [item.x + nx * dist, y0 + camH, item.z + nz * dist], look: [item.x, y0 + lookY, item.z], fov };
}

export const MIN_DIST = 0.6, MAX_FOV = 95;
/** Beeldhoek (graden) waarmee een camera op `camH` m, kijkend naar `lookY`, op `dist` m van de gevel de hele hoogte 0..topY toont. */
export function fovForHeight(dist, camH, lookY, topY, minFov = BASE_FOV) {
  const pitch = Math.atan2(lookY - camH, dist);
  const up = Math.atan2(topY - camH, dist) - pitch, down = pitch - Math.atan2(-camH, dist);
  const fov = (2 * Math.max(up, down) * 1.12 * 180) / Math.PI;
  return Math.max(minFov, Math.min(MAX_FOV, fov));
}

/** Framing voor een object van `h` m hoog: ver genoeg terug en gericht op het midden zodat ook de top in beeld komt. */
export function framingForHeight(h) {
  if (h < 16) return { dist: Math.max(6, Math.min(14, 5 + h * 0.25)), height: 1.7, lookY: Math.max(3, Math.min(10, h * 0.45)), fov: 62 };
  return { dist: Math.min(70, 12 + h * 0.8), height: 2, lookY: h * 0.45, topY: h, fov: 62 };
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
