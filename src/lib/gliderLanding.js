// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/gliderLanding.ts
// (touchdown), shared/game.ts (clearPath) en web/src/game/returnPoint.ts (canResume), aangepast voor GTA Grunn:
// TS → JS; `nav` is hier elk object met positionOpen({x, z}) (in het spel: te voet vrij = niet in een pand, niet in
// het water, binnen het speelgebied; src/glijden.js). De landingsring (three) staat in src/glideVisuals.js.

/** Test the same floor and fixture clearances as movement, including diagonal shortcuts. */
export function clearPath(nav, from, to, spacing = 0.24) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const steps = Math.ceil(Math.hypot(dx, dz) / spacing);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!nav.positionOpen({ x: from.x + dx * t, z: from.z + dz * t })) return false;
  }
  return true;
}

// A bus landing or shop threshold may be close to a wall. It needs one
// usable way out, whereas recovery deliberately requires room on all sides.
export function canResume(nav, p) {
  return (
    nav.positionOpen(p) &&
    (clearPath(nav, p, { x: p.x + 0.8, z: p.z }) ||
      clearPath(nav, p, { x: p.x - 0.8, z: p.z }) ||
      clearPath(nav, p, { x: p.x, z: p.z + 0.8 }) ||
      clearPath(nav, p, { x: p.x, z: p.z - 0.8 }))
  );
}

// Predict where the final short flare will start. Recheck on each frame
// because steering or lifting can still change the approach.
export function touchdown(nav, p, dx, dz, height, speed, vertical, floor, roof) {
  if (height > 16 || height <= 0 || vertical >= 0 || !nav.positionOpen(p)) return;
  const final = height < 4.2;
  const run = final ? 0 : (speed * (height - 4)) / Math.max(5, -vertical);
  if (run > 16) return;
  const projected = { x: p.x + run * dx, z: p.z + run * dz };
  if (!clearPath(nav, p, projected)) return;
  const open = (point) => roof(point.x, point.z) < floor(point.x, point.z) + 2;
  if (!open(projected)) return;
  let target = projected;
  const reach = 1.25 * (final ? height : 4);
  for (let i = 1; i <= reach; i++) {
    const next = { x: projected.x + dx * i, z: projected.z + dz * i };
    if (!clearPath(nav, target, next) || !open(next)) break;
    target = next;
  }
  if (canResume(nav, target)) return target;
}
