// Index van de gebakken panden (perf-ronde): wat het spel bij het starten van elk model moet weten zónder de GLB op te
// halen. Zo kunnen de GLB's zelf per afstand gestreamd worden (src/panden.js), terwijl de BAG-schil van álle panden
// al bij het laden onder het model gedrukt wordt (lib/panden.js fitShells) en de borden van de buren om de modellen
// heen plannen (signObstacles.js modelSegments). Puur, zonder three.
//
// public/models/panden-index.json (gemaakt door de vite-plugin scripts/lib/pandenIndexPlugin.mjs, nooit met de hand):
// { v: 1, glbs: { '<naam>.glb': { bytes, n: { <knoop>: { box, prof, dak, seg } } } } }
// - box  = [x0, y0, z0, x1, y1, z1] van de knoop in modelcoördinaten (m, naar buiten afgerond op cm)
// - prof = modelProfile(knoop) (voor, diepte, achter, helling, evt. dak: { voet, top } van een mansardedak) of null
// - dak  = [Σr, Σg, Σb, n] van de hoekpunten met materiaal 'dak' (materialHex), of null
// - seg  = voorkant van het model op bordhoogte als muurstukken [ax, az, bx, bz, y0, y1] in cm (modelassen), zie
//          frontSegments
import { modelProfile } from './panden.js';

export const INDEX_VERSION = 1;
/** Bordhoogte (m boven de voet van het model) waarbinnen uitsteeksels tellen, in drie banden (zoals modelSegments). */
export const SEG_BANDS = [[2.5, 4], [4, 5.5], [5.5, 7]];
const BIN = 0.2; // m langs de gevel
const BEHIND = -1; // m: dieper achter de gevellijn telt niet als uitsteeksel voor de buren

/**
 * Voorkant van één knoop op bordhoogte, compact: per band en per strook van 20 cm langs de gevel het verste punt naar
 * de straat (max z) van de driehoeken in die band, aaneengesloten stroken met (bijna) dezelfde z samengevoegd tot één
 * muurstuk evenwijdig aan de gevel. Vervangt de ~2000 driehoekranden per pand van modelSegments door ~10-60 stukken:
 * de bordtoets (lib/signClear.js signHits) kijkt per gevelrichting alleen naar u-bereik, z en hoogte, en dat blijft.
 */
export function frontSegments(node) {
  let x0 = Infinity, x1 = -Infinity;
  for (const { positions: P } of node?.prims ?? []) for (let i = 0; i < P.length; i += 3) { if (P[i] < x0) x0 = P[i]; if (P[i] > x1) x1 = P[i]; }
  if (!(x1 > x0)) return [];
  const nb = Math.max(1, Math.ceil((x1 - x0) / BIN));
  const env = SEG_BANDS.map(() => ({ z: new Float32Array(nb).fill(-Infinity), y0: new Float32Array(nb).fill(Infinity), y1: new Float32Array(nb).fill(-Infinity) }));
  for (const { positions: P, indices: I } of node.prims) {
    for (let t = 0; t + 2 < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ylo = Math.min(P[a + 1], P[b + 1], P[c + 1]), yhi = Math.max(P[a + 1], P[b + 1], P[c + 1]);
      const zhi = Math.max(P[a + 2], P[b + 2], P[c + 2]);
      if (zhi < BEHIND) continue;
      const xlo = Math.min(P[a], P[b], P[c]), xhi = Math.max(P[a], P[b], P[c]);
      // zelfde drempel als modelSegments: plan-rand korter dan 5 cm telt niet
      if (Math.max(xhi - xlo, Math.max(P[a + 2], P[b + 2], P[c + 2]) - Math.min(P[a + 2], P[b + 2], P[c + 2])) < 0.05) continue;
      const i0 = Math.max(0, Math.floor((xlo - x0) / BIN)), i1 = Math.min(nb - 1, Math.ceil((xhi - x0) / BIN) - 1);
      SEG_BANDS.forEach(([lo, hi], k) => {
        if (yhi < lo || ylo > hi) return;
        const e = env[k], y0 = Math.max(lo, ylo), y1 = Math.min(hi, yhi);
        for (let i = i0; i <= Math.max(i0, i1); i++) {
          if (zhi > e.z[i]) e.z[i] = zhi;
          if (y0 < e.y0[i]) e.y0[i] = y0;
          if (y1 > e.y1[i]) e.y1[i] = y1;
        }
      });
    }
  }
  const cm = (v) => Math.round(v * 100);
  const out = [];
  for (const e of env) {
    let s = -1;
    for (let i = 0; i <= nb; i++) {
      const same = s >= 0 && i < nb && e.z[i] > -Infinity && Math.abs(e.z[i] - e.z[s]) < 0.02;
      if (same) { if (e.z[i] > e.z[s]) e.z[s] = e.z[i]; e.y0[s] = Math.min(e.y0[s], e.y0[i]); e.y1[s] = Math.max(e.y1[s], e.y1[i]); continue; }
      if (s >= 0) out.push([cm(x0 + s * BIN), cm(e.z[s]), cm(Math.min(x1, x0 + i * BIN)), cm(e.z[s]), cm(e.y0[s]), cm(e.y1[s])]);
      s = i < nb && e.z[i] > -Infinity ? i : -1;
    }
  }
  return out;
}

/** Indexregel van één GLB (readGlb-resultaat). */
export function indexEntry(glb, bytes = 0) {
  const n = {};
  for (const node of glb.nodes) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    let r = 0, g = 0, b = 0, k = 0;
    for (const prim of node.prims) {
      const P = prim.positions;
      for (let i = 0; i < P.length; i += 3) for (let j = 0; j < 3; j++) { if (P[i + j] < lo[j]) lo[j] = P[i + j]; if (P[i + j] > hi[j]) hi[j] = P[i + j]; }
      if (prim.material === 'dak' && prim.colors) for (let i = 0; i + 2 < prim.colors.length; i += 3) { r += prim.colors[i]; g += prim.colors[i + 1]; b += prim.colors[i + 2]; k++; }
    }
    if (!Number.isFinite(lo[0])) continue;
    const prof = modelProfile(node);
    const r4 = (v) => Math.round(v * 1e4) / 1e4;
    n[node.name] = {
      box: [...lo.map((v) => Math.floor(v * 100) / 100), ...hi.map((v) => Math.ceil(v * 100) / 100)],
      prof: prof && { voor: r4(prof.voor), diepte: r4(prof.diepte), achter: r4(prof.achter), helling: r4(prof.helling), ...(prof.dak && { dak: { voet: r4(prof.dak.voet), top: r4(prof.dak.top) } }) },
      dak: k ? [r, g, b, k] : null,
      seg: frontSegments(node),
    };
  }
  return { bytes, n };
}

/**
 * Index → Map<glb, schijn-GLB> die lib/panden.js (modelProfile, materialHex via fitShells/shellPlanes) en
 * signObstacles.js (modelSegments) lezen alsof het het model is: knopen zonder prims, met de voorberekende velden.
 */
export function glbsFromIndex(index) {
  const out = new Map();
  if (index?.v !== INDEX_VERSION || !index.glbs) return out;
  for (const [file, e] of Object.entries(index.glbs)) {
    out.set(file, {
      index: true, bytes: e.bytes ?? 0,
      nodes: Object.entries(e.n ?? {}).map(([name, v]) => ({ name, prims: [], box: v.box, profile: v.prof ?? null, dakSum: v.dak ?? null, seg: v.seg ?? [] })),
    });
  }
  return out;
}
