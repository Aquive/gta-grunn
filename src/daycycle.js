// Dag / avond / nacht: standen (pure data), interpolatie en de koppeling met lichten, mist en ramen.

export const MODE_NAMES = ['day', 'evening', 'night'];

export const MODES = {
  day: {
    skyTop: '#7fa7d0', skyHorizon: '#dfe6ec', fog: '#b8c6d4', fogNear: 350, fogFar: 1100,
    hemiSky: '#dfe8f2', hemiGround: '#8a7f72', hemiIntensity: 2.6, ambientIntensity: 0.5,
    sunColor: '#fff1dc', sunIntensity: 2.4, sunOffset: [-180, 220, 140],
    windows: 0, env: 0.6, head: 0, cloud: '#ffffff', cloudOpacity: 0.85,
  },
  evening: {
    skyTop: '#4a5f8f', skyHorizon: '#f3a46b', fog: '#c98f72', fogNear: 300, fogFar: 1000,
    hemiSky: '#f0c7a0', hemiGround: '#5a4a48', hemiIntensity: 1.4, ambientIntensity: 0.35,
    sunColor: '#ff9a55', sunIntensity: 2.0, sunOffset: [-300, 80, 200],
    windows: 0.35, env: 0.35, head: 0, cloud: '#ffb98a', cloudOpacity: 0.8,
  },
  night: {
    skyTop: '#05080f', skyHorizon: '#1c2a44', fog: '#0d1626', fogNear: 200, fogFar: 750,
    hemiSky: '#5f7bb0', hemiGround: '#1a1e28', hemiIntensity: 0.4, ambientIntensity: 0.18,
    sunColor: '#9db4ff', sunIntensity: 0.35, sunOffset: [150, 200, -120],
    windows: 0.8, env: 0.12, head: 1, cloud: '#2a3448', cloudOpacity: 0.5,
  },
};

const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

function lerpValue(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  if (typeof a === 'string') {
    const ca = hexToRgb(a), cb = hexToRgb(b);
    return rgbToHex(ca.map((v, i) => v + (cb[i] - v) * t));
  }
  if (Array.isArray(a)) return a.map((v, i) => v + (b[i] - v) * t);
  return a + (b - a) * t;
}

/** Lineaire interpolatie van twee standen: kleuren ('#rrggbb'), vectoren en getallen; t wordt begrensd op 0..1. */
export function lerpMode(a, b, t) {
  const k = Math.min(1, Math.max(0, t));
  const out = {};
  for (const key of Object.keys(a)) out[key] = lerpValue(a[key], b[key], k);
  return out;
}

/** t01: 0 = dag, 0,5 = avond, 1 = nacht. */
export function modeAt(t01) {
  const t = Math.min(1, Math.max(0, t01)) * 2;
  return t < 1 ? lerpMode(MODES.day, MODES.evening, t) : lerpMode(MODES.evening, MODES.night, t - 1);
}

/** `?time=night|evening|day`; alles anders = day. */
export function parseTimeParam(search) {
  const v = new URLSearchParams(search).get('time');
  return MODE_NAMES.includes(v) ? v : 'day';
}

const TRANSITION = 2; // seconden
const ease = (k) => k * k * (3 - 2 * k);

export function createDayCycle(scene, lights, materials = [], search = typeof location === 'undefined' ? '' : location.search) {
  const { hemi, ambient, sun, carMesh } = lights;
  let idx = MODE_NAMES.indexOf(parseTimeParam(search));
  let from = MODES[MODE_NAMES[idx]], to = from, k = 1;
  let current = from;
  const emissives = [];
  const ramp = (m, on) => on * (m.windows / MODES.night.windows);

  function apply(m) {
    current = m;
    scene.userData.dayMode = m;
    if (!scene.fog) return;
    scene.background?.set?.(m.fog);
    scene.fog.color.set(m.fog);
    scene.fog.near = m.fogNear; scene.fog.far = m.fogFar;
    hemi.color.set(m.hemiSky); hemi.groundColor.set(m.hemiGround); hemi.intensity = m.hemiIntensity;
    ambient.intensity = m.ambientIntensity;
    sun.color.set(m.sunColor); sun.intensity = m.sunIntensity;
    sun.userData.offset?.set(m.sunOffset[0], m.sunOffset[1], m.sunOffset[2]);
    scene.environmentIntensity = m.env;
    for (const mat of materials) mat.emissiveIntensity = m.windows;
    for (const e of emissives) e.material.emissiveIntensity = ramp(m, e.on);
    carMesh?.setLights(m.head);
  }
  apply(from);

  return {
    get mode() { return MODE_NAMES[idx]; },
    /** Extra emissive materiaal (bv. lantaarnkoppen): emissiveIntensity gaat 0 (dag) -> onIntensity (nacht). */
    registerEmissive(material, onIntensity) {
      emissives.push({ material, on: onIntensity });
      material.emissiveIntensity = ramp(current, onIntensity);
    },
    toggle() {
      idx = (idx + 1) % MODE_NAMES.length;
      from = current; to = MODES[MODE_NAMES[idx]]; k = 0;
    },
    update(dt) {
      if (k >= 1) return;
      k = Math.min(1, k + dt / TRANSITION);
      apply(lerpMode(from, to, ease(k)));
    },
  };
}
