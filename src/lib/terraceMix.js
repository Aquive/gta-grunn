// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/terraceSound.ts (tableMix), aangepast voor GTA Grunn
// Puur: hoeveel terrasgeroezemoes hoor je vanaf `ear`, gegeven de bezette tafels, het uur en een muurtest.
const smoothstep = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Zelfde formules als leuven.site: dichtheid, dempen achter een gebouw, dagverloop (ontbijt, diner, na middernacht stil). */
export function tableMix(ear, seats, hour, wall) {
  let nearest, distance = 21, density = 0, muffled = false;
  for (const seat of seats) {
    const d = Math.hypot(ear.x - seat.x, ear.z - seat.z, ear.y - seat.y - 1.23);
    if (d >= 21) continue;
    const covered = wall(ear.x, ear.z, seat.x, seat.z);
    const weight = (1 - smoothstep(d, 4, 21)) * (covered ? 0.15 : 1);
    density += weight;
    const effective = d + (covered ? 9 : 0);
    if (effective < distance) { distance = effective; nearest = seat; muffled = covered; }
  }
  if (!nearest) return;
  const day = hour < 4 ? hour + 24 : hour;
  const activity = (0.19 + 0.45 * smoothstep(day, 8, 12) + 0.36 * smoothstep(day, 16, 19))
    * smoothstep(day, 6, 8) * (1 - smoothstep(day, 23, 26));
  const strength = activity * (1 - smoothstep(distance, 6, 21));
  if (strength < 0.001) return;
  return { seat: nearest, muffled, level: strength * smoothstep(density, 1, 10), clink: !muffled && distance < 11 ? strength : 0 };
}

/** Terrasdiners: het gros van de sets/bistro's is bezet (vast patroon per plek, geen Math.random), positie op de grond. */
export function terraceDiners({ sets = [], bistros = [] }, yAt) {
  const out = [];
  const take = (list, per) => list.forEach((s, i) => {
    if ((Math.floor(i / 2) * 7) % 11 < 6 || i % 5 === 2) out.push({ x: s.x, y: yAt(s.x, s.z), z: s.z, weight: per });
  });
  take(sets, 4); take(bistros, 2);
  return out;
}
