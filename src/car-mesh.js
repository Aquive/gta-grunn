import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MODEL_DIMS, WHEEL_SPEC } from './lib/carModels.js';
import { fpsOpt } from './lib/fpsOpt.js';
import { vehiclesV2 } from './lib/vehicleLook.js';
import { probeAware } from './carMaterials.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Lokaal: -z = voor, +z = achter, y omhoog.
// Personenauto's: generieke, merkloze carrosserieën naar het NL-wagenpark (zie lib/carModels.js). Elke vorm is een
// zijprofiel (met wielkasten) dat met afgeronde randen (bevel) over de breedte geëxtrudeerd wordt, plus een smallere,
// naar boven toe versmallende cabine; neus en kont lopen in bovenaanzicht iets in. Gladde normalen, lage polycount.
export const PASSENGER_CAR_KINDS = ['city', 'hatchback', 'ev', 'suv', 'wagon', 'sedan', 'mpv', 'sport', 'taxi'];
export const CAR_KINDS = [...PASSENGER_CAR_KINDS, 'bestelbus', 'bus'];
// Alleen voor de politie (src/police-mesh.js): bestelbus-carrosserie in personenautostijl (Transporter/Vito-klasse). Niet in het verkeer.
export const POLICE_ONLY_KINDS = ['transporter'];
const EXTRA_DIMS = { transporter: { length: 5.0, width: 1.96 } };

// H dakhoogte, belt raamlijn, nose bovenkant neus, clear bodemvrijheid, R wielstraal, axleF/axleR as vanaf voor/achter,
// hood motorkap tot voorruitvoet, aRun horizontale lengte voorruit, roofEnd/rearBase einde dak/cabinevoet vanaf achter,
// shoulder schouder per kant, tumble versmalling cabine naar het dak, door voordeurlengte.
const PROFILES = {
  city: { color: '#3d6198', H: 1.49, belt: 0.93, nose: 0.7, clear: 0.27, R: 0.3, axleF: 0.62, axleR: 0.55, hood: 0.66, aRun: 0.8, roofEnd: 0.4, rearBase: 0.08, door: 0.98 },
  hatchback: { color: '#c4302b', H: 1.46, belt: 0.94, nose: 0.7, clear: 0.27, R: 0.32, axleF: 0.8, axleR: 0.68, hood: 0.92, aRun: 0.86, roofEnd: 0.44, rearBase: 0.1, door: 1.0 },
  ev: { color: '#e8eae8', H: 1.56, belt: 1.0, nose: 0.72, clear: 0.28, R: 0.34, axleF: 0.78, axleR: 0.7, hood: 0.8, aRun: 1.02, roofEnd: 0.46, rearBase: 0.12, door: 1.02, closedGrille: true, darkRims: true, lightBar: true },
  suv: { color: '#7f8489', H: 1.62, belt: 1.06, nose: 0.84, clear: 0.36, R: 0.36, axleF: 0.86, axleR: 0.8, hood: 1.0, aRun: 0.84, roofEnd: 0.36, rearBase: 0.12, door: 1.02, rails: true, cladding: true, lightBar: true },
  wagon: { color: '#1f3556', H: 1.48, belt: 0.96, nose: 0.7, clear: 0.27, R: 0.33, axleF: 0.9, axleR: 1.0, hood: 1.12, aRun: 0.86, roofEnd: 0.2, rearBase: 0.08, door: 1.05, rails: true },
  sedan: { color: '#16171a', H: 1.44, belt: 0.95, nose: 0.69, clear: 0.27, R: 0.33, axleF: 0.9, axleR: 0.98, hood: 1.15, aRun: 0.86, roofEnd: 1.25, rearBase: 0.9, door: 1.05 },
  mpv: { color: '#e8eae8', H: 1.82, belt: 1.02, nose: 0.82, clear: 0.32, R: 0.34, axleF: 0.82, axleR: 0.86, hood: 0.76, aRun: 0.68, roofEnd: 0.08, rearBase: 0.04, door: 1.0, shoulder: 0.05, tumble: 0.05, noseTaper: 0.06, cladding: true },
  sport: { color: '#ef8b18', H: 1.27, belt: 0.82, nose: 0.58, clear: 0.2, R: 0.35, axleF: 0.95, axleR: 0.85, hood: 1.35, aRun: 0.95, roofEnd: 1.05, rearBase: 0.36, door: 1.15, tumble: 0.15, darkRims: true, spoiler: true },
  transporter: { color: '#f4f4f2', H: 1.98, belt: 1.12, nose: 0.9, clear: 0.3, R: 0.36, axleF: 0.95, axleR: 0.95, hood: 0.95, aRun: 0.78, roofEnd: 0.03, rearBase: 0.02, door: 1.0, shoulder: 0.04, tumble: 0.03, noseTaper: 0.05, cladding: true },
  taxi: { color: '#141518', H: 1.48, belt: 0.96, nose: 0.7, clear: 0.27, R: 0.33, axleF: 0.9, axleR: 1.0, hood: 1.12, aRun: 0.86, roofEnd: 0.2, rearBase: 0.08, door: 1.05, rails: false, sign: true },
};

