import * as THREE from 'three';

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
    update(pose, target, t = 0) {
      if (!target) { mesh.visible = false; return; }
      const tx = Array.isArray(target) ? target[0] : target.x;
      const tz = Array.isArray(target) ? target[1] : target.z;
      mesh.visible = true;
      mesh.position.set(pose.x, (pose.y ?? 2.25) + 0.1 + 0.05 * Math.sin(t * 2), pose.z);
      mesh.rotation.y = Math.atan2(-(tz - pose.z), tx - pose.x);
    },
  };
}
