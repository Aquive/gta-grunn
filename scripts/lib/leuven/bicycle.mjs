// Overgenomen uit leuven.site (github.com/bart6114/leuven.site, commit 7978403e): web/src/game/streetModel.ts,
// livingFinish.ts (finish, bevel, propModel) en livingCycles.ts (bicycle), © de leuven.site-auteurs, MIT-licentie.
// Alleen de typen zijn weggehaald en de drie bestanden samengevoegd; de fietsgeometrie is ongewijzigd.
// Gebruikt door scripts/bake-leuven-people.mjs (rijdende fietsen).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const T = THREE;

export function streetModel() {
  const parts= [];
  const up = new THREE.Vector3(0, 1, 0);
  function paint(g, color, grain = 0) {
    // Polyhedra and rounded boxes can arrive as triangle lists. Three.js
    // requires every part in the batch to use the same indexing convention.
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    g.deleteAttribute('uv');
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.setAttribute(
      'finishKind',
      new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(grain), 1),
    );
    parts.push(g);
  }
  function disk(
    x,
    y,
    z,
    top,
    bottom,
    h,
    color,
    sides = 12,
    grain = 0,
  ) {
    paint(new THREE.CylinderGeometry(top, bottom, h, sides).translate(x, y, z), color, grain);
  }
  function rod(a, b, r, color, sides = 6) {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const g = new THREE.CylinderGeometry(r, r, axis.length(), sides, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()));
    start.lerp(end, 0.5);
    paint(g.translate(start.x, start.y, start.z), color);
  }
  function box(x, y, z, w, h, d, color, grain = 0) {
    paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color, grain);
  }
  function finish() {
    const merged = mergeGeometries(parts) ;
    parts.forEach((g) => g.dispose());
    return merged;
  }
  return { paint, disk, rod, box, finish };
}

export const finish = {
  wood: 1,
  stone: 2,
  cloth: 3,
  enamel: 4,
  glass: 5,
  rubber: 6,
  chrome: 7,
  rust: 8,
  paintwork: 9,
  headlamp: 10,
  tailLight: 11,
  // Vertex finishes written by bake/characters/cyclists.py.
  skin: 12,
  hair: 13,
  helmet: 14,
  outerwear: 15,
};

// Wrap the corners of a box without adding triangles to the large flat faces.
export function bevel(w, h, d, r) {
  const g = new T.BoxGeometry(w, h, d, 3, 3, 3);
  const p = g.getAttribute('position'),
    n = g.getAttribute('normal');
  const inner = new T.Vector3(w, h, d).multiplyScalar(0.5).addScalar(-r);
  const a = new T.Vector3(),
    b = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i);
    b.set(Math.sign(a.x) * inner.x, Math.sign(a.y) * inner.y, Math.sign(a.z) * inner.z);
    a.set(
      Math.abs(a.x) > w * 0.4 ? Math.sign(a.x) : 0,
      Math.abs(a.y) > h * 0.4 ? Math.sign(a.y) : 0,
      Math.abs(a.z) > d * 0.4 ? Math.sign(a.z) : 0,
    ).normalize();
    b.addScaledVector(a, r);
    p.setXYZ(i, b.x, b.y, b.z);
    n.setXYZ(i, a.x, a.y, a.z);
  }
  return g;
}

export function propModel(close = true) {
  const m = streetModel();
  function box(x, y, z, w, h, d, c, surface = 0) {
    const shortest = Math.min(w, h, d);
    if (close && shortest >= 0.03 && Math.max(w, h, d) > 0.16) {
      m.paint(bevel(w, h, d, Math.min(0.018, shortest * 0.19)).translate(x, y, z), c, surface);
    } else m.box(x, y, z, w, h, d, c, surface);
  }
  return { ...m, box };
}

const sides = [-1, 1],
  metal = '#acb4b1',
  rubber = '#242424',
  iron = '#424748',
  leather = '#664533';
