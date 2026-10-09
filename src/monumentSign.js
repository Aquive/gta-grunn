import { monumentList, createDwell } from './lib/monumentSign.js';

/** Infobordje "Rijksmonument · naam · bouwjaar" boven het straatnaambord (taak 44). */
export function createMonumentSign(city, isPaused = () => false) {
  const el = document.getElementById('monument');
  const dwell = createDwell(monumentList(city));
  let last = performance.now(), shown = null;
  return {
    update(car) {
      const now = performance.now();
      const text = dwell.update(car, Math.min(1, (now - last) / 1000), isPaused());
      last = now;
      if (text === shown) return;
      shown = text;
      if (text) { el.textContent = text; el.classList.add('visible'); } else el.classList.remove('visible');
    },
  };
}
