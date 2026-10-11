/**
 * Brug- en tunnelverlichting (pure plaatsingslogica): leuninglampen op de grote bruggen en op de dekken van onderdoorgangen,
 * plafondlampen onder die dekken, plus de doorhang van overspanningskabels.
 *   rail  { x, z, rot }       lamp op de leuning; rot = Y-rotatie waarmee de arm (+x) naar het wegmidden wijst
 *   under { x, z, rot }        plafondlamp onder het dek; rot = Y-rotatie die de lange as langs de doorgang legt
 */

export const BRIDGE_MIN_LENGTH = 25;  // m: kleinere bruggen hebben genoeg aan de straatlantaarns
export const BRIDGE_MIN_WIDTH = 6;    // m: smalle fiets-/voetbruggen naast de hoofdbrug dragen geen eigen lampen
export const BRIDGE_LAMP_SPACING = 10;
export const DECK_LAMP_SPACING = 12;
export const UNDER_LAMP_SPACING = 7;
export const SAG_FRACTION = 0.03;     // doorhang kabel = 3% van de overspanning

/** Grote brug? (Herebrug, Emmabrug, Kijk in 't Jatbrug ...) */
export const isLargeBridge = (br) => (br.length ?? 0) >= BRIDGE_MIN_LENGTH && (br.width ?? 0) >= BRIDGE_MIN_WIDTH && !br.deck;

/** Leuninglampen langs één brug: afwisselend links en rechts, arm naar het wegmidden. Brugrichting = br.rot (atan2(dz, dx)). */
export function bridgeLamps(br, spacing = BRIDGE_LAMP_SPACING) {
  const c = Math.cos(br.rot), s = Math.sin(br.rot);
  const half = (br.width ?? 6) / 2 + 0.7;
  const n = Math.max(2, Math.round(br.length / spacing) + 1);
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1) - 0.5) * (br.length - 3); // 1,5 m van de landhoofden
    const side = i % 2 ? 1 : -1;
    const nx = -s * side, nz = c * side;                // dwarsrichting naar de gekozen kant
    out.push({ x: br.x + c * t + nx * half, z: br.z + s * t + nz * half, rot: Math.atan2(nz, -nx) });
  }
  return out;
}

/**
 * Lampen bij de dekken van onderdoorgangen (ramps.js findUnderpasses().decks). Alleen het stuk waar de grond eronder lager ligt
 * dan het dek (de uitsnede, zoals terrain.js buildUnderpassDecks). `lift`/`liftLow` = het oprit-veld.
 * @returns {{ceiling: {x,z,rot}[], rail: {x,z,rot}[]}}
 */
export function underpassLamps(decks, lift, liftLow, { under = UNDER_LAMP_SPACING, rail = DECK_LAMP_SPACING } = {}) {
  const ceiling = [], railLamps = [];
  for (const d of decks ?? []) {
    const dx = d.b[0] - d.a[0], dz = d.b[1] - d.a[1], len = Math.hypot(dx, dz);
    if (len < 0.5) continue;
    const ux = dx / len, uz = dz / len;
    let t0 = null, t1 = null;
    for (let t = 0; t <= len; t += 0.5) {
      const x = d.a[0] + ux * t, z = d.a[1] + uz * t;
      if (lift(x, z) - liftLow(x, z) > 0.3) { if (t0 === null) t0 = t; t1 = t; }
    }
    if (t0 === null) continue;
    const span = t1 - t0;
    // plafondlampen: langs het midden van de doorgang, op de helft van de breedte aan weerszijden (breed) of in het midden (smal)
    const n = Math.max(1, Math.round(span / under));
    const rows = d.hw > 5 ? [-d.hw * 0.5, d.hw * 0.5] : [0];
    for (let k = 0; k < n; k++) {
      const t = t0 + span * (k + 0.5) / n;
      for (const off of rows) ceiling.push({ x: d.a[0] + ux * t - uz * off, z: d.a[1] + uz * t + ux * off, rot: Math.atan2(-uz, ux) }); // lange as van de armatuur (+x) langs de doorgang
    }
    // leuninglampen aan beide dekranden, van elkaar verschoven
    const m = Math.max(1, Math.round(span / rail));
    for (let k = 0; k < m; k++) {
      const t = t0 + span * (k + 0.5) / m;
      for (const side of [-1, 1]) {
        const off = side * (d.hw - 0.12), nx = -uz * side, nz = ux * side;
        railLamps.push({ x: d.a[0] + ux * t - uz * off, z: d.a[1] + uz * t + ux * off, rot: Math.atan2(nz, -nx) });
      }
    }
  }
  return { ceiling, rail: railLamps };
}

/**
 * Doorhangende kabel van ophangpunt `a` via de lamp `j` (laagste punt) naar `b` (optioneel): parabool y = yj + (yEnd - yj)·t²,
 * horizontaal bij de lamp. Punten [x, y, z]; segments per helft.
 */
export function sagCurve(a, j, b = null, segments = 8) {
  const half = (p) => {
    const out = [];
    for (let i = 0; i < segments; i++) {
      const t = 1 - i / segments; // 1 bij de gevel, 0 bij de lamp
      out.push([j[0] + (p[0] - j[0]) * t, j[1] + (p[1] - j[1]) * t * t, j[2] + (p[2] - j[2]) * t]);
    }
    return out;
  };
  return [...half(a), j, ...(b ? half(b).reverse() : [])];
}

/** Hoogte van het laagste punt: SAG_FRACTION van de overspanning onder het laagste ophangpunt, nooit lager dan minY. */
export function sagLampY(aY, bY, span, minY) {
  return Math.max(minY, Math.min(aY, bY ?? aY) - SAG_FRACTION * span);
}

export const DECK_PLATE = 0.8; // dikte van de dekplaat
/** Hoogte van een plafondlamp: plat tegen de onderkant van het dek (dat is ook de hoogst mogelijke, dus zo ruim mogelijk boven het pad). */
export const ceilingLampY = (deckY) => deckY - DECK_PLATE;
