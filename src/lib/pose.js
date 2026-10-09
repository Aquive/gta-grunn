const TAU = Math.PI * 2;

export function wrapAngle(a) {
  return a - TAU * Math.round(a / TAU);
}

export function interpolatePose(prev, curr, alpha) {
  return {
    x: prev.x + (curr.x - prev.x) * alpha,
    z: prev.z + (curr.z - prev.z) * alpha,
    heading: prev.heading + wrapAngle(curr.heading - prev.heading) * alpha,
  };
}
