export function createInput(target = window) {
  const down = new Set();
  let respawn = false, skip = false, mute = false, changelog = false, highscores = false;
  target.addEventListener('keydown', (e) => {
    down.add(e.code);
    if (e.code === 'KeyR') respawn = true;
    if (e.code === 'KeyN') skip = true;
    if (e.code === 'KeyM' && !e.repeat) mute = true;
    if (e.code === 'KeyC' && !e.repeat) changelog = true;
    if (e.code === 'KeyH' && !e.repeat) highscores = true;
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
    consumeSkip() { const r = skip; skip = false; return r; },
    consumeMute() { const m = mute; mute = false; return m; },
    consumeChangelog() { const r = changelog; changelog = false; return r; },
    consumeHighscores() { const r = highscores; highscores = false; return r; },
    consumeRespawn() { const r = respawn; respawn = false; return r; },
  };
}
