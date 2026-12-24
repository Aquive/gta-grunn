/**
 * Twee dronken studenten bij de bomen tegenover Vindicat (Grote Markt): Leuven-figuren (Survivor, src/people.js) met
 * ontbloot bovenlijf en spijkerbroek, liggend en rollend (eigen stand `orient`, houding uit lib/dronken.js), shirt en
 * flesjes ernaast = één InstancedMesh van capsules (+1 draw call). Niet-botsend. Tekstwolkje (DOM) binnen ~12 m, gelal via audio.context() binnen 15 m.
 * `?dronken=1` altijd, `?dronken=0` uit, anders 21–05 u.
 */
import * as THREE from 'three';
import { pointBlocked } from './lib/collision.js';
import { getPeople } from './people.js';
import { pickLook, partBit, hexToLinear } from './lib/people.js';
import { dronkenActive, pickSpot, boysAt, poseAt, lineFor, screamFor, dodgeDir, clampToHome, laughGain } from './lib/dronken.js';

const SHIRT = 0xe8e4d8, BOTTLE = 0x3d6b2a;
const HIP_H = 0.95, HIP_Y = 0.17; // heuphoogte van de Survivor (m) en heup boven de grond bij liggen
/** Leuven-figuur: spijkerbroek, ontbloot bovenlijf (coatRGB = huid, `bare`), geen accessoires; portret per jongen. */
function boyLook(b) {
  const l = pickLook(9500 + b.i, { female: false });
  const mask = l.mask & ~(partBit('cane') | partBit('skirt') | partBit('backpack') | partBit('shoulderbag') | partBit('cap') | partBit('longhair') | partBit('bun'));
  return { ...l, mask, portrait: b.portrait, bare: true, clip: 'idle', stoop: 0, scale: 1, rain: false, coatRGB: hexToLinear(b.chest), pantsRGB: hexToLinear('#3a5a8c') };
}
const UP = new THREE.Vector3(0, 1, 0);
const CAP = new THREE.CapsuleGeometry(0.5, 1, 4, 10); // totale hoogte 2, straal 0,5 (langs Y)

/** Laag, wat schor gelach ('ha ha ha') of een slepend deuntje, via de master-gain. */
function laugh(ctx, master, gain, pan, sing) {
  const out = ctx.createGain(); out.gain.value = gain;
  const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
  out.connect(p); p.connect(master);
  const t0 = ctx.currentTime + 0.02, n = sing ? 5 : 4 + (Math.random() * 3 | 0);
  const base = 150 + Math.random() * 70;
  for (let i = 0; i < n; i++) {
    const t = t0 + i * (sing ? 0.42 : 0.19), dur = sing ? 0.38 : 0.12;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    const f = sing ? base * [1, 1.12, 1.26, 1.12, 1][i] : base * (1 - i * 0.05);
    o.frequency.setValueAtTime(f * 1.1, t); o.frequency.exponentialRampToValueAtTime(f, t + dur);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(bp); bp.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.05);
    o.onended = () => { o.disconnect(); bp.disconnect(); g.disconnect(); };
  }
  setTimeout(() => { out.disconnect(); p.disconnect(); }, (n * 0.45 + 0.6) * 1000);
}

