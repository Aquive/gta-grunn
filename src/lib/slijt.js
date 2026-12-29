// Procedurele slijtage van gevels en daken (?slijt=1, standaard uit), naar Volta (MIT, Copyright (c) 2026 jcllobet,
// github.com/jcllobet/volta): src/kit.js (SURF.brick/stone/roof: elke steen een eigen tint, versleten voegen,
// naden/patina op daken) en src/facade/shader.js (roet onder lijsten dat in strepen naar beneden loopt, vocht en
// opspatvuil aan de voet: `damp`). Aangepast voor GTA Grunn: Volta haalt zijn ruis uit textuurarrays (scans, tNoise);
// hier alles met goedkope rekenruis (geen extra textuurlezingen, geen extra materialen of passes), op wereld-/
// gevelcoördinaten in meters, en zwakker. De verticale strepen zijn gemiddeld neutraal (SL_STREAK_MEAN wordt hier
// in JS uit de tweeling gemeten en in de GLSL gezet), zodat de foto-gemeten gevelkleur gemiddeld gelijk blijft; alleen
// roet onder lijsten en vuil aan de voet donkeren plaatselijk.
//
// Per-steen-tint op de baksteenfoto's: `brickIdChannel` zoekt in de foto de stenen (voeg = licht en grijs, samenhangende
// stukken steen = één steen) en schrijft per steen een getal in het blauwe kanaal van de normal map (dat kanaal leest
// fsWall niet: alleen .xy). Zo kost het geen textuurlezing extra: de normal map wordt al gesampled.

const param = (k) => (typeof location !== 'undefined' ? new URLSearchParams(location.search).get(k) : null);
export const SLIJT = param('slijt') === '1';
/** Gedeelde uniform (alle materialen met slijtage): 0 = tijdelijk uit, voor A/B in dezelfde sessie (`window.__slijt(false)`). */
export const SL_ON = { value: 1 };
if (SLIJT && typeof window !== 'undefined') window.__slijt = (on = true) => { SL_ON.value = on ? 1 : 0; return SL_ON.value; };

/** Sterktes (fractie van de kleur). */
export const SL = {
  steen: 0.16, // tint per steen (helderheid ±8 %, plus wat rood/geel)
  voeg: 0.18, // voegen grijzer en iets donkerder
  streep: 0.09, // verticale vuilstrepen (gemiddeld neutraal)
  roet: 0.16, // donkering direct onder kroonlijst/lijst
  dorpel: 0.14, // strepen onder vensterbanken
  voet: 0.16, // opspatvuil onderaan (eerste ~0,8 m)
  dakPan: 0.10, // tint per pan/vlak
  mos: 0.22, // mos/vuil aan de dakrand
};
/** Hoogte (m) waarover het opspatvuil uitloopt; strook roet onder een lijst (m). */
export const SL_FOOT = 0.85, SL_SOOT = 1.1;
/** B-waarden in de normal map: voeg = 0, stenen BRICK_B_MIN..255. */
export const BRICK_B_MIN = 80;

// --- rekenruis (JS-tweelingen exact zoals de GLSL) ------------------------------------------------------------------
const fract = (x) => x - Math.floor(x);
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
/** fract-hash (zoals mwSeed in lib/metselwerk.js): stabiel bij wereldcoördinaten van duizenden meters. */
export function slHash(x, y) {
  let px = fract(x * 0.1071), py = fract(y * 0.1211), pz = fract(x * 0.0923);
  const d = px * (py + 32.68) + py * (pz + 32.68) + pz * (px + 32.68);
  px += d; py += d; pz += d;
  return fract((px + py) * pz);
}
export function slNoise(x, y) {
  const kx = Math.floor(x), ky = Math.floor(y), fx = smoothstep(0, 1, fract(x)), fy = smoothstep(0, 1, fract(y));
  return mix(mix(slHash(kx, ky), slHash(kx + 1, ky), fx), mix(slHash(kx, ky + 1), slHash(kx + 1, ky + 1), fx), fy);
}
/** Strepenveld (0..1): ruis smal in x (~0,5 m), lang in y (~15 m). */
export const slStreakRaw = (x, y) => smoothstep(0.5, 0.85, slNoise(x * 1.9, y * 0.065));

/** Gemiddelde van slStreakRaw over een groot vlak (gemeten): de strepen worden er neutraal mee. */
export const SL_STREAK_MEAN = (() => {
  let s = 0, n = 0;
  for (let i = 0; i < 200; i++) for (let j = 0; j < 200; j++) { s += slStreakRaw(i * 1.37 + 3.1, j * 11.3 + 7.7); n++; }
  return s / n;
})();

