// Worker: pakt de PBR-grondscans in (groundPbrPack.js) en stuurt de twee arrays terug (overgedragen, niet gekopieerd).
import { packScans } from './groundPbrPack.js';

self.onmessage = async (e) => {
  try {
    const { col, nrm } = await packScans(e.data.base);
    self.postMessage({ col, nrm }, [col.buffer, nrm.buffer]);
  } catch (err) {
    self.postMessage({ error: String(err) });
  }
};
