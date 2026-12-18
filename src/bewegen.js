// Bewegen & besturing uit leuven.site, aangesloten op GTA Grunn: springen (Spatie / gamepad X / touch SPRING; ook op het
// longboard) en de tokkelbaan (src/zipline.js). Pure kern: lib/jump.js (jumpFrom), lib/zipMotion.js, lib/zipSpots.js.
// `?bewegen=0` = uit (geen sprong, geen tokkelbaan) voor een A/B-vergelijking. Zie docs/map.md.
import { jumpFrom, jumpShadow } from './lib/jump.js';
import { createZipline } from './zipline.js';

export function createBewegen({ scene, floor, flash = () => {}, enabled = true }) {
  const zip = enabled ? createZipline({ scene, floor, flash }) : null;
  let jump = null, now = 0, space = false, lift = 0, phase;
  return {
    enabled,
    zip,
    get zipping() { return !!zip?.active; },
    get lift() { return lift; },
    get airborne() { return !!jump?.airborne; },
    /** Eén keer per frame (vóór onFoot.update). allowed = te voet, niet gepauzeerd/bekijken/vliegen/aan boord/op de kabel. */
    update(dt, { handbrake = false, allowed = false, ground = 0 } = {}) {
      if (!enabled) return;
      now += dt * 1000;
      const press = handbrake && !space;
      space = handbrake;
      if (!allowed || zip?.active) { jump = null; lift = 0; phase = undefined; return; }
      if (press && !jump?.airborne) jump = jumpFrom(now, ground);
      if (!jump) { lift = 0; return; }
      const s = jump.sample(now, ground);
      lift = s.lift; phase = s.phase;
      if (!jump.airborne && s.phase === undefined) { jump = null; lift = 0; }
    },
    /** Na onFoot.update en glijden.afterCharacter: sprong erbij, tokkelbaanhouding. */
    afterCharacter(group, dt) {
      if (!enabled) return;
      if (zip) zip.afterCharacter(group, dt);
      if (lift > 0) group.position.y += lift;
    },
    /** 1 op de grond, <1 tijdens de sprong (schaduwgewicht uit jumpShadow). */
    get shadow() { return jumpShadow(phase); },
    reset() { jump = null; lift = 0; phase = undefined; zip?.reset(); },
  };
}
