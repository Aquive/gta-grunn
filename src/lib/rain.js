// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/streetRain.ts,
// web/src/game/tyreSpray.ts, web/src/game/wetHeadlights.ts, web/src/game/awningRain.ts, web/src/game/canvasRunoff.ts
// en web/src/engine/env.ts (makeNoise), aangepast voor GTA Grunn.
//
// Pure regenlogica (geen three): weerstand per speldatum, buiensterkte (Leuven: `strength` in streetRain.update),
// natheid van de straat die na een bui langzaam opdroogt, de plassenruis (makeNoise + waterDepth) die bepaalt waar
// banden water opspatten, de keuze van de twee dichtstbijzijnde auto's voor koplampspiegelingen op nat wegdek
// (wetHeadlights) en de druppels van een luifelrand (awningDrop) met hun val en spatring (canvasRunoff).
// Coördinaten zoals overal: x = oost, z = zuid; voertuigheading h: vooruit = (sin h, −cos h), rechts = (cos h, sin h).

/** Weerstanden: 'droog', 'buien' (Leuven: wisselend, sinusbuien), 'regen' (aanhoudend). */
export const WEER = ['droog', 'buien', 'regen'];
const ALIAS = { droog: 'droog', clear: 'droog', dry: 'droog', '0': 'droog', buien: 'buien', showers: 'buien', bui: 'buien', regen: 'regen', rain: 'regen', '1': 'regen' };

/** Kans dat een regendag aanhoudende regen is i.p.v. buien. */
export const STEADY_SHARE = 0.3;

function hashDate(date, salt) {
  let h = Math.imul(date.y ^ salt, 2654435761) ^ Math.imul(date.m, 2246822519) ^ Math.imul(date.d, 3266489917);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Weer op een speldatum (vast per datum): regendag (lib/season.js rainOnDate) → buien of regen, anders droog. */
export function weatherForDate(date, rainOnDate) {
  if (!date || !rainOnDate(date)) return 'droog';
  return hashDate(date, 0x5eed) < STEADY_SHARE ? 'regen' : 'buien';
}

/**
 * Weer uit de URL: `?weer=regen|buien|droog|auto` (of het oude `?weather=rain|auto`). `forced` = de URL legt het
 * vast (dan verandert het niet om middernacht); zonder parameter (of auto) volgt het de speldatum.
 */
export function parseWeer(search, date, rainOnDate) {
  const q = new URLSearchParams(search);
  const raw = (q.get('weer') ?? q.get('weather') ?? '').toLowerCase();
  const mode = ALIAS[raw];
  if (mode) return { mode, forced: true };
  return { mode: weatherForDate(date, rainOnDate), forced: false };
}

/** Toets J: droog → buien → regen → droog. */
export const nextWeer = (mode) => WEER[(WEER.indexOf(mode) + 1) % WEER.length];

/**
 * Doelsterkte van de regen (0–1) per stand; buien = de Leuvense sinusmenging (periode ~1,5 min, droge tussenpozen).
 */
export function showerTarget(mode, elapsed) {
  if (mode === 'droog') return 0;
  if (mode === 'regen') return 1;
  return clamp01(0.38 + 0.38 * Math.sin(elapsed * 0.071) + 0.21 * Math.sin(elapsed * 0.123));
}

/** THREE.MathUtils.damp: framerate-onafhankelijk naar het doel. */
export const damp = (x, y, lambda, dt) => x + (y - x) * (1 - Math.exp(-lambda * dt));
const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smoothstep = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Onder deze sterkte tekent niets (Leuven `visibleRain`). */
export const VISIBLE_RAIN = 0.01;

/** Natheid: wordt in ~5 s nat bij regen, droogt daarna in enkele minuten op (de straat blijft nat tussen buien). */
export const WET_RISE = 0.35, WET_DRY = 0.006;
export function wetStep(wet, shower, dt) {
  const target = Math.min(1, shower * 1.6);
  return target > wet ? damp(wet, target, WET_RISE, dt) : Math.max(target, wet - WET_DRY * dt);
}

// --- plassen (env.ts makeNoise + tyreSpray.ts waterDepth) -------------------------------------------------------------

/** Tegelbare waardenruis (Leuven makeNoise, zelfde zaad en octaven) als Uint8Array n×n. */
export function makeNoiseData(n = 256) {
  const d = new Uint8Array(n * n), oct = [8, 16, 32, 64], acc = new Float32Array(n * n);
  let seed = 1337; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  oct.forEach((k, o) => {
    const g = Float32Array.from({ length: k * k }, rnd), amp = 0.5 ** o;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = (x / n) * k, fy = (y / n) * k, ix = Math.floor(fx), iy = Math.floor(fy);
      let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const G = (a, b) => g[((b % k) * k) + (a % k)];
      acc[y * n + x] += amp * ((G(ix, iy) * (1 - u) + G(ix + 1, iy) * u) * (1 - v) + (G(ix, iy + 1) * (1 - u) + G(ix + 1, iy + 1) * u) * v);
    }
  });
  let lo = Infinity, hi = -Infinity; for (const a of acc) { lo = Math.min(lo, a); hi = Math.max(hi, a); }
  for (let i = 0; i < acc.length; i++) d[i] = ((acc[i] - lo) / (hi - lo)) * 255;
  return { width: n, height: n, data: d };
}

