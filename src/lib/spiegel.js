// Werkwijze overgenomen en aangepast uit Volta (https://github.com/jcllobet/volta, src/road/reflection.js en
// docs/LIGHT.md "The mirror of the water"), onder de MIT-licentie:
//
//   MIT License
//   Copyright (c) 2026 jcllobet
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
//   documentation files (the "Software"), to deal in the Software without restriction, including without limitation
//   the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
//   to permit persons to whom the Software is furnished to do so, subject to the following conditions:
//   The above copyright notice and this permission notice shall be included in all copies or substantial portions
//   of the Software.
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
//   THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
//   CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
//   DEALINGS IN THE SOFTWARE.
//
// Pure rekenwerk voor `?spiegel=2`: goedkopere en mooiere spiegelingen (water: src/waterReflection.js, lak/ruiten:
// src/carProbe.js + src/carMaterials.js). Geen three.js.
//
// Overgenomen werkwijze (Volta, docs/LIGHT.md "The mirror of the water"):
// - één spiegelbeeld voor één waterpeil: het watervlak dat de grootste hoek van het beeld vult (`largestSheet`), met
//   wat traagheid zodat hij niet heen en weer springt;
// - de spiegelpass om het andere frame; een snelle camera (STRIDE m, SWING cos) krijgt meteen een nieuw beeld;
// - wat niets oplevert gaat niet mee: dingen van een paar pixels (`speck`), wat plat op de grond ligt (`flatOnGround`)
//   en wat vanuit de gespiegelde camera onder de verre oever blijft (`sunkInMirror`);
// - geen water in beeld (occlusion query, zie waterReflection.js), geen spiegelpass.

/** `?spiegel=2` → 2 (nieuwe spiegelingen), anders 0 (zoals het was). */
export function spiegelMode(search = '') {
  const v = new URLSearchParams(search).get('spiegel');
  return v === '2' ? 2 : 0;
}

/** Volta-constanten (zelfde betekenis): STRIDE m en SWING (cos) waarboven de spiegel meteen opnieuw moet. */
export const STRIDE = 0.8, SWING = 0.9986;
/** Een ander watervlak moet CALM× groter zijn voordat de spiegel overstapt; kleiner dan SLIVER (rad) telt niet. */
export const CALM = 1.4, SLIVER = 0.005;
/** Dingen met een straal kleiner dan SPECK px in het spiegelbeeld doen niet mee. */
export const SPECK = 7;

/**
 * Hoek (rad) die een watercel `b` = [minX, minY, minZ, maxX, maxY, maxZ] vanaf het oog (ex, ey, ez) vult tussen
 * zijn nabije en verre rand, kleiner als de cel smal is t.o.v. de afstand (naar Volta `size`). 0 als het oog niet
 * boven het water is.
 */
export function cellAngle(b, ex, ey, ez) {
  const y = (b[1] + b[4]) / 2, h = ey - y;
  if (h < 0.05) return 0;
  const dx = ex < b[0] ? b[0] - ex : ex > b[3] ? ex - b[3] : 0;
  const dz = ez < b[2] ? b[2] - ez : ez > b[5] ? ez - b[5] : 0;
  const near = Math.hypot(dx, dz);
  const far = Math.hypot(Math.max(b[3] - ex, ex - b[0]), Math.max(b[5] - ez, ez - b[2]));
  const wide = Math.hypot(b[3] - b[0], b[5] - b[2]);
  return (Math.atan2(h, near) - Math.atan2(h, far)) * Math.min(1, wide / Math.max(near, 1));
}

/**
 * Het grootste watervlak in beeld: zichtbare cellen (frustumtoets `visible(b)`) gegroepeerd per peil (`bin` m), de
 * hoeken opgeteld. `prevY` = peil van het huidige spiegelvlak (of null): een ander vlak moet CALM× groter zijn.
 * → { y (gewogen peil), score, shore (m tot de verste hoek van de zichtbare cellen van dat vlak) } of null.
 */
export function largestSheet(cells, visible, ex, ey, ez, prevY = null, { bin = 0.3, maxDist = 700, calm = CALM, sliver = SLIVER } = {}) {
  const groups = new Map();
  const md2 = maxDist * maxDist;
  for (let i = 0; i < cells.length; i++) {
    const b = cells[i];
    const dx = ex < b[0] ? b[0] - ex : ex > b[3] ? ex - b[3] : 0;
    const dz = ez < b[2] ? b[2] - ez : ez > b[5] ? ez - b[5] : 0;
    if (dx * dx + dz * dz > md2) continue;
    if (!visible(b)) continue;
    const a = cellAngle(b, ex, ey, ez);
    if (!(a > 0)) continue;
    const y = (b[1] + b[4]) / 2, k = Math.round(y / bin);
    let g = groups.get(k);
    if (!g) groups.set(k, (g = { score: 0, wy: 0, shore: 0 }));
    g.score += a; g.wy += a * y;
    g.shore = Math.max(g.shore, Math.hypot(Math.max(b[3] - ex, ex - b[0]), Math.max(b[5] - ez, ez - b[2])));
  }
  let best = null, held = null;
  for (const [k, g] of groups) {
    if (g.score < sliver) continue;
    const s = { y: g.wy / g.score, score: g.score, shore: g.shore, key: k };
    if (!best || s.score > best.score) best = s;
    if (prevY != null && Math.round(prevY / bin) === k) held = s;
  }
  if (held && best && best.score < held.score * calm) return held;
  return best;
}

