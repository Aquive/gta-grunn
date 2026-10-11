/** Indeling van de borden op één paal (pure logica): stapels per kijkrichting, onderborden eronder, paalhoogte. */
import { stacksOf, MAX_STACK_H, MAX_COLS, COL_GAP } from './verkeersborden.js';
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
    const groups = []; // bord + zijn onderborden blijven bij elkaar
    for (const pl of stack) groups.push([{ key: pl[0] }, ...pl.slice(2).map((s) => ({ key: `s:${s}` }))]);
    // van boven naar beneden; wat niet meer in de kolom past (MAX_STACK_H) komt in een kolom ernaast (max. MAX_COLS)
    const cols = [{ items: [], y: 0, w: 0 }];
    for (const group of groups) {
      const sized = group.map((it) => ({ ...it, ...tileSpec(it.key) }));
      const gh = sized.reduce((a, it) => a + it.h + GAP, 0);
      let col = cols[cols.length - 1];
      if (col.items.length && col.y + gh - GAP > MAX_STACK_H) {
        if (cols.length >= MAX_COLS) continue;
        col = { items: [], y: 0, w: 0 }; cols.push(col);
      }
      for (const it of sized) { col.items.push({ ...it, off: col.y }); col.y += it.h + GAP; col.w = Math.max(col.w, it.w); }
    }
    const rot0 = stack[0][1];
    const totalW = cols.reduce((a, c) => a + c.w, 0) + COL_GAP * (cols.length - 1);
    let x0 = -totalW / 2;
    for (const col of cols) {
      const total = col.y - GAP, lat = x0 + col.w / 2; // lat = zijdelingse verschuiving (m) in het bordvlak
      x0 += col.w + COL_GAP;
      for (const it of col.items) {
        plates.push({ key: it.key, w: it.w, h: it.h, rot: rot0, y: BOTTOM + total - it.off - it.h / 2,
          ox: Math.sin(rot0) * FACE_OFFSET + Math.cos(rot0) * lat, oz: Math.cos(rot0) * FACE_OFFSET - Math.sin(rot0) * lat });
      }
      top = Math.max(top, BOTTOM + total);
    }
  }
  return { height: Math.round((top + POLE_TOP_MARGIN) * 100) / 100, plates };
}