/** Bilineair, herhalend (zoals de GPU met RepeatWrapping). */
export function sampleNoise(image, u, v) {
  const width = image.width, height = image.height;
  const x = (u - Math.floor(u)) * width - 0.5, y = (v - Math.floor(v)) * height - 0.5;
  const col = Math.floor(x), row = Math.floor(y), a = x - col, b = y - row;
  const x0 = (col + width) % width, x1 = (col + 1) % width;
  const y0 = ((row + height) % height) * width, y1 = ((row + 1) % height) * width;
  const data = image.data;
  return (((data[y0 + x0] * (1 - a) + data[y0 + x1] * a) * (1 - b) + (data[y1 + x0] * (1 - a) + data[y1 + x1] * a) * b) / 255);
}

/** Waterdiepte 0–1 van een plas op (x, z) bij regensterkte `rain` (Leuven waterDepth, ongewijzigd). */
export function waterDepth(image, x, z, rain) {
  if (rain <= VISIBLE_RAIN) return 0;
  const fine = sampleNoise(image, x * 0.63, z * 0.63) - 0.5;
  const basin = sampleNoise(image, x * 0.039, z * 0.039) + 0.32 * sampleNoise(image, z * 0.17, x * 0.17) + 0.15 * fine;
  return smoothstep(basin + rain * 0.116, 0.695, 0.84) * rain;
}

// --- koplampen op nat wegdek (wetHeadlights.ts) -----------------------------------------------------------------------

export const WET_LAMPS = 4;

/**
 * Kies de twee dichtstbijzijnde voertuigen (binnen 31 m, niet als de kijker er pal naast staat) en zet per voertuig
 * twee lampen (koplampen als je ervoor staat, achterlichten erachter; remmen = feller rood) in `out`:
 * out.lamps[i] = [x, y, z, sterkte] (negatief = rood), out.lines[i] = [dx, dz, lengte] van lamp naar oog.
 * `wallClear(x, z)` breekt de lichtlijn af bij een muur. Leuven: twee paren, stap 0,24 m langs de lijn.
 * Voertuig: { x, z, y, heading, nose, rear, lampX, lampY, tailX, tailY, braking, visible }.
 */
