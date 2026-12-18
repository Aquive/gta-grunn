// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/zipMotion.ts, aangepast voor GTA Grunn
// Aangepast: de Leuvense bibliotheek-/Vaartkom-routes (libraryZip, basinZip, cableAt) zijn eruit; `path()` krijgt een
// optionele `speeds` (versnelling/rem/kruissnelheid, standaard die van Leuven) zodat een korte speeltuinbaan rustiger
// loopt. Rest 1:1 (step-respons van de zitting, kabelboog, rolweg van het wiel).
import { MathUtils, Vector3 } from 'three';
const { smoothstep, clamp, lerp } = MathUtils;

export const LEUVEN_SPEEDS = Object.freeze({ acceleration: 5.7, brake: 11, fast: 19 });

// Damped response of the hanging seat to the start, cruise and brake.
// Recover the same motion for an observer from the position on the cable.
function step(time) {
  if (time <= 0) return 0;
  return 1 - Math.exp(-time * 2.7) * (Math.cos(time * 4.8) + (2.7 / 4.8) * Math.sin(time * 4.8));
}

export const cableY = 2.35;
export const cableHeight = (start, end, t, sag = 6.4) =>
  lerp(start, end, t) - 4 * sag * t * (1 - t);

export function path(startPoint, finish, height, sag, speeds = LEUVEN_SPEEDS) {
  const { acceleration, brake, fast } = speeds;
  const rampTime = fast / acceleration, brakeTime = fast / brake;
  const rampLength = (fast * rampTime) / 2, brakeLength = (fast * brakeTime) / 2;
  const heading = Math.atan2(startPoint.x - finish.x, startPoint.z - finish.z);
  const forward = { x: -Math.sin(heading), z: -Math.cos(heading) };
  const span = Math.hypot(startPoint.x - finish.x, startPoint.z - finish.z);
  const brakeAt = rampTime + (span - rampLength - brakeLength) / fast;
  const duration = brakeAt + brakeTime;
  function zipProgress(time) {
    const t = clamp(time, 0, duration);
    const distance =
      t < rampTime
        ? 0.5 * acceleration * t * t
        : t < brakeAt
          ? rampLength + fast * (t - rampTime)
          : span - 0.5 * brake * (duration - t) ** 2;
    return distance / span;
  }
  function cablePoint(t, endY) {
    return [
      lerp(startPoint.x, finish.x, t),
      cableHeight(height, endY, t, sag) + cableY,
      lerp(startPoint.z, finish.z, t),
    ];
  }

  function zipMotion(x, z, endY) {
    const d = clamp((x - startPoint.x) * forward.x + (z - startPoint.z) * forward.z, 0, span);
    const time =
      d < rampLength
        ? Math.sqrt((2 * d) / acceleration)
        : d < span - brakeLength
          ? rampTime + (d - rampLength) / fast
          : duration - Math.sqrt((2 * (span - d)) / brake);
    const left = duration - time;
    const swing =
      (0.195 * (step(time) - step(time - rampTime)) - 0.245 * step(time - brakeAt)) * smoothstep(left, 0, 1.16);
    const tuck = smoothstep(time, 0, 0.33) * smoothstep(left, 0.04, 0.96);
    const pitch = smoothstep(time, 0, 0.7) * smoothstep(left, 0, 1.12);
    const start = (endY - height - 4 * sag) / span,
      slope = start + (8 * sag * d) / (span * span);
    // Arc length of the parabolic cable. The wheel rolls on the inclined
    // wire, so horizontal travel alone would make its tread slide.
    const arc = (m) => m * Math.hypot(1, m) + Math.asinh(m);
    const travel = ((arc(slope) - arc(start)) * span * span) / (16 * sag);
    return { progress: d / span, swing, tuck, pitch, slope: -Math.atan(slope), travel };
  }

  return {
    start: startPoint,
    finish,
    height,
    heading,
    duration,
    span,
    progress: zipProgress,
    point: cablePoint,
    motion: zipMotion,
  };
}

export const zipGrip = (side) => new Vector3(0.311 * side, 1.86, 0.173);
export function hangingPose({ swing, tuck, pitch }) {
  return {
    hip: new Vector3(0, -0.021 * tuck, -0.015 * tuck),
    pitch: -0.115 * pitch - 0.18 * swing,
    twist: 0.035 * swing,
    goal(side) {
      return {
        hand: zipGrip(side),
        foot: new Vector3(
          side * 0.137,
          0.038 + tuck * (0.436 - 0.21 * swing + 0.024 * side),
          0.019 + tuck * (0.413 - 0.31 * swing + 0.07 * side),
        ),
        tilt: tuck * (0.32 - 0.33 * swing + 0.047 * side),
      };
    },
  };
}