export function bicycle(
  m,
  z,
  style,
  cargo,
  close,
  moving= false,
) {
  // Parked bicycles still bake into one mesh. For a passing rider, collect
  // the hubs, spokes, steering and cranks under their own pivots.
  let { box, rod, paint, disk } = m;
  const select = (part) => {
    ({ box, rod, paint, disk } = part);
  };
  const frame = ['#427a86', '#a35036', '#b39245', '#586061'][style];
  const rear = cargo ? -0.84 : -0.55,
    front = cargo ? 0.9 : 0.56,
    seat = rear + 0.43,
    crank = seat + 0.1,
    stem = cargo ? 0.13 : 0.42;
  function tubing(points, r, c, f= finish.enamel) {
    paint(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        close ? 12 : 5,
        r,
        close ? 7 : 4,
        false,
      ),
      c,
      f,
    );
  }
  function axle(x, y, d, r, c, offset = 0) {
    paint(
      new T.CylinderGeometry(r, r, d, close ? 16 : 8).rotateX(Math.PI / 2).translate(x, y, z + offset),
      c,
      finish.chrome,
    );
  }
  for (const x of [rear, front]) {
    const wheel = moving ? (x === rear ? moving.rear : moving.front) : m;
    select(wheel);
    const radius = cargo && x === front ? 0.248 : 0.343;
    const point = (a, r, side = 0)=> [x + Math.cos(a) * r, radius + Math.sin(a) * r, z + side];
    function ring(r, t, c, f) {
      paint(new T.TorusGeometry(r, t, close ? 8 : 5, close ? 36 : 20).translate(x, radius, z), c, f);
    }
    ring(radius - 0.022, 0.022, rubber, finish.rubber);
    ring(radius - 0.05, 0.012, metal, finish.chrome);
    if (close) {
      ring(radius - 0.039, 0.004, '#d7c9a6', finish.rubber);
      select(moving && x === front ? moving.fork : m);
      paint(
        new T.TorusGeometry(radius + 0.014, 0.013, 6, 26, x === rear ? 2.89 : 1.88)
          .rotateZ(x === rear ? 0.345 : 1.25)

          .translate(x, radius, z),
        frame,
        finish.enamel,
      );
    }
    select(wheel);
    axle(x, radius, 0.16, 0.026, metal);
    const count = close ? 28 : 12;
    for (let i = 0; i < count; i++) {
      const a = (2 * Math.PI * i) / count;
      rod(point(a + 0.36, 0.022, i % 2 ? 0.037 : -0.037), point(a, radius - 0.051), close ? 0.0027 : 0.004, metal, 3);
    }
    if (close) {
      for (const a of [0.65, Math.PI + 0.65]) rod(point(a, 0.192), point(a, 0.248), 0.012, '#eca339');
      rod(point(1.7, radius - 0.053), point(1.7, radius - 0.08), 0.005, rubber);
    }
    select(moving && x === front ? moving.fork : m);
    for (const s of sides) {
      const pin= [x, radius, z + 0.061 * s];
      if (x === rear) {
        rod(pin, [seat, 0.765, z], 0.012, frame);
        rod(pin, [crank, 0.318, z + 0.022 * s], 0.013, frame);
        if (close) {
          rod(pin, [rear - 0.136, 0.739, z + 0.072 * s], 0.009, iron);
          rod(pin, [rear + 0.168, 0.739, z + 0.072 * s], 0.009, iron);
          rod([rear - 0.195, 0.739, z + 0.072 * s], [rear + 0.21, 0.739, z + 0.072 * s], 0.009, metal);
        }
      } else if (cargo) rod(pin, [front - 0.05, 0.5, z + s * 0.038], 0.017, iron);
      else tubing([pin, [x - 0.057, 0.462, z + s * 0.048], [stem, 0.767, z + s * 0.022]], 0.016, frame);
    }
  }
  select(m);
  if (close) {
    for (const x of [-0.186, -0.02, 0.16])
      rod([rear + x, 0.738, z - 0.082], [rear + x, 0.738, z + 0.082], 0.008, metal);
    box(rear - 0.195, 0.708, z, 0.024, 0.044, 0.094, '#bd3823', finish.glass);
  }
  rod([crank, 0.318, z], [seat, 0.84, z], 0.022, frame);
  rod([crank, 0.318, z], [stem, 0.746, z], 0.023, frame);
  rod([seat, 0.754, z], [stem, style === 1 ? 0.568 : 0.802, z], 0.018, frame);
  rod([stem + 0.022, 0.694, z], [stem - 0.02, 0.904, z], 0.027, frame);
  if (moving) select(moving.fork);
  rod([stem - 0.02, 0.886, z], [stem - 0.052, 1.052, z], 0.016, metal);
  const handle = stem - 0.052;
  for (const s of sides) {
    tubing(
      [
        [handle, 1.038, z],
        [handle + 0.024, 1.04, z + 0.124 * s],
        [handle - 0.052, 1.072, z + 0.212 * s],
      ],
      0.014,
      metal,
      finish.chrome,
    );
    rod([handle - 0.009, 1.06, z + 0.162 * s], [handle - 0.107, 1.073, z + 0.245 * s], 0.021, rubber);
    if (close) {
      rod([handle + 0.008, 1.055, z + 0.151 * s], [handle - 0.039, 1.044, z + 0.242 * s], 0.008, metal);
      tubing(
        [
          [handle, 1.045, z + 0.164 * s],
          [handle + 0.162, 0.984, z + 0.093 * s],
          [stem + 0.097, 0.76, z + 0.06 * s],
          [stem, 0.631, z + 0.032 * s],
        ],
        0.005,
        rubber,
      );
      for (let i = 0; i < 5; i++) {
        const x = handle - 0.027 - i * 0.016;
        box(x, 1.083, z + (0.18 + i * 0.013) * s, 0.007, 0.012, 0.02, iron);
      }
    }
  }
  if (close) {
    disk(handle, 1.075, z - 0.109, 0.021, 0.028, 0.03, metal, 10, finish.chrome);
    rod([stem, 0.745, z], [stem + 0.091, 0.758, z], 0.022, iron);
    rod([stem + 0.07, 0.77, z], [stem + 0.116, 0.77, z], 0.045, '#e1d6b3', 12);
  }
  select(m);
  {
    rod([seat, 0.818, z], [seat - 0.014, 0.906, z], 0.017, metal);
    paint(
      new T.SphereGeometry(1, 12, 7).scale(0.106, 0.037, 0.091).translate(seat - 0.054, 0.918, z),
      leather,
      finish.rubber,
    );
    paint(
      new T.SphereGeometry(1, 10, 6).scale(0.098, 0.027, 0.039).translate(seat + 0.035, 0.914, z),
      leather,
      finish.rubber,
    );
  }
  if (!moving) rod([crank - 0.095, 0.32, z], [crank - 0.203, 0.008, z + 0.19], 0.011, iron);
  axle(crank, 0.318, 0.156, 0.036, iron);
  paint(new T.TorusGeometry(0.09, 0.011, 5, close ? 28 : 12).translate(crank, 0.318, z + 0.046), metal, finish.chrome);
  for (const s of sides) {
    rod([rear, 0.343 + 0.038 * s, z + 0.046], [crank, 0.318 + 0.091 * s, z + 0.046], 0.007, iron);
    if (moving) {
      moving.cranks.rod([crank, 0.318, z + 0.071 * s], [crank + 0.161 * s, 0.318, z + 0.071 * s], 0.012, metal);
      moving.cranks.rod(
        [crank + 0.161 * s, 0.318, z + 0.071 * s],
        [crank + 0.161 * s, 0.318, z + 0.159 * s],
        0.008,
        iron,
      );
      continue;
    }
    const x = crank + 0.122 * s,
      y = 0.318 - 0.102 * s;
    rod([crank, 0.318, z + 0.071 * s], [x, y, z + 0.071 * s], 0.012, metal);
    box(x, y, z + 0.118 * s, 0.074, 0.023, 0.104, rubber);
    box(x + 0.038, y, z + 0.118 * s, 0.005, 0.012, 0.067, '#d39832');
  }
  if (close) {
    axle(rear, 0.343, 0.023, 0.046, metal, 0.045);
    if (moving) select(moving.cranks);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4;
      rod([crank, 0.318, z + 0.046], [crank + 0.09 * Math.sin(a), 0.318 + 0.09 * Math.cos(a), z + 0.046], 0.009, metal);
    }
  }
  select(moving && style === 1 && !cargo ? moving.fork : m);
  if (cargo || style === 1) {
    const x = cargo ? 0.51 : 0.636,
      y = cargo ? 0.383 : 0.735,
      w = cargo ? 0.622 : 0.297,
      d = cargo ? 0.588 : 0.324;
    if (cargo) {
      rod([crank, 0.313, z], [0.68, 0.342, z], 0.032, iron);
      rod([0.68, 0.342, z], [front - 0.05, 0.5, z], 0.026, iron);
    }
    box(x, y, z, w, 0.03, d, iron);
    for (const s of sides) {
      for (const e of sides)
        box(x + s * (w / 2 - 0.022), y + 0.114, z + e * (d / 2 - 0.021), 0.027, 0.255, 0.027, iron);
      for (let i = 0; i < 4; i++) {
        const c = i % 2 ? '#a8774e' : '#bf915c';
        box(x, y + 0.046 + i * 0.059, z + d * 0.49 * s, w, 0.046, 0.017, c, finish.wood);
        box(x + w * 0.49 * s, y + 0.046 + i * 0.059, z, 0.017, 0.046, d, c, finish.wood);
      }
    }
  } else if (style === 2) {
    box(rear, 0.801, z, 0.263, 0.083, 0.237, '#497882');
    box(rear - 0.114, 0.925, z, 0.052, 0.33, 0.239, '#497882');
    for (const s of sides) rod([rear - 0.081, 1.034, z + s * 0.066], [rear + 0.049, 0.853, z + s * 0.024], 0.013, iron);
  }
}
