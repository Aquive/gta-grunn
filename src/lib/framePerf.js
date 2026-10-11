// Frameprofiel (dev, ?perf=1): CPU-tijd per subsysteem (via de safe()-guard en losse secties), totale frametijd,
// frame-interval en optioneel GPU-tijd van renderer.render via EXT_disjoint_timer_query_webgl2. Pure logica,
// alleen performance.now(); de GPU-query zit in createGpuTimer. Uitlezen: window.__perf.report() / .reset().

/** Mediaan van een (ongesorteerde) getallenlijst; 0 bij leeg. */
export function median(xs) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Percentiel p (0..1) van een getallenlijst; 0 bij leeg. */
export function percentile(xs, p) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))];
}

/**
 * @param {() => number} [clock] standaard performance.now
 */
export function createFramePerf(clock = () => performance.now()) {
  let sums = new Map();      // naam → ms opgeteld in dit frame
  let samples = new Map();   // naam → [ms per frame]
  let frameStart = 0, lastStart = null;
  let frameMs = [], intervals = [];
  let gpuMs = [];

  const add = (name, ms) => sums.set(name, (sums.get(name) ?? 0) + ms);
  return {
    begin() {
      const t = clock();
      if (lastStart != null) intervals.push(t - lastStart);
      lastStart = t;
      frameStart = t;
      sums.clear();
    },
    /** Tijd een functie onder een naam (telt op binnen het frame). */
    time(name, fn) {
      const t = clock();
      try { return fn(); } finally { add(name, clock() - t); }
    },
    /** Wikkelt een safe()-guard zodat elke aanroep per naam getimed wordt. */
    wrapGuard(guard) {
      const run = (name, fn, fallback) => {
        const t = clock();
        try { return guard(name, fn, fallback); } finally { add(name, clock() - t); }
      };
      run.failed = guard.failed;
      return run;
    },
    end() {
      frameMs.push(clock() - frameStart);
      for (const [k, v] of sums) {
        let a = samples.get(k);
        if (!a) samples.set(k, a = []);
        a.push(v);
      }
    },
    gpu(ms) { gpuMs.push(ms); },
    reset() { samples = new Map(); frameMs = []; intervals = []; gpuMs = []; lastStart = null; },
    /** Samenvatting: frames, fps (uit intervallen), CPU-frametijd, GPU-tijd, en per onderdeel gemiddelde ms/frame. */
    report() {
      const n = frameMs.length;
      const parts = {};
      for (const [k, a] of samples) parts[k] = +(a.reduce((s, v) => s + v, 0) / Math.max(1, n)).toFixed(3);
      const meanInt = intervals.reduce((s, v) => s + v, 0) / Math.max(1, intervals.length);
      return {
        frames: n,
        fps: intervals.length ? +(1000 / meanInt).toFixed(1) : 0,
        intervalP95: +percentile(intervals, 0.95).toFixed(2),
        intervalP99: +percentile(intervals, 0.99).toFixed(2),
        slow: intervals.filter((v) => v > 20).length, // frames die duidelijk een 60 Hz-vsync missen
        worst: +Math.max(0, ...intervals).toFixed(1),
        cpuMedian: +median(frameMs).toFixed(2),
        cpuMean: +(frameMs.reduce((s, v) => s + v, 0) / Math.max(1, n)).toFixed(2),
        cpuP95: +percentile(frameMs, 0.95).toFixed(2),
        gpuMedian: gpuMs.length ? +median(gpuMs).toFixed(2) : null,
        gpuSamples: gpuMs.length,
        parts,
      };
    },
  };
}

/**
 * GPU-tijd van een stuk rendering met EXT_disjoint_timer_query_webgl2 (als de driver het aanbiedt; anders null).
 * begin()/end() rond renderer.render; poll() elk frame levert afgeronde metingen aan onResult(ms).
 */
export function createGpuTimer(gl, onResult) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) return null;
  const pending = [];
  let active = null;
  return {
    begin() { if (active || pending.length > 4) return; active = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, active); },
    end() { if (!active) return; gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push(active); active = null; },
    poll() {
      const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
      while (pending.length) {
        const qy = pending[0];
        if (!gl.getQueryParameter(qy, gl.QUERY_RESULT_AVAILABLE)) break;
        pending.shift();
        if (!disjoint) onResult(gl.getQueryParameter(qy, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(qy);
      }
    },
  };
}
