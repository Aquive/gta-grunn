// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/livingActivity.ts / waveBack.ts / livingTime.ts (ritme), aangepast voor GTA Grunn
// Levende stad: voetgangers (de bestaande, src/pedestrians.js) blijven staan om te bellen of te praten en groeten terug.
// Geen tweede mensen-systeem en +0 draw calls: we sturen alleen p.hold/p.heading/p.clip/p.clipPhase van de bestaande voetgangers aan
// (people.js speelt een geforceerde clip: 'drink' = hand naar het hoofd = bellen, 'idle' = praten). ?levend=0 = uit.
import { activityLevels, activityRate, pickActivity, activityDuration, headingTo, nearestNeighbour, loopPhase, WaveBack } from './lib/levend.js';

const REACH = 70, SCAN = 12;     // alleen voetgangers binnen 70 m van de speler; per stap hooguit 12 kandidaten bekijken
const CHAT_REACH = 2.6, MAX_ACTIVE = 14;

/**
 * @param peds   createPedestrianSystem(): { peds, sim, crowd }
 * @param opts   { enabled, say(text, ms), clock() → { hours, date, rain }, rng }
 */
export function createLevend(peds, { enabled = true, say = () => {}, clock, rng = Math.random } = {}) {
  const list = peds.peds, st = new Map(); // p → { kind, left, partner, t }
  let cursor = 0, time = 0, active = 0, levels = null, lastLevels = -1;
  const waves = new Map(); // p → WaveBack (alleen voor de dichtstbijzijnde)
  let greetCool = 0;

  const free = (q) => !q.hidden && !st.has(q) && !q.knock && !(q.hold > 0) && peds.crowd.state[q.id]?.persona?.group === 'single' && peds.crowd.state[q.id]?.persona?.prop == null;
  function end(p) {
    const s = st.get(p); if (!s) return;
    st.delete(p); active--;
    p.clip = null; p.clipPhase = undefined; p.hold = 0;
  }
  function begin(p, kind, partner, seconds) {
    st.set(p, { kind, left: seconds, partner, t: rng() * 4 }); active++;
    p.hold = 0.3;
  }
  function step(dt, player) {
    if (!enabled || !peds.sim.placed) return;
    time += dt;
    const c = clock?.();
    if (c) { const key = Math.floor(c.hours * 4) + (c.rain > 0.3 ? 1000 : 0); if (key !== lastLevels) { lastLevels = key; levels = activityLevels(c); } }
    // lopende activiteiten
    for (const [p, s] of st) {
      if (p.hidden || p.knock || (player && Math.hypot(p.x - player.x, p.z - player.z) > REACH + 40)) { end(p); continue; }
      s.left -= dt; s.t += dt;
      if (s.left <= 0 || (s.partner && !st.has(s.partner))) { end(p); continue; }
      p.hold = 0.3; p.speed = 0;
      if (s.kind === 'phone') { p.clip = 'drink'; p.clipPhase = loopPhase(s.t, 4.5); }
      else { p.clip = 'idle'; p.clipPhase = loopPhase(s.t, 3.2); p.heading = headingTo(p, s.partner); }
    }
    // nieuwe activiteiten: een deel van de voetgangers per stap, de kans per seconde schaalt met uur en plek
    if (levels && active < MAX_ACTIVE) {
      for (let k = 0; k < SCAN; k++) {
        const p = list[cursor++ % list.length];
        if (!p || !free(p) || p.stopped) continue;
        if (player && Math.hypot(p.x - player.x, p.z - player.z) > REACH) continue;
        // elke voetganger komt eens in list.length / SCAN stappen aan de beurt: kans per beurt = rate * die tussentijd
        const every = list.length / SCAN * dt;
        if (rng() > activityRate(levels, { hot: peds.sim.isHot(p) }) * every) continue;
        const mate = nearestNeighbour(p, list, CHAT_REACH, free);
        const kind = pickActivity(rng(), !!mate);
        const seconds = activityDuration(kind, rng());
        if (kind === 'chat') {
          begin(p, 'chat', mate, seconds); begin(mate, 'chat', p, seconds);
          p.heading = headingTo(p, mate); mate.heading = headingTo(mate, p);
        } else begin(p, 'phone', null, seconds);
      }
    }
    // terugzwaaien: de dichtstbijzijnde voetganger vóór de speler groet terug (alleen te voet)
    greetCool -= dt;
    if (player && player.onFoot && greetCool <= 0) {
      let best = null, bd = 6;
      for (const p of list) { if (p.hidden || st.has(p) || p.knock) continue; const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; best = p; } }
      if (best) {
        let w = waves.get(best); if (!w) { w = new WaveBack(); waves.clear(); waves.set(best, w); }
        w.update(best, player, dt);
        if (w.offered && w.seen > 0.6 && rng() < 0.5 * dt && w.answer()) {
          greetCool = 25;
          best.hold = 2.4; best.heading = headingTo(best, player);
          say('Moi!', 1100);
        }
      } else waves.clear();
    }
  }
  return { step, get active() { return active; }, stats: () => ({ active, levels }) };
}
