// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/walkTips.ts en flightTips.ts, aangepast voor GTA Grunn
// Eerste-bezoektips voor lopen (3 stappen) en paragliden; de stappen en drempels zijn die van leuven.site, de
// DOM staat in src/navigatie.js. Aangepast: Nederlandse tekst en onze toetsen (WASD, Shift, V, E, K).

export const WALK_TIPS_KEY = 'gta-grun.tips.lopen.v1';
export const FLIGHT_TIPS_KEY = 'gta-grun.tips.vliegen.v1';
export const WALK_TIP_NAMES = ['Lopen', 'Rondkijken', 'Ontdek de stad'];

/** Eerste bezoek? Geen vlag in opslag en nog niets ontdekt in het Verken-menu. */
export function firstVisit(storage = () => localStorage) {
  try {
    if (storage().getItem(WALK_TIPS_KEY)) return false;
    const found = JSON.parse(storage().getItem('gta-grun.verken.ontdekt') || '[]');
    return !Array.isArray(found) || found.length === 0;
  } catch {
    return true;
  }
}

export function walkTipText(step, touch = false) {
  if (step === 0) return touch ? 'Sleep de ronde knop om te lopen.' : 'Loop met W A S D of de pijltjes. Houd Shift ingedrukt om te rennen.';
  if (step === 1) return touch ? 'Veeg over het beeld om te draaien.' : 'Sleep over het beeld om rond te kijken.';
  return 'Druk op V voor het Verken-menu: kies een plek en volg de gouden lijn. Met K zie je de kaart.';
}

export function flightTipText(pad = false, touch = false) {
  const up = pad ? 'X' : touch ? 'Stijgen' : 'Spatie';
  const down = pad ? 'LB' : touch ? 'Dalen' : 'Shift';
  return `Houd ${up} ingedrukt om te stijgen of ${down} om te landen.`;
}

/** Stappenmachine van de looptips. Elke aanroep van update() geeft de stand terug. */
export function createWalkTipState({ first = true } = {}) {
  let step = first ? 0 : 3;
  let walked = 0, heading;
  const state = {
    get step() { return step; },
    get done() { return step >= 3; },
    advance() { if (++step >= 3) step = 3; heading = undefined; },
    close() { step = 3; },
    replay() { step = 0; walked = 0; heading = undefined; },
    /** distance = afgelegde meters sinds vorige update, yaw = kijkrichting (rad). */
    update(distance, yaw) {
      if (step >= 3) return step;
      if (step === 0 && distance < 1) {
        walked += distance;
        if (walked >= 1.2) state.advance();
      }
      if (step === 1) {
        heading ??= yaw;
        if (Math.abs(yaw - heading) > 0.21) state.advance();
      }
      return step;
    },
  };
  return state;
}
