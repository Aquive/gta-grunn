import * as THREE from 'three';
import { startKnock, stepKnock, knockDirection } from './lib/knockdown.js';
import { surfaceAlong } from './lib/surface.js';
import {
  DOG_BREEDS, groupLayout, followStep, leashEnds, memberLook, nightOf, offsetToWorld, pickPersona, propColor,
  pushedPose, wander, findPersonaId, barkGain, barkDelay, barkPitch,
} from './lib/crowd.js';
import { partBit } from './lib/people.js';
import { pointBlocked } from './lib/collision.js';
import { distToPlayer, PED } from './lib/pedestrians.js';
import { pickFreeSlot, slotCandidates, fleeTarget } from './lib/crowd.js';
import { crossesGate } from './lib/bridgeOpenings.js';
import { createCrowdPropsMesh, PROP_KIND, advanceWheelPhase, signedAlong } from './crowdProps.js';

// Groepjes bij de voetgangers: elke voetganger uit de simulatie is een 'leider' met een persona (lib/crowd.js):
// alleen, stel, ouder met kind(eren), ouder met kinderwagen, baasje met hond of oudere met rollator. Volgers (partner,
// kinderen) zijn extra VAT-figuren in de gedeelde renderer (src/people.js); kinderwagen, rollator, hond en lijn staan
// in één InstancedMesh (src/crowdProps.js, +1 draw call). De persona wordt opnieuw gekozen bij elke respawn van de
// leider (buiten beeld), met de nachtfactor van dat moment: 's nachts minder kinderen en kinderwagens.
// Volgers en hond zijn aanrijdbaar (−50, zij springen weg, de leider schrikt en blijft 1,5 s staan) en lopen niet door gevels
// (pointBlocked op het botsingsraster; bij een gevel schuiven ze naar de leider toe of achter hem). Bij stilstand van de leider blijven ze staan.

const MAX_FOLLOWERS = 2, PROP_DIST = 95, WALL_DIST = 120, FLEE_TIME = 1.2, SCARE_TIME = 1.5, WALL_MARGIN = 0.25;

/**
 * @param leaders  voetgangers met x/z/heading/prev*, speed, pace (lib/pedestrians.js) of een eigen lijst (demo)
 * @param people   getPeople()
 */
