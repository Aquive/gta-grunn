import * as THREE from 'three';
import { wrapAngle } from './lib/pose.js';
import { footprintPose } from './lib/surface.js';
import { wheelFootprint } from './lib/carModels.js';
import { buildRoadGraph } from './lib/roadGraph.js';
import { createPedZoneIndex, inPedZone } from './lib/pedZone.js';
import { createPolice, WANTED } from './lib/police.js';
import { createPoliceBodyGeometry, createPoliceMaterial, policeLampMatrices, policeGlowMatrices } from './police-mesh.js';
import { policeVariant, flashState } from './lib/policeLivery.js';

// Politie: Nederlandse politieauto's (stationwagon/MPV/bestelbus, blauw-gele striping, lichtbalk + flitsers) als InstancedMeshes:
// max 3 carrosserieën + 2 zwaailichtmeshes (links/rechts wisselend, dubbele flits) = 5 draw calls,
// wanted-sterren in #wanted, 'Gepakt'-overlay in #busted. ?wanted=1..3 zet de sterren bij de start;
// ?copd=<m> (dev, screenshots; begrensd op 8–150 m) laat ze dichterbij dan 150 m spawnen.

function starsText(n) { return '★'.repeat(n) + '☆'.repeat(WANTED.max - n); }

export function createPoliceSystem(city, grid = null, search = location.search) {
  const q = new URLSearchParams(search);
  const copd = Number(q.get('copd'));
  const zones = createPedZoneIndex(city.roads);
  // eigen graaf: afslagverboden en ook de tegenkant van eenrichtingswegen (alleen met sirene bereden, zie lib/police.js)
  const sim = createPolice(buildRoadGraph(city.roads, { turns: city.turnRestrictions, reverseOneway: true }), { grid, zone: (x, z) => inPedZone(zones, x, z), stars: Number(q.get('wanted')) || 0,
    ...(Number.isFinite(copd) && copd > 0 ? { spawnBehind: Math.min(150, Math.max(8, copd)) } : {}) });
  const group = new THREE.Group();
  const n = sim.cops.length;
  const make = (geo, mat) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m); return m;
  };
  const variants = sim.cops.map((c) => policeVariant(c.id));
  const bodyMat = createPoliceMaterial();
  // één mesh per voorkomende combinatie carrosserie + lichtbalk (hoogstens één per eenheid)
  const combos = [...new Set(variants.map((v) => `${v.kind}/${v.bar}`))];
  const bodies = combos.map((key) => {
    const [kind, bar] = key.split('/');
    return { key, mesh: make(createPoliceBodyGeometry(kind, bar), bodyMat) };
  });
  const lightMat = () => new THREE.MeshStandardMaterial({ color: '#1838c8', emissive: '#2a5cff', emissiveIntensity: 0, roughness: 0.3 });
  const lampL = lightMat(), lampR = lightMat();
  const lampCount = 3 * n;
  const makeLamp = (mat) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, lampCount);
    m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m); return m;
  };
  const left = makeLamp(lampL), right = makeLamp(lampR);
  const lampLocal = sim.cops.map((c) => policeLampMatrices(variants[c.id].kind, variants[c.id].bar));
  // koplampen (wit) + achterlichten (rood): één extra mesh, ongelit (zelflichtend) en 's nachts feller via setLights
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const glow = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glowMat, 4 * n);
  glow.frustumCulled = false; glow.count = 0; glow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(glow);
  const glowLocal = sim.cops.map((c) => policeGlowMatrices(variants[c.id].kind));
  const HEAD = new THREE.Color('#fff2cf'), TAIL = new THREE.Color('#ff1a14'), tmp = new THREE.Color();
  let level = 0, colored = -1;
  const paintGlow = () => {
    let k = 0;
    for (const c of sim.cops) {
      if (!c.active) continue;
      for (const l of glowLocal[c.id]) { tmp.copy(l.tail ? TAIL : HEAD).multiplyScalar(l.tail ? 0.45 + 0.9 * level : 0.55 + 0.75 * level); glow.setColorAt(k++, tmp); }
    }
    if (glow.instanceColor) glow.instanceColor.needsUpdate = true;
  };

  const wantedEl = document.getElementById('wanted');
  const bustedEl = document.getElementById('busted');
  let dirtyGlow = false;
  let shownStars = -1, bustedTimer = 0;
  const mat = new THREE.Matrix4(), tilt = new THREE.Matrix4(), lampMat = new THREE.Matrix4();

  function update(alpha, nowMs) {
    const kb = bodies.map(() => 0);
    let kl = 0, kr = 0, kg = 0;
    for (const c of sim.cops) {
      if (!c.active) continue;
      const h = c.prevHeading + wrapAngle(c.heading - c.prevHeading) * alpha;
      const cx = c.prevX + (c.x - c.prevX) * alpha, cz = c.prevZ + (c.z - c.prevZ) * alpha;
      copMatrix(mat, tilt, cx, cz, h, undefined, variants[c.id].kind);
      const bi = combos.indexOf(`${variants[c.id].kind}/${variants[c.id].bar}`);
      bodies[bi].mesh.setMatrixAt(kb[bi]++, mat);
      for (const l of glowLocal[c.id]) { lampMat.multiplyMatrices(mat, l.matrix); glow.setMatrixAt(kg++, lampMat); }
      for (const l of lampLocal[c.id]) {
        lampMat.multiplyMatrices(mat, l.matrix);
        if (l.side === 'L') left.setMatrixAt(kl++, lampMat); else right.setMatrixAt(kr++, lampMat);
      }
    }
    bodies.forEach((b, i) => { b.mesh.count = kb[i]; b.mesh.visible = kb[i] > 0; b.mesh.instanceMatrix.needsUpdate = true; });
    glow.count = kg; glow.visible = kg > 0; glow.instanceMatrix.needsUpdate = true;
    if (kg !== colored || dirtyGlow) { colored = kg; dirtyGlow = false; paintGlow(); }
    left.count = kl; right.count = kr; left.visible = kl > 0; right.visible = kr > 0;
    left.instanceMatrix.needsUpdate = right.instanceMatrix.needsUpdate = true;
    // zwaailicht: dubbele flits, links en rechts om en om
    const [onL, onR] = flashState(nowMs);
    const siren = sim.stars >= 2; // sirene: knipperen; zonder sirene (1 ster) blijven de blokken donkerblauw
    const night = 0.35 + 0.65 * level;
    lampL.emissiveIntensity = siren ? (onL ? 8 * night + 2 : 0.25) : 0.15;
    lampR.emissiveIntensity = siren ? (onR ? 8 * night + 2 : 0.25) : 0.15;
    if (wantedEl && sim.stars !== shownStars) {
      shownStars = sim.stars;
      wantedEl.textContent = starsText(shownStars);
      wantedEl.style.display = shownStars > 0 ? 'block' : 'none';
    }
  }

  function busted() {
    if (!bustedEl) return;
    bustedEl.style.display = 'grid';
    clearTimeout(bustedTimer);
    bustedTimer = setTimeout(() => { bustedEl.style.display = 'none'; }, 3000);
  }

  return {
    group, update, busted,
    /** Koplampstand 0..1 (daycycle registerHeadlights): koplampen/achterlichten gloeien 's nachts. */
    setLights(l) { const v = Math.min(1, Math.max(0, Number(l) || 0)); if (v !== level) { level = v; dirtyGlow = true; } },
    step: sim.step, incident: sim.incident, nearbyRects: sim.nearbyRects,
    get cops() { return sim.cops; }, // alleen lezen (dev-shots, __game.police)
    get siren() { return sim.state.siren; }, get nearest() { return sim.state.nearest; }, get stars() { return sim.stars; },
  };
}

/** Politieauto-matrix op het oppervlak: positie, koers en dezelfde langs-/dwarshelling als verkeer en speler (footprintPose). */
export function copMatrix(mat, tilt, x, z, heading, sample, kind = 'wagon') {
  const w = wheelFootprint(kind);
  const f = footprintPose(x, z, heading, w.hl, w.hw, sample);
  mat.makeRotationY(-heading);
  if (f.pitch) mat.multiply(tilt.makeRotationX(f.pitch));
  if (f.roll) mat.multiply(tilt.makeRotationZ(f.roll));
  mat.setPosition(x, f.y, z);
  return mat;
}
