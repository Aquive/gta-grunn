// Tokkelbaan (leuven.site zipline.ts + zipMotion.ts, MIT, Copyright (c) 2026 Living Boston contributors), aangepast voor
// GTA Grunn: geometrie met samengevoegde dozen/cilinders (geen streetModel), route/plek uit lib/zipSpots.js, de rit loopt
// via de vaste stap van main.js (`step` i.p.v. onFoot.step), het personage hangt met IK (riderPose.hang).
// E bij de voet van de toren = opklimmen en rijden; de rit gaat vanzelf (zoals in Leuven), aan het eind sta je weer.
// Statisch: 1 draw call (toren, kabel, eindpaal); de loopwagen met handgreep: 1 draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cableY, hangingPose } from './lib/zipMotion.js';
import { ZIP_SPOTS, routeFor, DECK_HEIGHT } from './lib/zipSpots.js';
import { createRiderPose } from './riderPose.js';

const COLORS = { wood: 0x8a6a45, steel: 0x9aa9ad, ochre: 0xf5a928, red: 0xc7552e, rubber: 0x202732, cable: 0x3a4044 };
const CLIMB_TIME = 1.5; // s opklimmen langs de ladder
const MOUNT_RANGE = 2.2;
const smooth = (x) => x * x * (3 - 2 * x);

function piece(geometry, color, matrix) {
  const g = geometry.clone().applyMatrix4(matrix);
  const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.deleteAttribute('uv');
  return g;
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
/** Doos met middelpunt (x,y,z), maten (w,h,d) in het lokale frame (yaw om Y, +z = rijrichting, oorsprong = origin). */
function box(parts, origin, yaw, lx, ly, lz, w, h, d, color) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(origin),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(w, h, d));
  parts.push(piece(boxGeo, color, m));
}
/** Cilinder tussen twee wereldpunten. */
function rod(parts, a, b, r, color) {
  const dir = b.clone().sub(a), len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  parts.push(piece(cylGeo, color, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(r, len, r))));
}

function buildStatic(spot, route, floor) {
  const parts = [];
  const yaw = route.heading + Math.PI; // lokale +z = rijrichting
  const fwd = new THREE.Vector3(-Math.sin(route.heading), 0, -Math.cos(route.heading));
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const at = (p, lx, lz) => new THREE.Vector3(p.x, 0, p.z).addScaledVector(right, lx).addScaledVector(fwd, lz);
  const post = (p, lx, lz, top, r = 0.07, color = COLORS.wood) => {
    const base = at(p, lx, lz); base.y = floor(base.x, base.z) - 0.05;
    const t = base.clone(); t.y = top;
    rod(parts, base, t, r, color);
  };
  const s = route.start, f = route.finish;
  const deckY = route.height;                // voethoogte op het startdek
  const topY = deckY + cableY + 0.3;         // bovenligger waar de kabel aan hangt
  // startdek (1,9 × 1,9 m), vier palen, leuning aan de zijkanten en achter, ladder aan de achterkant
  for (const lx of [-0.9, 0.9]) for (const lz of [-1.9, -0.0]) post(s, lx, lz, lx === -0.9 || lz === 0 ? topY : deckY + 1.0, 0.075);
  const deckC = at(s, 0, -0.95); deckC.y = deckY - 0.06;
  box(parts, deckC, yaw, 0, 0, 0, 1.9, 0.1, 1.9, COLORS.wood);
  for (const lx of [-0.9, 0.9]) { const c = at(s, lx, -0.95); c.y = deckY + 0.9; box(parts, c, yaw, 0, 0, 0, 0.06, 0.07, 1.9, COLORS.wood); }
  { const c = at(s, 0, -1.9); c.y = deckY + 0.9; box(parts, c, yaw, 0, 0, 0, 1.9, 0.07, 0.06, COLORS.wood); }
  { const c = at(s, 0, 0); c.y = topY; box(parts, c, yaw, 0, 0, 0, 1.95, 0.12, 0.12, COLORS.ochre); }       // bovenligger voor
  for (const lx of [-0.5, 0.5]) { const a = at(s, lx, -2.0), b = a.clone(); a.y = floor(a.x, a.z); b.y = deckY; rod(parts, a, b, 0.03, COLORS.steel); } // ladderstijlen
  for (let y = 0.3; y < deckY; y += 0.3) { const c = at(s, 0, -2.0); c.y = floor(c.x, c.z) + y; box(parts, c, yaw, 0, 0, 0, 1.0, 0.04, 0.04, COLORS.steel); }
  // kabel: 28 stukjes langs de boog
  const endY = floor(f.x, f.z);
  const pt = (t) => { const [x, y, z] = route.point(t, endY); return new THREE.Vector3(x, y, z); };
  for (let i = 0; i < 28; i++) rod(parts, pt(i / 28), pt((i + 1) / 28), 0.014, COLORS.cable);
  // eindpalen met bovenligger en buffer
  for (const lx of [-0.7, 0.7]) post(f, lx, 0.4, endY + cableY + 0.35, 0.07, COLORS.wood);
  { const c = at(f, 0, 0.4); c.y = endY + cableY + 0.35; box(parts, c, yaw, 0, 0, 0, 1.5, 0.12, 0.12, COLORS.ochre); }
  { const c = at(f, 0, 0.25); c.y = endY + cableY - 0.15; box(parts, c, yaw, 0, 0, 0, 0.22, 0.3, 0.16, COLORS.red); }
  return mergeGeometries(parts, false);
}

