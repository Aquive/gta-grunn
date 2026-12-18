// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/carillon.ts, aangepast voor GTA Grunn
// (alleen de pure delen: klokken, frase, toonhoogte en `follow`; het speelpaneel van Leuven is niet overgenomen).
// Nieuw voor Groningen: het carillon van de Martinitoren speelt vanzelf op het kwartier, het halfuur en het hele uur
// (`chimeFor`), op de speltijd.
export const bells = ['C', 'D', 'E', 'G'];
export const phrase = [0, 2, 1, 3, 0];
export const pitch = (index) => 440 * 2 ** ([-9, -7, -5, -2][index] / 12);

// Any strike rings. An early C doubles as the start of a new phrase.
export function follow(step, index) {
  return index === phrase[step] ? step + 1 : index === phrase[0] ? 1 : 0;
}

/** Deel van de frase per kwartier (1 = kwart over … 4 = het hele uur): steeds iets langer, het uur speelt alles. */
export const QUARTER_PHRASE = [[0, 2], [0, 2, 1], [0, 2, 1, 3], phrase];

/** Aantal slagen op het uur (12-uursklok: 0 → 12, 13 → 1). */
export const strikesFor = (hour) => ((Math.floor(hour) % 12) || 12);

/**
 * Welke klokslag valt er tussen speeltijd `prev` en `now` (uren, 0..24, wrapt over middernacht)? Geeft null als er geen
 * kwartiergrens is gepasseerd, anders { quarter 1..4, hour (0..23), notes (indexen in `bells`), strikes (0 behalve op het uur) }.
 * Sprongen groter dan 30 minuten (bv. ?time= of de dag-nacht-schakelaar) slaan niet.
 */
export function chimeFor(prev, now) {
  let d = now - prev;
  if (d < -12) d += 24; else if (d > 12) d -= 24;
  if (!(d > 0) || d > 0.5) return null;
  const q0 = Math.floor(prev * 4), q1 = Math.floor((prev + d) * 4);
  if (q1 === q0) return null;
  const idx = ((q1 % 96) + 96) % 96; // kwartiernummer sinds middernacht
  const quarter = idx % 4 === 0 ? 4 : idx % 4;
  const hour = quarter === 4 ? Math.floor(idx / 4) % 24 : Math.floor(idx / 4);
  return { quarter, hour, notes: QUARTER_PHRASE[quarter - 1], strikes: quarter === 4 ? strikesFor(hour) : 0 };
}
