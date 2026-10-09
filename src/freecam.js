const HUD_ID = 'hud';

export function createFreeCam(camera, dom, game) {
  let active = false, yaw = 0, pitch = 0;
  const keys = new Set();
  addEventListener('keydown', (e) => keys.add(e.code));
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  dom.addEventListener('click', () => { if (active) dom.requestPointerLock?.(); });
  addEventListener('mousemove', (e) => {
    if (!active || document.pointerLockElement !== dom) return;
    yaw -= e.movementX * 0.0025;
    pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * 0.0025));
  });
  const hud = () => document.getElementById(HUD_ID);

  const api = {
    get active() { return active; },
    start() {
      if (active) return;
      active = true; game.paused = true;
      // kijkrichting uit huidige camera
      const e = new camera.rotation.constructor().copy(camera.rotation);
      e.reorder('YXZ'); yaw = e.y; pitch = e.x;
      hud().style.display = 'none';
    },
    stop() {
      if (!active) return;
      active = false; game.paused = false;
      if (document.pointerLockElement === dom) document.exitPointerLock();
      hud().style.display = '';
    },
    toggle() { active ? api.stop() : api.start(); },
    /** true als Enter deze frame een screenshot moet maken */
    consumeShot() { const r = keys.has('Enter'); keys.delete('Enter'); return active && r; },
    update(dt) {
      if (!active) return;
      camera.rotation.order = 'YXZ';
      camera.rotation.set(pitch, yaw, 0);
      const v = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 80 : 20) * dt;
      const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
      const r = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
      const u = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);
      const sy = Math.sin(yaw), cy = Math.cos(yaw);
      camera.position.x += (-sy * f + cy * r) * v;
      camera.position.z += (-cy * f - sy * r) * v;
      camera.position.y = Math.max(1, camera.position.y + u * v);
    },
  };
  return api;
}
