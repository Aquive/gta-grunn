// Boten op de Groningse grachten, overgenomen uit leuven.site (MIT): rondvaartboten op de Diepenring die voor open
// bruggen wachten, roeiers (dubbel twee) op rustig water en een elektrisch bootje dat de speler zelf vaart en aanlegt.
// Logica (puur, getest): lib/boating.js, boatMotion.js, rowing.js, mooring.js (leuven.site) + boatFleet.js, boatRoute.js
// (eigen: de rondvaartroute); gebakken vaardata: lib/boatRouteData.js (scripts/build-boat-route.mjs); modellen:
// lib/boatModels.js. Alles zit in één BatchedMesh `boten` + één InstancedMesh `boten-schuim` (+2 draw calls).
// Gebruik in main.js: createBoten(city, { brugOpen }) → { group, update, step, interact, prompt, driving, footY, … }.
import * as THREE from 'three';
import { createWaterIndex } from './lib/rampGround.js';
import { RO_SUNKEN } from './layers.js';
import { waterY, surfaceY } from './lib/surface.js';
import { ROUTE, BERTHS, LANES } from './lib/boatRouteData.js';
import { createFleet, projectOnLoop, NEED_OPEN } from './lib/boatFleet.js';
import { cumulative } from './lib/boatRoute.js';
import { LaunchMotion, Wake } from './lib/boatMotion.js';
import { Practice, stroke, stations } from './lib/rowing.js';
import { castOff, steer, cruiseStatus, recoverBoat, nearBank } from './lib/boating.js';
import { createVessel, crossDeck, transferBoat, dockLabel, inReach } from './lib/mooring.js';
import * as M from './lib/boatModels.js';

const { smoothstep } = THREE.MathUtils;
const TOUR_COUNT = 6, SHOW_TOUR = 700, SHOW_ROW = 260, BOARD_RANGE = 3.4;
const FOAM_CAP = 40;

const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _hull = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);

/** Boot (boeg +x): positie, koers (cos/sin-vaarrichting), stampen/rollen. */
function boatMatrix(out, x, y, z, heading, pitch = 0, roll = 0) {
  _q.setFromAxisAngle(AY, -heading);
  _q2.setFromAxisAngle(AZ, pitch); _q.multiply(_q2);
  _q2.setFromAxisAngle(AX, roll); _q.multiply(_q2);
  return out.compose(_p.set(x, y, z), _q, _s);
}

