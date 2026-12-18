// Beweegbare bruggen die opengaan (schema en fasen: lib/bridgeOpenings.js; geometrie: lib/bridgeModels.js via canals.js).
//
// Tekenen: één BatchedMesh 'brug-beweegbaar' voor alle vallen/draaidelen, slagboomarmen en knipperlampen (1 draw call;
// animatie via de instance-matrices, lampen via setVisibleAt) en per open brug een dieptesnede (renderOrder −3, zoals de
// grond-uitsparing in world.js) die de gewone rijbaan op het val verbergt: water en kademuren (RO_SUNKEN) zijn dan al
// getekend, de grond erna valt weg (+1 draw call per open brug in beeld).
// Wereld: botsing (slagbomen, randen van het gat) via `poly.broken`, wachtlijnen voor verkeer (traffic.setHolds) en
// voetgangers (sim.setGates), en wie op het val staat als het opengaat wordt vóór de slagboom gezet (kick).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { openingsOn, phaseAt, openLeft, blinkOn, CLOSED, LEAF_ANGLE, SWING_ANGLE, OPEN_REAL, hash01, newRun, runElapsed, runDone, scheduledRun } from './lib/bridgeOpenings.js';
import { BARRIER_RED, BARRIER_WHITE, GLOW_RED, ARM_LEN } from './lib/bridgeModels.js';

const RO_CUT = -3; // = world.js: na water/kades (RO_SUNKEN), vóór de grond

function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Slagboomarm in lokale coördinaten: van de as (0) omhoog tot ARM_LEN, rood/wit in stukken van 0,5 m. */
function armGeometry() {
  const n = Math.round(ARM_LEN / 0.5), parts = [];
  for (let k = 0; k < n; k++) parts.push(colored(new THREE.BoxGeometry(0.1, 0.5, 0.1).translate(0, 0.25 + k * 0.5, 0), k % 2 ? BARRIER_WHITE : BARRIER_RED));
  return mergeGeometries(parts, false);
}

/** Dieptesnede: dozen van cutBot tot cutY over de rechthoeken [a0, a1, s0, s1] (as-coördinaten van de groep). */
function cutGeometry(dyn) {
  const { cuts, cutY, cutBot } = dyn.model.moving, g = dyn.model.group, parts = [];
  for (const [a0, a1, s0, s1] of cuts) {
    if (a1 - a0 < 0.1) continue;
    const [x, z] = g.at((a0 + a1) / 2, (s0 + s1) / 2);
    const b = new THREE.BoxGeometry(a1 - a0, cutY - cutBot, s1 - s0).rotateY(-g.rot).translate(x, (cutY + cutBot) / 2, z);
    b.deleteAttribute('uv'); b.deleteAttribute('normal');
    parts.push(b);
  }
  return parts.length ? mergeGeometries(parts, false) : null;
}

const _t2 = new THREE.Matrix4(), _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4(), _v = new THREE.Vector3();

/**
 * @param {object[]} movable  canals.movable (per brug { name, kind, model, leafGeo, barrierPolys, gapPolys })
 * @param {{ mode: 'off'|'now'|'schedule', hps: () => number, rail?: {x,y,z,rot}[], railGeometry?, railMaterial?, traffic?: () => object[], walkers?: () => object[], evict?: (inside) => void }} opts
 *   hps = speluren per echte seconde; rail = leuninglampen die op een val staan (props.railMoved) met geometrie/materiaal;
 *   traffic/walkers = lijsten met {x, z, removed?, hidden?} (wie er nog op het val staat, laat de brug eerst leeglopen);
 *   evict(inside) zet wie dan nog op het val staat netjes weg.
 */
