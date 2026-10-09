export const RAIN = {
  drops: 4000, column: 60, height: 30, speed: 9, size: 0.15,
  fogNear: 200, fogFar: 700, sky: '#8f9aa6', dropColor: '#9fb0c4',
  wetMul: [0.68, 0.72, 0.8], // nat wegdek: kleur ×0,75 met lichte blauwgrijze tint (r,g,b-factoren)
};

const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, w) => a + (b - a) * w;
export const mixHex = (a, b, w) => { const x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x.map((v, i) => mix(v, y[i], w))); };

/** Regen-parameters bij natheid w (0..1) en daymodus `base` (uit daycycle; `windows` 0 = dag … 0,8 = nacht). */
export function rainLook(w, base) {
  const night = Math.min(1, Math.max(0, (base.windows ?? 0) / 0.8));
  const dim = 1 - 0.85 * night; // grijze regenlucht 's nachts niet fel
  const skyDark = mixHex('#000000', RAIN.sky, dim);
  return {
    fog: mixHex(base.fog, skyDark, w),
    skyTop: mixHex(base.skyTop, skyDark, w), skyHorizon: mixHex(base.skyHorizon, skyDark, w),
    fogNear: mix(base.fogNear, RAIN.fogNear, w), fogFar: mix(base.fogFar, RAIN.fogFar, w),
    dropOpacity: 0.8 * w * (1 - 0.6 * night),
    cloud: mixHex(base.cloud, '#7d8791', w * dim), cloudOpacity: mix(base.cloudOpacity, 1, w * 0.6),
  };
}

export const parseWeather = (search) => new URLSearchParams(search).get('weather') === 'rain';

/** Druppelpositie terugwikkelen: xz in een kolom rond (cx, cz), y in [0, height]. */
export function wrapDrop(v, centre, size) { return centre + ((((v - centre + size / 2) % size) + size) % size) - size / 2; }

/** Kleurfactor [r,g,b] van wegdek bij natheid w (1 = droog). */
export const wetFactor = (w) => RAIN.wetMul.map((m) => mix(1, m, w));