/** @param {string} kind  carrosserie uit CAR_KINDS; @param {{color?: string}} [opts]  lakkleur (standaard per soort) */
export function createCarMesh(kind = 'hatchback', opts = {}) {
  if (kind === 'bestelbus' || kind === 'bus') return createBigVehicle(kind);
  return createPassengerCar(PASSENGER_CAR_KINDS.includes(kind) || POLICE_ONLY_KINDS.includes(kind) ? kind : 'hatchback', opts);
}

// Bestelbus (4,8 m lang, 2,0 m hoge bak, wit) en Qbuzz-stadsbus (12 x 2,5 x 3,2 m, geel).
function createBigVehicle(kind) {
  const bus = kind === 'bus';
  const L = bus ? 12 : 4.8, W = bus ? 2.5 : 1.9, H = bus ? 3.2 : 2.0, y0 = 0.45;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const paint = new THREE.MeshStandardMaterial({ color: bus ? '#f2c200' : '#f4f4f2', metalness: 0.2, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: bus ? '#111111' : '#1b2a3a', metalness: 0.5, roughness: 0.25 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.9 });
  const rim = new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 0.5, roughness: 0.4 });
  const head = new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#fff4c8', emissiveIntensity: 0.8 });
  const tail = new THREE.MeshStandardMaterial({ color: '#b30000', emissive: '#ff1a1a', emissiveIntensity: 0.8 });
  const box = (w, h, d, m, x, y, z, shadow = false) => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    e.position.set(x, y, z); e.castShadow = shadow; body.add(e);
    if (m === paint) e.userData.carPart = 'paint'; // lak krijgt de instance-kleur als hij geparkeerd wordt
    return e;
  };
  box(W, H - y0, L, paint, 0, y0 + (H - y0) / 2, 0, true);
  if (bus) {
    box(W + 0.02, 0.9, L - 0.6, dark, 0, 2.2, 0); // zwarte raamband
    box(W - 0.2, 0.9, 0.05, dark, 0, 2.2, -L / 2 - 0.01); // voorruit
  } else {
    box(W - 0.1, 0.7, 0.05, dark, 0, 1.45, -L / 2 - 0.01); // voorruit
    box(W + 0.02, 0.5, 1.2, dark, 0, 1.45, -L / 2 + 0.9);  // zijruiten cabine
  }
  for (const sx of [-1, 1]) {
    box(0.3, 0.15, 0.05, head, sx * (W / 2 - 0.35), 0.75, -L / 2 - 0.02);
    box(0.3, 0.15, 0.05, tail, sx * (W / 2 - 0.35), 0.75, L / 2 + 0.02);
  }
  const doorPivots = new Map();
  const doorLength = bus ? 1.05 : 0.9, doorHeight = bus ? 1.8 : 1.25;
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * (W / 2 + 0.012), 0, -L / 2 + 0.72);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.055, doorHeight, doorLength), paint);
    panel.position.set(side * 0.018, y0 + doorHeight / 2, doorLength / 2);
    panel.castShadow = true;
    panel.userData.carPart = 'paint';
    pivot.add(panel); body.add(pivot);
    doorPivots.set(side < 0 ? 'left' : 'right', pivot);
  }
  const spec = WHEEL_SPEC[kind], wr = spec.radius;
  const tireGeo = new THREE.CylinderGeometry(wr, wr, 0.3, 16), rimGeo = new THREE.CylinderGeometry(wr * 0.6, wr * 0.6, 0.31, 8);
  const wheels = [];
  const axles = bus ? [-3.1, 3.6] : [-spec.wheelbase / 2, spec.wheelbase / 2];
  for (const sx of [-1, 1]) for (const az of axles) {
    const pivot = new THREE.Group(); pivot.position.set(sx * (bus ? W / 2 - 0.12 : spec.track), wr, az);
    const roll = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, rubber), r = new THREE.Mesh(rimGeo, rim);
    tire.rotation.z = r.rotation.z = Math.PI / 2; tire.castShadow = true; tire.userData.carPart = r.userData.carPart = 'wheel';
    roll.add(tire, r); pivot.add(roll); body.add(pivot);
    wheels.push({ pivot, roll, front: az === axles[0], wr });
  }
  // Geen koplampbundels of spotlights (gebruikerswens); setLights blijft voor de daycycle-API.
  const setLights = () => {};
  const setDoor = (side = 'left', amount = 0) => {
    const pivot = doorPivots.get(side);
    if (pivot) pivot.rotation.y = (side === 'left' ? -1 : 1) * clamp(amount, 0, 1) * 1.12;
  };
  function update(car, dt) {
    if (!(dt > 0)) return;
    const k = 1 - Math.exp(-dt * 6);
    body.rotation.z += (car.steer * Math.min(Math.abs(car.speed) / 28, 1) * 0.03 - body.rotation.z) * k;
    for (const w of wheels) {
      if (w.front) w.pivot.rotation.y = -car.steer;
      w.roll.rotation.x -= (car.speed * dt) / w.wr;
    }
  }
  return { group, update, setLights, setDoor, kind, color: `#${paint.color.getHexString()}` };
}

