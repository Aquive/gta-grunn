/**
 * Noorderplantsoen ronde 3: struiken, hagen, borders, ondergroei, oeverplanten en strooisel als bladkaarten
 * (plan: lib/plantsoenGroen.js), plus korte grassprieten rond de camera op de gazons.
 *
 * - `plantsoen-groen`: één BatchedMesh (InstancedBatch zonder multi_draw) met alle soorten; per soort een paar
 *   varianten uit kaarten met één bladatlas (12 vakken), alpha-test + alpha-to-coverage, dubbelzijdig, normalen
 *   grotendeels naar buiten (bolnormaal) voor zachte belichting zoals het boomblad. Wind, meebuigen bij de speler
 *   (niet de hagen), seizoen (bladval/herfstkleur voor bladverliezers, bloei per groep) en LOD (krimpen bij `far`,
 *   daarbuiten verborgen) zitten in de shader / setVisibleAt. +1 draw call (+1 in de schaduwpas).
 * - `plantsoen-gras`: grassprieten binnen ~10 m van de camera, langer langs randen en met maaibanen. +1 draw call.
 * Werkwijze naar leuven.site (MIT): struik = waaier van bladkaarten (streetDetails.ts shrub), gras = plukjes per
 * wereldcel rond de camera met afstandsfade (streetTurf.ts).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBatchedMesh } from './instancedBatch.js';
import { patchVegLight, SEASON_UNIFORMS, SEASON_LEAF_GLSL, VEG_UNIFORMS } from './materials.js';
import { surfaceY } from './lib/surface.js';
import { mulberry32 } from './lib/treeGen.js';
import { SPECIES, SPECIES_NAMES, planGroen, hedgePieces, hedgeCollision, plantVisible, bloomAt, turfChunk, TURF, createGroenSite } from './lib/plantsoenGroen.js';
import { pointInPolygon, centroid } from './lib/polygon.js';

const pointIn = (p, poly) => pointInPolygon(p, poly);
/** BGT-klassen die verhard zijn (lib/bgt.js). */
const PAVED = new Set(['halfverhard', 'trottoir', 'fietspad', 'rijklinker', 'asfalt', 'verhard', 'kade', 'erf', 'kunstwerk', 'rijbaan', 'parkeervlak', 'voetpad', 'plein']);
const centroidOf = (r) => centroid(r);

// --- atlas ---------------------------------------------------------------------------------------------------

/** Vakken in de atlas (4 × 3, elk 256 px). */
export const CELL = { hulst: 0, rodo: 1, klein: 2, naald: 3, lancet: 4, rond: 5, varen: 6, zegge: 7, bloesem: 8, pluim: 9, strooisel: 10, bloemetjes: 11 };
const COLS = 4, ROWS = 3, PX = 256;
/** uv-rechthoek [u0, v0, u1, v1] van vak c (canvas flipY: rij 0 bovenaan). */
export function cellRect(c, sub = null) {
  const col = c % COLS, row = Math.floor(c / COLS);
  let u0 = col / COLS, u1 = (col + 1) / COLS, v1 = 1 - row / ROWS, v0 = 1 - (row + 1) / ROWS;
  if (sub) { const [a, b, c2, d] = sub; const du = u1 - u0, dv = v1 - v0; [u0, v0, u1, v1] = [u0 + a * du, v0 + b * dv, u0 + c2 * du, v0 + d * dv]; }
  return [u0 + 0.004, v0 + 0.004, u1 - 0.004, v1 - 0.004];
}
/** Effen, dekkend stukje (stelen, haagkern): linksonder in het bloemetjesvak. */
const SOLID = cellRect(CELL.bloemetjes, [0.02, 0.02, 0.14, 0.14]);

