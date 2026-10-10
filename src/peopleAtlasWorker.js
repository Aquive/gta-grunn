// Web Worker: hertint de atlascellen van de mensfiguren (lib/people.js recolorCell) buiten de hoofdthread.
import { recolorCell } from './lib/people.js';

self.onmessage = (e) => {
  const out = e.data.map((j) => recolorCell(j.px, j.refs, j.pal));
  self.postMessage(out, out.map((px) => px.buffer));
};