export function wetLampPairs(vehicles, eye, wallClear, intensity, out) {
  out.count = 0;
  if (intensity < 0.006) return out;
  let first = null, second = null, near = Infinity, next = Infinity;
  for (const v of vehicles) {
    if (!v || v.visible === false) continue;
    const x = eye.x - v.x, z = eye.z - v.z;
    const distance = x * x + z * z;
    const along = x * Math.sin(v.heading) - z * Math.cos(v.heading);
    if (distance >= next || distance > 31 * 31 || Math.abs(along) < 2.1) continue;
    if (distance < near) { second = first; next = near; first = v; near = distance; } else { second = v; next = distance; }
  }
  if (first) pair(first, eye, wallClear, intensity, out);
  if (second) pair(second, eye, wallClear, intensity, out);
  return out;
}

function pair(v, eye, wallClear, intensity, out) {
  const s = Math.sin(v.heading), c = Math.cos(v.heading); // vooruit (s, −c), rechts (c, s)
  const rear = (eye.x - v.x) * s - (eye.z - v.z) * c < 0;
  for (let side = 0; side < 2; side++) {
    const lat = (side ? 1 : -1) * (rear ? v.tailX : v.lampX), lon = rear ? -v.rear : v.nose;
    const lx = v.x + s * lon + c * lat, lz = v.z - c * lon + s * lat, ly = v.y + (rear ? v.tailY : v.lampY);
    const dx = eye.x - lx, dz = eye.z - lz;
    const length = Math.hypot(dx, dz);
    if (length < 0.7) continue;
    const facing = ((rear ? -1 : 1) * (dx * s - dz * c)) / length;
    const gain = intensity * smoothstep(facing, 0.23, 0.87) * (1 - smoothstep(length, 17, 28));
    if (gain < 0.006) continue;
    const steps = Math.ceil(length / 0.24);
    let clear = true;
    for (let j = 1; j < steps; j++) if (!wallClear(lx + (dx * j) / steps, lz + (dz * j) / steps)) { clear = false; break; }
    if (!clear || out.count >= WET_LAMPS) continue;
    const i = out.count++;
    // negatieve sterkte = rood in de bestratingsshader; remlichten 1,18, achterlichten zonder rem 0,23 (Leuven)
    const strength = rear ? -gain * (v.braking ? 1.18 : 0.23) : gain;
    out.lamps[i] = [lx, ly, lz, strength];
    out.lines[i] = [dx / length, dz / length, length];
  }
}

// --- druppels van een luifelrand (awningRain.ts, canvasRunoff.ts) -----------------------------------------------------

export const AWNING_BEADS = 12;
export const GRAVITY = 9.81;
export const RIPPLE_S = 0.22;

/**
 * Druppel i langs een rand op hoogte `hem` (m boven de grond), langs [-half, half] m: groeit aan de rand, valt dan
 * onder de zwaartekracht (Leuven awningDrop: periode 1,4–3,1 s, 0,68 s val). `land` = tijd tot de grond (canvasRunoff:
 * daarna een spatring van RIPPLE_S s). Lokaal: x langs de rand, y omhoog, z naar buiten.
 */
export function awningDrop(i, time, rain, still, hem = 2.284, half = 1.87, n = AWNING_BEADS) {
  const period = 1.4 + (i * 13 % 11) * 0.17;
  const phase = (time / period + i * 0.618034) % 1;
  const land = Math.sqrt((2 * hem) / GRAVITY);
  const window = Math.max(0.68, land + RIPPLE_S);
  const age = still ? 0 : Math.max(0, window - (1 - phase) * period); // tijd sinds loslaten
  const fall = Math.min(age, land);
  const size = 0.009 * (0.32 + 0.68 * Math.min(1, phase * 2.6)) * Math.sqrt(rain);
  const ripple = !still && age > land && age < land + RIPPLE_S ? (age - land) / RIPPLE_S : 0;
  const step = n > 1 ? (2 * half) / (n - 1) : 0;
  return {
    x: -half + i * step + 0.056 * Math.sin(72 * i),
    y: hem - 0.5 * GRAVITY * fall * fall,
    z: 0.063 * fall,
    size: age >= land ? 0 : size,
    length: size * (1.55 + 7 * fall),
    ripple,
  };
}
