// Web Worker: procedurele bestratingstexturen (lib/paving.js) buiten de hoofdthread schilderen, parallel aan het
// laden van de kaartgegevens. Zelfde pure functies als de terugval in materials.js, dus dezelfde pixels.
import { paintWinkel, paintVisgraat, paintKeper, paintBaksteen, paintTegel, paintKorrel } from './lib/paving.js';

const out = { winkel: paintWinkel(), visgraat: paintVisgraat(), keper: paintKeper(), baksteen: paintBaksteen(), tegel: paintTegel(), korrel: paintKorrel() };
self.postMessage(out, Object.values(out).map((t) => t.data.buffer));
