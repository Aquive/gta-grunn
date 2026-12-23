// Paragliden en longboarden zoals in leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), aangesloten
// op GTA Grunn. Overgenomen gedrag: lib/glideFlight.js (excursions.ts), lib/gliderLift.js, lib/gliderLanding.js,
// lib/wingMotion.js, lib/boardStance.js, lib/boardRide.js (moveRunner/street.ts), src/paraglider.js, src/longboard.js,
// src/gliderCourse.js, src/glideVisuals.js; de camera's volgen web/src/game/follow.ts. Liftknoppen naar gliderLift.ts
// (liftControls). Eigen aan GTA Grunn: startplekken (lib/glideSpots.js), botsingen/stoep (main.js), IK-houding.
//
// Toetsen: E op een startplek = paragliden (vrije vlucht in je kijkrichting); F = longboard pakken/wegleggen
// (Leuven: B, bij ons highscores); op het Forumdak F = ringenparcours. In de lucht: A/D/pijltjes sturen,
// W sneller, Spatie stijgen (Leuven: spring-/lifttoets), Shift dalen/landen.
import * as THREE from 'three';
import { glideFlight } from './lib/glideFlight.js';
import { carveInput, rideStep, stalled } from './lib/boardRide.js';
import { LAUNCHES, launchAt, placeLaunches } from './lib/glideSpots.js';
import { ceiling } from './lib/gliderLift.js';
import { createFootprintIndex, buildingAt } from './lib/photoVisibility.js';
import { findNearestValid } from './lib/unstuck.js';
import { cityEpoch } from './lib/cityVersion.js';
import { pointInPolygon } from './lib/polygon.js';
import { MARTINI_HEIGHT } from './lib/landmarkShapes.js';
import { paraglider } from './paraglider.js';
import { electricBoard } from './longboard.js';
import { gliderCourse } from './gliderCourse.js';
import { landingRing, thermalCue } from './glideVisuals.js';
import { createRiderPose } from './riderPose.js';

const TIPS_KEY = 'grunn.flightTips.v1';
const GRASS = new Set(['gras', 'plantsoen', 'heesters', 'bos', 'bouwland', 'groenvoorziening', 'grasland']);
const STREET_EYE_HEIGHT = 1.72;

/**
 * @param {object} o
 * @param {THREE.Scene} o.scene
 * @param {object} o.city
 * @param {(x:number,z:number)=>number} o.floor  grondhoogte (surfaceY)
 * @param {(x:number,z:number)=>number} o.base   straatpeil (baseY)
 * @param {(x:number,z:number)=>boolean} o.footValid  te voet vrij (src/unstuck.js footValid)
 * @param {(x:number,z:number)=>string} [o.classAt]  BGT-klasse (gras → langzamer op het board)
 * @param {(text:string, ms?:number)=>void} [o.flash]
 * @param {()=>number} [o.lamps]  avondlicht 0..1 (koplamp/achterlicht van het board)
 */