export function createBridgeOpen(movable = [], { mode = 'schedule', hps = () => 1 / 60, rail = [], railGeometry = null, railMaterial = null, traffic = null, walkers = null, evict = null } = {}) {
  const group = new THREE.Group();
  group.name = 'bruggen-open';
  const bridges = movable.filter((d) => d.leafGeo);
  if (!bridges.length) return { group, update() {}, holds: () => [], gates: () => [], kick: () => null, request() {}, states: [] };

  // --- BatchedMesh: vallen (eigen geometrie per brug), armen en lampen (gedeelde geometrie) ---
  const arm = armGeometry();
  const lamp = colored(new THREE.BoxGeometry(0.05, 0.17, 0.17), GLOW_RED);
  let verts = arm.attributes.position.count + lamp.attributes.position.count, inst = 0;
  for (const d of bridges) { verts += d.leafGeo.attributes.position.count; inst += 1 + d.model.arms.length + d.model.lights.length; }
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 1.6 });
  // alleen de lampen (vertexkleur r = 1) gloeien, ook overdag (zoals canals.js kade-divers)
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb * step(0.99, vColor.r);');
  };
  const mesh = new THREE.BatchedMesh(inst, verts, 0, mat);
  mesh.name = 'brug-beweegbaar';
  mesh.frustumCulled = false; // bewegende instances: de omhullende bol van het geheel wordt niet ververst (CLAUDE.md)
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.noLift = true;
  const armId = mesh.addGeometry(arm), lampId = mesh.addGeometry(lamp);
  group.add(mesh);

  // leuninglampen op een val: één InstancedMesh (≤ ~6 instances, +1 draw call alleen als er zulke lampen zijn), draait met het val mee
  const railMesh = rail.length && railGeometry && railMaterial ? new THREE.InstancedMesh(railGeometry, railMaterial, rail.length) : null;
  if (railMesh) { railMesh.name = 'brug-leuninglampen'; railMesh.frustumCulled = false; railMesh.userData.noLift = true; group.add(railMesh); }
  let railNext = 0;
  const states = bridges.map((d, bi) => {
    const m = d.model, mv = m.moving;
    const leaf = mesh.addInstance(mesh.addGeometry(d.leafGeo));
    const arms = m.arms.map((a) => { const id = mesh.addInstance(armId); return { id, ...a }; });
    const lights = m.lights.map((l, k) => {
      const id = mesh.addInstance(lampId);
      mesh.setMatrixAt(id, _m.makeRotationY(-l.rot).setPosition(l.x, l.y, l.z));
      mesh.setVisibleAt(id, false);
      return { id, k: k % 2 };
    });
    const cg = cutGeometry(d);
    let cut = null;
    if (cg) {
      cut = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: THREE.DoubleSide }));
      cut.renderOrder = RO_CUT; cut.name = 'brug-open-snede'; cut.visible = false; cut.userData.noLift = true;
      group.add(cut);
    }
    const [cx, cz] = m.center;
    const myRail = railMesh ? rail.filter((r) => mv.inLeaf(r.x, r.z)).map((r) => ({ ...r, slot: railNext++ })) : [];
    return { d, bi, id: `${d.name || 'brug'}#${bi}`, leaf, arms, lights, cut, cx, cz, state: CLOSED, mv, dayKey: '', list: [], run: null, doneKey: null, rail: myRail };
  });

  function pose(s, st) {
    const { mv } = s;
    // val/draaideel
    const ang = st.leaf * (mv.axis === 'side' ? LEAF_ANGLE : SWING_ANGLE);
    if (mv.axis === 'side') _v.set(-Math.sin(mv.rot), 0, Math.cos(mv.rot)); else _v.set(0, 1, 0);
    _r.makeRotationAxis(_v, ang);
    _m.makeTranslation(mv.pivot.x, mv.pivot.y, mv.pivot.z).multiply(_r).multiply(_t.makeTranslation(-mv.pivot.x, -mv.pivot.y, -mv.pivot.z));
    mesh.setMatrixAt(s.leaf, _m);
    if (railMesh && s.rail.length) { // leuninglampen mee met het val (zelfde matrix als het val)
      for (const r of s.rail) railMesh.setMatrixAt(r.slot, _t2.makeRotationY(-r.rot).setPosition(r.x, r.y, r.z).premultiply(_m));
      railMesh.instanceMatrix.needsUpdate = true;
    }
    // armen: om de as langs de brug, naar de rijbaan (fall = −1/+1 dwars)
    for (const a of s.arms) {
      _v.set(Math.cos(a.rot), 0, Math.sin(a.rot));
      _r.makeRotationAxis(_v, a.fall * st.barrier * (Math.PI / 2));
      _m.makeTranslation(a.x, a.y, a.z).multiply(_r).multiply(_t.makeRotationY(-a.rot));
      mesh.setMatrixAt(a.id, _m);
    }
    if (s.cut) s.cut.visible = st.leafOut;
    for (const p of s.d.barrierPolys) p.broken = !st.blocked;
    for (const p of s.d.gapPolys) p.broken = !st.leafOut;
  }
  for (const s of states) pose(s, CLOSED);

  // ?brugopen=nu: de dichtstbijzijnde brug gaat meteen open; daarna steeds opnieuw (15 s pauze), weer de dichtstbijzijnde
  let forcedWait = 0, forcing = null;
  const FORCE_TOTAL = OPEN_REAL[0];

  /** Staat er een auto, fiets, bus of voetganger (geen speler) op het val? */
  function occupied(s) {
    const inside = s.mv.inLeaf;
    for (const list of [traffic?.(), walkers?.()]) {
      if (!list) continue;
      for (let i = 0; i < list.length; i++) { const a = list[i]; if (!a.removed && !a.hidden && !a.dormant && inside(a.x, a.z)) return true; }
    }
    return false;
  }

  /**
   * De opening loopt op echte tijd (zie lib/bridgeOpenings.js newRun): het schema (speldatum en -tijd) bepaalt alleen
   * wanneer er een begint, dus een stilstaande klok (?clock=0) start niets nieuws maar maakt een lopende opening af.
   * @param {{ hours: number, date: {y,m,d}|null, now: number (ms), player: {x,z}|null }} t
   */
  function update({ hours, date, now, player }) {
    const sec = now / 1000, rate = hps();
    if (mode === 'now' && player && !forcing && sec >= forcedWait) {
      let best = null, bd = Infinity;
      for (const s of states) { const dd = Math.hypot(s.cx - player.x, s.cz - player.z); if (dd < bd) { bd = dd; best = s; } }
      if (best && !best.run) { best.run = newRun(sec, 0, FORCE_TOTAL, 'forced'); forcing = best; }
    }
    for (const s of states) {
      if (!s.run && mode === 'schedule' && date && rate > 0) {
        const key = `${date.y}-${date.m}-${date.d}|${rate}`;
        if (key !== s.dayKey) { s.dayKey = key; s.list = openingsOn(s.id, date, { hps: rate }); }
        s.run = scheduledRun(s.list, hours, rate, sec, key, s.doneKey);
      }
      let st = CLOSED;
      s.left = 0; // echte seconden dat het val nog open ligt (voor rondvaartboten)
      if (s.run) {
        const e = runElapsed(s.run, sec, () => occupied(s));
        if (runDone(s.run, e)) {
          s.doneKey = s.run.key; s.run = null;
          if (forcing === s) { forcing = null; forcedWait = sec + 15; }
        } else { st = phaseAt(e, s.run.total); s.left = openLeft(e, s.run.total); }
      }
      // het val gaat open: wie er dan nog op staat (stuk file, omkerende voetganger) netjes wegzetten
      if (st.leafOut && !s.state.leafOut && evict) evict(s.mv.inLeaf);
      // lampen knipperen om en om (elke frame), de rest alleen als er iets verandert
      if (st.lights || s.state.lights) for (const l of s.lights) mesh.setVisibleAt(l.id, st.lights && blinkOn(l.k, sec + hash01(s.id) * 0.4));
      if (st !== s.state && !(st === CLOSED && s.state === CLOSED)) pose(s, st);
      s.state = st;
    }
  }

  const holdsOut = [];
  /** Wachtlijnen van bruggen waar het verkeer moet wachten (traffic.setHolds / peds.setGates). */
  function holds() {
    holdsOut.length = 0;
    for (const s of states) if (s.state.hold) holdsOut.push(...s.d.model.gates);
    return holdsOut;
  }

  /** Staat `actor` op een val dat niet (meer) op zijn plek ligt: positie vóór de slagboom, anders null. */
  function kick(actor) {
    for (const s of states) {
      if (!s.state.leafOut || !s.mv.inLeaf(actor.x, actor.z)) continue;
      return { ...s.mv.escape(actor.x, actor.z), bridge: s.d.name };
    }
    return null;
  }

  /** dev: brug i meteen open (window.__brug.open(i)), toestand per brug. */
  function openNow(i = 0, now = performance.now()) { const s = states[i] ?? states[0]; s.run = newRun(now / 1000, 0, FORCE_TOTAL, 'forced'); }

  /** Een rondvaartboot vraagt de brugwachter om open te gaan (alleen als de brug niet al bezig is). */
  function request(i, now = performance.now()) { const s = states[i]; if (s && !s.run) s.run = newRun(now / 1000, 0, OPEN_REAL[0], 'boot'); }

  return { group, mesh, railMesh, update, holds, gates: holds, kick, openNow, request, states };
}
