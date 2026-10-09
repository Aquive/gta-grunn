// Zijdelingse rijstrookligging (NL: rechts rijden). Pure functie, positief = rechts van de as in rijrichting.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * @param {number|undefined} width  getekende wegbreedte (m)
 * @param {boolean} oneway
 * @param {'road'|'cycleway'} [kind]
 * @returns {number} offset in m rechts van de as
 *   tweerichting: width/4 begrensd op 1,4–3 m (fietspad 0,5–1 m); eenrichting: width/4 vanaf 5 m, anders het midden.
 */
export function laneOffset(width, oneway, kind = 'road') {
  if (kind === 'cycleway') return oneway ? 0 : clamp((width ?? 3.2) / 4, 0.5, 1);
  const w = width ?? 6;
  if (oneway) return w >= 5 ? w / 4 : 0;
  return clamp(w / 4, 1.4, 3);
}