export function createDronken({ scene, city, floor, collisionGrid, audio, search = location.search, hours = () => 12 }) {
  const trees = (city.props ?? []).filter((p) => p.kind === 'tree');
  const spot = pickSpot(trees, { blocked: (x, z) => (collisionGrid ? pointBlocked(collisionGrid(), x, z, 0.5) : false) });
  const boys = boysAt(spot).map((b, i) => ({ ...b, i, home: { x: b.x, z: b.z }, away: 0, awayDir: { x: 0, z: 0 }, speechAt: 4 + i * 5, round: 0, bubbleUntil: 0, text: '', laughAt: 6 + i * 4, lastHeading: b.heading }));
  const api = { group: new THREE.Group(), spot, boys, active: false, update() {} };
  if (!boys.length) return api;

  // rekwisieten (shirt + 3 flesjes) = capsules in één InstancedMesh; de jongens zelf zijn Leuven-mensen (src/people.js)
  const N = 1 + 3;
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(CAP, mat, N);
  mesh.name = 'dronken'; mesh.frustumCulled = false; mesh.visible = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const col = new THREE.Color();
  const base = 0;
  mesh.setColorAt(base, col.set(SHIRT));
  for (let k = 1; k <= 3; k++) mesh.setColorAt(base + k, col.set(BOTTLE));
  mesh.instanceColor.needsUpdate = true;
  api.group.add(mesh);
  scene.add(api.group);

  const mk = (b) => ({ id: b.i + 1, x: b.x, z: b.z, prevX: b.x, prevZ: b.z, heading: 0, prevHeading: 0, speed: 0, clip: 'idle', clipPhase: 0, hidden: true, gy: 0, orient: new THREE.Quaternion(), look: boyLook(b) });
  const figs = boys.map(mk);
  let show = false;
  getPeople().addSource({ list: figs, kind: 'ped', idBase: 9500, visible: () => show, priority: 5 });

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3(), axis = new THREE.Vector3();
  const qb = new THREE.Quaternion();
  const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), up3 = new THREE.Vector3(0, 1, 0), hv = new THREE.Vector3(), rel = new THREE.Vector3();
  /** capsule van punt a naar punt b met straal r (wereld); y-scale = lengte/2 */
  function seg(idx, a, b, r, rz = r) {
    axis.set(b.x - a.x, b.y - a.y, b.z - a.z); const L = axis.length() + 2 * r;
    q.setFromUnitVectors(UP, axis.normalize());
    pos.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    s.set(r / 0.5, Math.max(L, 2 * r) / 2, rz / 0.5);
    m.compose(pos, q, s); mesh.setMatrixAt(idx, m);
  }
  const P = (x, y, z) => ({ x, y, z });

  // bijpassende vaste rekwisieten (shirt + flesjes) naast de eerste jongen, schuin achter het tweede paar
  const props = { shirt: null, bottles: [] };
  if (spot) {
    const hd = boys[0].heading, ax = Math.cos(hd), az = Math.sin(hd), px = -az, pz = ax;
    const b0 = boys[0];
    props.shirt = { x: b0.home.x + px * 1.6 + ax * 0.3, z: b0.home.z + pz * 1.6 + az * 0.3, rot: 0.6 };
    props.bottles = [
      { x: b0.home.x + px * 2.4 + ax * 1.0, z: b0.home.z + pz * 2.4 + az * 1.0, rot: 1.1 },
      { x: b0.home.x + px * 2.0 - ax * 0.6, z: b0.home.z + pz * 2.0 - az * 0.6, rot: 2.2 },
      { x: boys[1].home.x - px * 1.4 + ax * 0.5, z: boys[1].home.z - pz * 1.4 + az * 0.5, rot: 0.3 },
    ];
  }
  function placeProps() {
    const sh = props.shirt;
    pos.set(sh.x, floor(sh.x, sh.z) + 0.03, sh.z);
    q.setFromAxisAngle(UP, sh.rot); // plat shirt: capsule gekanteld en platgedrukt
    qb.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2); q.multiply(qb);
    s.set(0.04 / 0.5, 0.45, 0.45 / 0.5 * 0.5);
    m.compose(pos, q, s); mesh.setMatrixAt(base, m);
    props.bottles.forEach((bt, k) => {
      const y = floor(bt.x, bt.z) + 0.05;
      const dx = Math.cos(bt.rot) * 0.11, dz = Math.sin(bt.rot) * 0.11;
      seg(base + 1 + k, P(bt.x - dx, y, bt.z - dz), P(bt.x + dx, y, bt.z + dz), 0.032);
    });
  }

  /**
   * Houding: op de rug op de grond met het hoofd naar (hx,hz); `roll` draait om de lengteas, `sit` klapt de romp om de
   * heup omhoog. De figuur (voeten = oorsprong, gezicht naar −z, hoofd naar +y) krijgt zijn eigen stand via `orient`.
   */
  function poseBoy(b, t, i) {
    const p = poseAt(t, b.i + 1), f = figs[i];
    const gy = floor(b.x, b.z);
    hv.set(Math.cos(b.heading), 0, Math.sin(b.heading));
    const sa = p.sit * 1.0, cs = Math.cos(sa), sn = Math.sin(sa);
    by.copy(hv).multiplyScalar(cs).addScaledVector(up3, sn); // lengteas (voeten → hoofd)
    bz.copy(up3).multiplyScalar(-cs).addScaledVector(hv, sn); // achterkant (gezicht = −z kijkt omhoog bij liggen)
    bx.crossVectors(by, bz);
    m.makeBasis(bx, by, bz); q.setFromRotationMatrix(m);
    qb.setFromAxisAngle(UP, p.roll * (1 - p.sit)); q.multiply(qb); // rollen om de eigen lengteas
    f.orient.copy(q);
    // heup (0, HIP_H, 0) blijft op ~0,16 m boven de grond; voeten = heup − q·heup
    rel.set(0, HIP_H, 0).applyQuaternion(q);
    f.x = f.prevX = b.x - rel.x; f.z = f.prevZ = b.z - rel.z; f.gy = gy + HIP_Y - rel.y;
    f.heading = f.prevHeading = 0;
    f.hidden = false;
    f.look.bare = true;
    if (p.arm > 0.05) { f.clip = 'drink'; f.clipPhase = 0.2 + p.arm * 0.3; } else { f.clip = 'idle'; f.clipPhase = (t / 9 + b.i * 0.37) % 1; }
  }

  // tekstwolkje (DOM) boven het hoofd
  const bubble = typeof document !== 'undefined' ? document.createElement('div') : null;
  if (bubble) {
    bubble.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:20;display:none;max-width:200px;padding:5px 9px;border-radius:12px;background:rgba(255,255,255,.92);color:#222;font:600 13px system-ui,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.35);transform:translate(-50%,-100%)';
    bubble.dataset.video = '1'; // mee in de video-opname (src/videoRec.js)
    document.body.appendChild(bubble);
  }
  const v3 = new THREE.Vector3();
  let propsDone = false, t = 0;

  api.update = function update({ dt, camera, player, car, hours: h = hours(), paused }) {
    const on = dronkenActive(search, h);
    api.active = on;
    show = false;
    if (!on || !camera) { mesh.visible = false; figs.forEach((f) => { f.hidden = true; }); if (bubble) bubble.style.display = 'none'; return; }
    const d0 = Math.hypot(camera.position.x - spot.x, camera.position.z - spot.z);
    mesh.visible = d0 < 220;
    show = mesh.visible;
    if (!mesh.visible) { if (bubble) bubble.style.display = 'none'; return; }
    if (!paused) t += dt;
    if (!propsDone) { placeProps(); propsDone = true; }
    const now = t;
    let nearest = null;
    boys.forEach((b, bi) => {
      if (!paused) {
        const dd = dodgeDir(b, car);
        if (dd && b.away <= 0) { b.away = 1.6; b.awayDir = dd; b.round++; b.text = screamFor(b.i, b.round); b.bubbleUntil = now + 2.2; if (audio?.hey && Math.hypot(b.x - camera.position.x, b.z - camera.position.z) < 25) audio.hey(); }
        if (b.away > 0) { // wegrollen, vertraagt
          b.away -= dt; const sp = 3.2 * Math.max(0, b.away / 1.6);
          const n = clampToHome({ x: b.x + b.awayDir.x * sp * dt, z: b.z + b.awayDir.z * sp * dt }, b.home, 6);
          b.x = n.x; b.z = n.z;
        } else { // langzaam terug naar de plek
          const dx = b.home.x - b.x, dz = b.home.z - b.z, d = Math.hypot(dx, dz);
          if (d > 0.05) { const st = Math.min(d, 0.25 * dt); b.x += (dx / d) * st; b.z += (dz / d) * st; }
        }
      }
      poseBoy(b, now, bi);
      const dist = Math.hypot(b.x - camera.position.x, b.z - camera.position.z);
      if (!paused && now > b.speechAt && dist < 12 && now > b.bubbleUntil) {
        b.round++; b.text = lineFor(b.i, b.round); b.bubbleUntil = now + 3.6; b.speechAt = now + 9 + b.i * 3;
      }
      if (!paused && now > b.laughAt) {
        b.laughAt = now + 7 + b.i * 2.5 + ((b.round * 7) % 5);
        const g = laughGain(dist, 15); const a = audio?.context?.();
        if (g > 0.01 && a && a.ctx.state === 'running') {
          camera.getWorldDirection(v3);
          const pan = ((b.x - camera.position.x) * -v3.z + (b.z - camera.position.z) * v3.x) / Math.max(dist, 1);
          laugh(a.ctx, a.master, 0.28 * g, pan, (b.round % 3) === 0);
        }
      }
      if (now < b.bubbleUntil && dist < 14 && (!nearest || dist < nearest.dist)) nearest = { b, dist };
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (bubble) {
      if (nearest) {
        const b = nearest.b; v3.set(b.x, floor(b.x, b.z) + 1.0, b.z).project(camera);
        if (v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1) {
          bubble.textContent = b.text; bubble.style.display = 'block';
          bubble.style.left = `${(v3.x * 0.5 + 0.5) * innerWidth}px`; bubble.style.top = `${(-v3.y * 0.5 + 0.5) * innerHeight}px`;
        } else bubble.style.display = 'none';
      } else bubble.style.display = 'none';
    }
  };
  return api;
}