const GLASS_V2 = '#0b1218';

/**
 * Velg met vijf spaken (langs de x-as, beide zijden): velgrand (open cilinder), spaken en naaf (lichtmetaal), plus
 * een donkere schotel erachter (zie je tussen de spaken door). Eén keer per carrosserie gebouwd.
 */
export function spokeRimGeometry(R) {
  const parts = [], rr = R * 0.64, w = 0.2;
  const barrel = new THREE.CylinderGeometry(rr, rr, w, 12, 1, true); barrel.rotateZ(Math.PI / 2); parts.push(barrel);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) { // vijf spaken per kant (elke kant kan de buitenkant zijn)
      const b = new THREE.BoxGeometry(0.03, rr * 0.86, 0.05);
      b.translate(0, rr * 0.47, 0); b.rotateX((k / 5) * Math.PI * 2); b.translate(s * (w / 2 + 0.004), 0, 0);
      parts.push(b);
    }
    parts.push(new THREE.CylinderGeometry(rr * 0.22, rr * 0.25, 0.03, 6).rotateZ(Math.PI / 2).translate(s * (w / 2 + 0.006), 0, 0)); // naaf
  }
  for (const g of parts) for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  const rim = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  const dish = new THREE.CylinderGeometry(rr * 0.97, rr * 0.97, w - 0.02, 10); dish.rotateZ(Math.PI / 2);
  return { rim, dish };
}

/** Volledige profielmaat per soort: PROFILES + afmetingen uit MODEL_DIMS. */
export function carProfile(kind) {
  const p = PROFILES[kind] ?? PROFILES.hatchback;
  const d = MODEL_DIMS[kind] ?? EXTRA_DIMS[kind] ?? MODEL_DIMS.hatchback;
  const w = WHEEL_SPEC[kind] ?? WHEEL_SPEC.hatchback;
  // wielmaten uit WHEEL_SPEC (lib/carModels.js); de achteras volgt uit de wielbasis
  return { shoulder: 0.09, tumble: 0.1, noseTaper: 0.1, ...p, L: d.length, W: d.width, R: w.radius, clear: w.clear, axleR: d.length - p.axleF - w.wheelbase, track: w.track };
}

/** Punten [x, y, r] (r = afrondingsstraal van die hoek) naar een Shape met kwadratische afrondingen. */
function roundedShape(pts) {
  const shape = new THREE.Shape();
  const n = pts.length;
  const corner = (i) => {
    const [x, y, r] = pts[i];
    if (!r) return { a: [x, y], b: [x, y], c: [x, y] };
    const [px, py] = pts[(i - 1 + n) % n], [nx, ny] = pts[(i + 1) % n];
    const l0 = Math.hypot(px - x, py - y), l1 = Math.hypot(nx - x, ny - y);
    const r0 = Math.min(r, l0 / 2), r1 = Math.min(r, l1 / 2);
    return { a: [x + (px - x) / l0 * r0, y + (py - y) / l0 * r0], c: [x, y], b: [x + (nx - x) / l1 * r1, y + (ny - y) / l1 * r1] };
  };
  const cs = pts.map((_, i) => corner(i));
  shape.moveTo(...cs[0].b);
  for (let i = 1; i <= n; i++) {
    const c = cs[i % n];
    shape.lineTo(...c.a);
    if (c.a[0] !== c.b[0] || c.a[1] !== c.b[1]) shape.quadraticCurveTo(...c.c, ...c.b);
  }
  return shape;
}

