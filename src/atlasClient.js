// Hoofdthread-kant van atlasWorker.js: tekenopdracht naar de worker, en een textuur die pas wordt geüpload als het atlas er is.
import * as THREE from 'three';

/** Wachttijd op de worker voordat de aanroeper zelf tekent (ms). */
export const WORKER_TIMEOUT_MS = 5000;
let worker = null, nextId = 1;
const pending = new Map();

function getWorker() {
  if (worker !== null) return worker || null;
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') { worker = false; return null; }
  try {
    worker = new Worker(new URL('./atlasWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => { const r = pending.get(e.data.id); pending.delete(e.data.id); r?.(e.data.bitmap ?? null); };
    worker.onerror = () => { for (const r of pending.values()) r(null); pending.clear(); worker.terminate(); worker = false; };
  } catch { worker = false; }
  return worker || null;
}

/** Promise<ImageBitmap|null>; null (geen worker of fout) = de aanroeper tekent zelf op de hoofdthread. */
export function drawInWorker(kind, job, timeoutMs = WORKER_TIMEOUT_MS) {
  const w = getWorker();
  if (!w) return Promise.resolve(null);
  return new Promise((resolve) => {
    const id = nextId++;
    // antwoordt de worker nooit (crash zonder error-event, gepauzeerde tab): na de time-out zelf tekenen, anders blijft het atlas leeg
    const timer = setTimeout(() => { if (pending.delete(id)) { console.warn(`atlas-worker (${kind}) antwoordt niet; tekenen op de hoofdthread`); resolve(null); } }, timeoutMs);
    pending.set(id, (v) => { clearTimeout(timer); resolve(v); });
    try { w.postMessage({ id, kind, job }); } catch { pending.delete(id); clearTimeout(timer); resolve(null); }
  });
}

/**
 * CanvasTexture die nog niet geüpload wordt (version 0 = leeg tot `fill`); `fill(bitmapOrCanvas)` zet de pixels erin.
 * ImageBitmap gaat via een 'bitmaprenderer'-canvas, dus upload, flipY en premultiply zijn gelijk aan een getekend canvas.
 */
export function deferredCanvasTexture(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.version = 0;
  function fill(src) {
    if (src instanceof ImageBitmap) canvas.getContext('bitmaprenderer').transferFromImageBitmap(src);
    else canvas.getContext('2d').drawImage(src, 0, 0);
    texture.needsUpdate = true;
  }
  return { texture, fill };
}
