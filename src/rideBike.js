import * as THREE from 'three';
import { bikeRideGeometries, bikeRideShader, bikeRideUniforms, BIKE_WHEEL } from './lib/bikeModels.js';
import { BIKE_FIT, steerAngle, steerMatrix, crankRotation } from './lib/bikeSeat.js';
import { createRiderPose } from './riderPose.js';
import { cycleMotion, cycleStep, mount, dismount, canRemount, parkBike, makeRoom } from './lib/cycling.js';
import { RideMotion } from './lib/rideMotion.js';
import { riderFall } from './lib/riderFall.js';
import { bellListener } from './lib/bikeBell.js';
import { nearestSlot, pickMountYaw, bikePose, headingOf, yawOf, wrapAngle, REMOUNT_RADIUS } from './lib/bikeTake.js';
import { findCollision, findDynamicCollision } from './lib/collision.js';

// Zelf fietsen (leuven.site `takeBike`/`playerBike`/`cycling`/`riderFall`/`bikeBell`/`rideMotion`, MIT; zie lib/*.js):
// E bij een rekfiets = pakken (de fiets verdwijnt uit het rek en je zit erop), W/S gas en rem, A/D sturen, Shift sprint,
// X bel, E = afstappen (de fiets blijft staan, E ernaast = opnieuw opstappen), te hard ergens tegenaan = vallen.
// De Leuvense opstapanimatie (IK op hun skelet) is vervangen door een korte stap naar de fiets; de val kantelt de figuur
// als geheel om de heup. Eén fiets tegelijk: een tweede pakken zet de eerste terug in zijn rek.
// Zithouding (riderPose.bike, lib/bikeSeat.js): heup op het zadel, handen aan het stuur, voeten op de pedalen; de crankfase
// is bike.crank (lib/cycling.js: groeit met de afgelegde weg zolang je trapt, stil bij uitrollen). Crank, pedalen, vork,
// stuur en mand draaien in de vertexshader (bikeRideShader, attribuut bspin), het voorwiel stuurt via zijn instancematrix.
// Dev/test: ?fietsen=0 = uit (A/B). Draw calls: +2 (frame + wielen als twee instances) naast de rekken.
export const ridingEnabled = (search = typeof location !== 'undefined' ? location.search : '') => new URLSearchParams(search).get('fietsen') !== '0';

const MOUNT_TIME = 0.45;
const HIP_SCALE = 0.9 / 0.789; // heuphoogte onze figuur (~0,9 m) / het Leuvense skelet (0,789 m)
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);
const _s = new THREE.Matrix4(), _t = new THREE.Matrix4(), _axis = new THREE.Vector3(BIKE_FIT.steerAxis.x, BIKE_FIT.steerAxis.y, BIKE_FIT.steerAxis.z);
const PIVOT = BIKE_FIT.steerPivot;