let atlasTex = null;
function groenAtlas() {
  if (atlasTex !== null) return atlasTex;
  if (typeof document === 'undefined') return (atlasTex = null);
  const cv = document.createElement('canvas');
  cv.width = COLS * PX; cv.height = ROWS * PX;
  const g = cv.getContext('2d');
  const rnd = mulberry32(7331);
  const grey = (lo, hi, warm = 0) => { const v = lo + rnd() * (hi - lo), y = (rnd() - 0.4) * 14 + warm; return `rgb(${Math.min(255, v + y) | 0},${Math.min(255, v + 5) | 0},${Math.max(0, v - y - 10) | 0})`; };
  const cellOrigin = (c) => [(c % COLS) * PX, Math.floor(c / COLS) * PX];
  const leaf = (kind, l, w) => {
    g.beginPath();
    if (kind === 'hulst') { // stekelig: gekarteld ovaal
      g.moveTo(0, 0);
      for (let k = 1; k <= 4; k++) { const t = k / 5; g.lineTo(w * (k % 2 ? 1.15 : 0.75) * Math.sin(Math.PI * t), l * t); }
      g.lineTo(0, l);
      for (let k = 4; k >= 1; k--) { const t = k / 5; g.lineTo(-w * (k % 2 ? 1.15 : 0.75) * Math.sin(Math.PI * t), l * t); }
    } else if (kind === 'rond') { // hazelaar: breed rond met punt
      g.moveTo(0, 0); g.bezierCurveTo(w * 1.25, l * 0.05, w * 1.05, l * 0.85, 0, l); g.bezierCurveTo(-w * 1.05, l * 0.85, -w * 1.25, l * 0.05, 0, 0);
    } else { // ovaal/lancet
      g.moveTo(0, 0); g.quadraticCurveTo(w, l * 0.45, 0, l); g.quadraticCurveTo(-w, l * 0.45, 0, 0);
    }
    g.fill();
  };
  /** Bladcluster: takjes vanuit het midden met bladeren erlangs, binnen een cirkel; donker hart. */
  const cluster = (c, kind, nTwigs, perTwig, l, w, { lo = 160, hi = 245, gloss = 0 } = {}) => {
    const [ox, oy] = cellOrigin(c);
    g.save(); g.translate(ox + PX / 2, oy + PX / 2);
    for (let k = 0; k < nTwigs * 3; k++) {
      const a = rnd() * Math.PI * 2, d = rnd() * PX * 0.24;
      g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(rnd() * Math.PI * 2);
      const v = 125 + rnd() * 40; g.fillStyle = `rgb(${v | 0},${(v + 8) | 0},${(v - 10) | 0})`;
      leaf(kind, l * 0.9, w * 0.9); g.restore();
    }
    for (let t = 0; t < nTwigs; t++) {
      const ang = (t / nTwigs) * Math.PI * 2 + rnd() * 0.5, reach = PX * (0.26 + rnd() * 0.16);
      g.strokeStyle = 'rgb(92,80,60)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(ang) * reach, Math.sin(ang) * reach); g.stroke();
      for (let k = 0; k < perTwig; k++) {
        const f = 0.2 + 0.8 * (k / perTwig) + rnd() * 0.08;
        g.save();
        g.translate(Math.cos(ang) * reach * f, Math.sin(ang) * reach * f);
        g.rotate(ang - Math.PI / 2 + (k % 2 ? 0.75 : -0.75) + (rnd() - 0.5) * 0.6);
        g.fillStyle = grey(lo, hi);
        const s = 0.75 + rnd() * 0.4;
        leaf(kind, l * s, w * s);
        if (gloss) { g.fillStyle = `rgba(255,255,255,${gloss})`; g.scale(0.35, 0.8); g.translate(w * 0.5, l * 0.08); leaf(kind, l * s * 0.7, w * s * 0.6); }
        g.restore();
      }
    }
    g.restore();
  };
  cluster(CELL.hulst, 'hulst', 9, 6, 30, 12, { lo: 140, hi: 215, gloss: 0.22 });
  cluster(CELL.rodo, 'ovaal', 7, 5, 46, 13, { lo: 135, hi: 215, gloss: 0.12 });
  cluster(CELL.klein, 'ovaal', 14, 9, 15, 6, { lo: 150, hi: 240 });
  // taxus: naaldtakjes (veel smalle streepjes langs takjes)
  {
    const [ox, oy] = cellOrigin(CELL.naald);
    g.save(); g.translate(ox + PX / 2, oy + PX / 2);
    for (let t = 0; t < 26; t++) {
      const ang = rnd() * Math.PI * 2, reach = PX * (0.18 + rnd() * 0.26), sx = Math.cos(ang), sz = Math.sin(ang);
      const d0 = rnd() * PX * 0.08;
      g.strokeStyle = 'rgb(80,70,52)'; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(sx * d0, sz * d0); g.lineTo(sx * reach, sz * reach); g.stroke();
      for (let k = 0; k < 22; k++) {
        const f = d0 / reach + (1 - d0 / reach) * k / 22, px = sx * reach * f, pz = sz * reach * f;
        for (const s of [1, -1]) {
          const a = ang + s * (1.1 + rnd() * 0.3), L = 9 + rnd() * 4;
          g.strokeStyle = grey(110, 190); g.lineWidth = 2.6;
          g.beginPath(); g.moveTo(px, pz); g.lineTo(px + Math.cos(a) * L, pz + Math.sin(a) * L); g.stroke();
        }
      }
    }
    g.restore();
  }
  cluster(CELL.lancet, 'ovaal', 9, 7, 40, 7, { lo: 165, hi: 235 });
  cluster(CELL.rond, 'rond', 8, 5, 34, 15, { lo: 160, hi: 240 });
  // varenblad: rechtop vanuit midden-onder (kaart met de voet onderaan)
  {
    const [ox, oy] = cellOrigin(CELL.varen);
    for (let f = 0; f < 2; f++) {
      g.save(); g.translate(ox + PX * (0.32 + 0.36 * f), oy + PX - 4);
      const H = PX * 0.94, curve = (f ? 1 : -1) * 0.08;
      g.strokeStyle = 'rgb(120,130,70)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(curve * H, -H * 0.5, curve * H * 0.6, -H); g.stroke();
      for (let k = 2; k < 30; k++) {
        const t = k / 30, x = curve * H * (2 * t * (1 - t) + 0.6 * t * t) * 1.0, y = -H * t, L = PX * 0.15 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 3;
        for (const s of [1, -1]) {
          g.save(); g.translate(x, y); g.rotate(s * (1.25 - 0.4 * t)); g.fillStyle = grey(150, 230);
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -4, L, 0); g.quadraticCurveTo(L * 0.5, 4, 0, 0); g.fill();
          g.restore();
        }
      }
      g.restore();
    }
  }
  // zegge/ruig gras: smalle bladen in een waaier vanuit midden-onder
  {
    const [ox, oy] = cellOrigin(CELL.zegge);
    g.save(); g.translate(ox + PX / 2, oy + PX - 2);
    for (let k = 0; k < 46; k++) {
      const a = (rnd() - 0.5) * 1.3, H = PX * (0.55 + rnd() * 0.42), bend = (rnd() - 0.5) * 0.5 + a * 0.6, x0 = (rnd() - 0.5) * 30;
      g.fillStyle = grey(140, 230, 6);
      g.beginPath(); g.moveTo(x0 - 3, 0);
      g.quadraticCurveTo(x0 + Math.sin(a) * H * 0.5, -H * 0.55, x0 + Math.sin(a + bend) * H, -H * Math.cos(bend * 0.5));
      g.quadraticCurveTo(x0 + Math.sin(a) * H * 0.5 + 2, -H * 0.55, x0 + 3, 0); g.fill();
    }
    g.restore();
  }
  // bloesem: trossen van vijfbladige bloemetjes (wit; kleur via de vertexkleur)
  {
    const [ox, oy] = cellOrigin(CELL.bloesem);
    g.save(); g.translate(ox + PX / 2, oy + PX / 2);
    for (let k = 0; k < 34; k++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * PX * 0.36, x = Math.cos(a) * d, y = Math.sin(a) * d, r = 10 + rnd() * 9;
      const v = 205 + rnd() * 50;
      g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
      for (let p = 0; p < 5; p++) { const pa = p * 1.2566 + a; g.beginPath(); g.ellipse(x + Math.cos(pa) * r * 0.55, y + Math.sin(pa) * r * 0.55, r * 0.55, r * 0.38, pa, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = 'rgb(150,140,90)'; g.beginPath(); g.arc(x, y, r * 0.2, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }
  // pluim: kegelvormige bloeiaar (vlinderstruik), rechtop vanuit midden-onder
  {
    const [ox, oy] = cellOrigin(CELL.pluim);
    for (let f = 0; f < 3; f++) {
      g.save(); g.translate(ox + PX * (0.22 + 0.28 * f), oy + PX - 4);
      const H = PX * (0.7 + 0.25 * rnd());
      g.strokeStyle = 'rgb(110,120,80)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -H); g.stroke();
      for (let k = 0; k < 140; k++) {
        const t = 0.3 + 0.7 * rnd(), w = PX * 0.1 * (1 - t) + 3, x = (rnd() - 0.5) * 2 * w, y = -H * t;
        const v = 190 + rnd() * 65; g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
        g.beginPath(); g.arc(x, y, 3 + rnd() * 2.5, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
  }
  // strooisel: gevallen bladeren (bruin/oker; vlak op de grond), niet tot de rand
  {
    const [ox, oy] = cellOrigin(CELL.strooisel);
    g.save(); g.translate(ox + PX / 2, oy + PX / 2);
    for (let k = 0; k < 260; k++) {
      const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.8) * PX * 0.44;
      g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(rnd() * Math.PI * 2);
      const v = 150 + rnd() * 90, r = (rnd() - 0.3) * 40;
      g.fillStyle = `rgb(${Math.min(255, v + r) | 0},${(v * 0.85) | 0},${(v * 0.6) | 0})`;
      leaf(rnd() < 0.5 ? 'rond' : 'ovaal', 14 + rnd() * 10, 7 + rnd() * 5);
      g.restore();
    }
    g.restore();
  }
  // bloemetjes voor de borders: steeltjes met hoofdjes/aren, rechtop vanuit midden-onder; linksonder een effen blok
  {
    const [ox, oy] = cellOrigin(CELL.bloemetjes);
    g.fillStyle = 'rgb(255,255,255)'; g.fillRect(ox, oy + PX * 0.84, PX * 0.16, PX * 0.16);
    g.save(); g.translate(ox + PX * 0.58, oy + PX - 4);
    for (let k = 0; k < 16; k++) {
      const a = (rnd() - 0.5) * 0.9, H = PX * (0.45 + 0.45 * rnd()), x = Math.sin(a) * H, y = -Math.cos(a) * H;
      g.strokeStyle = 'rgb(110,140,80)'; g.lineWidth = 2; g.beginPath(); g.moveTo((rnd() - 0.5) * 30, 0); g.lineTo(x, y); g.stroke();
      const v = 210 + rnd() * 45; g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
      if (k % 3 === 0) { for (let s = 0; s < 9; s++) { g.beginPath(); g.arc(x + (rnd() - 0.5) * 6, y + s * 5, 4, 0, Math.PI * 2); g.fill(); } } // aar
      else { g.beginPath(); g.arc(x, y, 9 + rnd() * 6, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgb(170,150,70)'; g.beginPath(); g.arc(x, y, 3.5, 0, Math.PI * 2); g.fill(); }
    }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return (atlasTex = tex);
}

// --- geometrie -----------------------------------------------------------------------------------------------

/** Soort van een kaart (aPlant.x): 0 blad, 1–3 bloem (bloeigroep), 4 strooisel, 5 steel/effen, 6 haagblad, 7 haagkern. */
const K = { leaf: 0, strooisel: 4, solid: 5, haag: 6, haagkern: 7 };

/** Verzamelt kaarten voor één model. */
function builder(far, decid) {
  const pos = [], nor = [], uv = [], col = [], plant = [], idx = [];
  const api = {
    /**
     * Kaart: middelpunt c, halve assen a (breedte) en b (hoogte), uv-rechthoek r, kleur [r,g,b], soort k.
     * nrm(x, y, z) → normaal per hoek (standaard de kaartnormaal); shadeBottom = donkerder aan de onderrand.
     */
    card(c, a, b, r, color, k = K.leaf, { nrm = null, seed = Math.random(), shadeBottom = 0.85, base = false } = {}) {
      const n0 = new THREE.Vector3().crossVectors(new THREE.Vector3(...a), new THREE.Vector3(...b)).normalize();
      const corners = base ? [[-1, 0], [1, 0], [1, 2], [-1, 2]] : [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const start = pos.length / 3;
      corners.forEach(([sa, sb], q) => {
        const p = [c[0] + a[0] * sa + b[0] * sb, c[1] + a[1] * sa + b[1] * sb, c[2] + a[2] * sa + b[2] * sb];
        pos.push(...p);
        const nn = nrm ? nrm(p[0], p[1], p[2], n0) : n0;
        nor.push(nn.x, nn.y, nn.z);
        uv.push(q === 0 || q === 3 ? r[0] : r[2], q < 2 ? r[1] : r[3]);
        const sh = (base ? sb < 1 : sb < 0) ? shadeBottom : 1;
        col.push(color[0] * sh, color[1] * sh, color[2] * sh);
        plant.push(k, decid, seed, far);
      });
      idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('aPlant', new THREE.Float32BufferAttribute(plant, 4));
      g.setIndex(idx);
      return g;
    },
  };
  return api;
}

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/** Normaal = mengsel van bolnormaal (vanaf middelpunt m, schaal ry) en kaartnormaal (w = aandeel bol). */
function sphereNormal(m, ry, w = 0.7) {
  return (x, y, z, n0) => {
    const v = new THREE.Vector3(x - m[0], (y - m[1]) / ry, z - m[2]);
    if (v.lengthSq() < 1e-6) v.set(0, 1, 0);
    v.normalize();
    // kaartnormaal naar dezelfde kant als de bol (dubbelzijdig: geen omklap in de shader)
    const c = n0.dot(v) < 0 ? n0.clone().negate() : n0.clone();
    return v.multiplyScalar(w).add(c.multiplyScalar(1 - w)).normalize();
  };
}

/** Willekeurige eenheidsvector loodrecht op n. */
function tangent(n, rnd) {
  const t = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const a = new THREE.Vector3().crossVectors(n, t).normalize(), b = new THREE.Vector3().crossVectors(n, a);
  const ang = rnd() * Math.PI * 2;
  return a.multiplyScalar(Math.cos(ang)).add(b.multiplyScalar(Math.sin(ang)));
}

/**
 * Koepelstruik (eenheid: hoogte 1, breedte ~1): kaarten op en in een ellipsoïde, enkele stammetjes, bloemen op de
 * bovenkant. o: {cell, n, card, top (0..1 spitsheid), flowers:{cell, n, size, color, k}, density}
 */
function domeShrub(sp, variant, o) {
  const S = SPECIES[sp], rnd = mulberry32(1000 + SPECIES_NAMES.indexOf(sp) * 97 + variant * 13);
  const B = builder(S.far, S.decid ?? 0);
  const leafC = lin(S.leaf), cy = 0.52, ry = 0.5, rx = 0.5;
  const nrm = sphereNormal([0, cy, 0], 1, 0.68);
  const r = cellRect(o.cell);
  // stammetjes (zie je tussen de onderste kaarten door)
  for (let k = 0; k < 5; k++) {
    const a = rnd() * Math.PI * 2, lean = 0.12 + rnd() * 0.15, h = 0.45;
    const c = [Math.cos(a) * lean * 0.5, h / 2, Math.sin(a) * lean * 0.5];
    B.card(c, [Math.sin(a) * 0.022, 0, -Math.cos(a) * 0.022], [Math.cos(a) * lean * 0.5, h / 2, Math.sin(a) * lean * 0.5], SOLID, lin('#4a3c2a'), K.solid, { seed: rnd() });
  }
  const n = o.n;
  for (let i = 0; i < n; i++) {
    // punt op de ellipsoïde (bovenste ~85 %), straal 0,55–1 (binnenkaarten donkerder)
    const u = rnd(), th = rnd() * Math.PI * 2, yv = -0.55 + 1.55 * Math.pow(u, 0.8);
    const yy = Math.min(1, yv), ring = Math.sqrt(Math.max(0, 1 - yy * yy));
    const taper = 1 - o.top * Math.max(0, yy) * 0.7; // spits (hulst, taxus)
    const depth = 0.55 + 0.45 * Math.sqrt(rnd());
    const p = new THREE.Vector3(Math.cos(th) * ring * rx * taper * depth, cy + yy * ry * depth, Math.sin(th) * ring * rx * taper * depth);
    const out = new THREE.Vector3(p.x, (p.y - cy) * 0.8, p.z).normalize();
    const nrmC = out.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.3, rnd() - 0.5).multiplyScalar(0.9)).normalize();
    const a = tangent(nrmC, rnd), b = new THREE.Vector3().crossVectors(nrmC, a);
    const s = o.card * (0.8 + 0.4 * rnd());
    const ao = 0.55 + 0.45 * Math.min(1, (p.y / (cy + ry)) * 0.7 + depth * 0.45);
    const tone = mul(leafC, ao * (0.9 + 0.2 * rnd()));
    B.card([p.x, p.y, p.z], a.multiplyScalar(s).toArray(), b.multiplyScalar(s).toArray(), r, tone, K.leaf, { nrm, seed: rnd() });
  }
  if (o.flowers) {
    const f = o.flowers, fc = lin(f.color), fr = cellRect(f.cell);
    for (let i = 0; i < f.n; i++) {
      const th = rnd() * Math.PI * 2, yy = 0.15 + 0.8 * rnd(), ring = Math.sqrt(1 - yy * yy);
      const p = new THREE.Vector3(Math.cos(th) * ring * rx * 1.02, cy + yy * ry * 1.02, Math.sin(th) * ring * rx * 1.02);
      const out = new THREE.Vector3(p.x, p.y - cy, p.z).normalize();
      if (f.upright) { // pluim: rechtop, naar buiten hellend, voet in de struik
        const lean = new THREE.Vector3(out.x * 0.35, 1, out.z * 0.35).normalize(), side = new THREE.Vector3(-out.z, 0, out.x).normalize();
        B.card([p.x - lean.x * f.size * 0.4, p.y - f.size * 0.4, p.z - lean.z * f.size * 0.4], side.multiplyScalar(f.size * 0.3).toArray(), lean.multiplyScalar(f.size * 0.5).toArray(), fr, fc, f.k, { nrm, seed: rnd(), base: true, shadeBottom: 1 });
      } else {
        const a = tangent(out, rnd), b = new THREE.Vector3().crossVectors(out, a), s = f.size * (0.8 + 0.4 * rnd());
        B.card(p.toArray(), a.multiplyScalar(s).toArray(), b.multiplyScalar(s).toArray(), fr, mul(fc, 0.9 + 0.2 * rnd()), f.k, { nrm, seed: rnd(), shadeBottom: 1 });
      }
    }
  }
  return B.geometry();
}

/**
 * Waaier (leuven.site shrub): kaarten met de voet in het midden, rondom en schuin naar buiten; ringen met
 * toenemende helling. o: {cell, n, w, h, tilt:[min,max], color, base, flowers:{cell,n,size,color,k,h}}
 */
function sprayPlant(sp, variant, o) {
  const S = SPECIES[sp], rnd = mulberry32(5000 + SPECIES_NAMES.indexOf(sp) * 101 + variant * 17);
  const B = builder(S.far, S.decid ?? 0);
  const leafC = lin(S.leaf), r = cellRect(o.cell);
  const nrm = sphereNormal([0, 0.15, 0], 1, 0.6);
  for (let i = 0; i < o.n; i++) {
    const a = i * 2.39996 + rnd() * 0.3, t = i / o.n;
    const tilt = o.tilt[0] + (o.tilt[1] - o.tilt[0]) * (t * 0.7 + rnd() * 0.3);
    const h = o.h * (0.75 + 0.3 * rnd()) * (1 - 0.35 * t), w = o.w * (0.8 + 0.4 * rnd());
    // richting omhoog-naar-buiten
    const up = new THREE.Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a));
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const root = (o.root ?? 0.04) * rnd();
    const c = [Math.cos(a) * root, 0, Math.sin(a) * root];
    const tone = mul(leafC, 0.85 + 0.25 * rnd());
    B.card(c, side.multiplyScalar(w / 2).toArray(), up.multiplyScalar(h / 2).toArray(), r, tone, K.leaf, { nrm, seed: rnd(), base: true, shadeBottom: 0.55 });
  }
  if (o.flowers) {
    const f = o.flowers, fr = cellRect(f.cell), fc = lin(f.color);
    for (let i = 0; i < f.n; i++) {
      const a = rnd() * Math.PI * 2, tilt = 0.1 + 0.35 * rnd(), h = f.h * (0.8 + 0.3 * rnd());
      const up = new THREE.Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a));
      const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      const c = [Math.cos(a) * 0.08 * rnd(), f.y0 ?? 0, Math.sin(a) * 0.08 * rnd()];
      B.card(c, side.multiplyScalar(f.size / 2).toArray(), up.multiplyScalar(h / 2).toArray(), fr, mul(fc, 0.9 + 0.2 * rnd()), f.k, { nrm, seed: rnd(), base: true, shadeBottom: 0.8 });
    }
  }
  return B.geometry();
}

/** Stamroos: steel tot ~0,7 van de hoogte, bolletje blad met rozen erop (eenheid: hoogte 1, breedte 1). */
function stamroosModel(variant) {
  const S = SPECIES.stamroos, rnd = mulberry32(9100 + variant * 7);
  const B = builder(S.far, S.decid);
  B.card([0, 0.36, 0], [0.025, 0, 0], [0, 0.36, 0], SOLID, lin('#4a3a24'), K.solid, { seed: rnd() });
  B.card([0, 0.36, 0], [0, 0, 0.025], [0, 0.36, 0], SOLID, lin('#4a3a24'), K.solid, { seed: rnd() });
  const cy = 0.82, nrm = sphereNormal([0, cy, 0], 0.4, 0.7), leafC = lin(S.leaf), r = cellRect(CELL.klein), fr = cellRect(CELL.bloesem), fc = lin(S.flowers[variant % S.flowers.length]);
  for (let i = 0; i < 26; i++) {
    const th = rnd() * Math.PI * 2, yy = -0.7 + 1.6 * rnd(), ring = Math.sqrt(Math.max(0, 1 - Math.min(1, yy) ** 2));
    const p = new THREE.Vector3(Math.cos(th) * ring * 0.45, cy + Math.min(1, yy) * 0.13, Math.sin(th) * ring * 0.45);
    const out = new THREE.Vector3(p.x, (p.y - cy) * 2, p.z).normalize();
    const a = tangent(out, rnd), b = new THREE.Vector3().crossVectors(out, a);
    B.card(p.toArray(), a.multiplyScalar(0.3).toArray(), b.multiplyScalar(0.12).toArray(), r, mul(leafC, 0.75 + 0.3 * rnd()), K.leaf, { nrm, seed: rnd() });
  }
  for (let i = 0; i < 9; i++) {
    const th = rnd() * Math.PI * 2, yy = 0.1 + 0.8 * rnd(), ring = Math.sqrt(1 - yy * yy);
    const p = new THREE.Vector3(Math.cos(th) * ring * 0.47, cy + yy * 0.14, Math.sin(th) * ring * 0.47);
    const out = new THREE.Vector3(p.x, (p.y - cy) * 2, p.z).normalize();
    const a = tangent(out, rnd), b = new THREE.Vector3().crossVectors(out, a);
    B.card(p.toArray(), a.multiplyScalar(0.2).toArray(), b.multiplyScalar(0.08).toArray(), fr, fc, 2, { nrm, seed: rnd(), shadeBottom: 1 });
  }
  return B.geometry();
}

/** Strooisel: 3 platte kaarten net boven de grond (eenheid 1 × 1). */
function strooiselModel(variant) {
  const S = SPECIES.strooisel, rnd = mulberry32(9300 + variant);
  const B = builder(S.far, 0);
  const r = cellRect(CELL.strooisel), c = lin(S.leaf), up = () => new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 3; i++) {
    const a = rnd() * Math.PI * 2, d = 0.15 * rnd(), s = 0.32 + 0.12 * rnd();
    const ax = [Math.cos(a) * s, 0, Math.sin(a) * s], bx = [-Math.sin(a) * s, 0, Math.cos(a) * s];
    B.card([Math.cos(a + 1) * d, 0.02 + i * 0.004, Math.sin(a + 1) * d], ax, bx, r, mul(c, 0.85 + 0.3 * rnd()), K.strooisel, { nrm: up, seed: rnd(), shadeBottom: 1 });
  }
  return B.geometry();
}

/**
 * Haagmodule (eenheid 1 × 1 × 1: x langs de haag, y omhoog, z dwars; voet op y = 0): donkere kern plus kaarten
 * op de zijkanten en de bovenkant (geschoren, licht onregelmatig).
 */
function hedgeModel(sp) {
  const S = SPECIES[sp], rnd = mulberry32(9500 + (sp === 'buxus' ? 1 : 0));
  const B = builder(S.far, 0);
  const leafC = lin(S.leaf), r = cellRect(CELL.klein), coreC = mul(leafC, 0.45);
  const nrm = sphereNormal([0, 0.4, 0], 1, 0.45);
  // kern (vijf vlakken, iets naar binnen)
  const e = 0.44, t = 0.94;
  B.card([0, t / 2, e], [0.5, 0, 0], [0, t / 2, 0], SOLID, coreC, K.haagkern, { seed: 0 });
  B.card([0, t / 2, -e], [-0.5, 0, 0], [0, t / 2, 0], SOLID, coreC, K.haagkern, { seed: 0 });
  B.card([0, t, 0], [0.5, 0, 0], [0, 0, -e], SOLID, coreC, K.haagkern, { seed: 0 });
  B.card([0.5, t / 2, 0], [0, 0, e], [0, t / 2, 0], SOLID, coreC, K.haagkern, { seed: 0 });
  B.card([-0.5, t / 2, 0], [0, 0, -e], [0, t / 2, 0], SOLID, coreC, K.haagkern, { seed: 0 });
  // zijkanten: raster van kaarten, iets uitstekend
  const nx = 4, ny = 4;
  for (const side of [1, -1]) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = -0.5 + (i + 0.5) / nx + (rnd() - 0.5) * 0.08, y = (j + 0.5) / ny * 0.96 + (rnd() - 0.5) * 0.06;
    const z = side * (0.47 + rnd() * 0.05);
    const a = rnd() * 0.8, s = 0.2 + 0.05 * rnd();
    B.card([x, y, z], [Math.cos(a) * s, Math.sin(a) * s, 0], [-Math.sin(a) * s, Math.cos(a) * s, side * 0.04], r, mul(leafC, (0.8 + 0.3 * rnd()) * (0.75 + 0.25 * y)), K.haag, { nrm, seed: rnd(), shadeBottom: 0.9 });
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < 3; j++) {
    const x = -0.5 + (i + 0.5) / nx + (rnd() - 0.5) * 0.08, z = -0.36 + j * 0.36 + (rnd() - 0.5) * 0.08;
    const a = rnd() * Math.PI, s = 0.21;
    B.card([x, 0.98 + rnd() * 0.04, z], [Math.cos(a) * s, 0, Math.sin(a) * s], [-Math.sin(a) * s, 0.03, Math.cos(a) * s], r, mul(leafC, 0.95 + 0.2 * rnd()), K.haag, { nrm, seed: rnd(), shadeBottom: 1 });
  }
  return B.geometry();
}

/** Alle modellen: Map 'soort#variant' → geometrie. */
export function buildGroenModels() {
  const m = new Map();
  const add = (sp, v, g) => m.set(`${sp}#${v}`, g);
  for (let v = 0; v < 3; v++) {
    add('hulst', v, domeShrub('hulst', v, { cell: CELL.hulst, n: 44, card: 0.2, top: 0.55 }));
    add('rododendron', v, domeShrub('rododendron', v, { cell: CELL.rodo, n: 40, card: 0.24, top: 0, flowers: { cell: CELL.bloesem, n: 14, size: 0.11, color: SPECIES.rododendron.flowers[v], k: 1 } }));
    add('liguster', v, domeShrub('liguster', v, { cell: CELL.klein, n: 42, card: 0.22, top: 0.15 }));
    add('taxus', v, domeShrub('taxus', v, { cell: CELL.naald, n: 46, card: 0.21, top: 0.45 }));
    add('hazelaar', v, sprayPlant('hazelaar', v, { cell: CELL.rond, n: 30, w: 0.55, h: 0.62, tilt: [0.15, 0.8], root: 0.1 }));
    add('vlinderstruik', v, sprayPlant('vlinderstruik', v, { cell: CELL.lancet, n: 30, w: 0.5, h: 0.62, tilt: [0.25, 1.0], root: 0.1, flowers: { cell: CELL.pluim, n: 12, size: 0.22, h: 0.38, y0: 0.55, color: SPECIES.vlinderstruik.flowers[v], k: 3 } }));
    add('varen', v, sprayPlant('varen', v, { cell: CELL.varen, n: 9, w: 0.55, h: 1.0, tilt: [0.55, 1.15] }));
    add('zegge', v, sprayPlant('zegge', v, { cell: CELL.zegge, n: 6, w: 0.75, h: 1.0, tilt: [0.05, 0.45] }));
  }
  for (let v = 0; v < 2; v++) {
    add('lis', v, sprayPlant('lis', v, { cell: CELL.zegge, n: 5, w: 0.6, h: 1.0, tilt: [0.0, 0.3], flowers: { cell: CELL.bloesem, n: 3, size: 0.22, h: 0.22, y0: 0.62, color: SPECIES.lis.flowers[0], k: 1 } }));
    add('strooisel', v, strooiselModel(v));
  }
  SPECIES.border.flowers.forEach((c, v) => add('border', v, sprayPlant('border', v, { cell: CELL.klein, n: 10, w: 0.45, h: 0.55, tilt: [0.4, 1.1], flowers: { cell: CELL.bloemetjes, n: 5, size: 0.55, h: 1.0, color: c, k: 2 } })));
  SPECIES.roos.flowers.forEach((c, v) => add('roos', v, domeShrub('roos', v, { cell: CELL.klein, n: 30, card: 0.24, top: 0, flowers: { cell: CELL.bloesem, n: 12, size: 0.12, color: c, k: 2 } })));
  for (let v = 0; v < SPECIES.stamroos.variants; v++) add('stamroos', v, stamroosModel(v));
  add('haag', 0, hedgeModel('haag'));
  add('buxus', 0, hedgeModel('buxus'));
  return m;
}

// --- materiaal -----------------------------------------------------------------------------------------------

const VERT_GLSL = /* glsl */`
#include <begin_vertex>
{
#ifdef USE_BATCHING
  mat4 gM = batchingMatrix;
#elif defined(USE_INSTANCING)
  mat4 gM = instanceMatrix;
#else
  mat4 gM = mat4(1.0);
#endif
  vec3 gO = (modelMatrix * vec4(gM[3].xyz, 1.0)).xyz;
  vPlant = aPlant;
  vGH = fract(sin(dot(gO.xz, vec2(12.9898, 78.233))) * 43758.5453);
  float gD = distance(gO.xz, uGCam.xz);
  transformed *= 1.0 - smoothstep(aPlant.w * 0.8, aPlant.w, gD); // LOD: krimpt naar de voet
  float gK = aPlant.x;
  if (gK < 3.5 || gK > 4.5 && gK < 5.5) { // geen strooisel, geen haag
    float gH = max(0.0, transformed.y);
    vec3 gDir = transpose(mat3(gM)) * vec3(1.0, 0.0, 0.5);
    float gPh = gO.x * 0.21 + gO.z * 0.17;
    float gA = (sin(uGTime * 1.6 + gPh) * 0.6 + sin(uGTime * 3.3 + gPh * 1.7) * 0.3) * uGWind;
    transformed.xz += normalize(gDir.xz + 1e-4) * 0.05 * gH * gH * gA;
    transformed += vec3(sin(uGTime * 6.0 + dot(position, vec3(7.1, 5.3, 6.7))), 0.0, cos(uGTime * 5.3 + dot(position, vec3(5.9, 6.1, 7.3)))) * 0.012 * gH * uGWind;
    // meebuigen: weg van de speler (uPush = x, z, straal, kracht)
    vec2 gRel = gO.xz - uPush.xy;
    if (dot(gRel, gRel) < 16.0) {
      vec3 gW = (modelMatrix * gM * vec4(transformed, 1.0)).xyz;
      vec2 gV = gW.xz - uPush.xy;
      float gL = length(gV) + 1e-3;
      float gF = (1.0 - smoothstep(0.0, uPush.z, gL)) * uPush.w * min(1.0, gH * 1.6);
      vec3 gOff = vec3(gV / gL * gF * 0.45, -gF * 0.18);
      transformed += inverse(mat3(gM)) * vec3(gOff.x, gOff.z, gOff.y);
    }
  }
}
`;

const FRAG_COMMON = /* glsl */`
varying vec4 vPlant;
varying float vGH;
uniform vec3 uBloom;
bool plantDrop() {
  float k = vPlant.x;
  if (k > 0.5 && k < 3.5) { // bloem: bloeigroep k, aandeel uBloom
    float b = k < 1.5 ? uBloom.x : k < 2.5 ? uBloom.y : uBloom.z;
    return vPlant.z >= b;
  }
  if (k < 0.5 && vPlant.y > 0.0) return vPlant.z < seasonAmt(uSeason.y, vGH) * 0.92 * vPlant.y; // bladval
  return false;
}
`;

function patchGroen(material, uniforms) {
  const depth = !!material.isMeshDepthMaterial;
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGTime: uniforms.time, uGWind: uniforms.wind, uGCam: uniforms.cam, uPush: uniforms.push, uBloom: uniforms.bloom, uSeason: SEASON_UNIFORMS.uSeason });
    sh.vertexShader = 'attribute vec4 aPlant;\nvarying vec4 vPlant;\nvarying float vGH;\nuniform float uGTime;\nuniform float uGWind;\nuniform vec3 uGCam;\nuniform vec4 uPush;\n'
      + sh.vertexShader.replace('#include <begin_vertex>', VERT_GLSL + (depth ? '\nif (aPlant.w < 150.0) transformed = vec3(0.0); // kleine planten werpen geen schaduw\n' : ''));
    if (!depth) {
      // bloemen houden hun eigen kleur (geen instantietint)
      sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\n  if (aPlant.x > 0.5 && aPlant.x < 3.5) vColor.rgb = color.rgb;\n#endif');
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${SEASON_LEAF_GLSL}\n${FRAG_COMMON}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (plantDrop()) discard;')
      // strooisel: in de herfst/winter voller
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\nif (vPlant.x > 3.5 && vPlant.x < 4.5) diffuseColor.a *= 0.8 + 0.45 * max(uSeason.x, uSeason.y);');
    if (!depth) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (vPlant.x < 0.5 && vPlant.y > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, seasonLeaf(diffuseColor.rgb, vGH), vPlant.y);\nif (vPlant.x > 3.5 && vPlant.x < 4.5) diffuseColor.rgb *= mix(vec3(0.55, 0.62, 0.45), vec3(1.0), max(uSeason.x, uSeason.y));');
      patchVegLight(sh);
      if (sh.fragmentShader.includes('#include <normal_fragment_begin>')) {
        sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n  normal *= faceDirection;\n#endif');
      }
    }
  };
  material.customProgramCacheKey = () => (depth ? 'plantsoen-groen-depth' : 'plantsoen-groen');
  return material;
}