export function createGlijden({ scene, city, floor, base, footValid, classAt = () => '', flash = () => {}, lamps = () => 0, doc = document }) {
  const nav = {
    positionOpen: (p) => footValid(p.x, p.z),
    nearest: (p) => findNearestValid(p.x, p.z, footValid, { maxR: 60 }) ?? p,
  };
  // daken: BAG-hoogte van het pand onder je; de Martinitoren is als landmark lager in de data (alleen de voet)
  let index = null, epoch = -1, towerFeet = [];
  // Martinitoren: kern (geleding 3 en hoger, ± 6,7 m uit het midden) tot de windvaan, daarbuiten de omloop op 40 m
  // (lib/torenUitzicht.js GALLERY_H), zodat een start vanaf de omloop niet over de spits wordt getild
  let towerAt = null;
  const towerHeight = (x, z) => (towerAt && Math.hypot(x - towerAt.x, z - towerAt.z) > 6.7 ? 40 : MARTINI_HEIGHT);
  function buildingIndex() {
    if (!index || epoch !== cityEpoch()) {
      epoch = cityEpoch();
      index = createFootprintIndex(city.buildings ?? []);
      towerFeet = (city.buildings ?? []).filter((b) => b.landmark === 'martinitoren').map((b) => b.footprint);
    }
    return index;
  }
  const roof = (x, z) => {
    const ix = buildingIndex();
    const i = buildingAt(ix, x, z);
    if (i < 0) return -Infinity;
    const b = ix.items[i];
    return base(x, z) + (b.landmark === 'martinitoren' ? towerHeight(x, z) : (b.height ?? 10));
  };
  // hoge toren die je 26 m vooruit al ontwijkt (Leuven: extraRoof voor de Sint-Pieterstoren)
  const extraRoof = (x, z) => {
    buildingIndex();
    for (const f of towerFeet) if (pointInPolygon([x, z], f)) return base(x, z) + towerHeight(x, z);
    return -Infinity;
  };
  const xs = (city.playArea ?? []).map((p) => p[0]), zs = (city.playArea ?? []).map((p) => p[1]);
  const bounds = xs.length ? { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) } : null;
  const flight = glideFlight({ floor, roof, extraRoof, nav, bounds });
  const launches = placeLaunches(city.buildings ?? [], LAUNCHES);
  towerAt = launches.find((l) => l.id === 'martinitoren') ?? null;
  const forum = launches.find((l) => l.id === 'forum');
  const course = gliderCourse(scene, { x: forum.course.x, z: forum.course.z }, forum.course.yaw);
  const ring = landingRing(scene, floor);
  const cue = thermalCue(scene, floor);
  const glider = paraglider(scene);
  const board = electricBoard(floor, lamps);
  scene.add(board.root);
  const rider = createRiderPose();

  // Leuven: person = { x, z, yaw, pitch, riding, velocity }
  const p = { x: 0, z: 0, yaw: 0, velocity: 0 };
  let riding = false, prevY = 0, launchPoint = null, saved = null, lastX = 0, lastZ = 0;
  let camLength = 1, camYaw = 0, camPitch = -0.24;

  // ---- liftknoppen (touch) en hoogtemeter, naar gliderLift.ts liftControls en de 'glide-rate'-meter van street.ts
  const pointers = new Map();
  const panel = doc.createElement('div');
  panel.style.cssText = 'position:fixed;right:14px;bottom:120px;z-index:31;display:none;flex-direction:column;gap:8px;align-items:flex-end;font:600 13px var(--gg-body,system-ui),sans-serif;color:var(--gg-text,#fff)';
  const gauge = doc.createElement('div');
  gauge.style.cssText = 'padding:6px 10px;border-radius:8px;background:var(--gg-panel,rgba(10,14,18,.72));text-align:right;font-variant-numeric:tabular-nums;white-space:pre;line-height:1.35;pointer-events:none';
  const control = (label, key, direction) => {
    const b = doc.createElement('button');
    b.textContent = `${label} `;
    const k = doc.createElement('kbd'); k.textContent = key; b.append(k);
    b.style.cssText = 'min-width:112px;padding:8px 12px;border:2px solid var(--gg-gold,#f5c400);border-radius:999px;background:var(--gg-panel-strong,rgba(11,14,18,.8));color:var(--gg-text,#fff);font:700 14px var(--gg-body,system-ui),sans-serif;touch-action:none';
    b.onpointerdown = (e) => { if (e.button !== 0) return; e.preventDefault(); pointers.set(e.pointerId, direction); b.setPointerCapture(e.pointerId); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = (e) => pointers.delete(e.pointerId);
    b.oncontextmenu = (e) => e.preventDefault();
    return b;
  };
  const upBtn = control('Stijgen', 'Spatie', 1), downBtn = control('Landen', 'Shift', -1);
  panel.append(gauge, upBtn, downBtn);
  doc.body?.append(panel);
  function readLift(enabled, space, shift) {
    panel.style.display = enabled ? 'flex' : 'none';
    if (!enabled) pointers.clear();
    const climb = enabled && (space || [...pointers.values()].includes(1));
    const descend = enabled && !climb && (shift || [...pointers.values()].includes(-1));
    upBtn.style.background = climb ? 'var(--gg-gold,#f5c400)' : ''; upBtn.style.color = climb ? 'var(--gg-ink,#111)' : '';
    downBtn.style.background = descend ? 'var(--gg-gold,#f5c400)' : ''; downBtn.style.color = descend ? 'var(--gg-ink,#111)' : '';
    return { climb, descend };
  }

  function tips() {
    let seen = false;
    try { seen = localStorage.getItem(TIPS_KEY) === 'seen'; localStorage.setItem(TIPS_KEY, 'seen'); } catch { /* alleen dit bezoek */ }
    if (!seen) flash('Paragliden: houd Spatie om te stijgen of Shift om te landen. Boven de Grote Markt stijgt warme lucht.', 6000);
  }
  function launchHere(walker, footY) {
    const g = base(walker.x, walker.z);
    return launchAt(walker.x, walker.z, footY ?? floor(walker.x, walker.z), g, { launches, terrain: floor(walker.x, walker.z) - g });
  }
  function takeOff(walker, y, yaw, withCourse) {
    riding = false;
    board.dismount();
    p.x = walker.x; p.z = walker.z; p.yaw = yaw; p.velocity = 0;
    flight.start(p, y);
    prevY = y;
    launchPoint = { x: p.x, z: p.z };
    camLength = 0.3; camYaw = p.yaw; camPitch = -0.24;
    course.reset(withCourse, y);
    flight.courseActive = !!course.target;
    tips();
  }

  return {
    get flying() { return flight.mode === 'glide'; },
    get riding() { return riding; },
    get active() { return riding || flight.mode === 'glide'; },
    get y() { return flight.y; },
    get wingLoaded() { return !!glider.rig; },
    get boardVisible() { return board.root.visible && board.deck.children.length > 0; },
    flight, course, launches, nav,
    /** Prompttekst voor de E-hint (interactions.setExtra) of null. */
    hint(walker, footY) {
      if (flight.mode) return null;
      const l = launchHere(walker, footY);
      if (!l) return null;
      glider.prepare();
      return l.course ? `E paragliden · F ringenparcours (${l.name})` : `E paragliden (${l.name})`;
    },
    /** E: opstijgen als je op een startplek staat. */
    tryLaunch(walker, footY) {
      if (flight.mode) return false;
      const l = launchHere(walker, footY);
      if (!l) return false;
      let yaw = -walker.heading;
      if (l.id === 'martinitoren') { // op de omloop: niet de kern in, maar van de toren af (vooruit = (−sin yaw, −cos yaw))
        const ox = walker.x - l.x, oz = walker.z - l.z;
        if (-Math.sin(yaw) * ox - Math.cos(yaw) * oz < 0) yaw = Math.atan2(-ox, -oz);
      }
      takeOff(walker, footY ?? floor(walker.x, walker.z), yaw, false);
      flash(`Opgestegen vanaf ${l.name}`, 1500);
      return true;
    },
    /** Direct op het board (src/vervoer.js), zonder het parcours op het Forumdak. */
    mountBoard(walker) {
      if (flight.mode) return false;
      riding = true; p.velocity = 0; p.yaw = -walker.heading; camYaw = p.yaw;
      return true;
    },
    /** F: op het Forumdak het ringenparcours, anders het board pakken/wegleggen. Geeft een melding of null. */
    pressBoard(walker, footY) {
      if (flight.mode) return null;
      const l = launchHere(walker, footY);
      if (l?.course) {
        walker.x = walker.prevX = l.course.x; walker.z = walker.prevZ = l.course.z;
        takeOff(walker, (footY ?? base(l.course.x, l.course.z) + 44) + 3, l.course.yaw, true);
        return 'Ringenparcours: vlieg door de gouden ring';
      }
      riding = !riding;
      p.velocity = 0;
      p.yaw = -walker.heading;
      camYaw = p.yaw;
      if (!riding) board.dismount();
      return riding ? 'Longboard: W/S rijden, A/D carven, Shift sneller · F = afstappen' : 'Board weggelegd';
    },
    /** Vaste stap (FIXED_DT) i.p.v. onFoot.step. resolve() = botsingen van de loper (lib/collision.js). */
    step(inp, dt, walker, resolve) {
      walker.prevX = walker.x; walker.prevZ = walker.z; walker.prevHeading = walker.heading;
      if (flight.mode === 'glide') {
        const { climb, descend } = readLift(true, !!inp.handbrake, !!inp.run);
        p.x = walker.x; p.z = walker.z;
        // Leuven: yaw += dt · (← − → − strafe) · 1,57; heading = −yaw
        p.yaw -= dt * (inp.steer ?? 0) * 1.57;
        prevY = flight.y;
        const { landed } = flight.update(p, { forward: inp.throttle ?? 0, sprint: descend }, dt, climb);
        course.update(p, flight.y);
        flight.courseActive = !!course.target;
        walker.x = p.x; walker.z = p.z; walker.heading = -p.yaw;
        walker.speed = landed ? 0 : flight.speed; walker.steer = 0; walker.lateral = 0;
        if (landed) {
          prevY = flight.y;
          if (course.status) flash(course.status, 3500);
          else flash('Geland', 1200);
          course.reset(false);
          readLift(false);
        }
        return null;
      }
      readLift(false);
      if (!riding) return undefined; // niet afgehandeld
      const input = { forward: inp.throttle ?? 0, strafe: inp.steer ?? 0, sprint: !!inp.run, yaw: p.yaw };
      carveInput(input, p.velocity, dt, GRASS.has(classAt(walker.x, walker.z)));
      const startX = walker.x, startZ = walker.z;
      p.x = walker.x; p.z = walker.z;
      const { dx, dz } = rideStep(p, input, dt);
      walker.x += dx; walker.z += dz;
      walker.heading = -p.yaw;
      walker.speed = p.velocity; walker.steer = 0; walker.lateral = 0;
      const hit = resolve();
      if (stalled(Math.hypot(walker.x - startX, walker.z - startZ), p.velocity, dt)) p.velocity = 0;
      if (hit) p.velocity *= 0.5;
      return hit;
    },
    /** Vóór onFoot.update: de mixer staat stil (idle) zodat de IK-houding niet met loopanimatie vecht. */
    beforeCharacter(walker) {
      if (!riding && !flight.mode) { saved = null; return; }
      saved = { speed: walker.speed, steer: walker.steer };
      walker.speed = 0; walker.steer = 0;
    },
    /** Na onFoot.update: vleugel/board plaatsen, personage erin hangen of erop zetten. alpha = interpolatie vaste stap. */
    afterCharacter(group, walker, pose, dt, alpha = 1) {
      if (saved) { walker.speed = saved.speed; walker.steer = saved.steer; saved = null; }
      const wing = flight.wing;
      if (wing) {
        board.dismount();
        rider.release();
        const y = prevY + (flight.y - prevY) * alpha;
        glider.update(group, pose.x, y, pose.z, flight.facing, wing);
        rider.harness(group, wing);
        ring.show(flight.landing ?? flight.preview);
        cue.update(dt, false, flight.thermal);
      } else {
        glider.hide();
        ring.show(undefined);
        cue.update(dt, false, undefined);
        if (riding) {
          const travel = Math.hypot(pose.x - lastX, pose.z - lastZ);
          const weights = board.update(group, pose.x, pose.z, -pose.heading + Math.PI, 0, dt, Math.min(travel, 2), p.velocity, Math.abs(p.velocity) < 0.05);
          group.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2));
          rider.board(group, weights);
        } else { board.dismount(); rider.release(); group.rotation.x = 0; }
      }
      lastX = pose.x; lastZ = pose.z;
      gauge.textContent = this.gaugeText();
    },
    gaugeText() {
      if (flight.mode !== 'glide') return '';
      const alt = Math.round(flight.y - floor(p.x, p.z));
      const v = flight.vertical;
      const t = flight.thermal;
      const lines = [course.status || `Paragliden · ${alt} m`, `${v >= 0 ? '↑' : '↓'} ${Math.abs(v).toFixed(1).replace('.', ',')} m/s`];
      if (flight.limited) lines.push(`${ceiling} m grens`);
      else if (flight.landingLabel) lines.push(flight.landingLabel);
      else if (t && t.rise > 1) lines.push(`Thermiek · ${t.centre.name}`);
      else if (t && t.distance < 180) lines.push(`Thermiek · ${Math.round(t.distance)} m`);
      return lines.join('\n');
    },
    /** Camera (follow.ts): true = afgehandeld (dan niet de gewone achtervolgingscamera). */
    camera(cam, view, dt, orbit) {
      if (flight.mode === 'glide') {
        // Preserve room for both tips of the ten-metre wing on narrow screens.
        const distance = Math.max(10.1, Math.min(26, 6.92 / (cam.aspect * Math.tan((cam.fov * Math.PI) / 360))));
        const y = prevY + (flight.y - prevY) * 1;
        const origin = new THREE.Vector3(view.x, y + STREET_EYE_HEIGHT, view.z);
        camYaw += Math.atan2(Math.sin(-view.heading - camYaw), Math.cos(-view.heading - camYaw)) * (1 - Math.exp(-dt * 6));
        const yaw = camYaw + (orbit?.yaw ?? 0), pitch = THREE.MathUtils.clamp(camPitch + (orbit?.pitch ?? 0) * 0.6, -1.2, 0.6);
        cam.rotation.set(pitch, yaw, 0, 'YXZ');
        const boom = new THREE.Vector3(0, 2.45, distance).applyQuaternion(cam.quaternion);
        let clear = 1;
        const target = new THREE.Vector3();
        for (let i = 1; i <= 19; i++) {
          target.copy(origin).addScaledVector(boom, i / 19);
          if (floor(target.x, target.z) + 0.32 > target.y) { clear = Math.max(0, (i - 2) / 19); break; }
        }
        const travelled = launchPoint ? Math.hypot(view.x - launchPoint.x, view.z - launchPoint.z) : 99;
        clear = Math.min(clear, (3.8 + travelled * 0.98) / distance);
        camLength += (clear - camLength) * (clear < camLength ? 1 : 1 - Math.exp(-dt * 3));
        cam.position.copy(origin).addScaledVector(boom, camLength);
        return true;
      }
      if (riding) {
        // follow.ts: schouder-boom (0,67·aspect opzij, iets onder ooghoogte, 3,74 m achter), kijkrichting = yaw
        const origin = new THREE.Vector3(view.x, (view.y ?? floor(view.x, view.z)) + STREET_EYE_HEIGHT, view.z);
        camYaw += Math.atan2(Math.sin(p.yaw - camYaw), Math.cos(p.yaw - camYaw)) * (1 - Math.exp(-dt * 10));
        const pitch = THREE.MathUtils.clamp(-0.12 + (orbit?.pitch ?? 0) * 0.6, -1.2, 0.6);
        cam.rotation.set(pitch, camYaw + (orbit?.yaw ?? 0), 0, 'YXZ');
        const boom = new THREE.Vector3(Math.min(0.67, cam.aspect * 0.31), -0.1, 3.74).applyQuaternion(cam.quaternion);
        let clear = 1;
        const probe = new THREE.Vector3();
        for (let i = 1; i <= 12; i++) {
          probe.copy(origin).addScaledVector(boom, i / 12);
          if (!footValid(probe.x, probe.z) || floor(probe.x, probe.z) + 0.32 > probe.y) { clear = Math.max(0.15, (i - 1.5) / 12); break; }
        }
        cam.position.copy(origin).addScaledVector(boom, clear);
        return true;
      }
      return false;
    },
    /** R/respawn, instappen in een auto: alles uit. */
    reset() {
      flight.cancel();
      course.reset(false);
      riding = false;
      board.dismount();
      glider.hide();
      ring.show(undefined);
      readLift(false);
    },
    /** Verder vliegen na herladen kan niet; de laatste stand is te voet. */
    dispose() {
      glider.dispose(); board.dispose(); course.dispose(); ring.dispose(); cue.dispose(); panel.remove();
    },
  };
}
