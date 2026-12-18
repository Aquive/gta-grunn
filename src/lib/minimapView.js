// Pure rekenwerk voor de minimap (src/hud.js): projectie (draaiend of noord boven) en de canvas-cache.
// De vaste laag (water, groen, wegen, gebouwen, eenrichtingspijlen, rijgrens) staat noord-boven in een offscreen
// canvas rond een middelpunt; per frame wordt alleen dat beeld verschoven/gedraaid en komen speler, route,
// pictogrammen en labels erbovenop. Opnieuw tekenen pas als je buiten de marge komt of de zoom verandert.

/** Draaihoek van de kaart: draaiend = −heading (rijrichting boven), noord = 0. */
export const mapRotation = (heading, northUp) => (northUp ? 0 : -heading);

/**
 * Wereldverschil (dx, dz in m) → schermverschuiving t.o.v. het minimapmidden (px), met schaal in px/m.
 * Komt overeen met ctx.rotate(rot) na ctx.scale: sx = (dx cos − dz sin)·s, sy = (dx sin + dz cos)·s.
 */
export function projectMinimap(dx, dz, heading, northUp, scale) {
  const r = mapRotation(heading, northUp), c = Math.cos(r), s = Math.sin(r);
  return [(dx * c - dz * s) * scale, (dx * s + dz * c) * scale];
}

/** Valt een schermverschuiving binnen de ronde kaart (straal R px, min een rand)? */
export const insideDisc = (sx, sy, R, pad = 0) => sx * sx + sy * sy <= (R - pad) * (R - pad);

/**
 * Cachegrootte (px) voor een minimap van `size` px: genoeg voor een draaiende schijf plus een marge, zodat
 * je `margin` px kunt bewegen voordat de cache opnieuw moet.
 */
export const cacheSize = (size, margin = size / 2) => Math.ceil(size + 2 * margin);

/** Moet de cache opnieuw? `c` = {cx, cz, scale, size} of null; marge in px. */
export function cacheStale(c, x, z, scale, size, margin = size / 2) {
  if (!c || c.scale !== scale || c.size !== cacheSize(size, margin)) return true;
  const lim = (margin - 2) / scale; // m
  return Math.abs(x - c.cx) > lim || Math.abs(z - c.cz) > lim;
}

/** Wereldrechthoek die de cache bestrijkt (om te filteren wat erin getekend moet worden). */
export function cacheBox(c) {
  const h = c.size / 2 / c.scale;
  return { minX: c.cx - h, maxX: c.cx + h, minZ: c.cz - h, maxZ: c.cz + h };
}