/** Kleurfactor (grijs) van de muurslijtage: strepen + roet (under = m onder een lijst, < 0 = geen) + voet (y = m boven maaiveld). */
export function slWallFactor(x, y, under = -1) {
  let f = 1 - SL.streep * (slStreakRaw(x, y) - SL_STREAK_MEAN);
  if (under >= 0 && under < SL_SOOT) f *= 1 - SL.roet * (1 - smoothstep(0, SL_SOOT, under)) * (0.55 + 0.45 * slNoise(x * 3.1, under * 0.8));
  const n = slNoise(x * 2.3, y * 2.3);
  f *= 1 - SL.voet * (1 - smoothstep(0, SL_FOOT, y + (n - 0.5) * 0.45));
  return f;
}

/** Aandeel doorbakken stenen (fract(id·13,7) ≥ 0,93) over uniforme ids; compensatie zodat de gemiddelde helderheid gelijk blijft. */
const SL_BURNT_SHARE = (() => { let k = 0; const N = 4096; for (let i = 0; i < N; i++) if (fract(((i + 0.5) / N) * 13.7) >= 0.93) k++; return k / N; })();
export const SL_BURNT_K = 1 / (1 - 0.18 * SL_BURNT_SHARE) - 1;
/** JS-tweeling van slBrick (zonder voeg): kleurfactor [r, g, b] voor steen-id `id` en gewicht w. */
export function slBrickFactor(id, w = 1) {
  const h2 = fract(id * 13.7), u = fract(id * 5.3);
  const v = (1 + (id - 0.5) * SL.steen * w) * mix(1, 0.82, (h2 >= 0.93 ? 1 : 0) * w) * (1 + SL_BURNT_K * w);
  return [[1.045, 0.955], [0.98, 1.02], [0.93, 1.07]].map(([a, b]) => v * mix(1, mix(a, b, u), 0.55 * w));
}

export const SLIJT_GLSL = /* glsl */ `
uniform float uSlOn;
float slHash(vec2 q) {
  vec3 p = fract(q.xyx * vec3(.1071, .1211, .0923));
  p += dot(p, p.yzx + 32.68);
  return fract((p.x + p.y) * p.z);
}
float slNoise(vec2 q) {
  vec2 k = floor(q), f = smoothstep(0., 1., fract(q));
  return mix(mix(slHash(k), slHash(k + vec2(1., 0.)), f.x), mix(slHash(k + vec2(0., 1.)), slHash(k + vec2(1.)), f.x), f.y);
}
// Volta facade/shader.js: verticale strepen (gemiddeld neutraal), roet onder een lijst (under = m eronder, < 0 = geen),
// vocht/opspatvuil aan de voet (y = m boven het maaiveld). Roet en voet iets koeler/grauwer dan alleen donkerder.
vec3 slWall(vec3 col, vec2 w, float y, float under) {
  if (uSlOn < .5) return col;
  float st = smoothstep(.5, .85, slNoise(vec2(w.x * 1.9, w.y * .065)));
  col *= 1. - ${SL.streep.toFixed(3)} * (st - ${SL_STREAK_MEAN.toFixed(4)});
  if (under >= 0. && under < ${SL_SOOT.toFixed(2)}) col *= 1. - ${SL.roet.toFixed(3)} * (1. - smoothstep(0., ${SL_SOOT.toFixed(2)}, under)) * (.55 + .45 * slNoise(vec2(w.x * 3.1, under * .8))) * vec3(1., 1., .9);
  if (y < ${(SL_FOOT + 0.25).toFixed(2)}) { // alleen in de voetstrook rekenen (ruis tilt de rand hooguit 0,23 m op)
    float n = slNoise(w * 2.3);
    col *= 1. - ${SL.voet.toFixed(3)} * (1. - smoothstep(0., ${SL_FOOT.toFixed(2)}, y + (n - .5) * .45)) * vec3(.95, 1., 1.15);
  }
  return col;
}
// Volta kit.js brick: elke steen een eigen tint (id 0..1, w = gewicht 0..1: 0 in de voeg/ver weg), voegen grijzer.
vec3 slBrick(vec3 col, float id, float w, float mortar) {
  if (uSlOn < .5) return col;
  float h2 = fract(id * 13.7);
  col *= 1. + (id - .5) * ${SL.steen.toFixed(3)} * w;
  col *= mix(vec3(1.), mix(vec3(1.045, .98, .93), vec3(.955, 1.02, 1.07), fract(id * 5.3)), .55 * w);
  col *= mix(1., .82, step(.93, h2) * w) * (1. + ${SL_BURNT_K.toFixed(4)} * w); // af en toe een doorbakken steen (gemiddeld neutraal)
  float l = dot(col, vec3(.2126, .7152, .0722));
  return mix(col, vec3(l) * vec3(1.02, 1., .95) * (1. - ${(SL.voeg * 0.5).toFixed(3)}), mortar * ${(SL.voeg * 2.5).toFixed(3)});
}
// Volta kit.js roof: pannen/lei, vlekkerige tint (~3 m en ~0,7 m; de fijne laag fadet weg), mos/vuil aan de onderrand
// (eave = m boven de goot). Geen harde tint per pan: de pannenfoto heeft eigen pannen, een eigen raster zou ernaast vallen.
vec3 slRoof(vec3 col, vec2 uv, float eave, float fine) {
  if (uSlOn < .5) return col;
  float t = slNoise(uv * .33) * .6 + mix(.5, slNoise(uv * 1.4 + 9.), fine) * .4;
  col *= 1. + (t - .5) * ${SL.dakPan.toFixed(3)} * 2.;
  float n = slNoise(uv * 1.7 + 5.);
  float moss = (1. - smoothstep(0., 1.6, eave + (n - .5) * 1.2)) * (.5 + .5 * n);
  col = mix(col, col * vec3(.72, .8, .55), moss * ${SL.mos.toFixed(3)} * 2.);
  return col;
}
`;

