// Atlasindeling voor gevelborden: celtypes per beeldverhouding en een eenvoudige shelf-packer.

/** Doelresolutie in px per meter bord. */
export const PX_PER_M = 52;

/**
 * Celmaat (px) voor een bord van w×h meter: hoogte 32..72 px in stappen van 8, breedte volgt de verhouding
 * (veelvoud van 16, 64..1024), zodat hoge borden niet wazig worden en lange borden niet vervormd raken.
 */
export function cellFor(w, h, density = PX_PER_M) {
  const ch = Math.min(72, Math.max(32, Math.round((h * density) / 8) * 8));
  const cw = Math.min(1024, Math.max(64, Math.round((w / h) * ch / 16) * 16));
  return { w: cw, h: ch };
}

/**
 * Shelf-packer: per celhoogte een open plank; vol → nieuwe plank onder de vorige.
 * alloc(w, h) → {x, y} of null als de atlas vol is.
 */
export function createShelfPacker(width, height) {
  const open = new Map(); // h -> {y, x}
  let nextY = 0;
  return {
    alloc(w, h) {
      let shelf = open.get(h);
      if (!shelf || shelf.x + w > width) {
        if (nextY + h > height) return null;
        shelf = { y: nextY, x: 0 };
        nextY += h;
        open.set(h, shelf);
      }
      const r = { x: shelf.x, y: shelf.y };
      shelf.x += w;
      return r;
    },
    get used() { return nextY; },
  };
}
