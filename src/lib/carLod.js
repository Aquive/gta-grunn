import * as THREE from 'three';

// Verre carrosserie voor geparkeerde auto's (voorbij ~70 m): uit de volledige geometrie (zelfde maten) een loft van
// ~12 stations langs de lengteas. Onderbouw + dak = lak (instance-kleur), ruitenband + voorruit = donker glas,
// wielen = 6-hoekige prisma's. ~100 driehoeken i.p.v. ~1270. Puur (geen DOM), getest in tests/carLod.test.js.

const GLASS = [0.1, 0.14, 0.18];
const RUBBER = [0.07, 0.07, 0.07];
const STATIONS = 8;

function mesh() {
  const pos = [], nor = [], col = [];
  /** Driehoek met winding naar `hint` (uitwaartse richting); flat normaal. */
  const tri = (p, q0, r0, hint, color) => {
    let q = q0, r = r0;
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n);
    if (len < 1e-6) return;
    n = n.map((x) => x / len);
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { [q, r] = [r, q]; n = n.map((x) => -x); }
    for (const w of [p, q, r]) { pos.push(w[0], w[1], w[2]); nor.push(n[0], n[1], n[2]); col.push(...color); }
  };
  const quad = (p, q, r, s, hint, color) => { tri(p, q, r, hint, color); tri(p, r, s, hint, color); };
  const build = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  };
  return { tri, quad, build };
}

