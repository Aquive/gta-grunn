export function createInput(target = window) {
  const down = new Set();
  let respawn = false;
  let changelog = false;
  target.addEventListener('keydown', (e) => {
    down.add(e.code);
    if (e.code === 'KeyR') respawn = true;
    if (e.code === 'KeyC' && !e.repeat) changelog = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  target.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => down.clear());
  const any = (...codes) => codes.some((c) => down.has(c));
  return {
    read() {
      const throttle = (any('KeyW', 'ArrowUp') ? 1 : 0) - (any('KeyS', 'ArrowDown') ? 1 : 0);
      const steer = (any('KeyD', 'ArrowRight') ? 1 : 0) - (any('KeyA', 'ArrowLeft') ? 1 : 0);
      return { throttle, steer, handbrake: any('Space') };
    },
    consumeChangelog() { const r = changelog; changelog = false; return r; },
    consumeRespawn() { const r = respawn; respawn = false; return r; },
  };
}
