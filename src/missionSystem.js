// Missies en score (stap 6a 'main.js opknippen'): 'rij naar straat X', bezorgen, foto's; score, combo, drift.
// Pure logica staat in src/lib/missions.js en src/score.js; dit is de toestand + koppeling aan de UI (missions-ui.js)
// en de HUD. Aanroepmomenten zijn precies die van de oude framelus in main.js: startMission gebruikt Math.random
// (doelkeuze), dus maybeStart op dezelfde plek in de frame laten staan (A/B-beelden en Math.random-volgorde).
import { LANDMARK_SPOT, RING_RADIUS, pickTarget, createMission, isArrived, scoreFor, distanceTo, kindFor, pickLandmarkTarget, missionText, missionResultText, photoProgress, LANDMARK_NAMES } from './lib/missions.js';
import { comboMultiplier, driftPoints, saveHighscore } from './score.js';
import { t } from './strings.js';

const SCORE_KEY = 'gta-grun-score';

/**
 * @param {{ city: object, ui: object, hud: object, onFoot: object, car: object }} deps
 * `ui` = createMissionUi(), `hud` = createHud(); de score wordt meteen uit localStorage gelezen en getoond.
 */
export function createMissions({ city, ui, hud, onFoot, car }) {
  let score = 0;
  try { score = Number(localStorage.getItem(SCORE_KEY)) || 0; } catch { /* geen storage */ }
  ui.setScore(score);
  let mission = null, pathLen = 0, prevHit = false, nextMissionAt = null, started = false;
  const landmarkList = Object.entries(LANDMARK_SPOT).filter(([id]) => city.buildings.some((bd) => bd.landmark === id))
    .map(([id, [x, z]]) => ({ id, name: LANDMARK_NAMES[id], x, z }));
  let missionIndex = 0, streak = 0, driftAcc = 0;
  const today = () => new Date().toISOString().slice(0, 10);

  function addScore(n) {
    score += n;
    try { localStorage.setItem(SCORE_KEY, String(score)); } catch { /* geen storage */ }
    ui.setScore(score);
  }

  function startMission(now) {
    const actor = onFoot.actor;
    const kind = kindFor(missionIndex++);
    let tg = kind === 'street' ? null : pickLandmarkTarget(landmarkList, actor, kind);
    const mk = tg ? kind : 'street';
    if (!tg) tg = pickTarget(city.roads, actor);
    if (!tg) tg = pickTarget(city.roads, actor, Math.random, { maxDist: 1200 });
    if (!tg) { mission = null; ui.hide(); hud.setTarget(null); nextMissionAt = now + 5000; return; }
    mission = createMission(tg, now, { x: actor.x, z: actor.z }, mk);
    pathLen = 0; prevHit = false; nextMissionAt = null;
    hud.setTarget(tg.point);
    ui.show(missionText(mk, tg.name)); ui.setPhoto(0);
  }

  return {
    /** Lopende missie of null (HUD-doel, kaart, pijl, navigatie: 'geen missie' = waypoint mag het doel zetten). */
    get active() { return mission; },
    get score() { return score; },
    /** Botsing in de vorige vaste stap (politie: alleen een nieuwe aanrijding telt). */
    get prevHit() { return prevHit; },
    addScore,

    /** Per frame (niet in inspectie): eerste gas → begroeting en na 3 s de eerste missie; N = overslaan; timer. */
    maybeStart(now, inp, input) {
      if (!started && (inp.throttle || inp.steer)) { started = true; nextMissionAt = now + 3000; ui.flash(t('greeting'), 2000); }
      if (input.consumeSkip() && started) startMission(now);
      else if (nextMissionAt != null && now >= nextMissionAt) startMission(now);
    },

    /** Vaste stap, na de speler-/omrijbotsing: afgelegde weg en botsingen van de missie. */
    trackMove(actor, hit) {
      if (!mission) return;
      pathLen += Math.hypot(actor.x - actor.prevX, actor.z - actor.prevZ);
      if (hit && !prevHit) { mission.collisions++; streak = 0; }
    },

    /** Vaste stap: aangereden voetgangers/fietsers (−50 per stuk). */
    pedHits(n) {
      if (!n) return;
      addScore(-50 * n); ui.flash('Kijk uit! −50', 1200);
      if (mission) { mission.collisions += n; streak = 0; }
    },

    /** Vaste stap, als laatste van de missiekant: botsing onthouden en driftpunten (in de auto). */
    endStep(hit, dt) {
      prevHit = !!hit;
      const dp = onFoot.active ? 0 : driftPoints(Math.atan2(Math.abs(car.lateral), Math.max(Math.abs(car.speed), 0.1)), Math.abs(car.speed), dt);
      if (dp > 0) driftAcc += dp;
      else if (driftAcc > 0) { const n = Math.round(driftAcc); driftAcc = 0; if (n > 0) { addScore(n); ui.flashDrift(`+${n} drift`); } }
    },

    /** In de gele ring van de missie (pijl weg; foto: 'stil houden'). */
    inRing(actor) { return mission && distanceTo(mission, actor) <= RING_RADIUS; },

    /** Per frame na de HUD: aangekomen → punten, combo, highscore; anders afstand/tijd/fotovoortgang. */
    update(now, actor, inRing) {
      if (!mission) return;
      if (isArrived(mission, { street: hud.currentStreet, x: actor.x, z: actor.z, speed: actor.speed }, now)) {
        const r = scoreFor(mission, now, pathLen);
        if (mission.collisions === 0) streak++; else streak = 0;
        const mult = comboMultiplier(streak);
        const pts = Math.round(r.points * mult);
        addScore(pts);
        saveHighscore(localStorage, { score: pts, date: today() });
        ui.flash(missionResultText(pts, r.avgKmh, mult));
        mission = null; ui.hide(); ui.setPhoto(0); hud.setTarget(null);
        nextMissionAt = now + 2500;
      } else { ui.update(distanceTo(mission, actor), (now - mission.startedAt) / 1000, inRing && mission.kind === 'photo' ? t('mission.hold') : ''); ui.setPhoto(photoProgress(mission, now)); }
    },
  };
}