// --- gras dichtbij -------------------------------------------------------------------------------------------

/** Pluk van 6 sprietjes (leuven.site streetTurf): hoogte ~0,07–0,12 m bij lengte 1. */
function turfGeometry() {
  const v = [], h = [];
  const rnd = mulberry32(77);
  for (let k = 0; k < 6; k++) {
    const ang = k * 2.4, height = 0.07 + rnd() * 0.06, width = 0.004 + rnd() * 0.004, lean = height * (0.15 + rnd() * 0.5), root = 0.015 + rnd() * 0.08;
    const s = Math.sin(ang), c = Math.cos(ang);
    const P = (t, side) => [(root + lean * t * t) * c - width * side * s, -0.01 + height * t, (root + lean * t * t) * s + width * side * c];
    const a = P(0, -1), b = P(0, 1), cc = P(0.53, -0.72), d = P(0.53, 0.72), tip = P(1, 0);
    v.push(...a, ...b, ...cc, ...cc, ...b, ...d, ...cc, ...d, ...tip);
    h.push(0, 0, 0.53, 0.53, 0, 0.53, 0.53, 0.53, 1);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(v.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('aBlade', new THREE.Float32BufferAttribute(h, 1));
  g.instanceCount = 0;
  return g;
}

function turfMaterial(uniforms) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGTime: uniforms.time, uGWind: uniforms.wind, uGCam: uniforms.cam, uGrassTint: SEASON_UNIFORMS.uGrassTint, uVegLight: VEG_UNIFORMS.uVegLight });
    sh.vertexShader = 'attribute vec4 aTuft;\nattribute float aBlade;\nuniform float uGTime;\nuniform float uGWind;\nuniform vec3 uGCam;\nvarying vec3 vTurf;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', /* glsl */`
  float tSeed = fract(aTuft.w), tLen = floor(aTuft.w) * 0.1;
  float tPh = tSeed * 6.28318;
  mat2 tRot = mat2(cos(tPh), sin(tPh), -sin(tPh), cos(tPh));
  float tFade = 1.0 - smoothstep(${(TURF.radius * 0.7).toFixed(1)}, ${TURF.radius.toFixed(1)}, distance(uGCam.xz, aTuft.xz));
  vec3 transformed = position;
  transformed.xz = tRot * transformed.xz;
  transformed.y *= tLen * (0.75 + 0.5 * tSeed);
  transformed.xz *= 0.8 + 0.25 * tLen;
  transformed *= tFade;
  float tGust = sin(uGTime * 2.6 + dot(aTuft.xz, vec2(0.71, 0.32))) + 0.44 * sin(uGTime * 4.1 - aTuft.z * 0.76 + tPh);
  transformed.xz += vec2(0.016, 0.008) * tGust * aBlade * aBlade * tLen * uGWind;
  transformed += aTuft.xyz;
  // maaibanen (gazon, ~1,6 m breed, schuin) en grovere vlekken
  float tStripe = step(0.0, sin(dot(aTuft.xz, vec2(0.574, 0.819)) * 1.96));
  float tLong = clamp((tLen - 1.3) / 1.2, 0.0, 1.0);
  vec3 tStem = mix(vec3(0.055, 0.105, 0.025), vec3(0.07, 0.12, 0.03), tSeed);
  vec3 tTip = mix(vec3(0.16, 0.26, 0.06), vec3(0.2, 0.3, 0.075), tSeed);
  tTip = mix(tTip, vec3(0.3, 0.3, 0.12), tLong * 0.55 * step(0.6, tSeed)); // ruig gras: strokleurige toppen
  vTurf = mix(tStem, tTip, aBlade) * mix(1.0, mix(0.92, 1.08, tStripe), 1.0 - tLong);
`);
    sh.fragmentShader = 'uniform vec3 uGrassTint;\nuniform float uVegLight;\nvarying vec3 vTurf;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vTurf * uGrassTint * uVegLight * mix(vec3(0.78, 0.9, 1.25), vec3(1.0), uVegLight);');
  };
  m.customProgramCacheKey = () => 'plantsoen-gras';
  return m;
}

