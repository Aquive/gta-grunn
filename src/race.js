import * as THREE from 'three';
import { pickCheckpoints, formatTime } from './lib/race.js';

const KEY = 'gta-grun.race.best';
const HIT = 7; // m: ring (straal 4) + marge

// Diepenring-race: 12 checkpoints rechtsom langs de Groningse singels/havens, gele ringen.
export function createRace(city, scene) {
  const points = pickCheckpoints(city.roads);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4, 0.3, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#f5c400', fog: false }),
  );
  ring.rotation.x = Math.PI / 2; // plat boven de weg
  ring.visible = false;
  scene.add(ring);

  const el = document.createElement('div');
  el.id = 'race';
  el.style.cssText = 'position:absolute;top:96px;left:50%;transform:translateX(-50%);display:none;text-align:center;font:800 24px system-ui;color:#fff;text-shadow:0 2px 0 #f5c400,0 2px 8px #000;white-space:nowrap';
  (document.getElementById('hud') ?? document.body).append(el);

  let order = [], idx = 0, t0 = 0, active = false, doneUntil = 0;
  let best = null;
  try { best = Number(localStorage.getItem(KEY)) || null; } catch { /* geen storage */ }

  const api = {
    get active() { return active; },
    get checkpoints() { return points; },
    start(car, now) {
      if (points.length < 2) return false;
      // begin bij het dichtstbijzijnde checkpoint, behoud de rechtsom-volgorde
      let bi = 0, bd = Infinity;
      points.forEach((p, i) => { const d = Math.hypot(p[0] - car.x, p[1] - car.z); if (d < bd) { bd = d; bi = i; } });
      order = points.slice(bi).concat(points.slice(0, bi));
      idx = 0; t0 = now; active = true; doneUntil = 0;
      ring.visible = true; ring.position.set(order[0][0], 0.6, order[0][1]);
      api.update(car, now);
      return true;
    },
    stop() { active = false; ring.visible = false; el.style.display = 'none'; },
    update(car, now) {
      if (!active) {
        if (doneUntil && now > doneUntil) { doneUntil = 0; el.style.display = 'none'; }
        return;
      }
      const [px, pz] = order[idx];
      if (Math.hypot(car.x - px, car.z - pz) < HIT) {
        idx++;
        if (idx >= order.length) {
          const t = (now - t0) / 1000;
          const isBest = best == null || t < best;
          if (isBest) { best = t; try { localStorage.setItem(KEY, String(t)); } catch { /* geen storage */ } }
          el.textContent = `Klaar! ${formatTime(t)}${isBest ? ' · nieuw record' : ` · beste ${formatTime(best)}`}`;
          active = false; ring.visible = false; doneUntil = now + 5000;
          return;
        }
        ring.position.set(order[idx][0], 0.6, order[idx][1]);
      }
      ring.rotation.z = now / 600;
      el.style.display = 'block';
      el.textContent = `Checkpoint ${idx + 1}/${order.length} · ${formatTime((now - t0) / 1000)}${best ? ` · beste ${formatTime(best)}` : ''}`;
    },
  };
  return api;
}
