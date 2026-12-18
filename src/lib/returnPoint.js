// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/returnPoint.ts, aangepast voor GTA Grunn
// Terugkeerpunt: de laatste plek (x, z, richting, te voet?) in localStorage, zodat een volgend bezoek daar verdergaat.
// Aangepast: sleutel 'gta-grun.terugkeer.v1'; geen WalkGrid/resumeGround (de spawn gaat via de speelgebiedcontrole).

export const RETURN_KEY = 'gta-grun.terugkeer.v1';

export function returnPoints(storage = () => localStorage) {
  let saved;
  let disabled = false;
  let persistent = true;
  try {
    const raw = storage().getItem(RETURN_KEY);
    if (raw === 'off') disabled = true;
    else if (raw) {
      const { x, z, yaw, foot } = JSON.parse(raw);
      if ([x, z, yaw].every(Number.isFinite) && Math.max(Math.abs(x), Math.abs(z)) < 10000) saved = { x, z, yaw, foot: foot === true };
    }
  } catch {
    // Beschadigde data negeren; een latere schrijfactie kan nog slagen.
  }
  function write() {
    try {
      storage().setItem(RETURN_KEY, disabled ? 'off' : JSON.stringify(saved));
      persistent = true;
    } catch {
      persistent = false;
    }
  }
  return {
    get saved() { return saved; },
    get disabled() { return disabled; },
    get persistent() { return persistent; },
    remember({ x, z, yaw, foot = false }) {
      disabled = false;
      saved = { x, z, yaw, foot: !!foot };
      write();
    },
    clear() {
      disabled = true;
      saved = undefined;
      write();
    },
  };
}

/** Is het terugkeerpunt bruikbaar als spawn? (binnen het speelgebied; `inPlay(x, z)`) */
export function usableReturn(saved, inPlay) {
  return !!saved && inPlay(saved.x, saved.z);
}