export function createCrowd(leaders, people, { idBase = 0, visible = () => true, night: forcedNight = null, persona: forced = null } = {}) {
  const followers = [];
  const state = leaders.map((p, i) => {
    const fs = Array.from({ length: MAX_FOLLOWERS }, (_, k) => {
      const f = { id: i * MAX_FOLLOWERS + k, x: p.x, z: p.z, prevX: p.x, prevZ: p.z, heading: 0, prevHeading: 0, speed: 0, hidden: true, look: null };
      followers.push(f);
      return f;
    });
    const prop = { x: 0, z: 0, prevX: 0, prevZ: 0, heading: 0, prevHeading: 0, scale: 1, phase: 0 };
    return { persona: null, layout: null, lastX: NaN, lastZ: NaN, fs, prop, color: new THREE.Color(), leash: new THREE.Color() };
  });
  people.addSource({ list: followers, kind: 'ped', idBase: 200000, visible });

  let night = 0, t = 0;
  let curGrid = null;
  const wallTest = (x, z) => pointBlocked(curGrid, x, z, WALL_MARGIN), noWall = () => false;

  /** Speler rijdt tegen f (volger of hond) aan? Dan: wegspringen + leider schrikt; geeft 1 bij een nieuwe aanrijding. */
  function hitBy(f, p, player, dt, knockable = false) {
    if (f.cooldown > 0) f.cooldown -= dt;
    if (f.flee > 0) f.flee -= dt;
    if (!player || Math.abs(f.x - player.x) > 8 || Math.abs(f.z - player.z) > 8) return 0;
    if (distToPlayer(f.x, f.z, player) >= PED.radius) return 0;
    f.flee = FLEE_TIME; f.fx = player.x; f.fz = player.z;
    p.hold = Math.max(p.hold ?? 0, SCARE_TIME);
    if (!(f.cooldown > 0) && Math.abs(player.speed ?? 0) > PED.hitSpeed) {
      f.cooldown = PED.cooldown;
      if (knockable) { const kd = knockDirection(player, f.x, f.z); startKnock(f, kd.x, kd.z, player.speed); } // omver (lib/knockdown.js)
      return 1;
    }
    return 0;
  }
  function assign(i) {
    const p = leaders[i], st = state[i], id = idBase + (p.id ?? i);
    const persona = forced?.[i] ?? pickPersona(id, forcedNight ?? night);
    st.persona = persona;
    st.layout = groupLayout(persona);
    p.look = memberLook(id, persona, 0);
    // tempo van de groep: de langzaamste bepaalt (kinderen 0,9, kinderwagen 0,95)
    p.pace = p.look.pace * (persona.group === 'family' ? 0.9 : persona.group === 'stroller' ? 0.95 : 1);
    st.fs.forEach((f, k) => {
      f.hidden = k >= persona.followers.length;
      f.knock = null; f.tip = 0; f.clip = null; // nieuwe groep: niemand ligt nog
      if (!f.hidden) f.look = memberLook(id, persona, k + 1);
    });
    if (persona.prop) {
      const kind = persona.prop === 'dog' ? 'leash' : persona.prop;
      st.color.set(persona.prop === 'dog' ? DOG_BREEDS[persona.breed].coats[persona.coat] : propColor(persona.prop, id));
      st.leash.set(propColor(kind === 'leash' ? 'leash' : persona.prop, id));
    }
    st.snap = true;
  }

  function readNight() {
    let root = people.group; while (root.parent) root = root.parent;
    night = nightOf(root.userData?.dayMode);
  }
  // Wachtlijnen (open brug, lib/bridgeOpenings.js crossesGate): volgers en hond blijven voor de slagboom, net als hun leider
  let gateFn = null, gates = null;
  const guard = (f) => {
    if (!gates) return;
    for (let i = 0; i < gates.length; i++) if (crossesGate(gates[i], f.prevX, f.prevZ, f.x, f.z)) { f.x = f.prevX; f.z = f.prevZ; return; }
  };
  function step(dt, player = null, grid = null) {
    gates = gateFn ? gateFn() : null;
    t += dt;
    let hits = 0;
    curGrid = grid;
    readNight(); // vóór de eerste plaatsing al bekend (?time=night)
    for (let i = 0; i < leaders.length; i++) {
      const p = leaders[i], st = state[i];
      // respawn (sprong) of eerste plaatsing: nieuwe persona, volgers en prop er direct naast
      if (!(Math.hypot(p.x - st.lastX, p.z - st.lastZ) < 3)) assign(i);
      st.lastX = p.x; st.lastZ = p.z;
      const id = idBase + (p.id ?? i), L = st.layout, snap = st.snap;
      st.snap = false;
      // verborgen leider (begrenzing actieve voetgangers): volgers en prop verdwijnen mee
      st.fs.forEach((f, k) => {
        f.prevX = f.x; f.prevZ = f.z; f.prevHeading = f.heading;
        f.hidden = !!p.hidden || k >= st.persona.followers.length;
        if (f.hidden) return;
        const m = L.members[k];
        const [wr, wf] = f.look.age === 'child' ? wander(id * 3 + k, t, 0.12) : [0, 0];
        const near = grid && (!player || (Math.abs(p.x - player.x) < WALL_DIST && Math.abs(p.z - player.z) < WALL_DIST));
        const blocked = near ? wallTest : noWall;
        if (f.knock) { const o = stepKnock(f, dt); f.x += o.mx; f.z += o.mz; f.clip = f.knock ? 'idle' : null; if (near && blocked(f.x, f.z)) { f.x = f.prevX; f.z = f.prevZ; } f.speed = 0; return; } // ligt even
        hits += hitBy(f, p, player, dt, true);
        let [tx, tz] = pickFreeSlot(p.x, p.z, p.heading, slotCandidates(m.right + wr, m.fwd + wf, k), blocked);
        if (snap) { f.x = f.prevX = tx; f.z = f.prevZ = tz; f.heading = f.prevHeading = p.heading; }
        else if (f.flee > 0) {
          [tx, tz] = fleeTarget(f.x, f.z, f.fx, f.fz, 1.5);
          if (!blocked(tx, tz)) followStep(f, tx, tz, p.heading, dt, { rate: 8 });
        } else {
          followStep(f, tx, tz, p.heading, dt);
          if (near && blocked(f.x, f.z) && !blocked(f.prevX, f.prevZ)) { f.x = f.prevX; f.z = f.prevZ; }
        }
        guard(f);
        f.speed = p.speed;
      });
      const pr = st.prop;
      pr.prevX = pr.x; pr.prevZ = pr.z; pr.prevHeading = pr.heading;
      if (!st.persona.prop) continue;
      const sc = p.look.scale;
      if (st.persona.prop === 'dog') {
        const [wr, wf] = wander(id, t, 0.35);
        const near = grid && (!player || (Math.abs(p.x - player.x) < WALL_DIST && Math.abs(p.z - player.z) < WALL_DIST));
        const blocked = near ? wallTest : noWall;
        hits += hitBy(pr, p, player, dt);
        const [tx, tz] = pickFreeSlot(p.x, p.z, p.heading, slotCandidates(L.prop.right * sc + wr, L.prop.fwd * sc + wf, 0), blocked);
        if (snap) { pr.x = pr.prevX = tx; pr.z = pr.prevZ = tz; pr.heading = pr.prevHeading = p.heading; }
        else if (pr.flee > 0) {
          const [fx, fz] = fleeTarget(pr.x, pr.z, pr.fx, pr.fz, 2.5);
          if (!blocked(fx, fz)) followStep(pr, fx, fz, p.heading, dt, { rate: 8, useMotion: true });
        } else {
          followStep(pr, tx, tz, p.heading, dt, { rate: 3, useMotion: true });
          if (near && blocked(pr.x, pr.z) && !blocked(pr.prevX, pr.prevZ)) { pr.x = pr.prevX; pr.z = pr.prevZ; }
        }
      } else {
        const q = pushedPose(p.x, p.z, p.heading, L.prop.fwd, sc);
        pr.x = q.x; pr.z = q.z; pr.heading = q.heading;
        if (snap) { pr.prevX = pr.x; pr.prevZ = pr.z; pr.prevHeading = pr.heading; }
      }
      if (st.persona.prop === 'dog') guard(pr);
      pr.scale = sc;
    }
    return hits;
  }

  // ---------- tekenen (updater van de VAT-renderer: zelfde camera, interpolatie en frustum)
  const props = createCrowdPropsMesh(96);
  people.group.add(props.mesh);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const sphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3(), fwd = new THREE.Vector3();
  const lerpH = (a, b, k) => { const d = b - a; return a + Math.atan2(Math.sin(d), Math.cos(d)) * k; };
  let elapsed = 0;

  /** Af en toe een blaf als de luisteraar (camera) dichtbij is; vaker bij een schrik of als de speler hard rijdt. onBark(gain, pan, pitch) hangt main.js aan audio.bark. */
  function bark(pr, x, z, br, camera) {
    if (!api.onBark) return;
    const d = Math.hypot(x - camera.position.x, z - camera.position.z), g = barkGain(d);
    if (!(g > 0)) return;
    if (pr.flee > 0 && !(pr.barkedFlee > 0)) { pr.nextBark = elapsed; pr.barkedFlee = FLEE_TIME; }
    else if (!(pr.flee > 0)) pr.barkedFlee = 0;
    if (pr.nextBark === undefined) pr.nextBark = elapsed + barkDelay(Math.random(), listenerSpeed);
    if (elapsed < pr.nextBark) return;
    pr.nextBark = elapsed + barkDelay(Math.random(), listenerSpeed, pr.flee > 0);
    camera.getWorldDirection(dir);
    const pan = (x - camera.position.x) * -dir.z + (z - camera.position.z) * dir.x; // rechts van de kijkrichting = positief
    api.onBark(g, Math.max(-1, Math.min(1, pan / Math.max(d, 1))), barkPitch(br.len));
  }
  let listenerSpeed = 0, lastCamX = NaN, lastCamZ = NaN;

  function draw(camera, alpha, dt, frustum) {
    if (dt > 0 && Number.isFinite(lastCamX)) listenerSpeed += (Math.hypot(camera.position.x - lastCamX, camera.position.z - lastCamZ) / dt - listenerSpeed) * 0.1;
    lastCamX = camera.position.x; lastCamZ = camera.position.z;
    elapsed += dt;
    let n = 0;
    const show = visible();
    for (let i = 0; i < leaders.length && show; i++) {
      const st = state[i], pr = st.prop, persona = st.persona;
      const p = leaders[i];
      if (!persona?.prop || p.hidden) continue;
      const x = pr.prevX + (pr.x - pr.prevX) * alpha, z = pr.prevZ + (pr.z - pr.prevZ) * alpha;
      const mdx = x - (pr.lastDrawX ?? x), mdz = z - (pr.lastDrawZ ?? z);
      const moved = Math.hypot(mdx, mdz);
      pr.lastDrawX = x; pr.lastDrawZ = z;
      if (Math.hypot(x - camera.position.x, z - camera.position.z) > PROP_DIST || n + 2 > props.max) continue;
      sphere.center.set(x, 0.5, z);
      if (!frustum.intersectsSphere(sphere)) continue;
      const h = lerpH(pr.prevHeading, pr.heading, alpha), gy = surfaceAlong(x, z, h); // zelfde hoogtekeuze als de lopers (people.js): op een dek boven een onderdoorgang het dek
      q.setFromAxisAngle(up, -h);
      if (persona.prop === 'dog') {
        const br = DOG_BREEDS[persona.breed];
        if (moved < 1) pr.phase = (pr.phase + moved / (0.75 * br.len)) % 1;
        const amp = Math.min(1, (moved / Math.max(dt, 1e-3)) / 0.8);
        m4.compose(pos.set(x, gy, z), q, scl.set(br.width, br.height, br.len));
        props.set(n++, PROP_KIND.dog, m4, st.color, pr.phase, amp, br.ears);
        bark(pr, x, z, br, camera);
        // lijn: hand van het baasje → halsband
        const lx = p.prevX + (p.x - p.prevX) * alpha, lz = p.prevZ + (p.z - p.prevZ) * alpha;
        const e = leashEnds({ x: lx, z: lz, heading: lerpH(p.prevHeading, p.heading, alpha), scale: p.look.scale }, { x, z, heading: h }, br);
        A.set(e[0], surfaceAlong(e[0], e[2], lerpH(p.prevHeading, p.heading, alpha)) + e[1], e[2]); B.set(e[3], gy + e[4], e[5]);
        dir.subVectors(B, A);
        side.crossVectors(dir, up).normalize().multiplyScalar(0.012);
        fwd.crossVectors(side, dir).normalize().multiplyScalar(0.012);
        m4.makeBasis(side, dir, fwd).setPosition(A);
        props.set(n++, PROP_KIND.leash, m4, st.leash);
      } else {
        m4.compose(pos.set(x, gy, z), q, scl.setScalar(pr.scale));
        pr.phase = advanceWheelPhase(pr.phase, signedAlong(mdx, mdz, h), pr.scale); // achteruit = wielen terug
        props.set(n++, PROP_KIND[persona.prop], m4, st.color, pr.phase);
      }
    }
    props.commit(n, elapsed);
  }
  people.addUpdater(draw);

  const api = { step, setGates(fn) { gateFn = fn; }, followers, state, props, onBark: null, get night() { return night; } };
  return api;
}