/** Wielkast als boog boven de as (punten van achter naar voor of omgekeerd, in looprichting van de onderrand). */
function archPoints(z, p, segs = 7) {
  const R = p.R + 0.07, out = [];
  out.push([z - R, p.clear, 0]);
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI - (i / segs) * Math.PI;
    out.push([z + Math.cos(a) * R, p.R + Math.sin(a) * R, 0]);
  }
  out.push([z + R, p.clear, 0]);
  return out;
}

/** Zijprofiel onderbak (z = lengte, y = hoogte), tegen de klok in: onderrand naar achter, kont, dek/motorkap, neus. */
function lowerProfile(p) {
  const zf = -p.L / 2, zr = p.L / 2, c = p.clear, belt = p.belt, nose = p.nose;
  const cowl = zf + p.hood;
  return [
    [zf + 0.05, c, 0.14],
    ...archPoints(zf + p.axleF, p),
    ...archPoints(zr - p.axleR, p),
    [zr, c, 0.16],
    [zr, belt - 0.04, 0.14],
    [zr - 0.25, belt + 0.01, 0],
    [cowl + 0.05, belt, 0],
    [cowl - p.hood * 0.45, belt - (belt - nose) * 0.3, 0.25],
    [zf + 0.04, nose, 0.17],
    [zf - 0.01, c + 0.2, 0.12],
  ];
}

/** Cabine (z, y): voet voor, voet achter, dak achter, dak voor. */
function cabinQuad(p) {
  const zf = -p.L / 2, zr = p.L / 2, base = p.belt - 0.03;
  return [[zf + p.hood - 0.02, base], [zr - p.rearBase, base], [zr - p.roofEnd, p.H], [zf + p.hood + p.aRun, p.H]];
}

/** Verkleint een convexe, tegen de klok in lopende polygoon met per rand een eigen inspringing. */
function insetPolygon(pts, d) {
  const n = pts.length, lines = [];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n];
    const l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l;
    lines.push({ px: ax + nx * d[i], py: ay + ny * d[i], dx: (bx - ax) / l, dy: (by - ay) / l });
  }
  return lines.map((l1, i) => {
    const l0 = lines[(i - 1 + n) % n];
    const den = l0.dx * l1.dy - l0.dy * l1.dx;
    const t = ((l1.px - l0.px) * l1.dy - (l1.py - l0.py) * l1.dx) / den;
    return [l0.px + l0.dx * t, l0.py + l0.dy * t];
  });
}

/** Snijdt een polygoon af op z ≤ cut (keep < 0) of z ≥ cut (keep > 0). */
function clipZ(pts, cut, keep) {
  const inside = (q) => (keep < 0 ? q[0] <= cut : q[0] >= cut);
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) { const t = (cut - a[0]) / (b[0] - a[0]); out.push([cut, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

/** Vlakke polygoon (z, y) op x, met de normaal naar `side` (±1). */
function sidePolygon(pts, x, side) {
  const tris = THREE.ShapeUtils.triangulateShape(pts.map(([z, y]) => new THREE.Vector2(z, y)), []);
  const pos = [];
  for (const [a, b, c] of tris) {
    const [A, B, C] = [pts[a], pts[b], pts[c]];
    // x-component van (B-A)×(C-A) met punten (x, y, z): dyB*dzC - dzB*dyC
    const nx = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
    const order = Math.sign(nx) === side ? [A, B, C] : [A, C, B];
    for (const q of order) pos.push(x, q[1], q[0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Vierhoek (vier punten [x, y, z], rondgaand) met de normaal in de richting van `n`. */
function quadGeo(q, n) {
  const v = q.map((a) => new THREE.Vector3(...a));
  const nrm = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0]));
  const order = nrm.dot(new THREE.Vector3(...n)) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => q[i]), 3));
  g.computeVertexNormals();
  return g;
}

/** Bevelde extrusie van een zijprofiel over breedte `width` (x gecentreerd); de profielrand blijft exact de omtrek. */
function extrudeProfile(shape, width, bevel, segs = 3) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, width - 2 * bevel), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel,
    bevelSegments: 2, curveSegments: segs,
  });
  g.rotateY(-Math.PI / 2); // profiel-x -> wereld-z, extrusie -> wereld -x
  g.translate(width / 2 - bevel, 0, 0);
  return g;
}

