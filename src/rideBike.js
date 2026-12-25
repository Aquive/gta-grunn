import * as THREE from 'three';
import { SHADOW_ONLY } from './layers.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bikeRideGeometries, bikeRideShader, bikeRideUniforms, BIKE_WHEEL } from './lib/bikeModels.js';
import { BIKE_FIT, steerAngle, steerMatrix, crankRotation } from './lib/bikeSeat.js';
import { createRiderPose } from './riderPose.js';
import { cycleMotion, cycleStep, mount, dismount, canRemount, parkBike, makeRoom } from './lib/cycling.js';
import { RideMotion } from './lib/rideMotion.js';
import { riderFall } from './lib/riderFall.js';
import { bellListener } from './lib/bikeBell.js';
import { nearestSlot, pickMountYaw, freeAhead, bikePose, headingOf, yawOf, wrapAngle, REMOUNT_RADIUS } from './lib/bikeTake.js';
import { findCollision, findDynamicCollision } from './lib/collision.js';
import { FP, leanTarget, smoothToward, angleDelta, fpFov, pedalBob, lookAngles, shoulderOf, camModeFrom, turnLookTarget } from './lib/fietsCam.js';
import { grip } from './lib/bikeSeat.js';

// Zelf fietsen (leuven.site `takeBike`/`playerBike`/`cycling`/`riderFall`/`bikeBell`/`rideMotion`, MIT; zie lib/*.js):
// E bij een rekfiets = pakken (de fiets verdwijnt uit het rek en je zit erop), W/S gas en rem, A/D sturen, Shift sprint,
// X bel, E = afstappen (de fiets blijft staan, E ernaast = opnieuw opstappen), te hard ergens tegenaan = vallen.
// De Leuvense opstapanimatie (IK op hun skelet) is vervangen door een korte stap naar de fiets; de val kantelt de figuur
// als geheel om de heup. Eén fiets tegelijk: een tweede pakken zet de eerste terug in zijn rek.
// Zithouding (riderPose.bike, lib/bikeSeat.js): heup op het zadel, handen aan het stuur, voeten op de pedalen; de crankfase
// is bike.crank (lib/cycling.js: groeit met de afgelegde weg zolang je trapt, stil bij uitrollen). Crank, pedalen, vork,
// stuur en mand draaien in de vertexshader (bikeRideShader, attribuut bspin), het voorwiel stuurt via zijn instancematrix.
// Dev/test: ?fietsen=0 = uit (A/B). Draw calls: +2 (frame + wielen als twee instances) naast de rekken.
// First person (lib/fietsCam.js): Q wisselt derde persoon ↔ FP (bewaard in localStorage `gta-grun-fietscam`, ?fietscam=fp|tp
// gaat voor). In FP rolt fiets én camera met de evenwichtshelling atan(v·ω/g) (≤ 27°), het oog zit op de fiets (frame-
// matrix), het figuur is verborgen en twee armen met handschoenen (+1 draw call, één InstancedMesh) houden het stuur vast.
// Vallen → terug naar de volgcamera (die vloeit vanzelf uit het oogpunt), opstappen → in 0,4 s naar het oog.
export const ridingEnabled = (search = typeof location !== 'undefined' ? location.search : '') => new URLSearchParams(search).get('fietsen') !== '0';

const MOUNT_TIME = 0.45;
const HIP_SCALE = 0.9 / 0.789; // heuphoogte onze figuur (~0,9 m) / het Leuvense skelet (0,789 m)
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);
const _s = new THREE.Matrix4(), _t = new THREE.Matrix4(), _axis = new THREE.Vector3(BIKE_FIT.steerAxis.x, BIKE_FIT.steerAxis.y, BIKE_FIT.steerAxis.z);
const PIVOT = BIKE_FIT.steerPivot;
const CAM_KEY = 'gta-grun-fietscam';
const _fm = new THREE.Matrix4(), _cq = new THREE.Quaternion(), _cp = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const ease = (k) => k * k * (3 - 2 * k);

