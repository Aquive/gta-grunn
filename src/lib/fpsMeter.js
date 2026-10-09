// FPS-meting (pure): gemiddelde over een venster en de traagste frametijd (1 % low-indicator).
export function createFpsMeter(windowMs = 500) {
  let start = null, frames = 0, worst = 0, prev = null;
  let result = { fps: 0, worstMs: 0 };
  return {
    /** Roep elk frame aan met de rAF-tijd (ms). Geeft true als er een nieuwe meting is. */
    tick(now) {
      if (prev != null) worst = Math.max(worst, now - prev);
      prev = now;
      if (start == null) { start = now; frames = 0; worst = 0; return false; }
      frames++;
      const span = now - start;
      if (span < windowMs) return false;
      result = { fps: (frames * 1000) / span, worstMs: worst };
      start = now; frames = 0; worst = 0;
      return true;
    },
    get value() { return result; },
  };
}