function buildCarriage() {
  // loopwagen (twee wielen, wangen) + handgreep op 1,86 m onder de voet; lokaal: oorsprong = op de kabel, +z = rijrichting
  const parts = [];
  const m = (x, y, z, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
  for (const s of [-1, 1]) parts.push(piece(boxGeo, COLORS.ochre, m(s * 0.085, 0.033 - 0.181 + 0.181, 0, 0.026, 0.228, 0.47)));
  parts.push(piece(boxGeo, COLORS.rubber, m(0, 0.117, -0.141, 0.1, 0.17, 0.17)), piece(boxGeo, COLORS.rubber, m(0, 0.117, 0.141, 0.1, 0.17, 0.17)));
  parts.push(piece(boxGeo, COLORS.red, m(0, -0.181, 0, 0.26, 0.05, 0.05)));
  // hangers en handgreep (relatief aan de kabel: voeten staan cableY lager)
  const grip = -cableY + 1.86;
  parts.push(piece(boxGeo, COLORS.ochre, m(0, grip, 0.173, 0.86, 0.046, 0.046)));
  for (const s of [-1, 1]) {
    const a = new THREE.Vector3(s * 0.064, -0.181, 0), b = new THREE.Vector3(s * 0.242, grip, 0.173);
    const dir = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    parts.push(piece(cylGeo, COLORS.steel, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(0.022, dir.length(), 0.022))));
  }
  return mergeGeometries(parts, false);
}

/**
 * @param {object} o
 * @param {THREE.Scene} o.scene
 * @param {(x:number,z:number)=>number} o.floor  surfaceY
 * @param {(m:string, ms?:number)=>void} [o.flash]
 */
