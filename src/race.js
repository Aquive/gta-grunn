import * as THREE from 'three';
import { pickCheckpoints, createRaceRun, formatTime } from './lib/race.js';

const KEY = 'gta-grun.race.best';
const HIT = 7; // m: ring (straal 4) + marge

// Diepenring-race: 12 checkpoints rechtsom langs de Groningse singels/havens, gele ringen.
export function createRace(city, scene) {
  const points = pickCheckpoints(city.roads);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4, 0.3, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#f5c400', fog: false }),
  );
  ring.visible = false;
  scene.add(ring);

  const el = document.createElement('div');
  el.id = 'race';
  el.style.cssText = 'position:absolute;top:96px;left:50%;transform:translateX(-50%);display:none;text-align:center;font:800 24px system-ui;color:#fff;text-shadow:0 2px 0 #f5c400,0 2px 8px #000;white-space:nowrap';
  (document.getElementById('hud') ?? document.body).append(el);

  let order = [], run = null, active = false, doneUntil = 0;
  let best = null;
  try { best = Number(localStorage.getItem(KEY)) || null; } catch { /* geen storage */ }
  const place = () => {
    const [x, z] = order[run.idx], [nx, nz] = order[(run.idx + 1) % order.length];
    ring.position.set(x, 4.3, z);
    ring.rotation.y = Math.atan2(nx - x, nz - z); // staande poort, kijkt naar het volgende checkpoint
  };

  const api = {
    get active() { return active; },
    get checkpoints() { return points; },
    start(car, now = 0) {
      if (points.length < 2) return false;
      // begin bij het dichtstbijzijnde checkpoint, behoud de rechtsom-volgorde
      let bi = 0, bd = Infinity;
      points.forEach((p, i) => { const d = Math.hypot(p[0] - car.x, p[1] - car.z); if (d < bd) { bd = d; bi = i; } });
      order = points.slice(bi).concat(points.slice(0, bi));
      run = createRaceRun(order, HIT); active = true; doneUntil = 0;
      ring.visible = true; place();
      api.update(car, 0, now);
      return true;
    },
    stop() { active = false; ring.visible = false; el.style.display = 'none'; },
    /** dt = speeltijd in s (0 tijdens pauze); now = wandklok, alleen voor het verbergen van de eindmelding. */
    update(car, dt, now) {
      if (!active) {
        if (doneUntil && now > doneUntil) { doneUntil = 0; el.style.display = 'none'; }
        return;
      }
      run.tick(car, dt);
      if (run.done) {
        const t = run.elapsed;
        const isBest = best == null || t < best;
        if (isBest) { best = t; try { localStorage.setItem(KEY, String(t)); } catch { /* geen storage */ } }
        el.textContent = `Klaar! ${formatTime(t)}${isBest ? ' · nieuw record' : ` · beste ${formatTime(best)}`}`;
        active = false; ring.visible = false; doneUntil = now + 5000;
        return;
      }
      place();
      el.style.display = 'block';
      el.textContent = `Checkpoint ${run.idx + 1}/${order.length} · ${formatTime(run.elapsed)}${best ? ` · beste ${formatTime(best)}` : ''}`;
    },
  };
  return api;
}
