// Homografie en rectificatie in pure JS (geen dependencies, draait in Node en browser).

/** Los A x = b op (Gauss met partiele pivot). A: n x n. */
function solve(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

/** Homografie H (9 getallen, h33 = 1) die 4 bronpunten op 4 doelpunten afbeeldt. Punten: [[x,y] x4]. */
export function solveHomography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  const h = solve(A, b);
  return h ? [...h, 1] : null;
}

export function applyH(H, x, y) {
  const w = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
}

/**
 * Rectificeer een quad uit een beeld naar een frontaal rechthoek.
 * img: {width,height,data: RGBA}; corners: beeldpixels van [linksboven, rechtsboven, rechtsonder, linksonder] van de gevel.
 * Retourneert {width,height,data} met bilineaire sampling (inverse mapping).
 */
export function rectify(img, corners, outW, outH) {
  const dst = [[0, 0], [outW, 0], [outW, outH], [0, outH]];
  const Hinv = solveHomography(dst, corners); // uitvoer -> bron
  if (!Hinv) throw new Error('Gedegenereerde hoekpunten');
  const out = new Uint8ClampedArray(outW * outH * 4);
  const { width: W, height: H, data } = img;
  for (let y = 0; y < outH; y++) for (let x = 0; x < outW; x++) {
    const [sx, sy] = applyH(Hinv, x + 0.5, y + 0.5);
    const o = (y * outW + x) * 4;
    if (sx < 0 || sy < 0 || sx > W - 1 || sy > H - 1) { out[o + 3] = 0; continue; }
    const x0 = Math.floor(sx), y0 = Math.floor(sy), x1 = Math.min(x0 + 1, W - 1), y1 = Math.min(y0 + 1, H - 1);
    const fx = sx - x0, fy = sy - y0;
    for (let c = 0; c < 4; c++) {
      const a = data[(y0 * W + x0) * 4 + c], b = data[(y0 * W + x1) * 4 + c];
      const d = data[(y1 * W + x0) * 4 + c], e = data[(y1 * W + x1) * 4 + c];
      out[o + c] = (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
    }
  }
  return { width: outW, height: outH, data: out };
}

/**
 * Pinhole-schatting van de 4 gevelhoekpunten in het beeld (pixels), in volgorde LB, RB, RO, LO (links boven .. ).
 * cam: {x,z,h (cameraheight m), heading (graden kloksgewijs vanaf noord)}; facade: {a:[x,z], b:[x,z], height}.
 * Kijkend naar de gevel is 'links' de kant die links van de kijker ligt; a/b worden zo gesorteerd.
 * Retourneert [TL, TR, BR, BL] of null als een hoek achter de camera ligt.
 */
export function estimateFacadeCorners(cam, facade, imgW, imgH, fovDeg = 70) {
  const rad = Math.PI / 180, hd = cam.heading * rad;
  const f = [Math.sin(hd), -Math.cos(hd)], r = [Math.cos(hd), Math.sin(hd)];
  const fpx = (imgW / 2) / Math.tan((fovDeg * rad) / 2);
  const proj = (p, y) => {
    const dx = p[0] - cam.x, dz = p[1] - cam.z;
    const depth = dx * f[0] + dz * f[1];
    if (depth < 0.5) return null;
    return [imgW / 2 + (fpx * (dx * r[0] + dz * r[1])) / depth, imgH / 2 - (fpx * (y - cam.h)) / depth];
  };
  let [a, b] = [facade.a, facade.b];
  const side = (p) => (p[0] - cam.x) * r[0] + (p[1] - cam.z) * r[1];
  if (side(a) > side(b)) [a, b] = [b, a];
  const q = [proj(a, facade.height), proj(b, facade.height), proj(b, 0), proj(a, 0)];
  return q.some((p) => !p) ? null : q;
}
