// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/skyline.ts (rooks), aangepast voor GTA Grunn.
// Pure geometrie van één roek (Float32-lijst met driehoeken, geen three): lokale +Z is de vliegrichting. Borst en kop
// krijgen diepte zodat het lijf zichtbaar blijft als de vleugels van opzij gezien dun zijn.

export const ROOK_COUNT = 14;

export function rookVertices() {
  const vertices = [];
  function strip(...points) {
    for (let i = 2; i < points.length; i++) vertices.push(...points[i - 2], ...points[i - 1], ...points[i]);
  }
  for (const s of [-1, 1]) {
    const breast = [s * 0.055, 0, 0.045];
    const head = [s * 0.036, 0.025, 0.165];
    for (const side of [-1, 1]) {
      strip(
        [0, 0, -0.17], breast, [0, side * 0.06, 0.035],
        head, [0, 0.025 + side * 0.04, 0.165], [0, 0.015, 0.25],
      );
    }
    // Waaiervormige staart, een naar voren staande pols en gespreide handpennen.
    strip([0, 0, -0.08], [s * 0.08, 0.014, -0.24], [0, 0.018, -0.27]);
    strip(
      [s * 0.03, 0, 0.085], [s * 0.03, 0, -0.09],
      [s * 0.16, 0, 0.095], [s * 0.16, 0, -0.115],
      [s * 0.29, 0, 0.14], [s * 0.29, 0, -0.08],
      [s * 0.46, 0, 0.085], [s * 0.46, 0, -0.065],
    );
    for (let i = 0; i < 4; i++) {
      const z = 0.085 - i * 0.0375;
      vertices.push(
        s * 0.46, 0, z,
        s * (0.62 - 0.022 * (i - 1) ** 2), 0, z - 0.035 - i * 0.013,
        s * 0.46, 0, z - 0.0375,
      );
    }
  }
  return vertices;
}
