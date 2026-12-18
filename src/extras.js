import { createRace } from './race.js';
import { createTouch } from './touch.js';
import { debounce, shareQuery } from './lib/debounce.js';
import { locationLink } from './lib/locationLink.js'; // leuven.site (MIT): link naar je huidige plek (te voet of in de auto, met tijd en datum)
import { CAR_KINDS } from './car-mesh.js';

export const CAR_KEY = 'gta-grun.car';
const LABELS = { city: 'stadsautootje', hatchback: 'hatchback', ev: 'elektrische hatchback', suv: 'compacte SUV', wagon: 'stationwagen', sedan: 'sedan', mpv: 'MPV/bestelauto', sport: 'sportwagen', taxi: 'taxi', bestelbus: 'bestelbus', bus: 'Qbuzz-bus' };

/** Auto-soort uit ?car= (wint) of localStorage, anders hatchback. */
export function resolveCarKind(q) {
  let kind = q.get('car');
  if (!CAR_KINDS.includes(kind)) { try { kind = localStorage.getItem(CAR_KEY); } catch { kind = null; } }
  return CAR_KINDS.includes(kind) ? kind : 'hatchback';
}

/** Chaseafstand per auto-soort (grote voertuigen verder weg). */
export const chaseFor = (kind) => (kind === 'bus' ? { back: 20, up: 7.5, lookUp: 2.8 } : kind === 'bestelbus' ? { back: 12, up: 5, lookUp: 2 } : {});

/** Touch, Diepenring-race, auto-keuze en deelbare link; één update per frame. */
export function createExtras({ scene, city, car, input, menu, carKind, inspect, sharePlace }) {
  createTouch(input);
  const race = createRace(city, scene);
  menu.addButton(`Auto: ${LABELS[carKind]}`, () => {
    const next = CAR_KINDS[(CAR_KINDS.indexOf(carKind) + 1) % CAR_KINDS.length];
    try { localStorage.setItem(CAR_KEY, next); } catch { /* geen storage */ }
    const u = linkUrl(); u.searchParams.delete('car'); // herladen met de actuele positie
    location.replace(u);
  });
  menu.addButton('Diepenring-race', () => { menu.close(); race.start(car, performance.now()); });
 

  const linkUrl = () => {
    const u = new URL(location.href);
    const [, x, z, h] = shareQuery(car).match(/x=(\S+?)&z=(\S+?)&h=(\S+)/);
    u.searchParams.set('x', x); u.searchParams.set('z', z); u.searchParams.set('h', h);
    return u;
  };
  // ?x=&z=&h= tijdens het rijden, gedebounced 1 s, alleen als de auto bewoog
  let shared = { x: car.x, z: car.z };
  const writeLink = debounce(() => {
    shared = { x: car.x, z: car.z };
    try { history.replaceState(null, '', linkUrl()); } catch { /* sandbox */ }
  }, 1000);
  const toast = document.createElement('div'); toast.id = 'gg-toast';
  toast.style.cssText = 'position:fixed;top:30%;left:50%;transform:translateX(-50%);padding:8px 18px;background:#000b;color:#fff;font:700 20px system-ui;border-radius:6px;display:none;z-index:30;max-width:90vw;word-break:break-all';
  document.body.append(toast);
  let toastT = 0;
  const say = (text) => {
    toast.textContent = text; toast.style.display = 'block';
    clearTimeout(toastT); toastT = setTimeout(() => { toast.style.display = 'none'; }, 2000);
  };
  async function copyLink() {
    const url = sharePlace ? locationLink(location.origin, sharePlace()) : linkUrl().toString();
    try {
      if (!navigator.clipboard?.writeText) throw new Error('geen clipboard');
      await navigator.clipboard.writeText(url);
      say('Link gekopieerd');
    } catch { say(`Kopiëren mislukt: ${url}`); }
  }

  return {
    race,
    /** dt: speeltijd in s (0 bij pauze); now: wandklok in ms; paused: game.paused. */
    update(dt, now, paused) {
      if (input.consumeRace() && !paused && !inspect) { if (race.active) race.stop(); else race.start(car, now); }
      if (input.consumeShare()) copyLink();
      if (inspect) return;
      race.update(car, dt, now);
      if (Math.hypot(car.x - shared.x, car.z - shared.z) > 0.5) writeLink();
    },
  };
}
