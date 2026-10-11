// Web Worker: tekent de graffiti-atlas (graffitiAtlas.js) op een OffscreenCanvas, zodat het rasteren (~0,2–0,5 s, vooral
// de gestapelde 3D-letters met schaduwblur) niet op de hoofdthread in het laadframe valt. Terug: een ImageBitmap
// (transferToImageBitmap: blijft op de GPU, geen kopie); graffiti.js zet hem in een canvas ('bitmaprenderer').
import { ATLAS_W, ATLAS_H, drawGraffitiAtlas } from './graffitiAtlas.js';

self.onmessage = () => {
  try {
    const canvas = new OffscreenCanvas(ATLAS_W, ATLAS_H);
    drawGraffitiAtlas(canvas.getContext('2d'));
    const bitmap = canvas.transferToImageBitmap();
    self.postMessage({ bitmap }, [bitmap]);
  } catch (e) {
    self.postMessage({ bitmap: null, error: String(e) });
  }
};
