// Pure helpers voor de grote kaart en het pauzemenu.
export function worldToCanvas(x, z, view, w, h) {
  return [(x - view.cx) * view.scale + w / 2, (z - view.cz) * view.scale + h / 2];
}
export function canvasToWorld(px, py, view, w, h) {
  return [(px - w / 2) / view.scale + view.cx, (py - h / 2) / view.scale + view.cz];
}
/** Zoom met factor rond canvaspunt (px,py); het wereldpunt onder de cursor blijft staan. */
export function zoomAt(view, factor, px, py, w, h, min = 0.1, max = 8) {
  const scale = Math.min(max, Math.max(min, view.scale * factor));
  const [wx, wz] = canvasToWorld(px, py, view, w, h);
  return { scale, cx: wx - (px - w / 2) / scale, cz: wz - (py - h / 2) / scale };
}
export function panBy(view, dxPx, dyPx) {
  return { ...view, cx: view.cx - dxPx / view.scale, cz: view.cz - dyPx / view.scale };
}
/** Langste segment van een polyline met hoek (leesbaar: tekst nooit ondersteboven) en lengte. */
export function longestSegment(points) {
  let best = null;
  for (let i = 1; i < points.length; i++) {
    const [x0, z0] = points[i - 1], [x1, z1] = points[i];
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (!best || len > best.len) best = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, len, angle: Math.atan2(z1 - z0, x1 - x0) };
  }
  if (best) {
    if (best.angle > Math.PI / 2) best.angle -= Math.PI;
    else if (best.angle < -Math.PI / 2) best.angle += Math.PI;
  }
  return best;
}
export function polylineLength(points) {
  let s = 0;
  for (let i = 1; i < points.length; i++) s += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return s;
}

// minimap: 'draai' = kaart draait mee (rijrichting boven), 'noord' = noord boven; hints = contexttoetsen in de HUD
export const DEFAULT_SETTINGS = { quality: 'hoog', muted: false, minimap: 'draai', hints: true, eco: true, ecoFrom: null };
/** Voegt opgeslagen instellingen samen met defaults; ongeldige waarden vallen terug. */
export function mergeSettings(stored) {
  const s = { ...DEFAULT_SETTINGS };
  if (stored && typeof stored === 'object') {
    if (stored.quality === 'hoog' || stored.quality === 'standaard' || stored.quality === 'laag') s.quality = stored.quality;
    if (typeof stored.muted === 'boolean') s.muted = stored.muted;
    if (stored.minimap === 'draai' || stored.minimap === 'noord') s.minimap = stored.minimap;
    if (typeof stored.hints === 'boolean') s.hints = stored.hints;
    if (typeof stored.eco === 'boolean') s.eco = stored.eco;
    if (stored.ecoFrom === 'hoog' || stored.ecoFrom === 'standaard') s.ecoFrom = stored.ecoFrom; // kwaliteit vóór de eco-stand
  }
  return s;
}