/**
 * ?spiegel=2: wat naast REFL_SKIP (src/lib/waterReflection.js) nooit in de waterspiegel komt: fijne stadsbrede
 * meshes die in een half beeld met rimpeling niets opleveren maar wel honderdduizenden driehoeken kosten (gemeten
 * bij de Hoge der A: leuningen 358k, kade-divers 147k, verre context 406k). `DAY_SKIP` alleen overdag (de armaturen
 * van de gevelverlichting geven 's nachts de lichtstrepen).
 */
export const SPIEGEL_SKIP = ['leuningen', 'kade-divers', 'context-*', 'terrassets*', 'terras-*', 'plas-zwemmers', 'verkeerslichten-*', 'people*', 'plukjes', 'kunst-metaal', 'markt-*'];
export const DAY_SKIP = ['gevelverlichting', 'rosse-buurt-*', 'panden-neon'];

/** Straal `r` op afstand `d` van het oog kleiner dan `minPx` px? `pxPerUnit` = hoogte/2 · projectie[5]. */
export function speck(r, d, pxPerUnit, minPx = SPECK) {
  return d > r && r * pxPerUnit < minPx * (d - r);
}

/**
 * Blijft een doos (minX, minY, minZ, maxX, maxY, maxZ) vanuit de gespiegelde camera onder de verre oever? Dan laat
 * geen water hem zien (Volta `sunk`): een spiegelstraal naar een punt op hoogte Y op horizontale afstand D raakt het
 * water op D·e/(e + Y − h) van het oog (e = ooghoogte boven het water); voorbij `shore` m ligt geen water meer.
 */
export function sunkInMirror(box, ex, ey, ez, h, shore) {
  const e = ey - h;
  if (!(e > 0.05) || !(shore > 0)) return false;
  const dx = Math.max(box[0] - ex, 0, ex - box[3]), dz = Math.max(box[2] - ez, 0, ez - box[5]);
  const D = Math.hypot(dx, dz);
  return (box[4] - h) + e < (e / shore) * D;
}

/**
 * Plat op straatniveau (wegen, stoepen, markering): van onder het water zie je hooguit de achterkant. Doos lager dan
 * `thick` m en niet meer dan `lift` m boven het waterpeil `h`.
 */
export function flatOnGround(box, h, thick = 0.35, lift = 4) {
  return box[4] - box[1] < thick && box[4] < h + lift;
}

/** Mag het oude spiegelbeeld blijven? Vorig frame getekend, oog < STRIDE m verplaatst en < acos(SWING) gedraaid. */
export function mirrorHolds(framesSince, moved, turnedCos, every = 2, stride = STRIDE, swing = SWING) {
  return framesSince >= 1 && framesSince < every && moved < stride && turnedCos > swing;
}

/**
 * Cubemap rond de speler (lak/ruiten): welk vlak dit frame (0..5), of -1. Hooguit één vlak om de `every` frames en
 * nooit in een frame waarin de waterspiegel al getekend is (`busy`): de twee wisselen elkaar af. `done` = aantal
 * getekende vlakken tot nu toe (de ronde loopt door), `lastFace` = frame van het vorige vlak.
 */
export function probeFace(frame, lastFace, done, every = 2, busy = false) {
  if (busy || frame - lastFace < every) return -1;
  return done % 6;
}

/**
 * Mag een nieuwe ronde van de cubemap wachten? De probe toont alleen gebouwen en lucht: zolang de speler < `stride` m
 * van het vorige midden staat en de ronde jonger is dan `maxAge` frames (lucht/dagtijd), hoeft hij niet opnieuw.
 */
export function probeIdle(moved, framesSince, stride = 1.5, maxAge = 120) {
  return moved < stride && framesSince < maxAge;
}

/** Gewicht van de cubemap voor een auto op afstand `d` m van het probe-midden: 1 dichtbij, 0 voorbij `far`. */
export function probeWeight(d, near = 25, far = 55) {
  if (d <= near) return 1;
  if (d >= far) return 0;
  const t = (d - near) / (far - near);
  return 1 - t * t * (3 - 2 * t);
}
