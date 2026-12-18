// Dynamische resolutie (pure regelaar): schaal 0,6–1,0 van de basispixelratio, in kleine stappen.
// Snel omlaag bij aanhoudend te trage frames, langzaam omhoog na een rustige periode; na een mislukte klim
// wordt de wachttijd voor de volgende klim verdubbeld (geen pendelen rond de grens).
export const DYNRES_DEFAULTS = {
  targetMs: 1000 / 60, // doel 60 fps; op 120 Hz-schermen blijft dit 16,7 ms (frames van 8,3 ms zijn gewoon "snel")
  windowMs: 1000,      // meetvenster voor mediaan/percentiel
  minScale: 0.6, maxScale: 1,
  stepDown: 0.1, stepUp: 0.05,
  slowFactor: 1.15,    // mediaan > doel × factor = te traag
  minGapMs: 1000,      // minimale tijd tussen twee wijzigingen (setPixelRatio + setSize is duur)
  calmMs: 4000,        // zo lang rustig voor een klim
  maxCalmMs: 32000,    // bovengrens van de terugval-wachttijd
  ignoreMs: 250,       // frames langer dan dit (verborgen tab, laden) tellen niet mee
  warmupMs: 10000,     // eerste 10 s na start niet omlaag: laden/shadercompilatie is geen echte belasting (anders wazig begin)
  fastUpBelow: 0.75,   // onder deze schaal sneller terug omhoog (stap ×2, halve wachttijd)
};

const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
const snap = (v) => Math.round(v * 100) / 100;

export function createDynRes(opts = {}) {
  const o = { ...DYNRES_DEFAULTS, ...opts };
  let scale = snap(Math.min(o.maxScale, Math.max(o.minScale, opts.initial ?? o.maxScale)));
  let frames = []; // { t, ms }
  let startT = null;
  let lastChange = -Infinity, calmSince = null, calmNeeded = o.calmMs, lastDir = 0, lastRefresh = o.targetMs;
  return {
    get scale() { return scale; },
    get calmNeeded() { return calmNeeded; },
    /** Gemeten verversingsinterval (ms), ruwweg: het snelste frame-decile. */
    get refreshMs() { return lastRefresh; },
    /** Geef elk frame de tijd `now` en de frametijd `ms`. Geeft de nieuwe schaal bij een wijziging, anders null. */
    push(now, ms) {
      if (startT == null) startT = now;
      if (now - startT < o.warmupMs) { frames = []; calmSince = null; return null; }
      if (ms > o.ignoreMs) { frames = []; calmSince = null; lastChange = Math.max(lastChange, now); return null; }
      frames.push({ t: now, ms });
      while (frames.length && frames[0].t < now - o.windowMs) frames.shift();
      if (frames.length < 20 || now - frames[0].t < o.windowMs * 0.7) return null;
      if (now - lastChange < o.minGapMs) return null;
      const sorted = frames.map((f) => f.ms).sort((a, b) => a - b);
      lastRefresh = quantile(sorted, 0.1);
      const median = quantile(sorted, 0.5);
      const slow = median > o.targetMs * o.slowFactor;
      if (slow) {
        calmSince = null;
        if (scale > o.minScale) {
          // een klim die meteen weer te traag blijkt: volgende keer langer wachten
          if (lastDir > 0 && now - lastChange < o.calmMs) calmNeeded = Math.min(o.maxCalmMs, calmNeeded * 2);
          return this._set(now, snap(Math.max(o.minScale, scale - o.stepDown)), -1);
        }
        return null;
      }
      if (calmSince == null) calmSince = now;
      const fast = scale < o.fastUpBelow;
      const wait = fast ? calmNeeded / 2 : calmNeeded;
      if (scale < o.maxScale && now - calmSince >= wait && now - lastChange >= wait) {
        return this._set(now, snap(Math.min(o.maxScale, scale + (fast ? o.stepUp * 2 : o.stepUp))), 1);
      }
      return null;
    },
    _set(now, s, dir) {
      scale = s; lastChange = now; lastDir = dir; calmSince = null; frames = [];
      return scale;
    },
  };
}

/** Basispixelratio × schaal, nooit onder 0,5 (onleesbaar). */
export const effectiveRatio = (base, scale) => Math.max(0.5, snap(base * scale));
