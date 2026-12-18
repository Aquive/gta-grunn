// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/livingTime.ts (ritme: dag, donker, markt)
// en web/src/game/waveBack.ts (WaveBack: zicht-kegel 4,5-12,5 m, aanbod, antwoord), aangepast voor GTA Grunn: Groninger markt (di/vr/za),
// de bestaande voetgangers uit lib/pedestrians.js als 'acteurs' i.p.v. de Leuvense koerier/Noor.
// Pure kern van "Levende stad": ritme per tijdstip, kans op een activiteit (bellen, praten) per plek en uur, en terugzwaaien.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smoothstep = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Ritme van de speldag (naar activityLevels): uur, dag van de week (0 = zondag), donker, markt ('open' | 'crates' | null), maand. */
export function activityLevels({ hours, date, rain = 0 }) {
  const dow = new Date(Date.UTC(date.y, date.m - 1, date.d)).getUTCDay();
  const winter = date.m === 12 || date.m <= 2;
  const dark = hours < (winter ? 8 : 6) || hours >= (winter ? 17 : 21);
  // Groningse warenmarkt: di, vr en za (opbouw 6:00, afbouw 18:30; kramen staan dus 's ochtends open en 's avonds nog even dicht)
  const marketDay = dow === 2 || dow === 5 || dow === 6;
  const market = !marketDay || hours < 6 || hours >= 18.5 ? null : hours >= 7 && hours < 17 ? 'open' : 'crates';
  return { hour: hours, dow, month: date.m, dark, market, rain };
}

/** Drukte-ritme op werkdagen (0.8..1; vermenigvuldigt de voetgangersdichtheid): ochtendspits, lunch en vroege avond zijn vol. */
export function rushFactor(hours, dow) {
  if (dow === 0 || dow === 6) return 1;
  const peak = (a, b, c, d) => smoothstep(hours, a, b) * (1 - smoothstep(hours, c, d));
  const p = Math.max(peak(7, 7.7, 8.8, 9.5), peak(11.6, 12.2, 13.6, 14.2), peak(16, 16.7, 17.8, 18.6));
  return 0.8 + 0.2 * p;
}

/**
 * Kans per seconde dat een rustig lopende voetganger stopt voor een activiteit.
 * @param hot  Herestraat/Grote Markt (×2), @param market  marktdag overdag (×1,4)
 */
export function activityRate(levels, { hot = false } = {}) {
  let r = 1 / 80;
  if (levels.dark) r *= 0.4;
  else if (levels.hour >= 12 && levels.hour < 14) r *= 1.6;
  else if (levels.hour >= 16 && levels.hour < 18) r *= 1.3;
  if (levels.market === 'open') r *= 1.4;
  if (hot) r *= 2;
  if (levels.rain > 0.3) r *= 0.3; // in de regen belt niemand op straat
  return r;
}

/** Keuze bij een activiteit: 'chat' alleen als er een buur is, anders 'phone'. */
export function pickActivity(roll, hasNeighbour) {
  if (hasNeighbour && roll < 0.55) return 'chat';
  return 'phone';
}
/** Duur in seconden (bellen 7-14, praten 9-18). */
export const activityDuration = (kind, roll) => (kind === 'chat' ? 9 + 9 * roll : 7 + 7 * roll);

/** Kijkrichting (rad, zoals p.heading = atan2(dx, -dz)) van a naar b. */
export const headingTo = (a, b) => Math.atan2(b.x - a.x, -(b.z - a.z));

/** Zoek de dichtstbijzijnde vrije buur van p binnen `reach` m (kandidaten: voetgangers met `free`). */
export function nearestNeighbour(p, peds, reach, free) {
  let best = null, bd = reach;
  for (const q of peds) {
    if (q === p || !free(q)) continue;
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

/** Fase 0..1 van de lus (drinken/bellen: hand naar het hoofd) bij tijd t en een lusduur in s. */
export const loopPhase = (t, seconds = 4) => ((t / seconds) % 1 + 1) % 1;

// Terugzwaaien: naar WaveBack (waveBack.ts). Daar zwaait de koerier naar Noor; hier groet de voetganger terug zodra de speler
// stilstaat en hem aankijkt. De Leuvense versie wacht tot de ander binnen de zichtkegel (4,5-12,5 m) komt; wij zitten dichterbij
// (voetganger loopt op de stoep langs de speler): 1,5-6 m. `since` loopt vanaf het antwoord; `pose.wave` is het zwaai-gewicht.
export class WaveBack {
  constructor() { this.seen = 0; this.since = -1; this.offered = false; this.guide = 0; this.wave = 0; }
  get acknowledged() { return this.since >= 0 && this.since < 2.8; }
  answer() { if (!this.offered) return false; this.since = 0; this.offered = false; return true; }
  /** @param p voetganger {x,z,heading}, @param player {x,z} (op de voet), @param clear (a,b) → vrij zicht */
  update(p, player, dt, reduced = false, clear = () => true) {
    const dx = player.x - p.x, dz = player.z - p.z, distance = Math.hypot(dx, dz);
    if (this.since < 0) {
      const inSight = distance > 1.5 && distance < 6 && dx * Math.sin(p.heading) + dz * -Math.cos(p.heading) > 0.5 * distance;
      const visible = inSight && (this.seen < 4.2 || reduced) && clear(p, player);
      if (this.seen || visible) this.seen += dt;
      this.offered = visible && (this.seen < 4.2 || reduced);
      return;
    }
    const t = (this.since += dt);
    const space = reduced ? 0 : smoothstep(distance, 1, 2.4);
    this.wave = (smoothstep(t, 0, 0.24) - smoothstep(t, 0.88, 1.22)) * space;
    this.guide = (smoothstep(t, 0.4, 1.03) - smoothstep(t, 2.18, 2.72)) * space;
  }
}