/** Gladde normalen: dubbele hoekpunten samenvoegen (alleen positie), daarna opnieuw berekenen. */
function smooth(geo) {
  for (const k of Object.keys(geo.attributes)) if (k !== 'position') geo.deleteAttribute(k);
  const g = mergeVertices(geo, 1e-4);
  g.computeVertexNormals();
  return g;
}

/** Bovenaanzicht: neus en kont lopen in, de cabine versmalt naar het dak (tumblehome). */
function warp(geo, p) {
  const pos = geo.attributes.position, zf = -p.L / 2, zr = p.L / 2;
  const cl = (v) => Math.min(1, Math.max(0, v));
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i);
    const tf = cl((zf + 0.8 - z) / 0.8), tr = cl((z - (zr - 0.5)) / 0.5), th = cl((y - p.belt) / (p.H - p.belt));
    pos.setX(i, pos.getX(i) * (1 - p.noseTaper * tf * tf) * (1 - 0.05 * tr * tr) * (1 - p.tumble * th));
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  return geo;
}

function createPassengerCar(kind, opts = {}) {
  const p = carProfile(kind);
  const { L, W, R } = p;
  const zf = -L / 2, zr = L / 2;
  const group = new THREE.Group();
  const body = new THREE.Group(); // roteert voor rol/pitch; group krijgt positie + heading van main.js
  group.add(body);

  const v2 = vehiclesV2(); // nieuw uiterlijk (clearcoat, getinte ruiten, spaakvelgen, lampunits, contactschaduw); ?voertuigen=0 = oud
  const mat = {
    paint: v2 ? new THREE.MeshPhysicalMaterial({ color: opts.color ?? p.color, metalness: 0.3, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.07 })
      : new THREE.MeshStandardMaterial({ color: opts.color ?? p.color, metalness: 0.35, roughness: 0.38 }),
    glass: v2 ? new THREE.MeshStandardMaterial({ color: GLASS_V2, metalness: 0.15, roughness: 0.04, envMapIntensity: 1.6 })
      : new THREE.MeshStandardMaterial({ color: '#1a2633', metalness: 0.6, roughness: 0.15 }),
    reflector: new THREE.MeshStandardMaterial({ color: '#d9dde0', metalness: 0.9, roughness: 0.12 }),
    shade: new THREE.MeshBasicMaterial({ color: '#000000' }),
    rubber: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.9 }),
    rim: new THREE.MeshStandardMaterial({ color: p.darkRims ? '#3a3d42' : '#c3c7cc', metalness: 0.6, roughness: 0.35 }),
    trim: new THREE.MeshStandardMaterial({ color: '#232428', roughness: 0.75 }),
    well: new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: 1 }),
    head: new THREE.MeshStandardMaterial({ color: '#f4f1e4', emissive: '#fff4c8', emissiveIntensity: 0.8 }),
    tail: new THREE.MeshStandardMaterial({ color: '#a50f0f', emissive: '#ff1a1a', emissiveIntensity: 0.6 }),
    sign: new THREE.MeshStandardMaterial({ color: '#fff3b0', emissive: '#ffc928', emissiveIntensity: 0.35, roughness: 0.7 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#a9adb2', metalness: 0.7, roughness: 0.3 }),
  };
  if (v2) { probeAware(mat.paint); probeAware(mat.glass); } // ?spiegel=2: echte omgeving in lak en ruiten (src/carProbe.js)
  const add = (geo, material, part = 'detail', parent = body, shadow = false) => {
    const m = new THREE.Mesh(geo, material);
    m.userData.carPart = part;
    m.castShadow = shadow;
    parent.add(m);
    return m;
  };
  const boxGeo = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const box = (w, h, d, material, x, y, z, part = 'detail') => add(warp(boxGeo(w, h, d, x, y, z), p), material, part);

  // Onderbak en cabine: geëxtrudeerde zijprofielen met afgeronde randen.
  add(smooth(warp(extrudeProfile(roundedShape(lowerProfile(p)), W, 0.11), p)), mat.paint, 'paint', body, true);
  const cq = cabinQuad(p);
  const cabinW = W - 2 * p.shoulder, cabBevel = 0.08;
  const cabinShape = roundedShape([[...cq[0], 0], [...cq[1], 0.06], [...cq[2], 0.16], [...cq[3], 0.14]]);
  add(smooth(warp(extrudeProfile(cabinShape, cabinW, cabBevel, 4), p)), mat.paint, 'paint', body, true);

  // Ruiten: zijruiten (voor/achter, B-stijl ertussen), voorruit en achterruit iets buiten het cabinevlak.
  const win = insetPolygon(cq, [0.07, 0.12, 0.11, 0.12]);
  const doorFront = zf + p.hood + p.aRun * 0.3;
  const bPillar = doorFront + p.door;
  const frontWin = clipZ(win, bPillar - 0.04, -1), rearWin = clipZ(win, bPillar + 0.04, 1);
  for (const side of [-1, 1]) {
    for (const poly of [frontWin, rearWin]) if (poly.length >= 3) add(warp(sidePolygon(poly, side * (cabinW / 2 + 0.006), side), p), mat.glass);
  }
  const slopeGlass = (a, b, inset) => {
    const dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy);
    const nz = -dy / l, ny = dz / l; // naar buiten (voor: vooruit-omhoog, achter: achteruit-omhoog)
    const off = 0.012, hw = cabinW / 2 - cabBevel - 0.02;
    const at = (t) => [a[0] + dz * t + nz * off, a[1] + dy * t + ny * off];
    const [z0, y0] = at(inset / l), [z1, y1] = at(1 - inset / l);
    add(warp(quadGeo([[-hw, y0, z0], [hw, y0, z0], [hw, y1, z1], [-hw, y1, z1]], [0, ny, nz]), p), mat.glass);
  };
  slopeGlass(cq[0], cq[3], 0.06); // voorruit
  slopeGlass(cq[2], cq[1], 0.06); // achterruit

  // Wielkasten donker (anders kijk je door de kast heen), wielen.
  const extra = { trim: [], reflector: [] };
  const wells = [];
  for (const az of [zf + p.axleF, zr - p.axleR]) {
    const top = p.R + p.R + 0.07 - 0.01;
    wells.push(boxGeo(W - 0.36, top - p.clear, 2 * (p.R + 0.07) - 0.06, 0, (top + p.clear) / 2, az));
  }
  for (const g of wells) { g.deleteAttribute('uv'); }
  add(mergeGeometries(wells.map((g) => (g.index ? g.toNonIndexed() : g))), mat.well);
  // contactschaduw (nieuw uiterlijk): mat zwart vlak onder de bodem, binnen de omtrek (carPart 'shade': politie slaat hem over)
  if (v2) add(new THREE.PlaneGeometry(W - 0.34, L - 0.9).rotateX(-Math.PI / 2).translate(0, 0.025, 0), mat.shade, 'shade');

  // Neus: koplampen, grille/luchthapper (EV: dichte neus met lichtbalk).
  const lampY = p.nose - 0.12;
  for (const sx of [-1, 1]) {
    box(0.36, 0.1, 0.1, mat.head, sx * (W / 2 - 0.27), lampY, zf + 0.05);
    box(0.32, 0.13, 0.1, mat.tail, sx * (W / 2 - 0.24), p.belt - 0.17, zr - 0.04);
    if (v2) { // lampunits: donkere behuizing met chromen reflectoren (koplamp), reflectorstrip (achter); per materiaal samengevoegd
      extra.trim.push(warp(boxGeo(0.4, 0.13, 0.08, sx * (W / 2 - 0.27), lampY, zf + 0.07), p));
      for (const dx of [-0.08, 0.08]) extra.reflector.push(warp(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10).rotateX(Math.PI / 2).translate(sx * (W / 2 - 0.27) + dx, lampY, zf - 0.001), p));
      extra.reflector.push(warp(boxGeo(0.3, 0.025, 0.02, sx * (W / 2 - 0.24), p.belt - 0.12, zr + 0.012), p));
    }
  }
  if (v2) { // één mesh per materiaal (speler-auto = losse meshes: zo +2 draw calls i.p.v. +15)
    const flat = (gs) => mergeGeometries(gs.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal'].includes(k)) n.deleteAttribute(k); return n; }));
    add(flat(extra.trim), mat.trim);
    add(flat(extra.reflector), mat.reflector);
  }
  if (p.lightBar) box(W - 0.75, 0.035, 0.06, p.closedGrille ? mat.head : mat.tail, 0, p.closedGrille ? lampY + 0.05 : p.belt - 0.13, p.closedGrille ? zf + 0.04 : zr - 0.02);
  if (!p.closedGrille) box(0.62, 0.13, 0.06, mat.trim, 0, lampY - 0.03, zf + 0.04);
  box(W * (p.closedGrille ? 0.4 : 0.56), p.closedGrille ? 0.06 : 0.12, 0.06, mat.trim, 0, p.clear + 0.17, zf + 0.03); // onderste luchtinlaat
  box(W * 0.62, 0.1, 0.06, mat.trim, 0, p.clear + 0.1, zr - 0.02); // diffuser achter
  if (p.cladding) {
    // donkere dorpels tussen de wielkasten (crossover/bestel-look)
    const a = zf + p.axleF + p.R + 0.07, b = zr - p.axleR - p.R - 0.07;
    box(W + 0.012, 0.12, b - a, mat.trim, 0, p.clear + 0.06, (a + b) / 2);
  }
  // Spiegels (lak), dakrails, spoiler, taxi-daklicht.
  for (const sx of [-1, 1]) box(0.2, 0.11, 0.1, mat.paint, sx * (W / 2 + 0.05), p.belt + 0.06, zf + p.hood + 0.14, 'paint');
  if (p.rails) {
    const a = cq[3][0] + 0.12, b = cq[2][0] - 0.06;
    for (const sx of [-1, 1]) box(0.045, 0.045, b - a, mat.chrome, sx * (cabinW / 2 - 0.16), p.H + 0.02, (a + b) / 2);
  }
  if (p.spoiler) box(W * 0.8, 0.04, 0.2, mat.trim, 0, p.belt + 0.06, zr - 0.15);
  if (p.sign) box(0.62, 0.2, 0.28, mat.sign, 0, p.H + 0.1, -0.1);

  // Afzonderlijke voordeuren. De carrosserie erachter blijft dicht zodat er nooit een gat zichtbaar wordt; het deurblad
  // en de ruit draaien rond de voorste stijl naar buiten.
  const doorPivots = new Map();
  const doorLo = p.clear + 0.16, doorHi = p.belt - 0.09;
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    const px = side * (W / 2 + 0.008);
    pivot.position.set(px, 0, doorFront);
    const panel = add(boxGeo(0.03, doorHi - doorLo, p.door, side * 0.015, (doorLo + doorHi) / 2, p.door / 2), mat.paint, 'paint', pivot, true);
    panel.userData.carPart = 'paint';
    if (frontWin.length >= 3) {
      const g = warp(sidePolygon(frontWin, side * (cabinW / 2 + 0.014), side), p);
      g.translate(-px, 0, -doorFront);
      add(g, mat.glass, 'detail', pivot);
    }
    body.add(pivot);
    doorPivots.set(side < 0 ? 'left' : 'right', pivot);
  }

  function setDoor(side = 'left', amount = 0) {
    const pivot = doorPivots.get(side);
    if (!pivot) return;
    const direction = side === 'left' ? -1 : 1;
    pivot.rotation.y = direction * clamp(amount, 0, 1) * 1.18;
  }

  // Koplampen: geen lichtbundels of spotlights; alleen de lampjes zelf lichten 's nachts op (mat.head emissive).
  /** level 0..1 (of boolean): 's nachts aan. */
  function setLights(level) {
    const l = Math.min(1, Math.max(0, Number(level) || 0));
    if (mat.head.emissive) mat.head.emissiveIntensity = 0.2 + 1.8 * l;
  }

  // Wielen: pivot (sturen) -> roll (rollen) -> band + velg (+ naaf)
  let tireGeo = new THREE.CylinderGeometry(R, R, 0.21, 14);
  const rimGeo = new THREE.CylinderGeometry(R * 0.64, R * 0.64, 0.215, 10);
  const { rim: spokeRim, dish: rimDish } = v2 ? spokeRimGeometry(R) : {};
  if (v2) { // donkere velgschotel achter de spaken: in de bandgeometrie (zelfde donkere kleur, geen extra mesh)
    const d = rimDish.clone().rotateZ(-Math.PI / 2); d.deleteAttribute('uv');
    const t = tireGeo.toNonIndexed(); t.deleteAttribute('uv');
    tireGeo = mergeGeometries([t, d.toNonIndexed()]);
  }
  const wheels = [];
  for (const sx of [-1, 1]) {
    for (const az of [zf + p.axleF, zr - p.axleR]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * p.track, R, az);
      const roll = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, mat.rubber);
      tire.userData.tireRadius = R; // band (bij het nieuwe uiterlijk samengevoegd met de velgschotel, dus geen CylinderGeometry meer)
      const rim = new THREE.Mesh(v2 ? spokeRim : rimGeo, mat.rim);
      tire.rotation.z = Math.PI / 2;
      if (!v2) rim.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      tire.userData.carPart = rim.userData.carPart = 'wheel';
      roll.add(tire, rim);

      pivot.add(roll);
      body.add(pivot);
      wheels.push({ pivot, roll, front: az < 0 });
    }
  }

  let prevSpeed = 0, accel = 0, sampleT = 0;
  function update(car, dt) {
    if (!(dt > 0)) return;
    const k = 1 - Math.exp(-dt * 8);
    sampleT += dt;
    if (sampleT >= 1 / 60) { // versnelling hoogstens eens per fysica-stap meten: stabiel bij frame-jitter
      accel = (car.speed - prevSpeed) / sampleT;
      prevSpeed = car.speed;
      sampleT = 0;
    }
    const pitchT = clamp(accel * 0.004, -0.05, 0.05);
    const rollT = car.steer * Math.min(Math.abs(car.speed) / 28, 1) * 0.06;
    body.rotation.x += (pitchT - body.rotation.x) * k;
    body.rotation.z += (rollT - body.rotation.z) * k;
    for (const w of wheels) {
      if (w.front) w.pivot.rotation.y = -car.steer; // steer > 0 = rechtsaf; +rotation.y draait de voorkant naar links
      w.roll.rotation.x -= (car.speed * dt) / R; // -z is voor: vooruit rolt de bovenkant naar voren
    }
  }

  return { group, update, setLights, setDoor, kind, color: `#${mat.paint.color.getHexString()}` };
}

