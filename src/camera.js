import * as THREE from 'three';

export function createChaseCamera(camera, { back = 10, up = 5, lookUp = 1.5, rate = 8, lookAhead = 0.15, maxAhead = 4 } = {}) {
  const target = new THREE.Vector3();
  const desired = new THREE.Vector3();
  let first = true;
  return {
    snap() { first = true; },
    update(pose, dt) {
      const fx = Math.sin(pose.heading), fz = -Math.cos(pose.heading);
      desired.set(pose.x - fx * back, up, pose.z - fz * back);
      if (first) { camera.position.copy(desired); first = false; }
      else camera.position.lerp(desired, 1 - Math.exp(-dt * rate));
      const ahead = Math.min(maxAhead, Math.max(0, (pose.speed || 0) * lookAhead));
      target.set(pose.x + fx * ahead, lookUp, pose.z + fz * ahead);
      camera.lookAt(target);
    },
  };
}
