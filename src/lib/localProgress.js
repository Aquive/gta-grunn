// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/localProgress.ts, aangepast voor GTA Grunn
// Opgeslagen voortgang per onderdeel: wat staat er in localStorage en wissen per onderdeel (UI: src/navigatie.js).
// Aangepast: de Groningse sleutels; de beperking blijft dat wissen alleen het gekozen onderdeel raakt.

/** [label, sleutels...]; alle sleutels van een onderdeel worden samen gewist. */
export const PROGRESS_CATEGORIES = [
  ['Ontdekte plekken', 'gta-grun.verken.ontdekt'],
  ['Ansichtkaarten', 'gta-grun.ansichtkaarten'],
  ['Beste scores', 'gta-groningen.highscores'],
  ['Terugkeerpunt', 'gta-grun.terugkeer.v1'],
  ['Kijkinstellingen', 'gta-grun.kijken.v1'],
  ['Tips (lopen en vliegen)', 'gta-grun.tips.lopen.v1', 'gta-grun.tips.vliegen.v1'],
  ['Instellingen (geluid, kwaliteit)', 'gta-grun.settings'],
];

/** Korte omschrijving van een bewaarde waarde. */
export function describeSaved(key, value) {
  if (key === 'gta-grun.terugkeer.v1') return value === 'off' ? 'Terugkeerpunt staat uit' : 'Plek bewaard';
  try {
    const data = JSON.parse(value);
    if (Array.isArray(data)) return 'Bewaard · ' + data.length;
    if (Number.isFinite(data)) return 'Beste: ' + data;
    if (data && typeof data === 'object') return 'Bewaard';
  } catch {
    // Een beschadigde waarde kan nog wel gewist worden zonder inhoud te tonen.
  }
  return 'Onleesbaar';
}

/** Eerste aanwezige waarde van een onderdeel, of undefined. */
export function savedValue(category, storage = localStorage) {
  for (const key of category.slice(1)) {
    const v = storage.getItem(key);
    if (v !== null) return { key, value: v };
  }
  return undefined;
}

/** Wist alleen de sleutels van dit onderdeel. */
export function clearCategory(category, storage = localStorage) {
  for (const key of category.slice(1)) storage.removeItem(key);
}