export function createZipline({ scene, floor, flash = () => {}, spots = ZIP_SPOTS }) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const rider = createRiderPose();
  const built = spots.map((spot) => {
    const route = routeFor(spot, floor);
    const group = new THREE.Group();
    group.name = 'tokkelbaan-' + spot.id;
    const mesh = new THREE.Mesh(buildStatic(spot, route, floor), material);
    mesh.name = 'tokkelbaan'; mesh.castShadow = true; mesh.frustumCulled = true;
    const carriage = new THREE.Mesh(buildCarriage(), material);
    carriage.name = 'tokkelbaan-wagen'; carriage.frustumCulled = false;
    group.add(mesh, carriage);
    scene.add(group);
    return { spot, route, group, mesh, carriage, endY: floor(route.finish.x, route.finish.z) };
  });
  let ride = null; // { b, phase: 'climb'|'ride', t, x, z, y, motion }

  function park(b) {
    const [x, y, z] = b.route.point(0, b.endY);
    b.carriage.position.set(x, y, z);
    b.carriage.rotation.set(0, b.route.heading + Math.PI, 0, 'YXZ');
  }
  built.forEach(park);

  const ladderFoot = (r, back) => ({ x: r.start.x + Math.sin(r.heading) * back, z: r.start.z + Math.cos(r.heading) * back }); // `back` m achter de rijlijn
  const nearStart = (b, walker) => { const f = ladderFoot(b.route, 2.1); return Math.hypot(walker.x - f.x, walker.z - f.z) < MOUNT_RANGE; };
  const near = (walker) => built.find((b) => nearStart(b, walker));

  return {
    get active() { return !!ride; },
    /** Voethoogte (wereld-y) tijdens klimmen/rijden. */
    get footY() { return ride ? ride.y : null; },
    routes: built.map((b) => b.route),
    hint(walker) {
      if (ride) return null;
      const b = near(walker);
      return b ? `E tokkelbaan (${b.spot.name})` : null;
    },
    tryMount(walker, footY) {
      if (ride) return false;
      const b = near(walker);
      if (!b || (footY ?? floor(walker.x, walker.z)) > floor(walker.x, walker.z) + 0.8) return false;
      const ground = floor(b.route.start.x, b.route.start.z);
      ride = { b, phase: 'climb', t: 0, y: ground, ground, motion: null };
      flash('Tokkelbaan: houd je vast', 1600);
      return true;
    },
    /** Vaste stap i.p.v. onFoot.step; zet de loper op de kabel. */
    step(dt, walker) {
      if (!ride) return undefined;
      const { b } = ride, r = b.route;
      walker.prevX = walker.x; walker.prevZ = walker.z; walker.prevHeading = walker.heading;
      walker.speed = 0; walker.steer = 0; walker.lateral = 0;
      walker.heading = -r.heading;
      ride.t += dt;
      if (ride.phase === 'climb') {
        const k = Math.min(1, ride.t / CLIMB_TIME);
        const o = 2.1 * (1 - smooth(Math.max(0, (k - 0.6) / 0.4))); // omhoog langs de ladder, dan naar de rand van het dek
        const f = ladderFoot(r, o);
        walker.x = f.x; walker.z = f.z;
        ride.y = ride.ground + (r.height - ride.ground) * smooth(Math.min(1, k / 0.65));
        if (k >= 1) { ride.phase = 'ride'; ride.t = 0; }
        return null;
      }
      const prog = r.progress(ride.t);
      const [x, y, z] = r.point(prog, b.endY);
      walker.x = x; walker.z = z;
      ride.y = y - cableY;
      ride.motion = r.motion(x, z, b.endY);
      if (ride.t >= r.duration) {
        ride = null;
        flash('Tokkelbaan afgelegd', 1400);
        park(b);
      }
      return null;
    },
    /** Na onFoot.update: loopwagen op de kabel, personage in de hangende houding. */
    afterCharacter(group, dt) {
      if (!ride) { rider.release(); return; }
      const { b } = ride;
      if (ride.phase === 'climb') { rider.release(); group.rotation.x = 0; return; }
      const [x, y, z] = b.route.point(b.route.progress(ride.t), b.endY);
      const m = ride.motion ?? b.route.motion(x, z, b.endY);
      b.carriage.position.set(x, y, z);
      b.carriage.rotation.set(m.slope, b.route.heading + Math.PI, 0, 'YXZ');
      rider.hang(group, hangingPose(m));
      void dt;
    },
    camera() { return false; },
    reset() {
      if (!ride) return;
      park(ride.b);
      ride = null;
    },
    /** Lopen de rit uitgaande van een URL (debug): zet de speler aan het begin. */
    spot(id) { return built.find((b) => b.spot.id === id)?.route ?? null; },
    dispose() {
      for (const b of built) { b.group.removeFromParent(); b.mesh.geometry.dispose(); b.carriage.geometry.dispose(); }
      material.dispose();
    },
  };
}
