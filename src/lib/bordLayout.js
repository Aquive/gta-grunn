/** Indeling van de borden op één paal (pure logica): stapels per kijkrichting, onderborden eronder, paalhoogte. */
import { stacksOf, MAX_STACK_H } from './verkeersborden.js';
import { tileSpec } from './rvvDraw.js';

/** Onderkant (m) van de laagste plaat, tussenruimte (m) en afstand (m) van het bordvlak tot het midden van de paal. */
export const BOTTOM = 1.85, GAP = 0.02, FACE_OFFSET = 0.05, POLE_TOP_MARGIN = 0.12, POLE_RADIUS_M = 0.04;

/**
 * @param {{p: Array}} pole prop {kind:'bord', p:[[sleutel, rot, ...onderborden]]}
 * @returns {{height:number, plates:Array<{key:string, y:number, w:number, h:number, rot:number, ox:number, oz:number}>}}
 *   y = middelpunt boven het maaiveld; ox/oz = verschuiving van het vlak t.o.v. de paal richting de kijker
 */
export function layoutPole(pole) {
  const plates = [];
  let top = BOTTOM;
  for (const stack of stacksOf(pole.p)) {
    const items = [];
    for (const pl of stack) {
      items.push({ key: pl[0], rot: pl[1] });
      for (const s of pl.slice(2)) items.push({ key: `s:${s}`, rot: pl[1] });
    }
    // van boven naar beneden; alles wat boven de maximale stapelhoogte uitkomt vervalt
    let y = 0;
    const placed = [];
    for (const it of items) {
      const { w, h } = tileSpec(it.key);
      if (y + h > MAX_STACK_H && placed.length) break;
      placed.push({ ...it, w, h, off: y });
      y += h + GAP;
    }
    const total = y - GAP;
    const rot0 = stack[0][1];
    for (const it of placed) {
      plates.push({ key: it.key, w: it.w, h: it.h, rot: rot0, y: BOTTOM + total - it.off - it.h / 2, ox: Math.sin(rot0) * FACE_OFFSET, oz: Math.cos(rot0) * FACE_OFFSET });
    }
    top = Math.max(top, BOTTOM + total);
  }
  return { height: Math.round((top + POLE_TOP_MARGIN) * 100) / 100, plates };
}
