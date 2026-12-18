// Metselwerk- en natuursteendetail voor GTA Grunn, naar leuven.site (MIT, Copyright (c) 2026 Living Boston
// contributors): web/src/game/masonry.ts (korrel) en web/src/game/limestone.ts (verwering, voet, spikkels).
// Dezelfde formules en constanten als de letterlijke ports in src/masonry.js en src/limestone.js, hier als losse
// GLSL-functies voor onze eigen shaders (generatorgevels, gebakken panden, daken) plus JS-tweelingen voor de tests.
// Aangepast: alles fadet op afstand uit naar het gemiddelde (geen glinstering/moiré), de voetvervuiling heeft een
// sterkte (bij ons doet plinthFactor al een deel), en de hash is de fract-hash van limestone.ts (ook stabiel bij
// wereldcoördinaten van duizenden meters, waar de sin-hash van masonry.ts strepen geeft).
//
// Schakelaars (A/B): ?metsel=0 = zonder metselwerk-/natuursteendetail, ?daken=0 = oude dakvlakken (vlakke normaal per
// driehoek, geen korrel op effen daken).

const param = (k) => (typeof location !== 'undefined' ? new URLSearchParams(location.search).get(k) : null);
export const METSEL = param('metsel') !== '0';
export const DAKEN = param('daken') !== '0';
/** ?dakhoek=<graden>: knikhoek van de dakreliëf-normalen (standaard lib/roofRelief.js CREASE; 180 = Leuvens gedrag). */
export const DAKHOEK = Number(param('dakhoek')) || undefined;

/** Sterkte van de voetvervuiling (limestone.ts gebruikt 0,7). */
export const AGE = { gevel: 0.45, pand: 0.5 };

export const METSELWERK_GLSL = /* glsl */ `
// limestone.ts stoneSeed / stain
float mwSeed(vec2 q) {
  vec3 p = fract(q.xyx * vec3(.1071, .1211, .0923));
  p += dot(p, p.yzx + 32.68);
  return fract((p.x + p.y) * p.z);
}
float mwStain(vec2 q) {
  vec2 f = smoothstep(0., 1., fract(q)), k = floor(q);
  return mix(mix(mwSeed(k), mwSeed(k + vec2(1., 0.)), f.x), mix(mwSeed(k + vec2(0., 1.)), mwSeed(k + vec2(1.)), f.x), f.y);
}
// Afgeleiden altijd buiten de takken: fw = fwidth(side) in meters per pixel.
// limestone.ts: detail = 1 dichtbij, 0 als de voegen kleiner worden dan een pixel
float mwDetail(vec2 fw) { return 1. - smoothstep(.032, .21, length(fw)); }
// masonry.ts: korrel van 36 cellen per meter, .963 + grain * .074; uitgefaded als een cel < ~1 px is
float mwGrain(vec2 face, vec2 fw) {
  float d = 1. - smoothstep(.35, 1., 36. * max(fw.x, fw.y));
  return 1. + d * (mwSeed(floor(face * 36.)) * .074 - .037);
}
// limestone.ts (zonder CUT_PANELS): vlekken/verwering, vervuiling aan de voet (y = m boven het maaiveld, sterkte ageK;
// Leuven 0,7) en spikkels. Voor muren die hun eigen steenverband al hebben (generatorgevel natuursteen).
vec3 mwWeather(vec3 col, vec2 side, float y, float ageK, float detail) {
  float weather = mwStain(side * vec2(1.36, .41)) * .56 + mwStain(side * 3.) * .25 + mwStain(side * 7.4) * .19;
  float age = 1. - smoothstep(.05, 2.1, y + 1.3 * (weather - .6));
  col *= mix(vec3(.85, .89, .95), vec3(1.17, 1.14, 1.12), smoothstep(.18, .85, weather));
  col *= mix(vec3(1.), vec3(.46, .51, .42), age * ageK);
  col *= 1. + detail * .23 * (mwSeed(floor(side * 44.)) - .5);
  return col;
}
// Effen/platte daken (GTA Grunn, naar de verwering van limestone.ts): vlekken van ~3 m, ~1 m en ~0,3 m in het dakvlak
// (bitumen, grind, zink), neutraal van toon zodat de dakkleur uit de luchtfoto blijft; fijnere lagen faden uit zodra ze
// kleiner dan een paar pixels worden (geen glinstering vanaf de toren); daarbovenop de korrel van masonry.ts.
vec3 mwRoof(vec3 col, vec2 xz, vec2 fw) {
  float px = max(fw.x, fw.y);
  float f1 = 1. - smoothstep(.25, .9, px), f2 = 1. - smoothstep(.06, .25, px);
  float w = mwStain(xz * .33) * .56 + mix(.5, mwStain(xz * 1.1 + 7.), f1) * .25 + mix(.5, mwStain(xz * 3.2 + 3.), f2) * .19;
  // smallere drempel dan limestone.ts (.18–.85): de som van drie vlekkenlagen ligt dicht bij .5, zo blijft het zichtbaar
  col *= mix(vec3(.86, .87, .89), vec3(1.10, 1.09, 1.07), smoothstep(.32, .68, w));
  return col * mwGrain(xz, fw);
}
// limestone.ts volledig (zonder CUT_PANELS): warme steen (r > .178, r > b) krijgt lagen van 0,62 × 0,26 m met voeg,
// toon per blok en verwering; blauwige steen (hardsteen) alleen spikkels per blokje.
vec3 mwLimestone(vec3 col, vec2 side, float y, float ageK, float detail) {
  if (col.r > .178 && col.r > col.b) {
    vec2 course = side * vec2(1.62, 3.8);
    course.x += mwSeed(vec2(floor(course.y), 17.));
    vec2 gap = abs(fract(course) - .5);
    float mortar = max(smoothstep(.467, .512, gap.x), smoothstep(.426, .498, gap.y));
    float shade = mwSeed(floor(course));
    float weather = mwStain(side * vec2(1.36, .41)) * .56 + mwStain(side * 3.) * .25 + mwStain(side * 7.4) * .19;
    float age = 1. - smoothstep(.05, 2.1, y + 1.3 * (weather - .6));
    col *= mix(vec3(.85, .89, .95), vec3(1.17, 1.14, 1.12), smoothstep(.18, .85, weather));
    col *= mix(vec3(1.), vec3(.46, .51, .42), age * ageK);
    col *= 1. + detail * (.3 * (shade - .5) - .27 * mortar + .23 * (mwSeed(floor(side * 44.)) - .5));
  } else if (col.b > col.r && col.r > .04) {
    col *= 1. + detail * .29 * (mwSeed(floor(side * vec2(3.1, 5.6))) - .5);
  }
  return col;
}
// Pleister (GTA Grunn, gebakken panden): glad stucwerk zonder voegen. Zachte vlekken van ~1–3 m (verfwerk, vocht),
// flauwe verticale regenstrepen, milde voetvervuiling en een heel fijne korrel dichtbij. Alle variatie blijft binnen
// ~±6 % zodat een witte gevel wit blijft; de grove vlekken hebben geen pixelgrens (geen moiré), korrel en strepen
// faden uit met detail.
vec3 mwPlaster(vec3 col, vec2 side, float y, float ageK, float detail) {
  float mott = mwStain(side * vec2(.42, .31)) * .55 + mwStain(side * vec2(1.1, .9) + 5.) * .3 + mwStain(side * 2.7 + 11.) * .15;
  col *= mix(vec3(.94, .945, .955), vec3(1.035, 1.03, 1.02), smoothstep(.25, .75, mott));
  float streak = mwStain(vec2(side.x * 3.1, side.y * .12 + 3.)) * detail;
  col *= 1. - .045 * smoothstep(.55, .95, streak);
  float age = 1. - smoothstep(.05, 1.4, y + .8 * (mott - .5));
  col *= mix(vec3(1.), vec3(.78, .79, .75), age * ageK);
  col *= 1. + detail * .03 * (mwSeed(floor(side * 90.)) - .5);
  return col;
}
`;