/**
 * Dev-opstelling (?crowddemo=x,z[,lengte]): van elk groepstype één, naast elkaar heen en weer lopend (standaard 10 m), plus een
 * oudere met stok, een vrouw met rok en lang haar en een oudere man met pet, zodat alle variaties in één beeld staan.
 */
export function createCrowdDemo(people, x0, z0, len = 10) {
  const wanted = [
    ['stroller'], ['dog'], ['family'], ['rollator'], ['couple'],
    ['single', (l) => l.mask & partBit('cane')], ['single', (l) => l.female && l.mask & partBit('skirt') && l.mask & partBit('longhair')],
    ['dog'], ['single', (l) => l.age === 'elder' && l.mask & partBit('cap')], ['family', (l) => l.female && l.mask & partBit('bun')],
  ];
  const personas = [], leaders = [];
  wanted.forEach(([group, pred], i) => {
    const id = findPersonaId(group, (persona, look) => !pred || pred(look), 7000 + i * 1000);
    personas.push(pickPersona(id));
    const x = x0 + (i - (wanted.length - 1) / 2) * 1.9;
    leaders.push({ id, x, z: z0, prevX: x, prevZ: z0, heading: 0, prevHeading: 0, speed: 1.3, pace: 1, dir: 1, z0 });
  });
  people.addSource({ list: leaders, kind: 'ped', idBase: 0 });
  const crowd = createCrowd(leaders, people, { persona: personas });
  return {
    step(dt) {
      for (const p of leaders) {
        p.prevX = p.x; p.prevZ = p.z; p.prevHeading = p.heading;
        const v = 1.3 * (p.pace ?? 1);
        p.z -= p.dir * v * dt;
        if (p.z < p.z0 - len) p.dir = -1; else if (p.z > p.z0) p.dir = 1;
        p.heading = p.dir > 0 ? 0 : Math.PI;
        p.speed = v;
      }
      crowd.step(dt);
    },
    crowd,
  };
}
