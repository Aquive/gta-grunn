// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/cafeLanterns.ts, aangepast voor GTA Grunn
// Puur: lantaarntjes langs de parasolrand van terrassets. Leuven hangt 2 x 16 gekleurde lantaarns in twee verspringende
// snoeren onder een luifel (afstand 1,01 m, doorhang 2,84 - 0,061 (1 + sin(1,17 i)), tint (i + 2 rij) % 5); hier
// dezelfde tinten, doorhang en verspringing, maar rond de parasol van elke set.
export const LANTERN_TONES = ['#ff821f', '#ff1a0d', '#ff470e', '#ffb036', '#e81119']; // lanternTint() uit de fragmentshader
export const LANTERNS_PER_SET = 12;
export const LANTERN_RING_R = 1.12;   // iets binnen de parasolrand (PARASOL_R = 1,25)
export const LANTERN_HEIGHT = 2.32;   // onder de parasolrand

/** Lantaarns van één set: [{ x, y (t.o.v. grond), z, tone }] in wereldxz; rot = rotatie van de set. */
export function setLanterns(set, index = 0, n = LANTERNS_PER_SET) {
  const out = [], row = index & 1;
  for (let i = 0; i < n; i++) {
    const a = set.rot + (i + row * 0.5) * (2 * Math.PI / n);
    out.push({
      x: set.x + Math.cos(a) * LANTERN_RING_R,
      z: set.z - Math.sin(a) * LANTERN_RING_R,
      y: LANTERN_HEIGHT - 0.061 * (1 + Math.sin(i * 1.17)) + row * 0.042,
      tone: (i + 2 * row) % 5,
    });
  }
  return out;
}

/** Alle lantaarns van de stad (alleen sets; één samengevoegde mesh in src/terraceLanterns.js). */
export function terraceLanternPlan({ sets = [] } = {}) {
  const out = [];
  sets.forEach((s, i) => out.push(...setLanterns(s, i)));
  return out;
}
