import * as THREE from 'three';

export function createChaseCamera(camera, { back = 10, up = 5, lookUp = 1.5, lerp = 0.1 } = {}) {
  const target = new THREE.Vector3();
  const desired = new THREE.Vector3();
  let first = true;
  return {
    update(car) {
      const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
      desired.set(car.x - fx * back, up, car.z - fz * back);
      if (first) { camera.position.copy(desired); first = false; }
      else camera.position.lerp(desired, lerp);
      target.set(car.x, lookUp, car.z);
      camera.lookAt(target);
    },
  };
}