// --- steen-ids in de baksteenfoto ----------------------------------------------------------------------------------
/**
 * rgba (Uint8 RGBA, w×h, naadloos) → Uint8Array(w·h) met per pixel 0 in de voeg en BRICK_B_MIN..255 per steen.
 * Voeg = licht en grijs ten opzichte van de foto (score = helderheid − 1,6·verzadiging, bovenste `mortarShare`);
 * stenen = 4-samenhangende stukken niet-voeg, met omslag over de randen (naadloze tegel). Te kleine stukken
 * (< minArea px, spikkels) worden voeg. Buurstenen krijgen zoveel mogelijk een verschillend getal.
 */
export function brickIdChannel(rgba, w, h, { mortarShare = 0.3, minArea = 30, maxHole = 160, seed = 1 } = {}) {
  const n = w * h, score = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    score[i] = (r + g + b) / 765 - 1.6 * (mx > 0 ? (mx - mn) / mx : 0);
  }
  const sorted = Float32Array.from(score).sort();
  const thr = sorted[Math.floor(n * (1 - mortarShare))];
  const label = new Int32Array(n).fill(-1); // -2 = voeg
  for (let i = 0; i < n; i++) if (score[i] >= thr) label[i] = -2;
  const stack = new Int32Array(n);
  const comps = [];
  for (let s = 0; s < n; s++) {
    if (label[s] !== -1) continue;
    const id = comps.length; const pix = [];
    let top = 0; stack[top++] = s; label[s] = id;
    while (top) {
      const p = stack[--top]; pix.push(p);
      const x = p % w, y = (p - x) / w;
      const nb = [y * w + (x + 1) % w, y * w + (x + w - 1) % w, ((y + 1) % h) * w + x, ((y + h - 1) % h) * w + x];
      for (const q of nb) if (label[q] === -1) { label[q] = id; stack[top++] = q; }
    }
    comps.push(pix);
  }
  // spikkels → voeg
  for (const pix of comps) if (pix.length < minArea) for (const p of pix) label[p] = -2;
  // gaatjes voeg ín een steen (lichte spikkels, < maxHole px) horen bij die steen
  const seen = new Uint8Array(n);
  for (let s = 0; s < n; s++) {
    if (label[s] !== -2 || seen[s]) continue;
    const pix = []; let top = 0, owner = -1; stack[top++] = s; seen[s] = 1;
    while (top) {
      const p = stack[--top]; pix.push(p);
      const x = p % w, y = (p - x) / w;
      const nb = [y * w + (x + 1) % w, y * w + (x + w - 1) % w, ((y + 1) % h) * w + x, ((y + h - 1) % h) * w + x];
      for (const q of nb) { if (label[q] === -2) { if (!seen[q]) { seen[q] = 1; stack[top++] = q; } } else if (owner < 0) owner = label[q]; }
      if (pix.length > maxHole) break;
    }
    if (pix.length <= maxHole && owner >= 0) for (const p of pix) label[p] = owner;
  }
  // buren via voeg heen (binnen 6 px horizontaal/verticaal) → greedy kleuren met 12 getallen, zo verschillend mogelijk
  const K = 12, adj = comps.map(() => new Set());
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const a = label[y * w + x]; if (a < 0) continue;
    for (const [dx, dy] of [[8, 0], [0, 8]]) {
      const b = label[((y + dy) % h) * w + (x + dx) % w];
      if (b >= 0 && b !== a) { adj[a].add(b); adj[b].add(a); }
    }
  }
  let rs = seed >>> 0 || 1;
  const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; };
  const val = new Int32Array(comps.length).fill(-1);
  for (let c = 0; c < comps.length; c++) {
    if (comps[c].length < minArea) continue;
    const used = new Set([...adj[c]].map((b) => val[b]).filter((v) => v >= 0));
    const free = []; for (let k = 0; k < K; k++) if (!used.has(k)) free.push(k);
    val[c] = free.length ? free[Math.floor(rnd() * free.length)] : Math.floor(rnd() * K);
  }
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const c = label[i];
    out[i] = c < 0 ? 0 : Math.round(BRICK_B_MIN + ((val[c] + 0.5) / K) * (255 - BRICK_B_MIN));
  }
  return out;
}
