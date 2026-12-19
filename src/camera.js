import * as THREE from 'three';
import { surfaceY } from './lib/surface.js';

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
// Ver omhoog slepen: voorbij de laagste camerastand kantelt de blik zelf omhoog (tot ~65°), zodat hoge torens passen.
const MIN_PITCH = -1.75, MIN_ELEVATION = -0.18, MAX_TILT = 1.1;

/**
 * Tijdelijke orbit-input voor de achtervolgingscamera. De invoer staat los van
 * voertuig/personage en veert na loslaten vanzelf terug naar de rijrichting.
 */
export function createDragOrbit(dom, { sensitivity = 0.004, returnRate = 3.5 } = {}) {
  let verticalScale = 1; // lib/cameraLook.js (leuven.site): verticaal omkeren
  let yaw = 0, pitch = 0, pointerId = null, lastX = 0, lastY = 0;
  const previousCursor = dom.style.cursor;
  dom.style.cursor = 'grab';

  const down = (e) => {
    if (e.button !== 0 || e.pointerType === 'touch' || document.pointerLockElement) return;
    pointerId = e.pointerId; lastX = e.clientX; lastY = e.clientY;
    dom.setPointerCapture?.(pointerId);
    dom.style.cursor = 'grabbing';
    e.preventDefault();
  };
  const move = (e) => {
    if (e.pointerId !== pointerId) return;
    yaw = clamp(yaw - (e.clientX - lastX) * sensitivity, -Math.PI, Math.PI);
    // Naar beneden slepen trekt de blik omhoog; naar boven slepen heft de camera.
    pitch = clamp(pitch - (e.clientY - lastY) * sensitivity * verticalScale, MIN_PITCH, 0.72);
    lastX = e.clientX; lastY = e.clientY;
    e.preventDefault();
  };
  const end = (e) => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    dom.style.cursor = 'grab';
  };
  dom.addEventListener('pointerdown', down);
  dom.addEventListener('pointermove', move);
  dom.addEventListener('pointerup', end);
  dom.addEventListener('pointercancel', end);
  dom.addEventListener('lostpointercapture', end);

  return {
    get yaw() { return yaw; },
    get pitch() { return pitch; },
    /** Gevoeligheid (rad per pixel) en omkeren, ingesteld door lib/cameraLook.js. */
    setLook(horizontal, vertical) { sensitivity = horizontal; verticalScale = vertical; },
    get dragging() { return pointerId !== null; },
    update(dt) {
      if (pointerId !== null) return;
      const retain = Math.exp(-returnRate * dt);
      yaw *= retain; pitch *= retain;
      if (Math.abs(yaw) < 0.0001) yaw = 0;
      if (Math.abs(pitch) < 0.0001) pitch = 0;
    },
    reset() { yaw = 0; pitch = 0; pointerId = null; dom.style.cursor = 'grab'; },
    dispose() {
      dom.removeEventListener('pointerdown', down);
      dom.removeEventListener('pointermove', move);
      dom.removeEventListener('pointerup', end);
      dom.removeEventListener('pointercancel', end);
      dom.removeEventListener('lostpointercapture', end);
      dom.style.cursor = previousCursor;
    },
  };
}

// Lage, bijna horizontale blik: gevels en skyline blijven in beeld zonder de auto te verbergen.
export function createChaseCamera(camera, { back = 10, up = 4.1, lookUp = 1.75, rate = 8, lookAhead = 0.15, maxAhead = 4 } = {}) {
  const target = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const look = new THREE.Vector3();
  const pivot = new THREE.Vector3(); // draaipunt op de speler/auto (zonder vooruitkijken): oorsprong van de camera-occlusie (lib/camClip.js)
  let first = true;
  return {
    pivot,
    look,
    snap() { first = true; },
    update(pose, dt, orbit = null) {
      const fx = Math.sin(pose.heading), fz = -Math.cos(pose.heading);
      const ahead = Math.min(maxAhead, Math.max(0, (pose.speed || 0) * lookAhead));
      target.set(pose.x + fx * ahead, lookUp + (pose.y ?? 0), pose.z + fz * ahead); // pose.y: hoogte op de brugoprit
      pivot.set(pose.x, target.y, pose.z);
      const yaw = orbit?.yaw || 0, pitch = orbit?.pitch || 0;
      const radius = Math.hypot(back, up - lookUp);
      // Een licht negatieve elevatie zet de camera onder het kijkpunt en maakt omhoog kijken mogelijk.
      const raw = Math.atan2(up - lookUp, back) + pitch;
      const elevation = clamp(raw, MIN_ELEVATION, 1.25);
      const tilt = Math.min(MAX_TILT, Math.max(0, MIN_ELEVATION - raw)); // overschot wordt omhoog kijken
      const horizontal = Math.cos(elevation) * radius;
      const angle = pose.heading + yaw;
      desired.set(
        target.x - Math.sin(angle) * horizontal,
        target.y + Math.sin(elevation) * radius,
        target.z + Math.cos(angle) * horizontal,
      );
      desired.y = Math.max(desired.y, surfaceY(desired.x, desired.z, target.y) + 0.4); // nooit onder de straat (ook niet op een oprit)
      if (first) { camera.position.copy(desired); first = false; }
      else camera.position.lerp(desired, 1 - Math.exp(-dt * rate));
      look.copy(target); look.y += Math.tan(tilt) * horizontal;
      camera.lookAt(look);
    },
  };
}
