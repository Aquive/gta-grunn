// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/cameraLook.ts, aangepast voor GTA Grunn
// Kijkgevoeligheid (25–250 %) en verticaal omkeren, bewaard in localStorage; de DOM-bediening staat in src/navigatie.js.
export const LOOK_KEY = 'gta-grun.kijken.v1';
export const LOOK_STEPS = [25, 50, 75, 100, 150, 200, 250];

export function loadLook(storage = () => localStorage) {
  const look = { sensitivity: 100, invert: false };
  try {
    const saved = JSON.parse(storage().getItem(LOOK_KEY) || '{}');
    if (Number.isFinite(saved?.sensitivity) && saved.sensitivity >= 25 && saved.sensitivity <= 250) look.sensitivity = saved.sensitivity;
    look.invert = saved?.invert === true;
  } catch {
    /* Standaardwaarden werken ook zonder opslag. */
  }
  return look;
}
export function saveLook(look, storage = () => localStorage) {
  try { storage().setItem(LOOK_KEY, JSON.stringify(look)); } catch { /* alleen deze sessie */ }
}
/** Sleepgevoeligheid in rad per pixel: [horizontaal, verticaal] (1, of -1 bij omkeren: zelfde gevoeligheid als nu). */
export function lookRates({ sensitivity, invert }) {
  return { horizontal: (sensitivity * 0.004) / 100, verticalScale: invert ? -1 : 1 };
}
/** Volgende stap in LOOK_STEPS (rond). */
export function nextLookStep(sensitivity) {
  const i = LOOK_STEPS.findIndex((s) => s > sensitivity);
  return i < 0 ? LOOK_STEPS[0] : LOOK_STEPS[i];
}