export function createBikeRide({ scene, props, onFoot, grid, floor, audio, flash = () => {}, peds = null, carNear = () => false, invalidateShadows = () => {}, shadowCache = null, reduced = false }) {
  const slots = props?.bikes?.slots ?? [];
  const walker = onFoot.walker;
  const group = new THREE.Group(); group.name = 'fiets-speler'; group.visible = false;
  // --- model: frame + twee wielen (twee instances van één geometrie), zelfde variantshader als de rekfietsen ---
  const { frame: frameGeo, wheel: wheelGeo } = bikeRideGeometries();
  const uniforms = bikeRideUniforms();
  const mat = bikeRideShader(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25 }), 'fiets-rijden', uniforms);
  const depth = bikeRideShader(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'fiets-rijden-diepte', uniforms);
  const frameMesh = new THREE.InstancedMesh(frameGeo, mat, 1), wheelMesh = new THREE.InstancedMesh(wheelGeo, mat, 2);
  for (const m of [frameMesh, wheelMesh]) { m.customDepthMaterial = depth; m.castShadow = true; m.frustumCulled = false; m.userData.noLift = true; m.userData.cellCull = true; group.add(m); } // cellCull = true: dit is geen statische kaartmesh
  frameMesh.name = 'fiets-speler-frame'; wheelMesh.name = 'fiets-speler-wielen';
  scene.add(group);
  shadowCache?.addDynamic(group);

  const rider = createRiderPose();
  const fall = riderFall(floor, ({ kind, power }) => { if (kind === 'bike') audio?.hey?.(); });
  const motion = new RideMotion();
  // state: 'foot' | 'mounting' | 'riding' | 'falling'
  let state = 'foot', bike = null, slot = null, variant = 'oma', t = 0, mountFrom = null, mountTo = null, parked = null, rects = [];
  let nudges = [], bellAt = -9;
  const probe = { x: 0, z: 0, heading: 0, tuning: { length: 0.3, width: 0.3 }, surfY: 0 };
  const nav = {
    positionOpen(p) {
      probe.x = p.x; probe.z = p.z; probe.surfY = walker.surfY ?? 0;
      return !findCollision(grid, probe) && !(rects.length && findDynamicCollision(probe, rects));
    },
  };

  function look(color, v) {
    variant = v;
    const c = color.clone();
    frameMesh.setColorAt(0, c); wheelMesh.setColorAt(0, c); wheelMesh.setColorAt(1, c);
    frameMesh.instanceColor.needsUpdate = wheelMesh.instanceColor.needsUpdate = true;
  }
  /** Fiets neerzetten; `steer` = stuurhoek (+ = links), crank uit b.crank. Geeft {py, pitch, roll} van het frame. */
  function place(x, y, z, b, steer = 0) {
    const { base, pitch } = bikePose(floor, x, y, z, b.yaw, b.grade);
    const roll = -(b.fallen || (reduced ? 0 : b.bank));
    uniforms.uCrank.value = crankRotation(b.crank ?? 0);
    uniforms.uSteerMat.value.fromArray(steerMatrix(steer));
    _e.set(pitch + b.kick, b.yaw, roll, 'YXZ');
    _q.setFromEuler(_e);
    const py = base + 0.54 * b.kick + 0.17 * Math.sin(b.fallen) ** 4;
    _m.compose(_v.set(x, py, z), _q, _one);
    frameMesh.setMatrixAt(0, _m); frameMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 2; i++) {
      const front = i === 1;
      const hide = front && variant === 'bakfiets'; // de bakfiets heeft een eigen klein voorwiel
      _w.makeRotationX(-b.wheel).setPosition(0, BIKE_WHEEL.y, front ? -BIKE_WHEEL.z : BIKE_WHEEL.z);
      if (front && steer) { // voorwiel om de balhoofdas
        _s.makeTranslation(PIVOT.x, PIVOT.y, PIVOT.z).multiply(_t.makeRotationAxis(_axis, steer)).multiply(_t.makeTranslation(-PIVOT.x, -PIVOT.y, -PIVOT.z));
        _w.premultiply(_s);
      }
      if (hide) _w.scale(_v.set(0, 0, 0));
      wheelMesh.setMatrixAt(i, _w.premultiply(_m));
    }
    wheelMesh.instanceMatrix.needsUpdate = true;
    group.visible = true;
    return { py, pitch: pitch + b.kick, roll };
  }

  function startMount(from, to, yaw, b, seconds = MOUNT_TIME) {
    state = 'mounting'; t = 0; bike = b; mountFrom = { x: from.x, z: from.z, h: from.h }; mountTo = { x: to.x, z: to.z, h: headingOf(yaw) };
    onFoot.riding = true; fall.cancel(); motion.reset(0); mountTo.dur = seconds;
    walker.speed = 0; walker.steer = 0;
  }

  function putBack() { // de vorige fiets terug in zijn rek
    if (parked?.slot != null) props.bikes.show(parked.slot.k);
    parked = null;
  }

  function tryTake() {
    const stand = { x: walker.x, z: walker.z };
    // eerst een eigen geparkeerde fiets in de buurt
    if (parked && Math.hypot(parked.x - stand.x, parked.z - stand.z) < REMOUNT_RADIUS && (parked.bike.fallen || canRemount(nav, floor, stand, parked))) {
      const b = { ...parked.bike, impact: 0, fallen: 0, kick: 0 };
      const toward = parked.bike.yaw;
      motion.reset(0);
      startMount({ x: walker.x, z: walker.z, h: walker.heading }, { x: parked.x, z: parked.z }, toward, b, parked.bike.fallen ? 1 : 0.7);
      slot = parked.slot; parked = null;
      return 'Opgestapt';
    }
    const s = nearestSlot(slots, stand.x, stand.z, props.bikes.isHidden);
    if (!s) return null;
    props.bikes.hide(s.k); // eerst weg: zijn eigen botsvlak staat anders in de weg
    const yaw = pickMountYaw(s.yaw, yawOf(walker.heading), (y) => mount(nav, s, y));
    if (yaw === undefined) { props.bikes.show(s.k); return 'Geen ruimte om hier te fietsen'; }
    putBack();
    invalidateShadows();
    slot = s; look(s.color, s.variant);
    startMount({ x: walker.x, z: walker.z, h: walker.heading }, s, yaw, cycleMotion(yaw));
    return 'Fiets gepakt: W/S gas en rem, A/D sturen, X bel, E afstappen';
  }

  function tryDismount() {
    if (state === 'mounting') return 'Even wachten…';
    if (state === 'falling') return null;
    if (Math.abs(walker.speed) > 2) return 'Rem eerst af (S)';
    const p = { x: walker.x, z: walker.z };
    const stop = dismount(nav, floor, p, bike.yaw) ?? { x: p.x + 0.6 * Math.cos(bike.yaw), z: p.z - 0.6 * Math.sin(bike.yaw) };
    parked = { ...parkBike(p, bike), slot };
    walker.x = stop.x; walker.z = stop.z; walker.prevX = stop.x; walker.prevZ = stop.z; walker.speed = 0; walker.heading = headingOf(bike.yaw);
    state = 'foot'; onFoot.riding = false; group.visible = true;
    return 'Afgestapt: E naast de fiets = opnieuw opstappen';
  }

  function startFall() {
    if (!fall.start(bike, { x: walker.x, z: walker.z, yaw: bike.yaw, velocity: walker.speed }, nav)) return false;
    state = 'falling';
    return true;
  }

  function endFall() {
    parked = { x: walker.x, z: walker.z, bike: { ...bike, turn: 0, bank: 0 }, slot };
    // de fiets ligt waar hij viel (bike.fallen blijft); de rijder staat op
    state = 'foot'; onFoot.riding = false; walker.speed = 0;
    const o = nav.positionOpen(walker) ? null : dismount(nav, floor, walker, bike.yaw);
    if (o) { walker.x = o.x; walker.z = o.z; }
  }

  return {
    group,
    get active() { return state !== 'foot'; },
    get riding() { return state === 'riding' || state === 'falling'; },
    get state() { return state; },
    get walker() { return walker; },
    get speed() { return state === 'riding' ? walker.speed : 0; },
    get parked() { return parked; },
    /** E: pakken / afstappen / opstappen. Geeft de melding, of null als hier niets met een fiets te doen valt. */
    interact() {
      if (!slots.length && !parked) return null;
      if (state !== 'foot') return tryDismount();
      if (!onFoot.active || onFoot.busy || carNear()) return null;
      return tryTake();
    },
    /** Respawn/teleport/auto: alles terug te voet (de geparkeerde fiets blijft staan). */
    cancel() { if (state === 'foot') return; fall.cancel(); state = 'foot'; onFoot.riding = false; walker.speed = 0; if (bike) parked = { x: walker.x, z: walker.z, bike: { ...bike, turn: 0, bank: 0, fallen: bike.fallen }, slot }; },
    bell(time = 0) {
      if (state !== 'riding' || time - bellAt < 0.4) return false;
      bellAt = time;
      audio?.ring?.();
      // dichtstbijzijnde voetganger vóór je stapt opzij (zelfde regels als leuven.site bellListener / makeRoom)
      if (peds?.sim?.peds) {
        const list = [];
        for (const p of peds.sim.peds) if (!p.hidden && p.area >= 0) list.push({ ref: p, x: p.x, z: p.z, yaw: yawOf(p.heading), visible: true });
        const hit = bellListener({ x: walker.x, z: walker.z }, bike, list);
        if (hit) {
          // zijwaartse verplaatsing langs de dwarsrichting (cos yaw, -sin yaw) van de fietser; geleidelijk in update()
          const r = makeRoom({ x: walker.x, z: walker.z }, bike, hit, hit.yaw, true) ?? 0;
          if (r) nudges.push({ ped: hit.ref, left: 1, dx: Math.cos(bike.yaw) * r, dz: -Math.sin(bike.yaw) * r });
        }
      }
      return true;
    },
    /** Vaste stap (FIXED_DT); vervangt onFoot.step zolang `active`. */
    step(inp, dt, dynamicRects = []) {
      rects = dynamicRects;
      walker.prevX = walker.x; walker.prevZ = walker.z; walker.prevHeading = walker.heading;
      if (state === 'mounting') {
        t += dt;
        const k = Math.min(1, t / mountTo.dur), s = k * k * (3 - 2 * k);
        walker.x = mountFrom.x + (mountTo.x - mountFrom.x) * s; walker.z = mountFrom.z + (mountTo.z - mountFrom.z) * s;
        walker.heading = mountFrom.h + wrapAngle(mountTo.h - mountFrom.h) * s;
        walker.speed = 0;
        if (k >= 1) { state = 'riding'; bike.yaw = yawOf(walker.heading); }
        return null;
      }
      if (state === 'falling') {
        const p = { x: walker.x, z: walker.z, yaw: bike.yaw, velocity: 0 };
        const still = fall.step(p, dt);
        walker.x = p.x; walker.z = p.z; walker.heading = headingOf(p.yaw); walker.speed = 0;
        if (!still) endFall();
        return null;
      }
      if (state !== 'riding') return null;
      const p = { x: walker.x, z: walker.z, yaw: bike.yaw, velocity: walker.speed };
      cycleStep(bike, nav, floor, p, { forward: inp.throttle, strafe: inp.steer, yaw: bike.yaw, sprint: !!inp.run, surface: 'road' }, dt);
      walker.x = p.x; walker.z = p.z; walker.heading = headingOf(bike.yaw); walker.speed = p.velocity; walker.steer = inp.steer;
      motion.update(p.velocity, dt);
      if (bike.impact > 0.5) startFall() || (bike.impact = 0);
      return null;
    },
    /** Elk frame, ná onFoot.update(pose, dt): bike + figuur plaatsen. `pose` = geïnterpoleerde speler (x, z). */
    update(pose, dt) {
      if (state !== 'foot' && !onFoot.active) this.cancel();
      for (const n of nudges) { // uitwijkende voetganger
        const f = Math.min(n.left, dt); n.left -= dt;
        if (n.ped.area >= 0) { n.ped.ox += n.dx * f; n.ped.oz += n.dz * f; n.ped.x += n.dx * f; n.ped.z += n.dz * f; }
      }
      nudges = nudges.filter((n) => n.left > 0);
      if (slot && parked?.slot === slot && props.bikes.isHidden(slot.k) && slot.poly) slot.poly.broken = true; // props.reset() zet botsvlakken terug
      if (state === 'foot') {
        rider.release();
        onFoot.group.rotation.x = 0;
        if (parked) place(parked.x, floor(parked.x, parked.z), parked.z, parked.bike); else group.visible = false;
        return;
      }
      const g = onFoot.group, x = pose.x, z = pose.z, y = floor(x, z);
      if (state === 'falling') {
        rider.release();
        const f = fall.frame();
        place(x, y, z, bike);
        if (f) {
          _e.set(-f.tilt, f.facing, -f.roll, 'YXZ'); _q.setFromEuler(_e);
          _v.set(0, 0.9, 0).applyQuaternion(_q);
          g.position.set(f.x, y + f.hip * HIP_SCALE, f.z).sub(_v);
          g.rotation.set(-f.tilt, f.facing, -f.roll, 'YXZ');
        }
        return;
      }
      const steer = steerAngle(bike.turn);
      const f = place(x, y, z, bike, steer);
      // de rijder zit in fietsruimte: zelfde voetpunt, koers, helling en rol als het frame; houding via IK op het figuur
      g.position.y = f.py;
      g.rotation.set(f.pitch, bike.yaw, f.roll, 'YXZ');
      rider.bike(g, { crank: bike.crank, steer, lean: reduced ? 0 : motion.lean });
    },
  };
}
