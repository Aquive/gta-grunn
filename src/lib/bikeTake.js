// Fiets pakken en neerzetten: keuze van de dichtstbijzijnde rekfiets, standhoek en kantelhoek op een helling. Puur.
// De hoeken volgen de Leuven-yaw (voorkant = (-sin yaw, -cos yaw), zie lib/cycling.js); de heading van de speler is h = -yaw.
// `bikePose` is overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/playerBike.ts,
// aangepast voor GTA Grunn (zonder het Leuvense `crossingTyreHeight`; de hoogte komt overal uit `floor` = surfaceY).
import { wheelbase } from './cycling.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const TAKE_RADIUS = 1.5;   // m: zo dicht bij het midden van een fiets pak je hem
export const REMOUNT_RADIUS = 1.6; // m: zelfde als canRemount in lib/cycling.js
export const headingOf = (yaw) => -yaw;
export const yawOf = (heading) => -heading;
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** De rekfiets (niet de bovenste laag van een etagerek) het dichtst bij (x, z) binnen `radius`, of undefined. */
export function nearestSlot(slots, x, z, isHidden = () => false, radius = TAKE_RADIUS) {
  let best, bestD = radius;
  for (const s of slots) {
    if (s.upper || isHidden(s.k)) continue;
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

export const MOUNT_CLEAR = 2.5; // m vrij vóór de fiets: anders rij je na het opstappen meteen tegen de gevel (rekfietsen staan met de neus naar de muur)

/** Vrije afstand (m, tot `max`) vóór een fiets met neushoek `yaw` (vooruit = (−sin, −cos)); `open(x, z)` = beloopbaar. */
export function freeAhead(open, x, z, yaw, max = 4, step = 0.25) {
  const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
  for (let d = step; d <= max; d += step) if (!open(x + dx * d, z + dz * d)) return d - step;
  return max;
}

/**
 * Van beide richtingen van de fiets (yaw of yaw + π) de eerste die past (via `fitHeading(yaw)`). Een richting met
 * minstens MOUNT_CLEAR vrij vóór zich (via `ahead(yaw)`) gaat voor; daarna de richting dichtst bij `preferred`.
 */
export function pickMountYaw(slotYaw, preferred, fitHeading, ahead = () => Infinity) {
  const free = (y) => (ahead(y) >= MOUNT_CLEAR ? 0 : 1);
  const options = [slotYaw, slotYaw + Math.PI].sort((a, b) => free(a) - free(b) || Math.abs(wrapAngle(a - preferred)) - Math.abs(wrapAngle(b - preferred)));
  for (const y of options) {
    const fit = fitHeading(y);
    if (fit !== undefined) return fit;
  }
}

/** Hoogte (y van het frame) en neushoek van een fiets op `floor`: de bandcontacten liggen langs het gekantelde frame. */
export function bikePose(floor, x, y, z, yaw, pitch) {
  // Voorkant = (-sin yaw, -cos yaw)
  const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
  let base = y + 0.003;
  const contact = (offset) => { const d = offset * Math.cos(pitch); return floor(x + d * dx, z + d * dz) + 0.003; };
  // Meet opnieuw na het kantelen. Grote stappen laat Leuven aan het bewegingsfilter over.
  for (let i = 0; i < 2; i++) {
    const rear = contact(-0.53), front = contact(0.55);
    if (Math.max(Math.abs(rear - y), Math.abs(front - y)) > 0.22) break;
    pitch = Math.asin(clamp((front - rear) / wheelbase, -0.34, 0.34));
    base = rear + Math.sin(pitch) * 0.53;
  }
  return { base, pitch };
}
