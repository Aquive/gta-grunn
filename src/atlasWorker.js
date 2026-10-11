// Web Worker: tekent de borden-atlassen (gevelborden `lib/signDraw.js`, NDW-verkeersborden `lib/rvvDraw.js`) op een
// OffscreenCanvas, zodat het rasteren niet op de hoofdthread in het laadframe valt. Terug: een ImageBitmap
// (transferToImageBitmap: geen kopie); atlasClient.js zet hem in een canvas ('bitmaprenderer').
import { drawSignsAtlas } from './lib/signDraw.js';
import { drawAtlas } from './lib/rvvDraw.js';

self.onmessage = (e) => {
  const { id, kind, job } = e.data;
  try {
    const canvas = new OffscreenCanvas(job.width, job.height);
    const g = canvas.getContext('2d');
    if (kind === 'signs') drawSignsAtlas(g, job);
    else if (kind === 'borden') drawAtlas(g, job.layout);
    const bitmap = canvas.transferToImageBitmap();
    self.postMessage({ id, bitmap }, [bitmap]);
  } catch (err) {
    self.postMessage({ id, bitmap: null, error: String(err) });
  }
};
