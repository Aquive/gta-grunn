/**
 * Twee dronken studenten bij de bomen tegenover Vindicat (Grote Markt): rollen over de grond, ontbloot bovenlijf,
 * spijkerbroek, shirt en lege flesjes ernaast. Eén InstancedMesh van capsules (+1 draw call), animatie procedureel
 * (lib/dronken.js). Niet-botsend. Tekstwolkje (DOM) binnen ~12 m, gelal via audio.context() binnen 15 m.
 * `?dronken=1` altijd, `?dronken=0` uit, anders 21–05 u.
 */
import * as THREE from 'three';
import { pointBlocked } from './lib/collision.js';
import { dronkenActive, pickSpot, boysAt, poseAt, lineFor, screamFor, dodgeDir, clampToHome, laughGain } from './lib/dronken.js';

const JEANS = 0x3a5a8c, SHIRT = 0xe8e4d8, BOTTLE = 0x3d6b2a, SHOE = 0x2a2a2a;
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

  // onderdelen per jongen: torso, bekken, 2 benen, hoofd, haar, 2 armen = 9; plus shirt en 3 flesjes
  const PER = 9, N = boys.length * PER + 1 + 3;
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(CAP, mat, N);
  mesh.name = 'dronken'; mesh.frustumCulled = false; mesh.visible = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const col = new THREE.Color();
  boys.forEach((b, i) => {
    const c = [b.skin, JEANS, JEANS, JEANS, b.skin, b.hair, b.skin, b.skin, SHOE];
    // volgorde in `parts`: 0 torso, 1 bekken, 2 been L, 3 been R, 4 hoofd, 5 haar, 6 arm L, 7 arm R, 8 schoenen (één staaf)
    c.forEach((cc, k) => mesh.setColorAt(i * PER + k, col.set(cc)));
  });
  const base = boys.length * PER;
  mesh.setColorAt(base, col.set(SHIRT));
  for (let k = 1; k <= 3; k++) mesh.setColorAt(base + k, col.set(BOTTLE));
  mesh.instanceColor.needsUpdate = true;
  api.group.add(mesh);
  scene.add(api.group);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3(), axis = new THREE.Vector3();
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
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

  function poseBoy(b, t, scale) {
    const p = poseAt(t, b.i + 1);
    const gy = floor(b.x, b.z);
    const hx = Math.cos(b.heading), hz = Math.sin(b.heading); // lengteas (hoofd → voeten loopt tegengesteld)
    const sx = -hz, sz = hx; // zijwaarts
    const cr = Math.cos(p.roll), sr = Math.sin(p.roll);
    // lokaal frame (l = langs lichaam richting hoofd, s = zijwaarts, y = omhoog); rol draait (s,y) om de lengteas
    const W = (l, sd, y) => { // wereldpunt; y is hoogte boven de grond bij ligging op de rug, rolt om as op y=0,17
      const ry = y - 0.17, rs = sd;
      const yy = 0.17 + ry * cr - rs * sr, ss = ry * sr + rs * cr;
      return P(b.x + hx * l + sx * ss, gy + yy, b.z + hz * l + sz * ss);
    };
    const R = 0.15 * scale; // lichaamsstraal
    const sit = p.sit;
    // romp: heupen op l=-0,15, schouders op l=+0,45; bij opzitten klapt de romp om de heup omhoog
    const hip = W(-0.15, 0, 0.17);
    const sh = (() => { const a = sit * 1.0, ll = -0.15 + Math.cos(a) * 0.6, yy = 0.17 + Math.sin(a) * 0.6; return W(ll, 0, yy); })();
    seg(b.i * PER + 0, hip, sh, R * 1.1, R * 0.8); // torso (huid, bloot)
    const hd = (() => { const a = sit * 1.0 + sit * 0.2, ll = -0.15 + Math.cos(a) * 0.82, yy = 0.17 + Math.sin(a) * 0.82 + 0.05; return W(ll, 0, yy); })();
    seg(b.i * PER + 4, hd, hd, R * 0.85); // hoofd
    const hair = { x: hd.x, y: hd.y + 0.04, z: hd.z };
    seg(b.i * PER + 5, hair, hair, R * 0.9, R * 0.9);
    // bekken + benen (spijkerbroek), zwaaien licht
    const pel = W(-0.3, 0, 0.17);
    seg(b.i * PER + 1, W(-0.1, 0, 0.17), pel, R * 1.05, R * 0.9);
    const lg = p.legs;
    seg(b.i * PER + 2, W(-0.3, -0.09, 0.15), W(-1.05 - lg * 0.1, -0.12 - lg * 0.15, 0.13), R * 0.62);
    seg(b.i * PER + 3, W(-0.3, 0.09, 0.15), W(-1.05 + lg * 0.1, 0.12 + lg * 0.15, 0.13), R * 0.62);
    seg(b.i * PER + 8, W(-1.1 - lg * 0.1, -0.12 - lg * 0.15, 0.1), W(-1.1 + lg * 0.1, 0.12 + lg * 0.15, 0.1), R * 0.5); // schoenen
    // armen: schouder → hand; één arm gaat omhoog als `arm` > 0
    const aOut = (side, up) => {
      const base = (() => { const a = sit * 1.0, ll = -0.15 + Math.cos(a) * 0.55, yy = 0.17 + Math.sin(a) * 0.55; return W(ll, side * 0.19, yy); })();
      const hand = up > 0.02 ? P(base.x + (sx * side * 0.1) + hx * 0.1, base.y + 0.7 * up + 0.15 * (1 - up), base.z + sz * side * 0.1 + hz * 0.1)
        : W(-0.15, side * 0.32, 0.12);
      return { base, hand };
    };
    const A = aOut(-1, p.arm), B = aOut(1, 0);
    seg(b.i * PER + 6, A.base, A.hand, R * 0.42);
    seg(b.i * PER + 7, B.base, B.hand, R * 0.42);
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
    if (!on || !camera) { mesh.visible = false; if (bubble) bubble.style.display = 'none'; return; }
    const d0 = Math.hypot(camera.position.x - spot.x, camera.position.z - spot.z);
    mesh.visible = d0 < 220;
    if (!mesh.visible) { if (bubble) bubble.style.display = 'none'; return; }
    if (!paused) t += dt;
    if (!propsDone) { placeProps(); propsDone = true; }
    const now = t;
    let nearest = null;
    boys.forEach((b) => {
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
      poseBoy(b, now, 1);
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
