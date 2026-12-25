import * as THREE from 'three';
import { SIDEWALK } from './layers.js';
import { liftY } from './lib/surface.js';
import { RING_RADIUS } from './lib/missions.js';

// Platte richtingpijl boven de auto of het poppetje, wijst naar het missiedoel. Bewust ingetogen (melding gebruiker:
// 'te prominent'): ~1 m, gedempt amber, half doorzichtig, geen gloed (valt onder de bloom-drempel), kleine deining.
// pose.y = onderkant van de pijl (main.js: grond + hoogte voertuig/figuur + marge).
export function createArrow() {
  const s = new THREE.Shape();
  s.moveTo(0.8, 0); s.lineTo(0.1, 0.55); s.lineTo(0.1, 0.2); s.lineTo(-0.8, 0.2);
  s.lineTo(-0.8, -0.2); s.lineTo(0.1, -0.2); s.lineTo(0.1, -0.55); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); // vlak liggend, wijst langs +x
  const mat = new THREE.MeshStandardMaterial({
    color: '#d9a62a', emissive: '#d9a62a', emissiveIntensity: 0.08, roughness: 0.7,
    transparent: true, opacity: 0.6, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(0.62); // 1,6 m → ~1 m
  mesh.visible = false;
  return {
    mesh,
    update(pose, target, t = 0, scale = 0.62) {
      if (!target) { mesh.visible = false; return; }
      mesh.scale.setScalar(scale);
      const tx = Array.isArray(target) ? target[0] : target.x;
      const tz = Array.isArray(target) ? target[1] : target.z;
      mesh.visible = true;
      mesh.position.set(pose.x, (pose.y ?? 2.25) + 0.1 + 0.05 * Math.sin(t * 2), pose.z);
      mesh.rotation.y = Math.atan2(-(tz - pose.z), tx - pose.x);
    },
  };
}

/**
 * Gele ring (RING_RADIUS) met lichtkolom op de grond bij het missiedoel. Bij een straatmissie wijst hij alleen een
 * punt aan: daar telt de hele straat als aankomst.
 */
export function createTargetMarker() {
  // één profiel (straal, hoogte) rondgedraaid: vloer net boven de stoep, daarna de wand die naar boven vervaagt
  const floor = SIDEWALK + 0.05, alpha = [0.1, 0.3, 0.55, 0];
  const profile = [[0, floor], [0.9, floor], [1, floor], [1, 4]].map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(profile, 64);
  const rgba = Array.from({ length: geo.attributes.position.count }, (_, i) => [1, 1, 1, alpha[i % alpha.length]]);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgba.flat(), 4));
  const mat = new THREE.MeshBasicMaterial({ color: '#ffcc00', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return {
    mesh,
    update(target, t = 0) {
      mesh.visible = !!target;
      if (!target) return;
      const [x, z] = target.point;
      mesh.position.set(x, liftY(x, z), z); // alleen de brugoprit erbij: de vloer (stoep + 5 cm) ligt al boven weg en stoep
      mesh.scale.set(RING_RADIUS, 1, RING_RADIUS);
      mat.opacity = 0.85 + 0.15 * Math.sin(t * 3);
    },
  };
}
