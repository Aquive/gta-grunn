// Eco-stand (pure beslislogica): bij aanhoudend lage fps de beeldkwaliteit een stap omlaag
// (hoog → standaard → laag; laag = geen schaduwen, geen nabewerking). Pixelratio gaat eerst omlaag via de
// dynamische resolutie (lib/dynRes.js); de eco-stand grijpt pas in als die op zijn minimum zit (`pixelFloor`).
import { QUALITY_CYCLE } from './post.js';

export const ECO_DEFAULTS = {
  slowMs: 1000 / 30,  // mediaan boven dit = onder 30 fps
  windowMs: 5000,     // zo lang aanhoudend traag
  warmupMs: 15000,    // laden/shadercompilatie na start telt niet
  cooldownMs: 10000,  // na een stap eerst opnieuw meten
  ignoreMs: 250,      // frames langer dan dit (verborgen tab, laden, pauze) breken de meting af
};

/** Eén stap lager; null als er niets lager is. */
export function lowerQuality(q) {
  const i = QUALITY_CYCLE.indexOf(q);
  return i >= 0 && i < QUALITY_CYCLE.length - 1 ? QUALITY_CYCLE[i + 1] : null;
}

export function createEco(opts = {}) {
  const o = { ...ECO_DEFAULTS, ...opts };
  let frames = [], startT = null, lastStep = -Infinity;
  return {
    /**
     * Elk frame aanroepen. `ctx`: { quality, enabled, pixelFloor, busy } — busy = titelscherm/laden/pauze.
     * Geeft de nieuwe kwaliteit bij een stap, anders null.
     */
    push(now, ms, ctx) {
      if (startT == null) startT = now;
      if (!ctx.enabled || ctx.busy || ms > o.ignoreMs || !(ms > 0)) { frames = []; if (ctx.busy) startT = null; return null; }
      if (now - startT < o.warmupMs) { frames = []; return null; }
      frames.push({ t: now, ms });
      while (frames.length && frames[0].t < now - o.windowMs) frames.shift();
      if (now - lastStep < o.cooldownMs) return null;
      if (frames.length < 20 || now - frames[0].t < o.windowMs * 0.9) return null;
      if (!ctx.pixelFloor) return null;
      const sorted = frames.map((f) => f.ms).sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      if (median <= o.slowMs) return null;
      const next = lowerQuality(ctx.quality);
      if (!next) return null;
      lastStep = now; frames = [];
      return next;
    },
  };
}