/** Eenvoudige wielen: per cluster (links/rechts × voor/achter) een 6-hoekig prisma met as langs x. */
export function lodWheels(wheels) {
  const p = wheels.attributes.position;
  wheels.computeBoundingBox();
  const zMid = (wheels.boundingBox.min.z + wheels.boundingBox.max.z) / 2;
  const boxes = {};
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i) < 0 ? 0 : 1}${p.getZ(i) < zMid ? 0 : 1}`;
    (boxes[k] ??= new THREE.Box3()).expandByPoint(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)));
  }
  const m = mesh(), N = 6;
  for (const b of Object.values(boxes)) {
    const cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2;
    const ry = (b.max.y - b.min.y) / 2, rz = (b.max.z - b.min.z) / 2;
    const ring = (x) => Array.from({ length: N }, (_, i) => {
      const t = (i + 0.5) / N * Math.PI * 2;
      return [x, cy + Math.sin(t) * ry, cz + Math.cos(t) * rz];
    });
    const L = ring(b.min.x), R = ring(b.max.x);
    const mx = (b.min.x + b.max.x) / 2;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const tm = (i + 1) / N * Math.PI * 2;
      m.quad(L[i], L[j], R[j], R[i], [0, Math.sin(tm), Math.cos(tm)], RUBBER);
    }
    for (let i = 1; i < N - 1; i++) {
      m.tri(L[0], L[i], L[i + 1], [-1, 0, 0], RUBBER);
      m.tri(R[0], R[i], R[i + 1], [1, 0, 0], RUBBER);
    }
    void mx;
  }
  return m.build();
}

/**
 * @param {{body: THREE.BufferGeometry, detail: THREE.BufferGeometry, wheels: THREE.BufferGeometry}} geos volledige geometrieën
 * @param {{belt: number}} profile carProfile(kind) (belt = raamlijn)
 * @returns {{body, detail, wheels}} dezelfde drie onderdelen, sterk vereenvoudigd
 */
export function lodCarGeometries(geos, profile) {
  const wheels = lodWheels(geos.wheels);
  const body = geos.body;
  body.computeBoundingBox();
  const { min, max } = body.boundingBox;
  const belt = profile.belt;
  const p = body.attributes.position;
  const dz = (max.z - min.z) / STATIONS;
  // per station: bovenkant, breedte onderbouw, breedte cabine, (over een iets bredere bak, zodat dunne delen niet wegvallen)
  const top = new Array(STATIONS + 1).fill(min.y), wLow = new Array(STATIONS + 1).fill(0), wCab = new Array(STATIONS + 1).fill(0);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i);
    const s0 = Math.max(0, Math.ceil((z - min.z) / dz - 1)), s1 = Math.min(STATIONS, Math.floor((z - min.z) / dz + 1));
    for (let s = s0; s <= s1; s++) {
      if (Math.abs(z - (min.z + s * dz)) > dz) continue;
      if (y > top[s]) top[s] = y;
      if (y <= belt + 0.02) { if (x > wLow[s]) wLow[s] = x; } else if (x > wCab[s]) wCab[s] = x;
    }
  }
  for (let s = 0; s <= STATIONS; s++) if (!wLow[s]) wLow[s] = wLow[Math.max(0, s - 1)] || wCab[s];
  const y0 = min.y;
  const zs = (s) => min.z + s * dz;
  const body3 = mesh(), glass = mesh();
  const white = [1, 1, 1];
  // onderbouw: top = min(top, belt)
  const low = (s) => Math.max(y0 + 0.05, Math.min(top[s], belt));
  for (let s = 0; s < STATIONS; s++) {
    const w0 = wLow[s], w1 = wLow[s + 1], t0 = low(s), t1 = low(s + 1), za = zs(s), zb = zs(s + 1);
    body3.quad([-w0, t0, za], [w0, t0, za], [w1, t1, zb], [-w1, t1, zb], [0, 1, 0], white);
    body3.quad([w0, y0, za], [w1, y0, zb], [w1, t1, zb], [w0, t0, za], [1, 0, 0], white);
    body3.quad([-w0, y0, za], [-w1, y0, zb], [-w1, t1, zb], [-w0, t0, za], [-1, 0, 0], white);
  }
  body3.quad([-wLow[0], y0, zs(0)], [wLow[0], y0, zs(0)], [wLow[0], low(0), zs(0)], [-wLow[0], low(0), zs(0)], [0, 0, -1], white);
  body3.quad([-wLow[STATIONS], y0, zs(STATIONS)], [wLow[STATIONS], y0, zs(STATIONS)], [wLow[STATIONS], low(STATIONS), zs(STATIONS)], [-wLow[STATIONS], low(STATIONS), zs(STATIONS)], [0, 0, 1], white);
  // cabine: hoogte boven de raamlijn per station; daklaag 0,07 m dik is lak, de rest glas
  const ch = (s) => Math.max(0, top[s] - belt);
  const cw = (s) => wCab[s] || wLow[s] * 0.9;
  const ROOF = 0.07;
  for (let s = 0; s < STATIONS; s++) {
    const c0 = ch(s), c1 = ch(s + 1);
    if (c0 + c1 < 0.08) continue;
    const w0 = cw(s), w1 = cw(s + 1), za = zs(s), zb = zs(s + 1);
    const r0 = Math.max(0, c0 - ROOF), r1 = Math.max(0, c1 - ROOF);
    const slope = (c1 - c0) / dz;
    const steep = Math.abs(slope) > 0.35;
    // bovenvlak: steil = voor-/achterruit (glas), vlak = dak (lak)
    const A = [-w0 * 0.92, belt + c0, za], B = [w0 * 0.92, belt + c0, za], C = [w1 * 0.92, belt + c1, zb], D = [-w1 * 0.92, belt + c1, zb];
    (steep ? glass : body3).quad(A, B, C, D, [0, 1, -slope], steep ? GLASS : white);
    // zijkanten: glas tot de daklaag, daarboven lak
    for (const sg of [1, -1]) {
      const gl = [sg * w0, belt, za], gm = [sg * w1, belt, zb];
      const gu1 = [sg * w1, belt + r1, zb], gu0 = [sg * w0, belt + r0, za];
      glass.quad(gl, gm, gu1, gu0, [sg, 0, 0], GLASS);
      body3.quad(gu0, gu1, [sg * w1 * 0.92, belt + c1, zb], [sg * w0 * 0.92, belt + c0, za], [sg, 0.5, 0], white);
    }
    // schuine cabinewanden onder de voor-/achterruit zijn al afgedekt door de onderbouw
  }
  return { body: body3.build(), detail: glass.build(), wheels };
}