/** Twee armen (mouw + handschoen) langs −z, lengte ARM_LEN: per frame van schouder naar handvat gericht. */
const ARM_LEN = 0.72;
function armGeometry() {
  const parts = [];
  const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const sleeve = ARM_LEN - 0.12;
  parts.push(paint(new THREE.CylinderGeometry(0.03, 0.04, sleeve, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, -sleeve / 2), '#2b3440')); // mouw (donkere winterjas)
  parts.push(paint(new THREE.CylinderGeometry(0.034, 0.031, 0.045, 10).rotateX(Math.PI / 2).translate(0, 0, -sleeve - 0.01), '#7a2a2a')); // manchet
  parts.push(paint(new THREE.SphereGeometry(0.05, 12, 9).scale(1, 0.75, 1.5).translate(0, 0.006, -ARM_LEN + 0.03), '#1b1b1d')); // handschoen om het handvat
  parts.push(paint(new THREE.SphereGeometry(0.022, 8, 6).scale(1, 1, 1.5).translate(0, 0.04, -ARM_LEN + 0.06), '#1b1b1d')); // duim (bovenop: links en rechts gelijk)
  return mergeGeometries(parts.map((g) => g.toNonIndexed()));
}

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
  // --- first person (lib/fietsCam.js) ---
  const calm = reduced || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let camMode = camModeFrom(typeof location !== 'undefined' ? location.search : '', (() => { try { return localStorage.getItem(CAM_KEY); } catch { return null; } })());
  let fpLean = 0, fpLeanVis = 0, headYaw = 0, fpW = 0, pedaling = false, sprinting = false, riderHidden = false, nearBefore = null, lookX = 0, lookY = 0;
  const frameM = new THREE.Matrix4();
  const fpPivot = new THREE.Vector3();
  const armMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  const arms = new THREE.InstancedMesh(armGeometry(), armMat, 2);
  arms.name = 'fiets-fp-armen'; arms.frustumCulled = false; arms.visible = false; arms.userData.noLift = true; arms.userData.cellCull = true;
  scene.add(arms);
  // state: 'foot' | 'mounting' | 'riding' | 'falling'
  let state = 'foot', bike = null, slot = null, variant = 'oma', t = 0, mountFrom = null, mountTo = null, parked = null, rects = [];
  let nudges = [], bellAt = -9, lastSteer = 0;
  // Weergave tussen twee vaste stappen (60 Hz) in: op een 120 Hz-scherm verspringen stuur, helling, crank en wielen anders
  // elk tweede beeld (stakato). `prev` = toestand vóór de laatste stap, `vis` = geïnterpoleerde kopie voor place()/rider.
  const prev = { turn: 0, bank: 0, crank: 0, wheel: 0, grade: 0, lean: 0, ok: false };
  const vis = cycleMotion(0);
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
  function place(x, y, z, b, steer = 0, yaw = b.yaw, lean = null) {
    const { base, pitch } = bikePose(floor, x, y, z, yaw, b.grade);
    const roll = lean != null && !b.fallen ? lean : -(b.fallen || (reduced ? 0 : b.bank));
    uniforms.uCrank.value = crankRotation(b.crank ?? 0);
    uniforms.uSteerMat.value.fromArray(steerMatrix(steer));
    _e.set(pitch + b.kick, yaw, roll, 'YXZ');
    _q.setFromEuler(_e);
    const py = base + 0.54 * b.kick + 0.17 * Math.sin(b.fallen) ** 4;
    _m.compose(_v.set(x, py, z), _q, _one);
    frameM.copy(_m);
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
    return { py, pitch: pitch + b.kick, roll, yaw };
  }

  function startMount(from, to, yaw, b, seconds = MOUNT_TIME) {
    state = 'mounting'; t = 0; bike = b; mountFrom = { x: from.x, z: from.z, h: from.h }; mountTo = { x: to.x, z: to.z, h: headingOf(yaw) };
    onFoot.riding = true; fall.cancel(); motion.reset(0); mountTo.dur = seconds;
    b.steer = b.steerVel = b.rate = 0; prev.ok = false; // stuur recht bij het opstappen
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
    const yaw = pickMountYaw(s.yaw, yawOf(walker.heading), (y) => mount(nav, s, y), (y) => freeAhead((x, z) => nav.positionOpen({ x, z }), s.x, s.z, y));
    if (yaw === undefined) { props.bikes.show(s.k); return 'Geen ruimte om hier te fietsen'; }
    putBack();
    invalidateShadows();
    slot = s; look(s.color, s.variant);
    startMount({ x: walker.x, z: walker.z, h: walker.heading }, s, yaw, cycleMotion(yaw));
    return 'Fiets gepakt: W/S gas en rem, A/D sturen, X bel, Q first person, E afstappen';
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

  // Verbergen via de three-laag SHADOW_ONLY i.p.v. visible = false: de camera ziet de figuur niet meer, de
  // schaduwcamera's van de zon wel (eigen schaduw blijft in FP).
  const setRiderLayer = (only) => onFoot.group.traverse((o) => { if (only) o.layers.set(SHADOW_ONLY); else o.layers.set(0); });
  function showRider(show) {
    if (show && riderHidden) { riderHidden = false; setRiderLayer(false); }
    else if (!show && !riderHidden) { riderHidden = true; setRiderLayer(true); }
  }

  /** Armen van schouder naar handvat (fietsruimte → wereld via de framematrix van place()). */
  function placeArms() {
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, s = shoulderOf(side), g = grip(side, lastSteer);
      _a.set(s.x, s.y, s.z).applyMatrix4(frameM);
      _b.set(g.x, g.y + 0.005, g.z).applyMatrix4(frameM);
      const len = _a.distanceTo(_b);
      _up.set(0, 1, 0).transformDirection(frameM);
      _w.lookAt(_a, _b, _up); // +z van _a weg van _b: de arm (langs −z) wijst naar het handvat
      _w.scale(_v.set(1, 1, len / ARM_LEN)).setPosition(_a);
      arms.setMatrixAt(i, _w);
    }
    arms.instanceMatrix.needsUpdate = true;
  }

  return {
    group,
    arms,
    /** 'fp' | 'tp' */
    get view() { return camMode; },
    /** FP-camera nu (deels) actief (weging 0..1). */
    get fpWeight() { return fpW; },
    /** Dev/test (?debug=1): de fiets in gebruik (yaw, bank, crank …). */
    get bike() { return bike; },
    get wantsFp() { return camMode === 'fp' && (state === 'riding' || state === 'mounting'); },
    /** Q: derde persoon ↔ first person; geeft de melding (alleen op de fiets). */
    toggleView() {
      camMode = camMode === 'fp' ? 'tp' : 'fp';
      try { localStorage.setItem(CAM_KEY, camMode); } catch { /* privémodus */ }
      return camMode === 'fp' ? 'First person (Q = terug naar achter de fiets)' : 'Camera achter de fiets (Q = first person)';
    },
    /** Rechterstick (−1..1) voor rondkijken in FP. */
    setLook(x = 0, y = 0) { lookX = x; lookY = y; },
    /**
     * Ná de volgcamera: in FP het oog op de fiets zetten (met overvloeien vanaf de volgcamera). Geeft {fov, pivot} zolang
     * FP (deels) actief is, anders null (dan blijft de volgcamera staan). `orbit` = dragOrbit (muis rondkijken).
     */
    applyCamera(camera, dt, orbit = null) {
      const want = camMode === 'fp' && (state === 'riding' || state === 'mounting') && onFoot.active;
      fpW = want ? Math.min(1, fpW + dt / (state === 'mounting' ? Math.max(0.2, mountTo?.dur ?? 0.45) : 0.4)) : Math.max(0, fpW - dt / 0.25);
      if (fpW <= 0) {
        arms.visible = false; showRider(true);
        if (nearBefore !== null) { camera.near = nearBefore; nearBefore = null; camera.updateProjectionMatrix(); }
        return null;
      }
      if (nearBefore === null) { nearBefore = camera.near; camera.near = FP.near; camera.updateProjectionMatrix(); }
      else if (camera.near !== FP.near) { camera.near = FP.near; camera.updateProjectionMatrix(); }
      const speed = Math.max(0, walker.speed);
      const bob = pedalBob(vis.crank ?? 0, state === 'riding' ? speed : 0, { pedaling, sprint: sprinting, reduced: calm });
      const look = lookAngles(orbit?.yaw ?? 0, orbit?.pitch ?? 0, lookX, lookY);
      _cp.set(FP.eye.x, FP.eye.y + bob.y, FP.eye.z).applyMatrix4(frameM);
      // kijkrichting: koers + helling van de weg, ~12° omlaag, horizon kantelt 85% met de fiets mee, trapritme-wiegen
      _fm.extractRotation(frameM); _q.setFromRotationMatrix(_fm);
      _e.setFromQuaternion(_q, 'YXZ');
      headYaw = smoothToward(headYaw, calm ? 0 : turnLookTarget(bike?.rate ?? 0), dt, FP.turnLookRate); // de bocht in kijken
      _e.set(_e.x - FP.lookDown + look.pitch, _e.y + look.yaw + headYaw, fpLeanVis * (1 - FP.headComp) + bob.roll, 'YXZ');
      _cq.setFromEuler(_e);
      // draaipunt voor camClip: boven het midden van de fiets, zonder helling
      fpPivot.set(0, FP.eye.y, 0).applyMatrix4(frameM); fpPivot.x = _v.setFromMatrixPosition(frameM).x; fpPivot.z = _v.z;
      if (fpW >= 1) { camera.position.copy(_cp); camera.quaternion.copy(_cq); }
      else { const k = ease(fpW); camera.position.lerp(_cp, k); camera.quaternion.slerp(_cq, k); }
      const show = fpW > 0.6 && state === 'riding';
      showRider(!show && !(fpW > 0.6 && state === 'mounting'));
      arms.visible = show;
      if (show) placeArms();
      return { fov: fpFov(speed, calm), pivot: fpPivot };
    },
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
    /**
     * src/vervoer.js: direct een eigen fiets onder je (geen rekfiets nodig), rijrichting = kijkrichting. Een eerdere
     * fiets (rek of geparkeerd) gaat eerst terug/weg. Geeft de melding of null (geen ruimte, al op de fiets).
     */
    spawnUnder() {
      if (state !== 'foot' || !onFoot.active) return null;
      this.stow();
      const want = yawOf(walker.heading), fit = mount(nav, { x: walker.x, z: walker.z }, want);
      if (fit === undefined && !nav.positionOpen(walker)) return null;
      const yaw = fit ?? want;
      const like = slots.find((s) => s.variant === 'oma') ?? slots[0];
      look(like?.color ?? new THREE.Color('#24323f'), like?.variant ?? 'oma');
      slot = null;
      startMount({ x: walker.x, z: walker.z, h: walker.heading }, { x: walker.x, z: walker.z }, yaw, cycleMotion(yaw), 0.2);
      return 'Op de fiets: W/S gas en rem, A/D sturen, X bel, Q first person';
    },
    /** src/vervoer.js: fiets helemaal weg (rekfiets terug in het rek, geparkeerde/eigen fiets weg), speler te voet. */
    stow() {
      showRider(true); arms.visible = false;
      if (state !== 'foot') { fall.cancel(); state = 'foot'; onFoot.riding = false; walker.speed = 0; }
      if (slot && !parked) parked = { slot }; // rekfiets in gebruik: via putBack terug
      putBack();
      slot = null; bike = null; group.visible = false; rider.release(); onFoot.group.rotation.x = 0;
      invalidateShadows();
    },
    /** Q via het menu (Verken 'Doen'): 'fp' | 'tp' zetten. */
    setView(mode) { if (mode !== camMode) return this.toggleView(); return null; },
    /** Respawn/teleport/auto: alles terug te voet (de geparkeerde fiets blijft staan). */
    cancel() { showRider(true); arms.visible = false; if (state === 'foot') return; fall.cancel(); state = 'foot'; onFoot.riding = false; walker.speed = 0; if (bike) parked = { x: walker.x, z: walker.z, bike: { ...bike, turn: 0, bank: 0, fallen: bike.fallen }, slot }; },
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
      const yaw0 = bike.yaw;
      prev.turn = bike.turn; prev.bank = bike.bank; prev.crank = bike.crank; prev.wheel = bike.wheel; prev.grade = bike.grade; prev.lean = fpLean; prev.ok = true;
      cycleStep(bike, nav, floor, p, { forward: inp.throttle, strafe: inp.steer, yaw: bike.yaw, sprint: !!inp.run, surface: 'road' }, dt);
      walker.x = p.x; walker.z = p.z; walker.heading = headingOf(bike.yaw); walker.speed = p.velocity; walker.steer = inp.steer;
      motion.update(p.velocity, dt);
      // FP: evenwichtshelling uit snelheid en draaisnelheid (lib/fietsCam.js); reduced = halve helling
      fpLean = smoothToward(fpLean, leanTarget(p.velocity, angleDelta(bike.yaw, yaw0) / dt) * (calm ? 0.5 : 1), dt, FP.leanRate);
      pedaling = inp.throttle > 0.03; sprinting = !!inp.run && pedaling;
      if (bike.impact > 0.5) startFall() || (bike.impact = 0);
      return null;
    },
    /**
     * Elk frame, ná onFoot.update(pose, dt): bike + figuur plaatsen. `pose` = geïnterpoleerde speler (x, z, heading),
     * `alpha` = waar dit beeld tussen de vorige en de laatste vaste stap valt (0..1).
     */
    update(pose, dt, alpha = 1) {
      if (state !== 'foot' && !onFoot.active) this.cancel();
      for (const n of nudges) { // uitwijkende voetganger
        const f = Math.min(n.left, dt); n.left -= dt;
        if (n.ped.area >= 0) { n.ped.ox += n.dx * f; n.ped.oz += n.dz * f; n.ped.x += n.dx * f; n.ped.z += n.dz * f; }
      }
      nudges = nudges.filter((n) => n.left > 0);
      if (slot && parked?.slot === slot && props.bikes.isHidden(slot.k) && slot.poly) slot.poly.broken = true; // props.reset() zet botsvlakken terug
      if (state === 'foot') {
        if (fpW <= 0) { showRider(true); arms.visible = false; }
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
      // tussen de vaste stappen interpoleren (koers via pose.heading, de rest via prev → bike)
      Object.assign(vis, bike);
      const a = state === 'riding' && prev.ok ? Math.min(1, Math.max(0, alpha)) : 1, lerp = (p0, p1) => p0 + (p1 - p0) * a;
      if (a < 1) {
        vis.turn = lerp(prev.turn, bike.turn); vis.bank = lerp(prev.bank, bike.bank); vis.grade = lerp(prev.grade, bike.grade);
        vis.crank = prev.crank + angleDelta(bike.crank, prev.crank) * a; vis.wheel = prev.wheel + angleDelta(bike.wheel, prev.wheel) * a;
        fpLeanVis = lerp(prev.lean, fpLean);
      } else fpLeanVis = fpLean;
      const steer = steerAngle(vis.turn);
      const fp = camMode === 'fp' && state === 'riding';
      const f = place(x, y, z, vis, steer, state === 'riding' ? yawOf(pose.heading) : bike.yaw, fp || fpW > 0 ? fpLeanVis : null);
      // de rijder zit in fietsruimte: zelfde voetpunt, koers, helling en rol als het frame; houding via IK op het figuur
      g.position.y = f.py;
      g.rotation.set(f.pitch, f.yaw, f.roll, 'YXZ');
      lastSteer = steer;
      rider.bike(g, { crank: vis.crank, steer, lean: reduced ? 0 : motion.lean });
    },
  };
}
