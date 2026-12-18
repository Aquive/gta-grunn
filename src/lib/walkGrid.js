// Looproosters voor de routezoeker (lib/walkingRoute.js): de WalkGrid-interface van leuven.site (positionOpen, index,
// point, groundOpen, nearest, move, grid) over ons botsraster (lib/collision.js `pointBlocked`) en het speelgebied.
// `clearPath` is de vrije-lijn-test die leuven.site in shared/game.ts heeft; hier opnieuw geschreven (Groningen: geen
// gedeelde TS-module) met dezelfde betekenis: de lijn a→b is op elke `step` meter betreedbaar.

/** Is de rechte lijn a→b overal betreedbaar? Bemonsterd om de `step` m (standaard 0,25). */
export function clearPath(nav, a, b, step = 0.25) {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(len / step));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!nav.positionOpen({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) return false;
  }
  return true;
}

/**
 * @param {{open(x, z): boolean, bounds: [number, number, number, number], step?: number}} o
 *   open = betreedbaar punt (botsraster + speelgebied); bounds = [x0, z0, x1, z1] in meters; step = celgrootte (m)
 */
export function createWalkGrid({ open, bounds, step = 1 }) {
  const [x0, z0, x1, z1] = bounds;
  const width = Math.max(1, Math.ceil((x1 - x0) / step)), height = Math.max(1, Math.ceil((z1 - z0) / step));
  const nav = {
    grid: { step, width, height },
    index(p) {
      const i = Math.min(width - 1, Math.max(0, Math.floor((p.x - x0) / step)));
      const j = Math.min(height - 1, Math.max(0, Math.floor((p.z - z0) / step)));
      return j * width + i;
    },
    /** Middelpunt van een cel. */
    point(cell) { return { x: x0 + ((cell % width) + 0.5) * step, z: z0 + (Math.floor(cell / width) + 0.5) * step }; },
    positionOpen(p) { return p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1 && open(p.x, p.z); },
    /** Ondergrond betreedbaar (bij ons: dezelfde test als positionOpen; er is geen apart pad-/stoepraster). */
    groundOpen(cell) { return nav.positionOpen(nav.point(cell)); },
    /** Dichtstbijzijnd betreedbaar punt (spiraal tot 40 m); anders het punt zelf. */
    nearest(p) {
      if (nav.positionOpen(p)) return p;
      for (let r = 0.5; r <= 40; r += 0.5) {
        for (let i = 0; i < 24; i++) {
          const q = { x: p.x + r * Math.cos((i * Math.PI) / 12), z: p.z + r * Math.sin((i * Math.PI) / 12) };
          if (nav.positionOpen(q)) return q;
        }
      }
      return p;
    },
    /** Verplaats `end` naar (end + d) als de stap vrij is, anders blijft hij staan (geen glijden). */
    move(end, dx, dz) {
      const to = { x: end.x + dx, z: end.z + dz };
      if (clearPath(nav, end, to)) { end.x = to.x; end.z = to.z; }
    },
  };
  return nav;
}
