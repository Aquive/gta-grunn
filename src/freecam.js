const HUD_ID = 'hud';

export function createFreeCam(camera, dom, game) {
  let active = false, yaw = 0, pitch = 0;
  let flight = null, baseFov = null, fovSet = null; // flyTo (Verken-menu): {from, to, qa, qb, fa, fb, t, dur, arc}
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
      active = false; game.paused = false; flight = null;
      if (baseFov != null && camera.fov !== baseFov) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
      baseFov = null;
      if (document.pointerLockElement === dom) document.exitPointerLock();
      hud().style.display = '';
    },
    /** Kader-/ansichtkaartmodus (src/ansicht.js): kijkrichting bijsturen (radialen) en fov vastzetten. */
    rotate(dyaw, dpitch) { yaw += dyaw; pitch = Math.max(-1.5, Math.min(1.5, pitch + dpitch)); },
    setFov(v) { fovSet = v; if (active && !flight) { camera.fov = v; camera.updateProjectionMatrix(); } },
    get fov() { return fovSet ?? camera.fov; },
    toggle() { active ? api.stop() : api.start(); },
    get flying() { return !!flight; },
    /**
     * Vlucht naar een standpunt (wereldcoördinaten pos/look, fov) in `dur` s; daarna vrij rondkijken (Esc = terug).
     * Bij een grote afstand gaat de camera in een boog omhoog.
     */
    flyTo(pos, look, fov = 60, dur = 1.6) {
      if (!active) api.start();
      if (baseFov == null) baseFov = camera.fov;
      const V = camera.position.constructor, Q = camera.quaternion.constructor;
      const qa = new Q().copy(camera.quaternion);
      const from = new V().copy(camera.position), to = new V(pos[0], pos[1], pos[2]);
      camera.position.copy(to); camera.up.set(0, 1, 0); camera.lookAt(look[0], look[1], look[2]);
      const qb = new Q().copy(camera.quaternion);
      camera.position.copy(from); camera.quaternion.copy(qa);
      const dist = from.distanceTo(to);
      flight = { from, to, qa, qb, fa: camera.fov, fb: fov, t: 0, dur: dist < 1 ? 0.01 : dur, arc: Math.min(140, dist * 0.2) };
    },
    /** true als Enter deze frame een screenshot moet maken */
    consumeShot() { const r = keys.has('Enter'); keys.delete('Enter'); return active && r; },
    update(dt) {
      if (!active) return;
      if (flight) {
        const f = flight;
        f.t = Math.min(1, f.t + dt / f.dur);
        const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2; // ease-in-out
        camera.position.lerpVectors(f.from, f.to, e);
        camera.position.y += Math.sin(Math.PI * e) * f.arc;
        camera.quaternion.slerpQuaternions(f.qa, f.qb, e);
        camera.fov = f.fa + (f.fb - f.fa) * e; camera.updateProjectionMatrix();
        if (f.t >= 1) {
          flight = null;
          const r = new camera.rotation.constructor().setFromQuaternion(camera.quaternion, 'YXZ');
          yaw = r.y; pitch = r.x;
        }
        return;
      }
      if (fovSet != null && camera.fov !== fovSet) { camera.fov = fovSet; camera.updateProjectionMatrix(); }
      camera.rotation.order = 'YXZ';
      camera.rotation.set(pitch, yaw, 0);
      const v = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 80 : 20) * dt;
      const fine = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0), fineR = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0); // pijltjes: fijn (5x trager)
      const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) + fine * 0.2;
      const r = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + fineR * 0.2;
      const u = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);
      const sy = Math.sin(yaw), cy = Math.cos(yaw);
      camera.position.x += (-sy * f + cy * r) * v;
      camera.position.z += (-cy * f - sy * r) * v;
      camera.position.y = Math.max(1, camera.position.y + u * v);
    },
  };
  return api;
}
