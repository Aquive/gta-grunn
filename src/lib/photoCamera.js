// Cameramodel voor Mapillary-beelden (OpenSfM-conventie), puur en zonder dependencies.
// - computed_rotation: angle-axis R van wereld (ENU: x oost, y noord, z omhoog) naar camera (x rechts, y omlaag, z vooruit).
// - camera_parameters: [focal, k1, k2], focal genormaliseerd op max(breedte, hoogte).
// - perspective: r_d = r (1 + k1 r^2 + k2 r^4) met r = |(x/z, y/z)|; fisheye: theta = atan(r), r_d = theta (1 + k1 theta^2 + k2 theta^4);
//   spherical: equirectangulair. Pixel = genormaliseerd * max(w,h) - 0,5 + (w,h)/2 (pixelcentra op gehele getallen).
// Spelcoördinaten: x oost, y omhoog, z zuid. ENU = (x, -z, y).

/** Angle-axis (Rodrigues) -> 3x3 rijmatrix als vlakke array van 9. */
export function rotationMatrix([rx, ry, rz]) {
  const th = Math.hypot(rx, ry, rz);
  if (th < 1e-12) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const x = rx / th, y = ry / th, z = rz / th;
  const c = Math.cos(th), s = Math.sin(th), C = 1 - c;
  return [
    c + x * x * C, x * y * C - z * s, x * z * C + y * s,
    y * x * C + z * s, c + y * y * C, y * z * C - x * s,
    z * x * C - y * s, z * y * C + x * s, c + z * z * C,
  ];
}

const f = (k1, k2, t) => 1 + k1 * t * t + k2 * t ** 4;

/** Radiale distorsie: ongedistorteerde straal (r = |x/z, y/z|) -> gedistorteerde genormaliseerde straal (vóór focal). */
export function distortRadius(r, k1, k2, type = 'perspective') {
  if (type === 'fisheye') { const th = Math.atan(r); return th * f(k1, k2, th); }
  return r * f(k1, k2, r);
}

/** Inverse van distortRadius (Newton, met bisectie-terugval). */
export function undistortRadius(rd, k1, k2, type = 'perspective') {
  if (rd === 0) return 0;
  const g = (r) => distortRadius(r, k1, k2, type) - rd;
  let lo = 0, hi = Math.max(1e-6, rd);
  while (g(hi) < 0 && hi < 1e4) hi *= 2;
  let r = rd;
  for (let i = 0; i < 60; i++) {
    const v = g(r);
    if (Math.abs(v) < 1e-12) break;
    if (v > 0) hi = r; else lo = r;
    const h = 1e-7, d = (g(r + h) - v) / h;
    let n = d > 0 ? r - v / d : (lo + hi) / 2;
    if (!(n > lo && n < hi)) n = (lo + hi) / 2;
    r = n;
  }
  return r;
}

/** Grootste straal waarvoor de distorsie monotoon stijgt (anders klappen verre punten terug in beeld). */
function monotoneLimit(k1, k2, type) {
  let prev = 0;
  for (let r = 0.01; r < 20; r += 0.01) {
    const v = distortRadius(r, k1, k2, type);
    if (v <= prev) return r - 0.01;
    prev = v;
  }
  return Infinity;
}

/**
 * @param {{rotation:number[], position:number[], focal:number, k1?:number, k2?:number, type?:string, width:number, height:number}} o
 * position in spelcoördinaten [x, y, z]; width/height = pixelmaat van het beeld waarin geprojecteerd wordt.
 */
export function createCamera({ rotation, position, focal, k1 = 0, k2 = 0, type = 'perspective', width, height }) {
  const R = rotationMatrix(rotation);
  const t = type === 'fisheye' || type === 'spherical' || type === 'equirectangular' ? (type === 'fisheye' ? 'fisheye' : 'spherical') : 'perspective';
  return { R, pos: position, focal, k1, k2, type: t, width, height, size: Math.max(width, height), rMax: t === 'spherical' ? Infinity : monotoneLimit(k1, k2, t) };
}

/** Kijkrichting (eenheidsvector) in spelcoördinaten. */
export function cameraForward(cam) {
  const R = cam.R; // derde rij = camera-z in wereld (ENU)
  return [R[6], R[8], -R[7]];
}

/** Wereldpunt (spel) -> camerapunt. */
export function toCamera(cam, [x, y, z]) {
  const e = x - cam.pos[0], n = -(z - cam.pos[2]), u = y - cam.pos[1];
  const R = cam.R;
  return [R[0] * e + R[1] * n + R[2] * u, R[3] * e + R[4] * n + R[5] * u, R[6] * e + R[7] * n + R[8] * u];
}

/** Projecteer camerapunt naar pixel [px, py] of null (achter de camera / buiten het geldige lensbereik). */
export function cameraToPixel(cam, [X, Y, Z]) {
  let u, v;
  if (cam.type === 'spherical') {
    const lon = Math.atan2(X, Z), lat = Math.atan2(-Y, Math.hypot(X, Z));
    u = lon / (2 * Math.PI); v = -lat / (2 * Math.PI);
  } else {
    if (Z <= 1e-3) return null;
    const xn = X / Z, yn = Y / Z, r = Math.hypot(xn, yn);
    if (r > cam.rMax) return null;
    const rd = distortRadius(r, cam.k1, cam.k2, cam.type);
    const s = r > 1e-12 ? (cam.focal * rd) / r : cam.focal;
    u = xn * s; v = yn * s;
  }
  return [u * cam.size - 0.5 + cam.width / 2, v * cam.size - 0.5 + cam.height / 2];
}

export const projectToPixel = (cam, p) => cameraToPixel(cam, toCamera(cam, p));

/** Kopie van de camera met kleine extra rotatie (yaw om wereld-omhoog, pitch om camera-x, roll om camera-z; radialen) en verschuiving (spel-meters). */
export function perturbCamera(cam, { yaw = 0, pitch = 0, roll = 0, dx = 0, dy = 0, dz = 0 } = {}) {
  const mul = (A, B) => {
    const o = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
    return o;
  };
  let R = cam.R;
  if (yaw) { const c = Math.cos(yaw), s = Math.sin(yaw); R = mul(R, [c, s, 0, -s, c, 0, 0, 0, 1]); } // rotatie om ENU-z (rechtsom bij yaw > 0)
  if (pitch) { const c = Math.cos(pitch), s = Math.sin(pitch); R = mul([1, 0, 0, 0, c, s, 0, -s, c], R); } // omhoog kijken bij pitch > 0
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll); R = mul([c, -s, 0, s, c, 0, 0, 0, 1], R); }
  return { ...cam, R, pos: [cam.pos[0] + dx, cam.pos[1] + dy, cam.pos[2] + dz] };
}
