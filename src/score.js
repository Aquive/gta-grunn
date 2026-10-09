// Pure scorefuncties: missiepunten, combo, driftpunten en highscores.
export const HIGHSCORE_KEY = 'gta-groningen.highscores';

/** Gemiddelde snelheid (m/s) x 60, minimaal 100. */
export function missionPoints(seconds, distanceM) {
  return Math.max(100, Math.round(distanceM / Math.max(seconds, 1e-6) * 60));
}

/** Streak = missies op rij zonder botsing. */
export function comboMultiplier(streak) {
  return 1 + 0.25 * Math.min(Math.max(streak, 0), 8);
}

/** Punten voor dit tijdsstapje van een slide; 0 onder de drempels. */
export function driftPoints(slipAngleRad, speed, dt) {
  const slip = Math.abs(slipAngleRad);
  if (slip > 0.25 && speed > 8) return speed * slip * 20 * dt;
  return 0;
}

/** Nieuwe lijst, aflopend gesorteerd, maximaal `max` items (invoer blijft ongemoeid). */
export function insertHighscore(list, entry, max = 10) {
  return [...list, entry].sort((a, b) => b.score - a.score).slice(0, max);
}

export function loadHighscores(storage) {
  try {
    const v = JSON.parse(storage.getItem(HIGHSCORE_KEY));
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

export function saveHighscore(storage, entry, max = 10) {
  const list = insertHighscore(loadHighscores(storage), entry, max);
  try { storage.setItem(HIGHSCORE_KEY, JSON.stringify(list)); } catch { /* geen storage */ }
  return list;
}
