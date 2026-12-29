// Inpakken van de PBR-grondscans (?grond=2, groundPbr.js): webp's ophalen, decoderen en in twee arrays leggen
// (col = rgb kleur + a hoogte, nrm = rg normaal + b occlusie + a ruwheid). Zonder three: draait in groundPbrWorker.js
// (geen hapering op de hoofddraad tijdens het laden) of, zonder worker/OffscreenCanvas, op de hoofddraad.
import { PBR_LAYERS, pbrFiles } from './lib/groundPbr.js';

export const PBR_SIZE = 1024;

async function decode(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const S = PBR_SIZE;
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(S, S) : Object.assign(document.createElement('canvas'), { width: S, height: S });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0, S, S);
  bmp.close?.();
  return g.getImageData(0, 0, S, S).data;
}

/** `base`: absolute basis-URL van de site. Geeft { col, nrm } (Uint8Array, PBR_SIZE² × 4 × lagen). */
export async function packScans(base) {
  const L = PBR_LAYERS.length, px = PBR_SIZE * PBR_SIZE;
  const col = new Uint8Array(px * 4 * L), nrm = new Uint8Array(px * 4 * L);
  await Promise.all(PBR_LAYERS.map(async (name, l) => {
    const [c, n, o] = await Promise.all(pbrFiles(name).map((f) => decode(new URL(f, base).href)));
    const off = l * px * 4;
    for (let i = 0; i < px * 4; i += 4) {
      col[off + i] = c[i]; col[off + i + 1] = c[i + 1]; col[off + i + 2] = c[i + 2]; col[off + i + 3] = o[i + 2];
      nrm[off + i] = n[i]; nrm[off + i + 1] = n[i + 1]; nrm[off + i + 2] = o[i]; nrm[off + i + 3] = o[i + 1];
    }
  }));
  return { col, nrm };
}