/**
 * Speler-automesh die van carrosserie kan wisselen (andere auto's gebruiken): vaste `group` als houder, alle aanroepen
 * (update/setLights/setDoor) gaan naar het actuele model. setKind(kind, color) bouwt het nieuwe model.
 */
export function createSwappableCarMesh(kind = 'hatchback', color = undefined) {
  const group = new THREE.Group();
  let inner = null, light = 0;
  const api = {
    group,
    get kind() { return inner.kind; },
    get color() { return inner.color ?? null; },
    setKind(nextKind, nextColor) {
      if (inner) {
        group.remove(inner.group);
        inner.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose?.(); } });
      }
      inner = createCarMesh(nextKind, nextColor ? { color: nextColor } : {});
      if (fpsOpt()) mergeStaticParts(inner.group); // speler-auto: ~30 → ~12 draw calls, zelfde geometrie en materialen
      inner.setLights?.(light);
      group.add(inner.group);
    },
    update(car, dt) { inner.update(car, dt); },
    setLights(level) { light = level; inner.setLights?.(level); },
    setDoor(side, amount) { inner.setDoor?.(side, amount); },
  };
  api.setKind(kind, color);
  return api;
}

/**
 * Voegt per ouder de losse, kinderloze meshes met hetzelfde materiaal (en dezelfde schaduwinstellingen en
 * attributen) samen tot één mesh: hun lokale transformatie wordt in de geometrie gebakken. Beweegbare delen
 * (deuren, wielen) zitten onder hun eigen pivot-groep en blijven dus apart. Alleen voor losse modellen
 * (speler-auto); verkeer en politie voegen zelf samen via traffic.js/police-mesh.js.
 */
export function mergeStaticParts(root) {
  const parents = [];
  root.traverse((o) => { if (o.children.length > 1) parents.push(o); });
  for (const parent of parents) {
    const groups = new Map();
    for (const c of parent.children) {
      if (!c.isMesh || c.children.length || Array.isArray(c.material) || c.isInstancedMesh || c.isSkinnedMesh) continue;
      const g = c.geometry;
      const sig = [c.material.uuid, c.castShadow, c.receiveShadow, c.visible, c.renderOrder, g.index ? 'i' : 'n', Object.keys(g.attributes).sort().join(','), g.morphAttributes && Object.keys(g.morphAttributes).length].join('|');
      if (!groups.has(sig)) groups.set(sig, []);
      groups.get(sig).push(c);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const geos = list.map((m) => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); });
      const merged = mergeGeometries(geos);
      for (const g of geos) g.dispose();
      if (!merged) continue;
      const first = list[0];
      const m = new THREE.Mesh(merged, first.material);
      m.castShadow = first.castShadow; m.receiveShadow = first.receiveShadow; m.renderOrder = first.renderOrder;
      m.userData = { ...first.userData };
      m.name = first.name;
      for (const c of list) parent.remove(c);
      parent.add(m);
    }
  }
  return root;
}
