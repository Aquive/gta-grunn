// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/engine/rainCover.ts,
// aangepast voor GTA Grunn.
//
// Waar valt geen regen? Leuven schrijft per overdekte plek (cafézaal, luifel, stationshal, perronkappen) een vaste
// GLSL-test `underCover(p)`. Hier is het algemeen: een dakhoogteveld van COVER_N × COVER_N cellen van 1 m rond de
// camera (een float-textuur), op de CPU gevuld uit de Groningse daken: bushokjes (abri), marktkramen, het Forum en
// de dekken van onderdoorgangen/viaducten (lib/surface.js underDeck). Alleen herberekend als de camera een cel
// verschuift. Regendruppels, opspattend water en plasrimpels onder een dak worden weggelaten (zelfde test overal).
// Pure logica (geen three).

export const COVER_N = 32;           // cellen per as (1 m): ±16 m rond de camera, de regenkolom is ±13 m
export const NO_COVER = -1e4;

/** Linkerbovenhoek (cel) van het veld rond (x, z). */
export const coverOrigin = (x, z) => [Math.floor(x) - COVER_N / 2, Math.floor(z) - COVER_N / 2];

/** Vul `out` (Float32Array COVER_N²) met de dakhoogte per celmidden; `topAt(x, z)` → hoogte of NO_COVER. */
export function fillCover(out, ox, oz, topAt) {
  for (let j = 0; j < COVER_N; j++) for (let i = 0; i < COVER_N; i++) out[j * COVER_N + i] = topAt(ox + i + 0.5, oz + j + 0.5);
  return out;
}

/** Overdekt? (CPU-tweeling van COVER_GLSL, voor tests en spatwater). */
export function underCoverAt(field, ox, oz, x, y, z) {
  const i = Math.floor(x - ox), j = Math.floor(z - oz);
  if (i < 0 || j < 0 || i >= COVER_N || j >= COVER_N) return false;
  return y < field[j * COVER_N + i];
}

export const COVER_GLSL = /* glsl */ `
uniform highp sampler2D uCoverTex;
uniform vec2 uCoverOrigin;
bool underCover(vec3 p) {
  vec2 c = floor(p.xz - uCoverOrigin);
  if (c.x < 0.0 || c.y < 0.0 || c.x >= ${COVER_N}.0 || c.y >= ${COVER_N}.0) return false;
  return p.y < texelFetch(uCoverTex, ivec2(c), 0).r;
}
`;

/**
 * Georiënteerde dakrechthoek: middelpunt (cx, cz), halve maten hx (langs) × hz (dwars), draaiing `face`
 * (lokale x → (cos f, −sin f), lokale z → (sin f, cos f), zoals abriRing), dakhoogte `top` (absolute y).
 */
export function roofRect(cx, cz, face, hx, hz, top) {
  return { cx, cz, c: Math.cos(face), s: Math.sin(face), hx, hz, top, r: Math.hypot(hx, hz) };
}
export function inRoof(r, x, z) {
  const dx = x - r.cx, dz = z - r.cz;
  return Math.abs(dx * r.c - dz * r.s) <= r.hx && Math.abs(dx * r.s + dz * r.c) <= r.hz;
}

/** Ruimtelijke index (cellen van 16 m) over dakrechthoeken: topAt(x, z) → hoogste dak boven (x, z) of NO_COVER. */
export function createRoofIndex(roofs, cell = 16) {
  const map = new Map();
  const key = (i, j) => (i + 32768) * 65536 + (j + 32768);
  for (const r of roofs) {
    const i0 = Math.floor((r.cx - r.r) / cell), i1 = Math.floor((r.cx + r.r) / cell);
    const j0 = Math.floor((r.cz - r.r) / cell), j1 = Math.floor((r.cz + r.r) / cell);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = key(i, j);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(r);
    }
  }
  return {
    size: roofs.length,
    topAt(x, z, enabled = null) {
      const list = map.get(key(Math.floor(x / cell), Math.floor(z / cell)));
      let top = NO_COVER;
      if (list) for (const r of list) if (r.top > top && (!enabled || enabled(r)) && inRoof(r, x, z)) top = r.top;
      return top;
    },
  };
}

/** Punt in een polygoon ([[x, z], …]). */
export function inPolygon(poly, x, z) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
