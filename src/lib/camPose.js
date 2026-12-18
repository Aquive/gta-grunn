// Exacte inspectiecamera voor vergelijkingsbeelden (scripts/verify-pand.mjs, docs/panden.md):
// ?campos=x,h,z&look=x,h,z[&up=x,y,z][&fov=graden]. h = hoogte boven de grond op de camerapositie (surfaceY),
// ook voor het kijkdoel (zelfde grondhoogte), zodat een fotostandpunt "1,6 m boven de stoep" direct klopt.
// fov = verticale beeldhoek (standaard 60).

const vec3 = (s) => {
  const v = (s ?? '').split(',').map(Number);
  return v.length === 3 && v.every(Number.isFinite) ? v : null;
};

/** @returns {{pos: number[], look: number[], up: number[]|null, fov: number|null}|null} */
export function parseCamPose(search) {
  const q = new URLSearchParams(search);
  const pos = vec3(q.get('campos')), look = vec3(q.get('look'));
  if (!pos || !look) return null;
  const fov = Number(q.get('fov'));
  return { pos, look, up: vec3(q.get('up')), fov: fov > 1 && fov < 170 ? fov : null };
}

/** Camera (THREE.PerspectiveCamera-achtig) op de pose zetten; `groundAt(x, z)` = grondhoogte. */
export function applyCamPose(camera, pose, groundAt = () => 0) {
  const g = groundAt(pose.pos[0], pose.pos[2]);
  camera.position.set(pose.pos[0], g + pose.pos[1], pose.pos[2]);
  if (pose.up) camera.up.set(pose.up[0], pose.up[1], pose.up[2]);
  else camera.up.set(0, 1, 0); // geen up = rechtop (anders blijft de up van het vorige standpunt hangen)
  if (pose.fov && camera.fov !== pose.fov) { camera.fov = pose.fov; camera.updateProjectionMatrix(); }
  camera.lookAt(pose.look[0], g + pose.look[1], pose.look[2]);
}

/**
 * Pose uit een Mapillary/OpenSfM-camera (lib/photoCamera.js): positie in spelcoördinaten [x, h, z] (h boven de
 * grond), R = rij-matrix wereld(ENU) → camera, focal genormaliseerd op max(w, h). Geeft de URL-parameters terug.
 */
export function poseFromOpenSfm({ x, z, h, R, focal, width, height }) {
  const fwd = [R[6], R[8], -R[7]]; // camera-z in spelcoördinaten (x, y omhoog, z zuid)
  const down = [R[3], R[5], -R[4]]; // camera-y (omlaag in beeld)
  const fov = (2 * Math.atan(height / 2 / (focal * Math.max(width, height))) * 180) / Math.PI;
  const r = (v) => Math.round(v * 1000) / 1000;
  return {
    campos: [r(x), r(h), r(z)].join(','),
    look: [r(x + fwd[0] * 10), r(h + fwd[1] * 10), r(z + fwd[2] * 10)].join(','),
    up: [r(-down[0]), r(-down[1]), r(-down[2])].join(','),
    fov: Math.round(fov * 100) / 100,
  };
}