// --- JS-tweelingen (zelfde rekenwerk als de GLSL, voor tests) ------------------------------------------------------
const fract = (x) => x - Math.floor(x);
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export function mwSeed(x, y) {
  let px = fract(x * 0.1071), py = fract(y * 0.1211), pz = fract(x * 0.0923);
  const d = px * (py + 32.68) + py * (pz + 32.68) + pz * (px + 32.68);
  px += d; py += d; pz += d;
  return fract((px + py) * pz);
}
export function mwStain(x, y) {
  const fx = smoothstep(0, 1, fract(x)), fy = smoothstep(0, 1, fract(y)), kx = Math.floor(x), ky = Math.floor(y);
  return mix(mix(mwSeed(kx, ky), mwSeed(kx + 1, ky), fx), mix(mwSeed(kx, ky + 1), mwSeed(kx + 1, ky + 1), fx), fy);
}
/** Korrelfactor dichtbij (detail = 1) of ver (0). */
export function mwGrain(x, y, detail = 1) {
  return 1 + detail * (mwSeed(Math.floor(x * 36), Math.floor(y * 36)) * 0.074 - 0.037);
}
/** Kleurfactor [r, g, b] van mwWeather voor een wit vlak. */
export function mwWeather(sx, sy, y, ageK, detail = 1) {
  const weather = mwStain(sx * 1.36, sy * 0.41) * 0.56 + mwStain(sx * 3, sy * 3) * 0.25 + mwStain(sx * 7.4, sy * 7.4) * 0.19;
  const age = 1 - smoothstep(0.05, 2.1, y + 1.3 * (weather - 0.6));
  const w = smoothstep(0.18, 0.85, weather);
  const speck = 1 + detail * 0.23 * (mwSeed(Math.floor(sx * 44), Math.floor(sy * 44)) - 0.5);
  return [[0.85, 1.17, 0.46], [0.89, 1.14, 0.51], [0.95, 1.12, 0.42]].map(([lo, hi, dirt]) => mix(lo, hi, w) * mix(1, dirt, age * ageK) * speck);
}
/** Kleurfactor [r, g, b] van mwPlaster voor een wit vlak (zelfde rekenwerk als de GLSL). */
export function mwPlaster(sx, sy, y, ageK, detail = 1) {
  const mott = mwStain(sx * 0.42, sy * 0.31) * 0.55 + mwStain(sx * 1.1 + 5, sy * 0.9 + 5) * 0.3 + mwStain(sx * 2.7 + 11, sy * 2.7 + 11) * 0.15;
  const m = smoothstep(0.25, 0.75, mott);
  const streak = mwStain(sx * 3.1, sy * 0.12 + 3) * detail;
  const s = 1 - 0.045 * smoothstep(0.55, 0.95, streak);
  const age = 1 - smoothstep(0.05, 1.4, y + 0.8 * (mott - 0.5));
  const grain = 1 + detail * 0.03 * (mwSeed(Math.floor(sx * 90), Math.floor(sy * 90)) - 0.5);
  return [[0.94, 1.035, 0.78], [0.945, 1.03, 0.79], [0.955, 1.02, 0.75]].map(([lo, hi, dirt]) => mix(lo, hi, m) * s * mix(1, dirt, age * ageK) * grain);
}
