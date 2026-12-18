// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors): de rij-tak van moveRunner
// (shared/game.ts) en het carven met de trucks (web/src/game/street.ts), aangepast voor GTA Grunn: TS → JS, botsingen
// doet het spel na de stap (lib/collision.js resolveCollisions); de stilstand-check (`stalled`) na die botsing.
// Leuven-conventie: yaw zoals een three-camera, vooruit = (−sin yaw, −cos yaw). In GTA Grunn is heading = −yaw.
import { MathUtils } from 'three';

/** Carve with the trucks instead of sliding sideways at speed. Past input.yaw/strafe aan (zoals street.ts). */
export function carveInput(input, velocity, dt, grass = false) {
  const speed = Math.abs(velocity);
  const carve = MathUtils.smoothstep(speed, 0.25, 2.8);
  input.yaw -= input.strafe * carve * dt * (2.18 - 0.062 * speed) * Math.sign(velocity);
  input.strafe *= 1 - carve;
  if (grass) input.forward *= 0.68;
  return input;
}

/** Rijstap: past player.velocity/yaw aan en geeft de gewenste verplaatsing {dx, dz} terug. */
export function rideStep(player, input, dt) {
  player.yaw = input.yaw;
  const target = input.forward * (input.forward < 0 ? 4 : input.sprint ? 15 : 10);
  const v = player.velocity ?? 0;
  const limit = dt * (Math.abs(target) < Math.abs(v) || target * v < 0 ? 16 : 8);
  player.velocity = v + Math.max(-limit, Math.min(limit, target - v));
  const dx = Math.cos(input.yaw), dz = Math.sin(input.yaw);
  return {
    dx: dt * (input.strafe * 3 * dx - player.velocity * dz),
    dz: dt * (-player.velocity * dx - input.strafe * 3 * dz),
  };
}

/** Na de botsing: tegen een muur gereden (< 20 % van de bedoelde weg) → stilstaan. */
export function stalled(moved, velocity, dt) {
  return moved < Math.abs(velocity * dt) * 0.2;
}
