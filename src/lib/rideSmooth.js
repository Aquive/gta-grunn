// Vering voor de getekende auto: een trottoirband (verhoogde stoep, layers.js SIDEWALK) is een sprong in surfaceY, die
// footprintPose per as doorgeeft (≈ 5,5 cm hoogte en een knik in de helling per as). Puur visueel (de rijfysica is 2D):
// zo'n sprong wordt als verschuiving opgevangen die exponentieel wegebt, zodat de auto zacht de stoep op- en afveert.
// Gladde hoogteverlopen (brugopritten) gaan ongewijzigd door: een verschil telt pas als sprong boven `jump` +
// `slope` × afgelegde afstand. Grote sprongen (respawn, teleport) resetten de vering.

/**
 * Geeft step(x, z, y, pitch, dt, roll) → { y, pitch, roll }: y/pitch/roll uit footprintPose, (x, z) de autopositie, dt in s.
 * Opties: jump (m) = drempel, slope = toegestane helling per m, pitchJump (rad), tau (s) = uitveertijd, reset (m).
 */
export function createRideSmoother({ jump = 0.02, slope = 0.15, pitchJump = 0.012, tau = 0.09, reset = 1 } = {}) {
  let last = null, off = 0, offP = 0, offR = 0;
  return function step(x, z, y, pitch, dt, roll = 0) {
    if (last) {
      const ds = Math.hypot(x - last.x, z - last.z), dy = y - last.y, dp = pitch - last.pitch, dr = roll - last.roll;
      if (ds > reset * 4 || Math.abs(dy) > reset) { off = 0; offP = 0; offR = 0; }
      else {
        if (Math.abs(dy) > jump + slope * ds) off -= dy;
        if (Math.abs(dp) > pitchJump + slope * ds) offP -= dp;
        if (Math.abs(dr) > pitchJump + slope * ds) offR -= dr;
      }
    }
    last = { x, z, y, pitch, roll };
    const k = dt > 0 ? Math.exp(-dt / tau) : 1;
    off *= k; offP *= k; offR *= k;
    if (Math.abs(off) < 1e-4) off = 0;
    if (Math.abs(offP) < 1e-5) offP = 0;
    if (Math.abs(offR) < 1e-5) offR = 0;
    return { y: y + off, pitch: pitch + offP, roll: roll + offR };
  };
}
