import * as THREE from 'three';

// Platte gele richtingpijl (1,6 m) boven de auto of het poppetje, wijst naar het missiedoel.
// pose.y = onderkant van de pijl (main.js: grond + hoogte voertuig/figuur + marge).
export function createArrow() {
  const s = new THREE.Shape();
  s.moveTo(0.8, 0); s.lineTo(0.1, 0.55); s.lineTo(0.1, 0.2); s.lineTo(-0.8, 0.2);
  s.lineTo(-0.8, -0.2); s.lineTo(0.1, -0.2); s.lineTo(0.1, -0.55); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); // vlak liggend, wijst langs +x
  const mat = new THREE.MeshStandardMaterial({ color: '#ffcc00', emissive: '#ffcc00', emissiveIntensity: 0.4 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return {
    mesh,
    update(pose, target, t = 0) {
      if (!target) { mesh.visible = false; return; }
      const tx = Array.isArray(target) ? target[0] : target.x;
      const tz = Array.isArray(target) ? target[1] : target.z;
      mesh.visible = true;
      mesh.position.set(pose.x, (pose.y ?? 2.25) + 0.15 + 0.15 * Math.sin(t * 3), pose.z);
      mesh.rotation.y = Math.atan2(-(tz - pose.z), tx - pose.x);
    },
  };
}
