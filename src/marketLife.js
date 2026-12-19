// Leven op de warenmarkt: een koopman of -vrouw achter elke kraam en in elke verkoopwagen, klanten voor een deel van
// de kramen en wandelende bezoekers over de looppaden. Figuren zijn een bron van de gedeelde mensen (src/people.js),
// dus geen extra draw calls. Alleen binnen NEAR m van de speler en tijdens de marktfase (lib/marketLayout.js marketPhase).
import { getPeople } from './people.js';
import { hash01, vendorSpot, customerSpot, marketPhase } from './lib/marketLayout.js';
import { groundY as surfaceY } from './lib/surface.js';

const NEAR = 170;
const ID_BASE = 460000;

/**
 * @param {object} o
 * @param {Array} o.stalls kramen/wagens {x, z, rot, w, d, type}
 * @param {Array} o.walks looppaden [[x,z],[x,z]]
 * @param {(i:number) => boolean} o.stallShown staat kraam i er (niet weggehaald door een evenement)?
 */
export function createMarketLife({ stalls, walks = [], stallShown = () => true }) {
  const actors = [];
  const mk = (x, z, heading, id, extra = {}) => {
    const a = { id, x, z, prevX: x, prevZ: z, heading, prevHeading: heading, speed: 0, hidden: true, ...extra };
    actors.push(a);
    return a;
  };
  const vendors = stalls.map((st, i) => {
    const p = vendorSpot(st, i);
    return mk(p.x, p.z, p.heading, i, p.lift ? { gy: surfaceY(p.x, p.z) + p.lift } : {});
  });
  // Klanten: ongeveer 4 op de 10 kramen, soms met z'n tweeën
  const customers = [];
  stalls.forEach((st, i) => {
    if (hash01(i * 3 + 11) > 0.42) return;
    const n = hash01(i * 5 + 2) < 0.3 ? 2 : 1;
    for (let k = 0; k < n; k++) { const p = customerSpot(st, i * 2 + k); customers.push({ a: mk(p.x, p.z, p.heading, 1000 + i * 2 + k), stall: i }); }
  });
  // Wandelaars: heen en weer over elk looppad
  const walkers = [];
  walks.forEach(([a, b], j) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / 9));
    for (let k = 0; k < n; k++) {
      const off = (hash01(j * 41 + k) - 0.5) * 1.6; // zijwaartse afwijking binnen het pad
      walkers.push({ a, b, len, off, t: (k + hash01(j * 7 + k * 3)) / n * len, dir: k % 2 ? 1 : -1, pace: 0.9 + hash01(j * 13 + k) * 0.5, actor: mk(a[0], a[1], 0, 3000 + j * 20 + k) });
    }
  });
  if (actors.length) getPeople().addSource({ list: actors, kind: 'ped', idBase: ID_BASE });

  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const st of stalls) { minX = Math.min(minX, st.x); maxX = Math.max(maxX, st.x); minZ = Math.min(minZ, st.z); maxZ = Math.max(maxZ, st.z); }
  const distTo = (p) => Math.hypot(Math.max(minX - p.x, 0, p.x - maxX), Math.max(minZ - p.z, 0, p.z - maxZ));

  let lastKey = '';
  const place = (w) => {
    const ux = (w.b[0] - w.a[0]) / w.len, uz = (w.b[1] - w.a[1]) / w.len;
    const a = w.actor;
    a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading;
    a.x = w.a[0] + ux * w.t - uz * w.off; a.z = w.a[1] + uz * w.t + ux * w.off;
    a.heading = Math.atan2(ux * w.dir, -uz * w.dir);
    a.speed = w.pace;
  };
  return {
    actors,
    get counts() { return { vendors: vendors.length, customers: customers.length, walkers: walkers.length }; },
    /** Per frame: open = kramen staan, hours = speluur, player {x,z}. */
    update({ open, hours, player, dt = 0, paused = false }) {
      const ph = marketPhase(hours);
      const near = !!player && distTo(player) < NEAR;
      const v = open && near && ph.vendors, s = open && near && ph.shoppers;
      const key = `${v}${s}`;
      if (key !== lastKey || v) {
        // zichtbaarheid alleen bij een wissel of zolang de markt in de buurt leeft (evenementen kunnen kramen weghalen)
        vendors.forEach((a, i) => { a.hidden = !v || !stallShown(i); });
        for (const c of customers) c.a.hidden = !s || !stallShown(c.stall);
        for (const w of walkers) w.actor.hidden = !s;
        lastKey = key;
      }
      if (!s || paused) return;
      for (const w of walkers) {
        w.t += w.dir * w.pace * dt;
        if (w.t > w.len) { w.t = w.len; w.dir = -1; } else if (w.t < 0) { w.t = 0; w.dir = 1; }
        place(w);
      }
    },
  };
}
