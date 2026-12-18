// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/jump.ts (+ jumpLift/JUMP_DURATION_MS uit shared/game.ts), aangepast voor GTA Grunn
export const JUMP_DURATION_MS = 750;
/** Vertical displacement in metres for a short jump from the walking surface. */
export function jumpLift(start, now) {
  const phase = Math.max(0, Math.min(1, (now - (start ?? -Infinity)) / JUMP_DURATION_MS));
  return 3.4 * phase * (1 - phase);
}

// Follow a ballistic arc relative to the take-off point. Climbing shortens
// the flight and dropping off a kerb extends it. Stay on the ground after
// first contact, even if the player immediately walks down another step.
export function jumpFrom(start, height) {
  const apex = jumpLift(0, JUMP_DURATION_MS / 2);
  let landed;
  return {
    get airborne() {
      return landed === undefined;
    },
    sample(now, ground) {
      const t = Math.max(0, (now - start) / JUMP_DURATION_MS);
      const above = height - ground + 4 * apex * t * (1 - t);
      const impact = 0.5 + 0.5 * Math.sqrt(Math.max(0, 1 + (height - ground) / apex));
      if (landed === undefined && t > 0 && above <= 0) landed = Math.min(t, impact);
      if (landed !== undefined) {
        const elapsed = t - landed;
        return { lift: 0, phase: elapsed < 0.48 ? 1 + elapsed : undefined };
      }
      return { lift: Math.max(0, above), phase: Math.min(t / impact, 1) };
    },
  };
}

export function landingWeight(phase) {
  if (phase === undefined || phase < 1 || phase >= 1.48) return 0;
  const smooth = (x) => x * x * (3 - 2 * x);
  return phase < 1.135 ? smooth((phase - 1) / 0.135) : 1 - smooth((phase - 1.135) / 0.345);
}
export function jumpShadow(phase) {
  return phase === undefined || phase >= 1 ? 1 : 1 - 0.77 * Math.sin(phase * Math.PI);
}