// --- opbouw --------------------------------------------------------------------------------------------------

/**
 * @param {object} o  zie lib/plantsoenGroen.js planGroen (+ site)
 * @returns {{group: THREE.Group, collisionPolygons: number[][][], stats: object, update(dt, camera, opts): void}}
 */
export function buildGroen(o) {
  const group = new THREE.Group();
  group.name = 'plantsoen-groen-groep';
  const plan = planGroen(o);
  const pieces = hedgePieces(plan.hedges);
  const models = buildGroenModels();
  const uniforms = { time: { value: 0 }, wind: { value: 1 }, cam: { value: new THREE.Vector3(0, 1e5, 0) }, push: { value: new THREE.Vector4(0, 0, 1.3, 0) }, bloom: { value: new THREE.Vector3(...bloomAt({ m: 6, d: 15 })) } };
  const tex = groenAtlas();
  const mat = patchGroen(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, vertexColors: true, map: tex, alphaTest: 0.45, side: THREE.DoubleSide, alphaToCoverage: !!tex }), uniforms);
  const depthMat = patchGroen(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45, side: THREE.DoubleSide }), uniforms);

  const used = new Map();
  for (const it of plan.items) used.set(`${it.sp}#${it.v}`, true);
  for (const p of pieces) used.set(`${p.sp}#0`, true);
  const keys = [...used.keys()].filter((k) => models.has(k));
  const vCount = keys.reduce((a, k) => a + models.get(k).attributes.position.count, 0);
  const iCount = keys.reduce((a, k) => a + models.get(k).index.count, 0);
  const n = plan.items.length + pieces.length;
  const mesh = createBatchedMesh(Math.max(1, n), Math.max(4, vCount), Math.max(6, iCount), mat);
  mesh.name = 'plantsoen-groen';
  mesh.customDepthMaterial = depthMat;
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.frustumCulled = false; // per-instance culling doet de BatchedMesh zelf; bewegen gebeurt in de shader
  if (mesh.isBatchedMesh) mesh.perObjectFrustumCulled = true;
  mesh.userData.noLift = true;
  const geoId = new Map(keys.map((k) => [k, mesh.addGeometry(models.get(k))]));
  for (const k of keys) models.get(k).dispose?.();

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  const state = [];
  for (const it of plan.items) {
    const id = geoId.get(`${it.sp}#${it.v}`);
    if (id === undefined) continue;
    const y = surfaceY(it.x, it.z) - (it.flat ? 0 : 0.05);
    M.compose(P.set(it.x, y, it.z), Q.setFromAxisAngle(Y, it.rot), Sc.set(it.s, it.sy, it.s));
    const i = mesh.addInstance(id);
    mesh.setMatrixAt(i, M);
    // tint per struik: helderheid en een zweem geel/blauw (flowers negeren dit in de shader)
    const k = 0.86 + 0.28 * it.tint, w = (it.tint - 0.5) * 0.12;
    mesh.setColorAt(i, C.setRGB(k * (1 + w), k, k * (1 - w)));
    mesh.setVisibleAt(i, false);
    state.push({ i, x: it.x, z: it.z, sp: it.sp, sy: it.sy, vis: false });
  }
  for (const p of pieces) {
    const id = geoId.get(`${p.sp}#0`);
    const y = surfaceY(p.x, p.z) - 0.04;
    M.compose(P.set(p.x, y, p.z), Q.setFromAxisAngle(Y, p.rot), Sc.set(p.len, p.h, p.w));
    const i = mesh.addInstance(id);
    mesh.setMatrixAt(i, M);
    mesh.setColorAt(i, C.setRGB(1, 1, 1));
    mesh.setVisibleAt(i, false);
    state.push({ i, x: p.x, z: p.z, sp: p.sp, sy: p.h, vis: false });
  }
  group.add(mesh);

  // gras dichtbij
  const turfGeo = turfGeometry();
  const MAXT = 6000;
  const tuftArr = new Float32Array(MAXT * 4);
  const tuftAttr = new THREE.InstancedBufferAttribute(tuftArr, 4).setUsage(THREE.DynamicDrawUsage);
  turfGeo.setAttribute('aTuft', tuftAttr);
  const turf = new THREE.Mesh(turfGeo, turfMaterial(uniforms));
  turf.name = 'plantsoen-gras';
  turf.frustumCulled = false; turf.visible = false; turf.receiveShadow = true; turf.userData.noLift = true;
  group.add(turf);
  const chunks = new Map();
  const chunkOf = (cx, cz) => {
    const key = cx * 100000 + cz;
    let c = chunks.get(key);
    if (!c) {
      const raw = o.site ? turfChunk(o.site, cx, cz) : [];
      c = new Float32Array(raw.length);
      for (let j = 0; j < raw.length; j += 4) { // x, y, z, len*10 + seed
        c[j] = raw[j]; c[j + 1] = surfaceY(raw[j], raw[j + 1]); c[j + 2] = raw[j + 1]; c[j + 3] = Math.round(raw[j + 3] * 10) + Math.min(0.999, raw[j + 2]);
      }
      if (chunks.size > 600) chunks.clear();
      chunks.set(key, c);
    }
    return c;
  };
  let lastTX = Infinity, lastTZ = Infinity;
  const bbox = (() => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const s of state) { a = Math.min(a, s.x); c = Math.max(c, s.x); b = Math.min(b, s.z); d = Math.max(d, s.z); } return { a, b, c, d }; })();
  function updateTurf(x, z, camY) {
    const ground = surfaceY(x, z);
    const near = x > bbox.a - 20 && x < bbox.c + 20 && z > bbox.b - 20 && z < bbox.d + 20 && camY - ground < 18;
    if (!near) { turf.visible = false; lastTX = Infinity; return; }
    if (Math.hypot(x - lastTX, z - lastTZ) < 1.0) return;
    lastTX = x; lastTZ = z;
    const R = TURF.radius + 1, ch = TURF.chunk;
    let n = 0;
    for (let cx = Math.floor((x - R) / ch); cx <= Math.floor((x + R) / ch); cx++) for (let cz = Math.floor((z - R) / ch); cz <= Math.floor((z + R) / ch); cz++) {
      const c = chunkOf(cx, cz);
      for (let j = 0; j < c.length && n < MAXT; j += 4) {
        const dx = c[j] - x, dz = c[j + 2] - z;
        if (dx * dx + dz * dz > R * R) continue;
        tuftArr[n * 4] = c[j]; tuftArr[n * 4 + 1] = c[j + 1]; tuftArr[n * 4 + 2] = c[j + 2]; tuftArr[n * 4 + 3] = c[j + 3];
        n++;
      }
    }
    turfGeo.instanceCount = n;
    turf.visible = n > 0;
    tuftAttr.clearUpdateRanges();
    if (n) { tuftAttr.addUpdateRange(0, n * 4); tuftAttr.needsUpdate = true; }
  }

  let lastX = Infinity, lastZ = Infinity, t = 0, lastDate = '';
  const stats = { ...plan.stats, haagstukken: pieces.length, modellen: keys.length, hoekpunten: vCount };
  return {
    group, stats, mesh, turf,
    collisionPolygons: hedgeCollision(plan.hedges),
    /** @param {{player?:{x,z}, date?:{m,d}, speed?:number}} opts */
    update(dt, camera, { player = null, date = null, speed = 1 } = {}) {
      if (!camera) return;
      t += dt;
      uniforms.time.value = t;
      const cp = camera.position;
      uniforms.cam.value.set(cp.x, cp.y, cp.z);
      if (player) uniforms.push.value.set(player.x, player.z, 1.4, Math.min(1, 0.55 + 0.25 * speed));
      if (date) {
        const key = `${date.m}-${date.d}`;
        if (key !== lastDate) { lastDate = key; uniforms.bloom.value.set(...bloomAt(date)); }
      }
      updateTurf(cp.x, cp.z, cp.y);
      if (Math.hypot(cp.x - lastX, cp.z - lastZ) < 4) return;
      lastX = cp.x; lastZ = cp.z;
      let any = false;
      for (const s of state) {
        const vis = plantVisible(s.sp, s.sy, Math.hypot(s.x - cp.x, s.z - cp.z));
        any ||= vis;
        if (vis !== s.vis) { s.vis = vis; mesh.setVisibleAt(s.i, vis); }
      }
      mesh.visible = any; // ver van het park: geen draw call (ook niet in schaduw- en spiegelpas)
    },
  };
}

