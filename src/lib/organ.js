// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/organ.ts, aangepast voor GTA Grunn
// (alleen de pure delen: `readMusic` en het voorspel; de speelconsole van Leuven is niet overgenomen, het orgel van de
// Martinikerk speelt dit voorspel zelf, zie src/dieren.js). ChordNote = { at, duration, note, stops } (ms, halve tonen, registerbits).
export const maxSeconds = 30;
export function readMusic(value) {
  if (!value) return [];
  try {
    const notes = JSON.parse(value);
    if (!Array.isArray(notes) || notes.length > 512) return [];
    return notes.filter(
      (n) =>
        n &&
        Number.isInteger(n.note) &&
        n.note >= -12 &&
        n.note <= 24 &&
        Number.isInteger(n.stops) &&
        n.stops > 0 &&
        n.stops < 32 &&
        n.at >= 0 &&
        Number.isFinite(n.at) &&
        n.duration > 0 &&
        Number.isFinite(n.duration) &&
        n.at + n.duration <= maxSeconds * 1000 + 100,
    );
  } catch {
    return [];
  }
}

// An original eight-bar miniature, with flute above a held pedal.
export const prelude = [
  [0, 4, 7, 9],
  [7, 4, 5, 7],
  [9, 12, 11, 7],
  [5, 4, 2, 7],
  [4, 7, 12, 9],
  [5, 9, 7, 4],
  [2, 5, 7, 11],
  [12, 7, 4, 0],
].flatMap((bar, i) => [
  { note: [-12, -8, -3, -5, -12, -7, -5, -12][i], at: i * 1280, duration: 1230, stops: 2 },
  ...bar.map((note, j) => ({ note, at: i * 1280 + j * 320, duration: i === 7 ? 930 : 307, stops: i < 4 ? 4 : 10 })),
]);

