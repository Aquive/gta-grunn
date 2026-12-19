// Puur: geroezemoes en marktgeroep op de warenmarkt (Vismarkt/Grote Markt) uit de zichtbare marktfiguren van
// src/marketLife.js (kooplui id < 1000, klanten en wandelaars daarboven). Alleen als de markt leeft (figuren zichtbaar = marktijd).
const smoothstep = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const MARKET_REACH = 38; // m: verder weg hoor je de markt niet meer boven het verkeer uit

/**
 * ear {x,y,z}, actors [{x,z,id,hidden}] -> null of { x, z (zwaartepunt van wat je hoort), level 0..1, vendor (dichtstbijzijnde
 * zichtbare koopman binnen 26 m of null), vendorD }.
 */
export function marketMix(ear, actors) {
  let wx = 0, wz = 0, w = 0, count = 0, vendor = null, vendorD = 26;
  for (const a of actors) {
    if (a.hidden) continue;
    const d = Math.hypot(a.x - ear.x, a.z - ear.z);
    if (d >= MARKET_REACH) continue;
    const k = 1 - smoothstep(d, 3, MARKET_REACH);
    wx += a.x * k; wz += a.z * k; w += k; count++;
    if (a.id < 1000 && d < vendorD) { vendorD = d; vendor = a; }
  }
  if (!count || w < 0.05) return null;
  // vol bij ~12 'gewogen' mensen dichtbij; een handvol kooplui aan de rand = zacht
  const level = smoothstep(w, 0.3, 12);
  return { x: wx / w, z: wz / w, level, vendor, vendorD };
}

// Klinkers met formanten (Hz) F1, F2, F3 voor de geroepen lettergrepen.
export const VOWELS = Object.freeze({
  a: [800, 1250, 2600], e: [560, 1800, 2550], i: [320, 2250, 2950], o: [520, 950, 2450], oe: [330, 820, 2300], ui: [480, 1500, 2400],
});

// Ritme en klinkers van typische roepen ("verse haring!", "drie voor tien!", "kijken kijken!", "lekkere aardbeien!", "mooie bloemen!").
const CALLS = [
  [['e', 0.16], ['e', 0.14], ['a', 0.2], ['i', 0.32]],
  [['i', 0.24], ['o', 0.14], ['i', 0.42]],
  [['ui', 0.17], ['e', 0.13], ['ui', 0.17], ['e', 0.2]],
  [['e', 0.13], ['e', 0.12], ['a', 0.18], ['ui', 0.14], ['e', 0.3]],
  [['o', 0.2], ['i', 0.12], ['oe', 0.18], ['e', 0.34]],
  [['a', 0.3], ['e', 0.12], ['a', 0.36]],
];

/**
 * Eén marktroep: lettergrepen {v (formanten), t (start s), d (duur s), f0 (Hz begin), f1 (Hz eind)} en de totale duur.
 * Roepstem: toon stijgt naar de beklemtoonde (op één na laatste) lettergreep en zakt op de laatste uitgerekte klinker.
 */
export function callPlan(rnd = Math.random) {
  const pattern = CALLS[Math.floor(rnd() * CALLS.length) % CALLS.length];
  const base = rnd() < 0.5 ? 150 + rnd() * 40 : 230 + rnd() * 60; // man / vrouw, met verheffing van de stem
  const pace = 0.9 + rnd() * 0.25;
  let t = 0;
  const syl = pattern.map(([v, d], i) => {
    const last = i === pattern.length - 1, stress = i === pattern.length - 2;
    const lift = stress ? 1.28 : last ? 1.12 : 1 + 0.06 * i;
    const s = { v: VOWELS[v], t, d: d * pace, f0: base * lift, f1: base * (last ? 0.82 : lift * 1.03) };
    t += s.d + 0.03;
    return s;
  });
  return { syl, duration: t };
}

/** Wachttijd (s) tot de volgende roep: drukker (level) = vaker, 3,5..12 s. */
export const callInterval = (level, rnd = Math.random) => (4 + rnd() * 8) / (0.6 + 0.6 * Math.min(1, Math.max(0, level)));