/**
 * Invoer uit de stad: BGT-vlakken (plantingOf), OSM-struweel/-hagen in het park (city.parkRural, preparePark),
 * OSM-bos, parkbomen, parkwateren, paden en panden rond het park.
 * @param {object} city
 * @param {{park:number[][], plantingOf:Function, isParkWater:Function, grassBank:Function, inPark:Function, buxus?:object[], stamrozen?:object[]}} o
 */
export function buildParkGroen(city, { park, plantingOf, isParkWater, grassBank, buxus = [], stamrozen = [] }) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, z] of park) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); }
  const M = 40, near = (x, z) => x > a - M && x < c + M && z > b - M && z < d + M;
  const inPark = (p) => p && pointIn(p, park);
  const beds = [];
  for (const it of city.ground ?? []) {
    const kind = plantingOf(it), r = it.rings?.[0];
    if (kind && r?.length > 2 && inPark(centroidOf(r))) beds.push({ rings: it.rings, kind });
  }
  const shrubRings = beds.filter((x) => x.kind === 'struiken').map((x) => x.rings[0]);
  // OSM-struweel dat niet al een BGT-heestervak is
  const scrub = (city.parkRural ?? []).filter((it) => it.type === 'scrub' && it.polygon?.length > 2 && !shrubRings.some((r) => pointIn(centroidOf(it.polygon), r))).map((it) => it.polygon);
  const hedges = (city.parkRural ?? []).filter((it) => it.type === 'hedge' && it.points?.length > 1).map((it) => it.points);
  const forests = (city.green ?? []).filter((g) => g.kind === 'forest' && g.polygon?.length > 2 && inPark(centroidOf(g.polygon))).map((g) => g.polygon);
  const trees = (city.props ?? []).filter((p) => p.kind === 'tree' && inPark([p.x, p.z]));
  const waters = (city.water ?? []).filter((w) => w.polygon && !w.plas && (w.park || isParkWater(w.polygon))).map((w) => w.polygon);
  const roads = (city.roads ?? []).filter((r) => r.points?.some((p) => near(p[0], p[1])));
  const buildings = (city.buildings ?? []).filter((bd) => bd.footprint?.some((p) => near(p[0], p[1]))).map((bd) => bd.footprint);
  const bedRings = beds.filter((x) => x.kind !== 'onderhout').map((x) => x.rings[0]).concat(scrub);
  // BGT-verharding (halfverharde paden, trottoir, vijverrand, erf): niets op zetten
  const paved = (city.ground ?? []).filter((it) => PAVED.has(it.cls) && it.rings?.[0]?.length > 2 && it.rings[0].some((p) => near(p[0], p[1]))).map((it) => it.rings);
  const site = createGroenSite({ roads, water: waters, buildings, beds: bedRings, trees, paved, park });
  return buildGroen({ beds, scrub, forests, trees, waters, grassBank, hedges, buxus, stamrozen, site });
}
