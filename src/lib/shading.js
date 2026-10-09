/** Gevelvoet: onder PLINTH_H meter loopt de vertex-kleurfactor lineair van PLINTH_MIN (y = 0) naar 1. */
export const PLINTH_H = 1.5, PLINTH_MIN = 0.78;
export function plinthFactor(y) {
  if (y >= PLINTH_H) return 1;
  return PLINTH_MIN + (1 - PLINTH_MIN) * (Math.max(y, 0) / PLINTH_H);
}

/** Steile dakvlakken krijgen een schaduwfactor (aerial bevat al zon, helling blijft subtiel zichtbaar). */
export const STEEP_ROOF_SHADE = 0.85;
export function roofShade(steep) { return steep ? STEEP_ROOF_SHADE : 1; }

/** Luchtfoto's zijn donkerder dan de spelverlichting verwacht; mild optillen (begrensd op 1). */
export const ROOF_GAIN = 1.3;
export function liftRoofRgb([r, g, b], gain = ROOF_GAIN) {
  return [Math.min(1, r * gain), Math.min(1, g * gain), Math.min(1, b * gain)];
}