export function createBoten(city, { brugOpen = null, mode = 'on' } = {}) {
  const group = new THREE.Group();
  group.name = 'boten';
  const off = mode === 'off';
  const wi = createWaterIndex(city.water ?? []);
  const level = (x, z) => waterY(x, z);

  // --- aanlegplekken, het bootje van de speler ---
  const spots = BERTHS.map((b) => ({ ...b, step: { ...b.step } }));
  const heightAt = (st) => (st.height ??= surfaceY(st.x, st.z));
  const vessel = createVessel('Hunze', spots[0]);
  let boat = castOff(vessel); // het bootje van de speler (ligt vast tot hij het neemt)
  let state = 'foot'; // foot | boarding | sailing | mooring
  const HELM_BACK = 0.5; // m achter het midden van de sloep
  const pl = { x: 0, z: 0, yaw: 0 }; // speler in de bronconventie (yaw = −spelerskoers)
  const motion = new LaunchMotion(), wake = new Wake();

  // --- rondvaartboten ---
  const gates = [], cum = cumulative(ROUTE);
  for (const [i, s] of (brugOpen?.states ?? []).entries()) { // beweegbare bruggen op de route: wachten tot het val open ligt
    const pr = projectOnLoop(ROUTE, cum, s.cx, s.cz);
    if (pr.dist < 24) gates.push({ s: pr.s, i, ready: () => s.left >= NEED_OPEN && s.state.leaf > 0.95, request: () => brugOpen.request(i) });
  }
  const fleet = createFleet(ROUTE, { count: TOUR_COUNT, gates });
  const tour = fleet.boats;
  tour.forEach((b, i) => { b.half = 5.4; b.rad = 1.45; b.style = i % 2; });

  // --- roeiers ---
  const lanes = LANES.map((l) => ({ lane: l, practice: new Practice(l), near: false, wave: 0 }));
  for (const [i, l] of lanes.entries()) { l.practice.phase = (i * 0.37) % 1; l.practice.direction = i % 2 ? -1 : 1; }
  const rowOthers = lanes.map(() => ({ u: 0, d: 0, heading: 0, half: 3.6, rad: 0.8 }));

  // --- omgeving voor het varen ---
  const others = [];
  const env = {
    wet: wi.inWater,
    bank: (x, z, r) => nearBank(wi.inWater, x, z, r),
    practice: { blocks: (x, z, m) => lanes.some((l) => l.practice.blocks(x, z, m)) },
    others: () => others,
  };
  const refreshOthers = () => {
    others.length = 0;
    for (const b of tour) others.push({ u: b.u, d: b.d, heading: b.heading, half: b.half, rad: b.rad });
    lanes.forEach((l, i) => { const p = l.practice.pose(), o = rowOthers[i]; o.u = p.x; o.d = p.z; o.heading = p.heading; others.push(o); });
  };

  // --- één BatchedMesh ---
  const geo = {
    tour: [M.tourBoatGeometry(M.TOUR_STYLES[0]), M.tourBoatGeometry(M.TOUR_STYLES[1])],
    launch: M.launchGeometry(), hull: M.sculHullGeometry(), seat: M.seatGeometry(), rower: M.rowerGeometry(), limb: M.limbGeometry(), oar: M.oarGeometry(),
  };
  const list = [...geo.tour, geo.launch, geo.hull, geo.seat, geo.rower, geo.limb, geo.oar];
  const maxVerts = list.reduce((s, g) => s + g.attributes.position.count, 0);
  const perLane = 1 + 2 + 2 + 4 + 4;
  const maxInst = TOUR_COUNT + 1 + lanes.length * perLane;
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0.02 });
  const mesh = new THREE.BatchedMesh(maxInst, maxVerts, 0, mat);
  mesh.name = 'boten';
  mesh.frustumCulled = false; // bewegende instances: de omhullende bol wordt niet ververst (CLAUDE.md)
  mesh.castShadow = true; mesh.receiveShadow = false;
  mesh.userData.noLift = mesh.userData.lifted = true;
  mesh.renderOrder = RO_SUNKEN; // zoals de woonboten: onder straatniveau, anders tekent het water eroverheen
  const gid = { tour: geo.tour.map((g) => mesh.addGeometry(g)), launch: mesh.addGeometry(geo.launch), hull: mesh.addGeometry(geo.hull), seat: mesh.addGeometry(geo.seat), rower: mesh.addGeometry(geo.rower), limb: mesh.addGeometry(geo.limb), oar: mesh.addGeometry(geo.oar) };
  const tourId = tour.map((b) => mesh.addInstance(gid.tour[b.style]));
  const launchId = mesh.addInstance(gid.launch);
  for (const l of lanes) {
    l.hullId = mesh.addInstance(gid.hull);
    l.seatIds = stations.map(() => mesh.addInstance(gid.seat));
    l.rowerIds = stations.map(() => mesh.addInstance(gid.rower));
    l.armIds = stations.flatMap(() => [mesh.addInstance(gid.limb), mesh.addInstance(gid.limb)]);
    l.oarIds = stations.flatMap(() => [mesh.addInstance(gid.oar), mesh.addInstance(gid.oar)]);
    l.splashes = Array.from({ length: 12 }, () => ({ age: 2, x: 0, y: 0, z: 0 }));
    l.wet = stations.flatMap(() => [false, false]);
    l.splashIndex = 0;
  }
  group.add(mesh);
  const hide = (id) => mesh.setVisibleAt(id, false);
  for (const id of [...tourId, launchId, ...lanes.flatMap((l) => [l.hullId, ...l.seatIds, ...l.rowerIds, ...l.armIds, ...l.oarIds])]) hide(id);

  // schuim: ringen langs het spoor van het bootje en bij de riemen
  const ringGeo = new THREE.RingGeometry(0.7, 1, 20).rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#eefaf6', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const rings = new THREE.InstancedMesh(ringGeo, ringMat, FOAM_CAP + lanes.length * 12);
  rings.name = 'boten-schuim'; rings.frustumCulled = false; rings.count = 0; rings.userData.noLift = rings.userData.lifted = true; rings.renderOrder = RO_SUNKEN + 1;
  group.add(rings);
  const dummy = new THREE.Object3D();

  // --- status-HUD (DOM, geen draw calls) ---
  let hud = null;
  function showHud(text) {
    if (!hud) {
      hud = document.createElement('div'); hud.id = 'boat-hud';
      hud.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:4;padding:6px 14px;background:rgba(12,14,18,.72);color:#fff;border-radius:6px;font:600 15px "Helvetica Neue",Arial,sans-serif;letter-spacing:.02em;pointer-events:none;display:none;white-space:nowrap';
      document.body.append(hud);
    }
    hud.style.display = text ? 'block' : 'none';
    if (text && hud.textContent !== text) hud.textContent = text;
  }

  const driving = () => state !== 'foot';
  const deckY = (x, z, lift = 0) => level(x, z) + 0.31 + lift;
  let footY = null, clock = 0, lastMotion = { pitch: 0, roll: 0, lift: 0 };

  function embark(actor) {
    state = 'sailing';
    boat = castOff(vessel);
    Object.assign(boat, { u: vessel.approach.u, d: vessel.approach.d, heading: vessel.approach.heading });
    pl.x = boat.u; pl.z = boat.d; pl.yaw = -(boat.heading + Math.PI / 2);
    actor.x = pl.x; actor.z = pl.z; actor.heading = -pl.yaw; actor.speed = 0;
  }
  function abandon() {
    if (state === 'foot') return;
    state = 'foot'; footY = null;
    if (boat.transfer?.boarding === false) Object.assign(vessel, boat.transfer.destination);
    boat = castOff(vessel);
    showHud('');
  }

  /** E-prompt: tekst of null. */
  function prompt(actor) {
    if (off) return null;
    if (state === 'foot') {
      const st = vessel.step;
      return Math.hypot(actor.x - st.x, actor.z - st.z) < BOARD_RANGE ? `${vessel.boatName} · Bootje nemen (E)` : null;
    }
    if (state === 'sailing') return dockLabel(boat, spots);
    return null;
  }
  /** E ingedrukt: true als de boot het afhandelt (message via cb). */
  function interact(actor, say = () => {}) {
    if (off) return false;
    if (state === 'foot') {
      if (!prompt(actor)) return false;
      pl.x = actor.x; pl.z = actor.z; pl.yaw = -actor.heading;
      boat = castOff(vessel);
      crossDeck(boat, spots, pl);
      state = 'boarding';
      say('Aan boord…');
      return true;
    }
    if (state === 'sailing') {
      if (inReach(boat, spots)) { crossDeck(boat, spots); state = 'mooring'; say('Aanleggen…'); } else say('Vaar langzaam naar een steiger om aan te leggen');
      return true;
    }
    return true; // overgang bezig: E doet niets
  }

  /** Vaste stap (spelerinvoer): stuurt het bootje, of loopt de overgang af. actor = onFoot.actor. */
  function step(inp, dt, actor) {
    if (state === 'foot') return;
    if (state === 'sailing') steer(boat, pl, { forward: inp.throttle ?? 0, strafe: inp.steer ?? 0, sprint: !!inp.run }, dt, env);
    else {
      const shore = transferBoat(boat, pl, dt);
      if (state === 'boarding' && !boat.transfer) state = 'sailing';
      if (shore) { state = 'foot'; footY = null; actor.x = shore.x; actor.z = shore.z; actor.heading = -shore.yaw; actor.speed = 0; boat = castOff(vessel); showHud(''); return; }
    }
    // aan het stuur: achter de console (sloep lokaal +x = boeg, console x 0,2–1,0, windscherm 0,15), niet midden in het bootje
    const back = state === 'sailing' ? HELM_BACK : 0;
    actor.x = pl.x - Math.cos(boat.heading) * back; actor.z = pl.z - Math.sin(boat.heading) * back; actor.heading = -pl.yaw; actor.speed = 0;
  }

  /** Per frame: simulatie van rondvaart en roeiers, matrices, schuim, voethoogte. */
  function update(dt, { camera, actor, onFootActive = true, paused = false }) {
    if (off) return;
    if (driving() && (!onFootActive || (!boat.transfer && Math.hypot(actor.x - boat.u, actor.z - boat.d) > 6))) abandon(); // teleport/respawn
    const d = paused ? 0 : Math.min(dt, 0.1);
    clock += d;
    const cx = camera.x, cz = camera.z;
    const obstacles = driving() ? [{ u: boat.u, d: boat.d }] : [];
    refreshOthers();
    fleet.update(d, obstacles);
    // rondvaartboten
    tour.forEach((b, i) => {
      const near = Math.hypot(b.u - cx, b.d - cz) < SHOW_TOUR;
      mesh.setVisibleAt(tourId[i], near);
      if (!near) return;
      const bob = Math.sin(clock * 1.1 + i * 2) * 0.012;
      boatMatrix(_m, b.u, level(b.u, b.d) + 0.34 + bob, b.d, b.heading, Math.sin(clock * 0.9 + i) * 0.004, Math.sin(clock * 1.3 + i) * 0.006);
      mesh.setMatrixAt(tourId[i], _m);
    });
    // roeiers
    let foam = 0;
    for (const [li, l] of lanes.entries()) {
      l.practice.update(d, driving() ? boat : undefined);
      const pose = l.practice.pose();
      const near = Math.hypot(pose.x - cx, pose.z - cz) < SHOW_ROW;
      for (const id of [l.hullId, ...l.seatIds, ...l.rowerIds, ...l.armIds, ...l.oarIds]) mesh.setVisibleAt(id, near);
      if (!near) { for (const s of l.splashes) s.age = 2; continue; }
      const wave = Math.sin(l.practice.phase * 2 * Math.PI);
      const y = level(pose.x, pose.z) + 0.07 + 0.009 * wave;
      _e.set(0.006 * wave, -Math.PI / 2 - pose.heading, -0.009 * wave, 'YXZ');
      _hull.compose(_p.set(pose.x, y, pose.z), _q.setFromEuler(_e), _s);
      mesh.setMatrixAt(l.hullId, _hull);
      const frame = stroke(l.practice.phase, l.practice.turn);
      for (const [i, z] of stations.entries()) {
        _m.makeTranslation(0, 0.3, z + frame.slide); _m.premultiply(_hull); mesh.setMatrixAt(l.seatIds[i], _m);
        // romp: rechtop op het zitvlak, om de heup voorover/achterover (pitch) en licht gedraaid (twist)
        _q.setFromAxisAngle(AX, frame.pose.pitch); _q2.setFromAxisAngle(AY, frame.pose.twist); _q.multiply(_q2);
        const hip = _a.set(0, 0.33, z + frame.slide);
        _m.compose(hip, _q, _s); _m.premultiply(_hull); mesh.setMatrixAt(l.rowerIds[i], _m);
        _t.compose(hip, _q, _s);
        for (const [j, side] of [1, -1].entries()) {
          const oar = frame.oars[j];
          // riem
          _m.makeRotationFromEuler(oar.rotation); _m.setPosition(oar.gate.x, oar.gate.y, oar.gate.z + z); _m.premultiply(_hull);
          mesh.setMatrixAt(l.oarIds[i * 2 + j], _m);
          // arm: schouder (in rompframe) → greep
          _b.set(0.2 * side, 0.55, 0).applyMatrix4(_t);
          _c.set(oar.grip.x, oar.grip.y, oar.grip.z + z);
          M.limbMatrix(_b, _c, 1, _m); _m.premultiply(_hull); mesh.setMatrixAt(l.armIds[i * 2 + j], _m);
          // spetter als het blad het water raakt
          const wet = oar.blade.y + 0.009 * wave < 0.048;
          if (wet !== l.wet[i * 2 + j]) {
            l.wet[i * 2 + j] = wet;
            if (wet) { _p.set(oar.blade.x, 0, oar.blade.z + z).applyMatrix4(_hull); const sp = l.splashes[l.splashIndex++ % l.splashes.length]; sp.age = 0; sp.x = _p.x; sp.y = level(_p.x, _p.z) + 0.06; sp.z = _p.z; }
          }
        }
      }
      for (const sp of l.splashes) {
        sp.age += d;
        if (sp.age > 1.17 || foam >= rings.instanceMatrix.count - 1) continue;
        const size = 0.083 + 0.42 * sp.age;
        dummy.position.set(sp.x, sp.y, sp.z); dummy.scale.set(size, 0.1, 0.76 * size); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        rings.setMatrixAt(foam++, dummy.matrix);
      }
    }
    // het bootje van de speler (ligt vast of vaart)
    mesh.setVisibleAt(launchId, true);
    if (driving()) {
      lastMotion = motion.update(boat, d);
      wake.update(boat, d);
    } else { lastMotion = { pitch: 0, roll: 0, lift: 0 }; wake.update(undefined, d); }
    const bx = driving() ? boat.u : vessel.berth.u, bz = driving() ? boat.d : vessel.berth.d, bh = driving() ? boat.heading : vessel.berth.heading;
    const sway = driving() ? 0 : Math.sin(clock * 1.2) * 0.008;
    boatMatrix(_m, bx, level(bx, bz) + 0.3 + lastMotion.lift, bz, bh, lastMotion.pitch + sway, lastMotion.roll + sway * 0.7);
    mesh.setMatrixAt(launchId, _m);
    // schuimspoor van het bootje
    if (driving()) {
      for (let i = 0; i < wake.trail.length && foam < rings.instanceMatrix.count; i += 4) {
        const w = wake.trail[i];
        if (w.power < 0.08) continue;
        const age = wake.age(i);
        const size = (0.5 + 0.9 * age) * (0.6 + w.power);
        if (age > 4) break;
        dummy.position.set(w.u - Math.cos(w.phi) * 1.4, level(w.u, w.d) + 0.04, w.d - Math.sin(w.phi) * 1.4);
        dummy.scale.set(size, 0.1, size * 0.8); dummy.rotation.set(0, -w.phi, 0); dummy.updateMatrix();
        rings.setMatrixAt(foam++, dummy.matrix);
      }
    }
    rings.count = foam;
    rings.instanceMatrix.needsUpdate = true;
    // voethoogte van de speler aan boord
    if (driving()) {
      const x = pl.x, z = pl.z;
      let y = deckY(x, z, lastMotion.lift);
      if (boat.transfer) {
        const t = boat.transfer, way = t.boarding ? t.time : t.duration - t.time;
        const walk = smoothstep(way, 0, t.aboard);
        const shore = heightAt(t.destination.step);
        y = shore + (y - shore) * walk;
      }
      footY = y;
      showHud(cruiseStatus(boat, 0));
    }
  }

  return {
    group, mesh, rings, spots, vessel, fleet: fleet, lanes,
    get driving() { return driving(); },
    get state() { return state; },
    get boat() { return boat; },
    get footY() { return footY; },
    prompt, interact, step, update, embark, abandon,
    /** dev: het bootje terugzetten bij een steiger als het vastzit (U/R). */
    recover(actor) { if (state === 'sailing') { boat = recoverBoat(boat, pl, spots); actor.x = pl.x; actor.z = pl.z; actor.heading = -pl.yaw; } },
    dispose() { mesh.dispose(); mat.dispose(); ringGeo.dispose(); ringMat.dispose(); hud?.remove(); },
  };
}
