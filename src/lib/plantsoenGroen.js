/**
 * Noorderplantsoen, ronde 3: natuurgetrouwe begroeiing (puur, geen three; src/plantsoenGroen.js tekent).
 *
 * - struikmassa's op de BGT-heesters en OSM-struweel in het park: groepen van één soort (vlekken van ~7 m), grote
 *   struiken binnenin, lagere aan de rand, met een zoom van ruig gras en varens naar het gazon;
 * - ondergroei in de bosvlakken (varens, jonge hulst/taxus, ruig gras) en bladstrooisel onder de parkbomen;
 * - borders (BGT plantsoen/planten) en het rozenperk (BGT struikrozen) in drifts van één kleur;
 * - oevervegetatie (zegge, gele lis, ruig gras) op de landkant van vijver en Plantsoengracht, in plukken;
 * - hagen (OSM barrier=hedge, rural.hedge) en buxusrandjes rond de rozentuin; hagen ≥ 0,6 m blokkeren.
 * Alles houdt afstand tot paden, water en panden. Deterministisch (hash per plek).
 */
import { pointInPolygon, distToSegment, bboxOf } from './polygon.js';
import { hash2 } from './plantsoen.js';

/**
 * Soorten. far = zichtafstand (m) voor LOD; decid = bladverliezend (seizoen); bloom = bloeigroep van de bloemkaarten
 * (1 voorjaar: rododendron/lis, 2 zomer: rozen/borders, 3 nazomer: vlinderstruik); leaf = bladkleur (sRGB),
 * flowers = bloemkleuren per variant.
 */
export const SPECIES = {
  hulst: { far: 260, decid: 0, leaf: '#2f5228', variants: 3 },
  rododendron: { far: 260, decid: 0, leaf: '#3e5f2f', bloom: 1, flowers: ['#c4528f', '#8f62b8', '#f1e6ee'], variants: 3 },
  liguster: { far: 240, decid: 0.4, leaf: '#4f7a36', variants: 3 },
  taxus: { far: 260, decid: 0, leaf: '#2c4a24', variants: 3 },
  vlinderstruik: { far: 230, decid: 1, leaf: '#6a7f5a', bloom: 3, flowers: ['#7a4fa8', '#9a68c4', '#e9e2f2'], variants: 3 },
  hazelaar: { far: 250, decid: 1, leaf: '#5f8a3a', variants: 3 },
  varen: { far: 120, decid: 1, leaf: '#5f8c3a', variants: 3 },
  zegge: { far: 110, decid: 0.5, leaf: '#76914a', variants: 3 },
  lis: { far: 120, decid: 1, leaf: '#5f8a42', bloom: 1, flowers: ['#e8c52a'], variants: 2 },
  border: { far: 140, decid: 1, leaf: '#4f7a3a', bloom: 2, flowers: ['#7b5fc0', '#e9c43c', '#f3efe6', '#d9558c', '#e8803a', '#5f7fd4'], variants: 6 },
  roos: { far: 160, decid: 1, leaf: '#44683a', bloom: 2, flowers: ['#c8263a', '#e05a7a', '#f2eee8', '#f08a6c', '#b01e44', '#f4b6c8'], variants: 6 },
  stamroos: { far: 180, decid: 1, leaf: '#44683a', bloom: 2, flowers: ['#c8263a', '#e05a7a', '#f2eee8', '#f08a6c'], variants: 4 },
  strooisel: { far: 90, decid: 0, leaf: '#7a5a32', variants: 2 },
  haag: { far: 320, decid: 0, leaf: '#4a7236', variants: 1 },
  buxus: { far: 160, decid: 0, leaf: '#3f6a30', variants: 1 },
};
export const SPECIES_NAMES = Object.keys(SPECIES);

/** Struikmenging in de heestervakken (Engelse landschapsstijl: hulst, rododendron, taxus en liguster als basis). */
export const SHRUB_MIX = [['rododendron', 0.22], ['hulst', 0.2], ['liguster', 0.2], ['taxus', 0.14], ['hazelaar', 0.12], ['vlinderstruik', 0.12]];
/** Ondergroei in de bosvlakken. */
export const UNDER_MIX = [['varen', 0.55], ['zegge', 0.15], ['hulst', 0.14], ['taxus', 0.08], ['hazelaar', 0.08]];

export function pick(mix, r) {
  for (const [name, w] of mix) { r -= w; if (r < 0) return name; }
  return mix[mix.length - 1][0];
}

/** Hoogte (m) [min, max] per soort bij schaal 1 (de geometrie is 1 m hoog; sy = hoogte). */
const HEIGHT = {
  hulst: [1.6, 3.4], rododendron: [1.4, 2.8], liguster: [1.3, 2.4], taxus: [1.4, 3.0], vlinderstruik: [1.6, 2.8], hazelaar: [2.0, 3.6],
  varen: [0.5, 0.95], zegge: [0.45, 0.9], lis: [0.6, 0.95], border: [0.35, 0.75], roos: [0.6, 0.95], stamroos: [1.5, 1.7], strooisel: [1, 1],
};
/** Breedte/hoogte-verhouding (sxz = sy × ratio). */
const RATIO = {
  hulst: 0.75, rododendron: 1.25, liguster: 1.0, taxus: 0.9, vlinderstruik: 1.0, hazelaar: 1.05, varen: 1.6, zegge: 1.3, lis: 0.9,
  border: 1.4, roos: 1.1, stamroos: 0.42, strooisel: 1,
};

// --- seizoen ---

/**
 * Bloei per groep op datum {m, d}: [voorjaar (rododendron, gele lis: half april – half juni), zomer (rozen, borders:
 * juni – september), nazomer (vlinderstruik: juli – september)], elk 0..1 (aandeel bloemkaarten dat zichtbaar is).
 */
export function bloomAt(date) {
  const t = (date?.m ?? 6) + ((date?.d ?? 15) - 1) / 31; // maand als kommagetal (1 = 1 jan)
  const ramp = (a, b, c, d) => (t <= a || t >= d ? 0 : t < b ? (t - a) / (b - a) : t <= c ? 1 : (d - t) / (d - c));
  return [ramp(4.4, 5.0, 5.9, 6.6), ramp(5.7, 6.4, 8.8, 10.0), ramp(6.7, 7.3, 9.2, 10.1)];
}

// --- ruimte ---

function segGrid(segs, cell = 12) {
  const grid = new Map(), key = (i, j) => (i + 32768) * 65536 + (j + 32768);
  for (const s of segs) {
    const [a, b, pad] = s;
    for (let i = Math.floor((Math.min(a[0], b[0]) - pad) / cell); i <= Math.floor((Math.max(a[0], b[0]) + pad) / cell); i++) {
      for (let j = Math.floor((Math.min(a[1], b[1]) - pad) / cell); j <= Math.floor((Math.max(a[1], b[1]) + pad) / cell); j++) {
        const k = key(i, j); (grid.get(k) ?? grid.set(k, []).get(k)).push(s);
      }
    }
  }
  return (x, z, r = 12) => {
    let d = Infinity;
    for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) {
      for (let j = Math.floor((z - r) / cell); j <= Math.floor((z + r) / cell); j++) {
        for (const s of grid.get(key(i, j)) ?? []) { const v = distToSegment([x, z], s[0], s[1]) - s[2]; if (v < d) d = v; }
      }
    }
    return d;
  };
}

/** Snelle "in een van deze polygonen?" met een raster van omhullenden; `holes[n]` = gaten van polygoon n. */
function polyIndex(polys, cell = 24, holes = null) {
  const grid = new Map(), key = (i, j) => (i + 32768) * 65536 + (j + 32768);
  polys.forEach((p, n) => {
    const b = bboxOf(p);
    for (let i = Math.floor(b.minX / cell); i <= Math.floor(b.maxX / cell); i++) for (let j = Math.floor(b.minZ / cell); j <= Math.floor(b.maxZ / cell); j++) {
      const k = key(i, j); (grid.get(k) ?? grid.set(k, []).get(k)).push(n);
    }
  });
  return (x, z) => {
    for (const n of grid.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? []) {
      if (pointInPolygon([x, z], polys[n]) && !(holes?.[n] ?? []).some((h) => pointInPolygon([x, z], h))) return true;
    }
    return false;
  };
}

const ringSegs = (polys, pad = 0) => polys.flatMap((w) => w.map((a, i) => [a, w[(i + 1) % w.length], pad]));

/**
 * Ruimte in het park: afstand tot pad (rand van de verharding), water, pand, struikvak, boom; BGT-verharding (`paved`:
 * halfverharde paden, trottoir, vijverrand) als vlak: ring of [buitenrand, ...gaten].
 * @param {{paved?:number[][][], roads?:{points:number[][], width?:number}[], water?:number[][][], buildings?:number[][][], beds?:number[][][], trees?:{x,z}[], park?:number[][]}} o
 */
export function createGroenSite({ roads = [], water = [], buildings = [], beds = [], trees = [], paved = [], park = null } = {}) {
  const roadSegs = [];
  for (const r of roads) {
    const p = r.points; if (!p || p.length < 2) continue;
    const pad = (r.width ?? 2.5) / 2;
    for (let i = 1; i < p.length; i++) roadSegs.push([p[i - 1], p[i], pad]);
  }
  const pathD = segGrid(roadSegs, 12);
  const waterD = segGrid(ringSegs(water), 16);
  const bldD = segGrid(ringSegs(buildings), 16);
  const bedD = segGrid(ringSegs(beds), 12);
  const treeD = segGrid(trees.map((t) => [[t.x, t.z], [t.x, t.z], 0]), 8);
  const inW = polyIndex(water), inB = polyIndex(buildings), inBed = polyIndex(beds), inPaved = polyIndex(paved.map((r) => (Array.isArray(r[0][0]) ? r[0] : r)), 24, paved.map((r) => (Array.isArray(r[0][0]) ? r.slice(1) : [])));
  return {
    pathDist: (x, z, r = 8) => pathD(x, z, r),
    waterDist: (x, z, r = 8) => (inW(x, z) ? -waterD(x, z, r) : waterD(x, z, r)),
    buildingDist: (x, z, r = 8) => (inB(x, z) ? -bldD(x, z, r) : bldD(x, z, r)),
    bedDist: (x, z, r = 6) => (inBed(x, z) ? -bedD(x, z, r) : bedD(x, z, r)),
    treeDist: (x, z, r = 6) => treeD(x, z, r),
    inWater: inW, inBuilding: inB, inBed, inPaved,
    inPark: (x, z) => !park || pointInPolygon([x, z], park),
  };
}

/** Afstand van (x, z) tot de rand van ring (positief, ongeacht binnen/buiten). */
function edgeDist(ring, x, z) {
  let d = Infinity;
  for (let i = 0; i < ring.length; i++) { const v = distToSegment([x, z], ring[i], ring[(i + 1) % ring.length]); if (v < d) d = v; }
  return d;
}

/** Jitter-raster binnen ring (met gaten): [[x, z, edge], ...]; edge = afstand tot de buitenrand. */
function scatter(rings, cell, salt) {
  const outer = rings[0], b = bboxOf(outer), out = [];
  for (let gx = Math.floor(b.minX / cell) * cell; gx <= b.maxX; gx += cell) for (let gz = Math.floor(b.minZ / cell) * cell; gz <= b.maxZ; gz += cell) {
    const x = gx + cell * (0.1 + 0.8 * hash2(gx, gz, salt)), z = gz + cell * (0.1 + 0.8 * hash2(gx, gz, salt + 1));
    if (!pointInPolygon([x, z], outer)) continue;
    let hole = false;
    for (let i = 1; i < rings.length && !hole; i++) hole = pointInPolygon([x, z], rings[i]);
    if (!hole) out.push([x, z, edgeDist(outer, x, z)]);
  }
  return out;
}

/** Waarde 0..1 van een gladde waardenruis (bilineair tussen hashes op een raster van `cell` m). */
export function patchNoise(x, z, cell, salt) {
  const gx = Math.floor(x / cell), gz = Math.floor(z / cell), fx = x / cell - gx, fz = z / cell - gz;
  const s = (t) => t * t * (3 - 2 * t), u = s(fx), v = s(fz);
  const h = (i, j) => hash2((gx + i) * 3.1, (gz + j) * 3.1, salt);
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
}

/** Soort in een struikvak: per vlek (~7 m, met verschoven raster) één hoofdsoort, 15 % bijmenging. */
export function shrubSpecies(x, z, mix = SHRUB_MIX, salt = 50) {
  const wx = x + 6 * (patchNoise(x, z, 11, salt) - 0.5), wz = z + 6 * (patchNoise(x, z, 11, salt + 1) - 0.5);
  const main = pick(mix, hash2(Math.floor(wx / 7) * 7, Math.floor(wz / 7) * 7, salt + 2));
  return hash2(x, z, salt + 3) < 0.15 ? pick(mix, hash2(x, z, salt + 4)) : main;
}

const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Plan alle beplanting.
 * @param {object} o
 * @param {{rings:number[][][], kind:'struiken'|'onderhout'|'rozen'|'bloemen'}[]} o.beds  BGT-vlakken in het park
 * @param {number[][][]} [o.scrub]    OSM-struweel (polygonen) in het park
 * @param {number[][][]} [o.forests]  OSM-bos in het park (ondergroei)
 * @param {{x,z}[]} [o.trees]         parkbomen (strooisel)
 * @param {number[][][]} [o.waters]   parkwateren (oever)
 * @param {(poly:number[][]) => boolean} [o.grassBank]  oever als grasoever (Plantsoengracht) → meer oeverplanten
 * @param {number[][][]} [o.hedges]   haaglijnen
 * @param {{a:number[], b:number[]}[]} [o.buxus]  buxusrandjes (rozentuin)
 * @param {{x,z}[]} [o.stamrozen]     stamrozen (rozentuin)
 * @param {ReturnType<typeof createGroenSite>} o.site
 * @returns {{items:{sp:string, v:number, x:number, z:number, rot:number, s:number, sy:number, tint:number, flat?:boolean}[], hedges:{a:number[], b:number[], h:number, w:number, sp:string}[], stats:object}}
 */
export function planGroen({ beds = [], scrub = [], forests = [], trees = [], waters = [], grassBank = () => false, hedges = [], buxus = [], stamrozen = [], site, max = 20000 }) {
  const items = [];
  const stats = {};
  const put = (sp, x, z, h, { rot, tint, ratio } = {}) => {
    const S = SPECIES[sp];
    const v = Math.floor(hash2(x, z, 91) * S.variants);
    items.push({ sp, v, x, z, rot: rot ?? hash2(x, z, 92) * Math.PI * 2, s: h * (ratio ?? RATIO[sp] ?? 1) * (0.85 + 0.3 * hash2(x, z, 93)), sy: h, tint: tint ?? hash2(x, z, 94) });
    stats[sp] = (stats[sp] ?? 0) + 1;
  };
  const clearOf = (x, z, r, { path = 0.35, water = 0.3, building = 0.6 } = {}) => site.inPark(x, z) && !site.inPaved?.(x, z)
    && site.pathDist(x, z, r + path + 4) > r + path && site.waterDist(x, z, r + water + 4) > r + water && site.buildingDist(x, z, r + building + 4) > r + building;

  // 1. struikmassa's (BGT heesters + OSM struweel)
  const shrubRings = [...beds.filter((b) => b.kind === 'struiken').map((b) => b.rings), ...scrub.map((p) => [p])];
  for (const rings of shrubRings) {
    for (const [x, z, e] of scatter(rings, 1.75, 61)) {
      const sp = shrubSpecies(x, z);
      const [h0, h1] = HEIGHT[sp];
      // aan de rand kleiner en wat ijler; binnenin vol en hoog (vlekken van ~9 m variëren de kruinlijn)
      const edgeK = Math.min(1, 0.45 + e / 3.2), hump = 0.75 + 0.5 * patchNoise(x, z, 9, 63);
      const h = lerp(h0, h1, hash2(x, z, 64)) * edgeK * hump;
      if (e < 1.2 && hash2(x, z, 65) > 0.8) continue;
      const r = h * RATIO[sp] * 0.35;
      if (!clearOf(x, z, r)) continue;
      put(sp, x, z, Math.max(0.7, h));
    }
    // zoom: ruig gras en varens net buiten de rand, op het gazon (overgang)
    const outer = rings[0];
    for (let i = 0; i < outer.length; i++) {
      const a = outer[i], b = outer[(i + 1) % outer.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.3) continue;
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
      for (let s = hash2(a[0], a[1], 66) * 1.4; s < L; s += 1.1 + hash2(a[0] + s, a[1], 67) * 0.9) {
        const mx = a[0] + tx * s, mz = a[1] + tz * s;
        if (hash2(mx, mz, 68) > 0.7) continue;
        const off = 0.15 + 0.7 * hash2(mx, mz, 69);
        for (const sg of [1, -1]) {
          const x = mx - tz * off * sg, z = mz + tx * off * sg;
          if (pointInPolygon([x, z], outer)) continue; // buitenkant
          if (!clearOf(x, z, 0.3)) break;
          const sp = hash2(x, z, 70) < 0.62 ? 'zegge' : 'varen';
          put(sp, x, z, lerp(...HEIGHT[sp], hash2(x, z, 71)) * 0.85);
          break;
        }
      }
    }
  }

  // 2. ondergroei in de bosvlakken (BGT bosplantsoen + OSM bos)
  const underRings = [...beds.filter((b) => b.kind === 'onderhout').map((b) => b.rings), ...forests.map((p) => [p])];
  for (const rings of underRings) {
    for (const [x, z] of scatter(rings, 2.6, 81)) {
      const dens = patchNoise(x, z, 13, 82); // open en dichte plekken in het bos
      if (hash2(x, z, 83) > 0.06 + 0.42 * dens * dens) continue;
      const sp = pick(UNDER_MIX, hash2(x, z, 84));
      const small = sp === 'varen' || sp === 'zegge' ? 1 : 0.5 + 0.35 * hash2(x, z, 85); // jonge struiken
      const h = lerp(...HEIGHT[sp], hash2(x, z, 86)) * small;
      if (!clearOf(x, z, h * (RATIO[sp] ?? 1) * 0.35)) continue;
      if (sp === 'varen' && hash2(x, z, 87) < 0.5) { // varens in groepjes
        for (let k = 0; k < 3; k++) {
          const a = hash2(x, z, 88 + k) * 6.28, d = 0.5 + 0.7 * hash2(x, z, 95 + k), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
          if (clearOf(px, pz, 0.4)) put('varen', px, pz, lerp(...HEIGHT.varen, hash2(px, pz, 86)));
        }
      }
      put(sp, x, z, h);
    }
  }

  // 3. bladstrooisel en ruig gras onder de parkbomen
  for (const t of trees) {
    if (!site.inPark(t.x, t.z)) continue;
    const n = 2 + Math.floor(hash2(t.x, t.z, 101) * 3);
    for (let k = 0; k < n; k++) {
      const a = hash2(t.x, t.z, 102 + k) * 6.28, d = 0.8 + 3.2 * hash2(t.x, t.z, 110 + k), x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (!clearOf(x, z, 0.8, { path: 0.1 })) continue;
      const size = 1.4 + 1.4 * hash2(x, z, 103);
      items.push({ sp: 'strooisel', v: Math.floor(hash2(x, z, 104) * 2), x, z, rot: hash2(x, z, 105) * 6.28, s: size, sy: 1, tint: hash2(x, z, 106), flat: true });
      stats.strooisel = (stats.strooisel ?? 0) + 1;
    }
    // pol ruig gras tegen de stam (de maaier komt er niet)
    if (hash2(t.x, t.z, 107) < 0.55) {
      const a = hash2(t.x, t.z, 108) * 6.28, x = t.x + Math.cos(a) * 0.55, z = t.z + Math.sin(a) * 0.55;
      if (clearOf(x, z, 0.3, { path: 0.15 })) put('zegge', x, z, 0.4 + 0.25 * hash2(x, z, 109));
    }
  }

  // 4. borders en rozenperk: drifts van één kleur (~2,5 m)
  for (const b of beds) {
    if (b.kind !== 'bloemen' && b.kind !== 'rozen') continue;
    const sp = b.kind === 'rozen' ? 'roos' : 'border';
    for (const [x, z] of scatter(b.rings, sp === 'roos' ? 0.8 : 0.6, 121)) {
      if (!clearOf(x, z, 0.2, { path: 0.1, water: 0.1 })) continue;
      const S = SPECIES[sp];
      const v = Math.floor(hash2(Math.floor(x / 2.5), Math.floor(z / 2.5), 122) * S.variants);
      const h = lerp(...HEIGHT[sp], hash2(x, z, 123));
      items.push({ sp, v, x, z, rot: hash2(x, z, 124) * 6.28, s: h * RATIO[sp] * (0.85 + 0.3 * hash2(x, z, 125)), sy: h, tint: hash2(x, z, 126) });
      stats[sp] = (stats[sp] ?? 0) + 1;
    }
  }

  // 5. oever: zegge, gele lis en ruig gras op de landkant, in plukken
  for (const w of waters) {
    const bank = grassBank(w);
    for (let i = 0; i < w.length; i++) {
      const p = w[i], q = w[(i + 1) % w.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 0.3) continue;
      const tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L;
      for (let s = 0; s < L; s += 0.9) {
        const mx = p[0] + tx * s, mz = p[1] + tz * s;
        // plukken: per 7 m-stuk wel of niet begroeid (grasoever vaker dan de betonrand van de vijver)
        if (patchNoise(mx, mz, 7, 131) > (bank ? 0.62 : 0.42)) continue;
        if (hash2(mx, mz, 132) > 0.75) continue;
        const off = 0.25 + (bank ? 1.4 : 0.8) * hash2(mx, mz, 133);
        for (const sg of [1, -1]) {
          const x = mx - tz * off * sg, z = mz + tx * off * sg;
          if (pointInPolygon([x, z], w)) continue; // landkant
          if (!site.inPark(x, z) || site.inPaved?.(x, z) || site.pathDist(x, z, 5) < 0.45 || site.buildingDist(x, z, 5) < 0.5 || site.inWater(x, z)) break;
          const r = hash2(x, z, 134);
          const sp = r < 0.18 ? 'lis' : 'zegge';
          put(sp, x, z, lerp(...HEIGHT[sp], hash2(x, z, 135)) * (sp === 'zegge' ? 1.15 : 1));
          break;
        }
      }
    }
  }

  // 6. stamrozen (rozentuin)
  for (const r of stamrozen) {
    const v = Math.floor(hash2(Math.floor(r.x / 5), Math.floor(r.z / 5), 141) * SPECIES.stamroos.variants);
    items.push({ sp: 'stamroos', v, x: r.x, z: r.z, rot: hash2(r.x, r.z, 142) * 6.28, s: 1.6 * RATIO.stamroos * (0.9 + 0.2 * hash2(r.x, r.z, 143)), sy: lerp(...HEIGHT.stamroos, hash2(r.x, r.z, 144)), tint: hash2(r.x, r.z, 145) });
    stats.stamroos = (stats.stamroos ?? 0) + 1;
  }

  // 7. hagen (blokkeren) en buxusrandjes (laag, niet blokkerend)
  const hedgeOut = [];
  for (const line of hedges) for (let i = 1; i < line.length; i++) {
    hedgeOut.push({ a: line[i - 1], b: line[i], h: 1.5, w: 0.9, sp: 'haag' });
  }
  for (const e of buxus) hedgeOut.push({ a: e.a, b: e.b, h: 0.38, w: 0.32, sp: 'buxus' });

  // dunnen als het budget op is (gelijkmatig, deterministisch)
  if (items.length > max) {
    const keep = max / items.length;
    const kept = items.filter((it) => it.sp === 'stamroos' || hash2(it.x, it.z, 199) < keep);
    stats.gedund = items.length - kept.length;
    items.length = 0; items.push(...kept);
  }
  stats.totaal = items.length;
  stats.hagen = hedgeOut.length;
  return { items, hedges: hedgeOut, stats };
}

/** Haagstukken van ~1 m langs de haaglijnen (instances van één haagmodule): [{x, z, rot, len, h, w, sp}]. */
export function hedgePieces(hedges) {
  const out = [];
  for (const hd of hedges) {
    const [ax, az] = hd.a, [bx, bz] = hd.b, L = Math.hypot(bx - ax, bz - az);
    if (L < 0.2) continue;
    const n = Math.max(1, Math.round(L / 1.1)), len = L / n, rot = -Math.atan2(bz - az, bx - ax);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, rot, len: len + 0.04, h: hd.h * (0.97 + 0.06 * hash2(ax + k, az, 151)), w: hd.w, sp: hd.sp });
    }
  }
  return out;
}

/** Botsvlakken van de hagen die blokkeren (≥ 0,6 m hoog): rechthoek om elk lijnstuk. */
export function hedgeCollision(hedges, minH = 0.6) {
  const out = [];
  for (const hd of hedges) {
    if (hd.h < minH) continue;
    const [ax, az] = hd.a, [bx, bz] = hd.b, L = Math.hypot(bx - ax, bz - az);
    if (L < 0.2) continue;
    const nx = -(bz - az) / L * hd.w / 2, nz = (bx - ax) / L * hd.w / 2;
    out.push([[ax - nx, az - nz], [bx - nx, bz - nz], [bx + nx, bz + nz], [ax + nx, az + nz]]);
  }
  return out;
}

/**
 * Zichtbaar op afstand d (m) van de camera? Per soort `far`; grote struiken iets verder (sy > 2 m).
 */
export function plantVisible(sp, sy, d) {
  const far = SPECIES[sp]?.far ?? 200;
  return d < far * (sy > 2 ? 1.15 : 1);
}

// --- gras dichtbij (sprietjes rond de camera) ---

export const TURF = { spacing: 0.3, radius: 10, chunk: 8 };

/**
 * Sprietplukken in één wereldchunk (cx, cz = chunkindex): [x, z, seed, lengte] per pluk; lengte 1 = gemaaid gazon,
 * tot ~3 langs randen (pad, struikvak, boomvoet, water) waar de maaier niet komt. Niets op pad, water, pand of in
 * een struikvak/perk.
 */
export function turfChunk(site, cx, cz, { spacing = TURF.spacing, chunk = TURF.chunk } = {}) {
  const out = [];
  const n = Math.round(chunk / spacing), x0 = cx * chunk, z0 = cz * chunk;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const gi = cx * n + i, gj = cz * n + j;
    const x = x0 + (i + hash2(gi, gj, 1)) * spacing, z = z0 + (j + hash2(gi, gj, 2)) * spacing;
    if (!site.inPark(x, z) || site.inPaved?.(x, z)) continue;
    const pd = site.pathDist(x, z, 3);
    if (pd < 0.08) continue;
    const wd = site.waterDist(x, z, 3);
    if (wd < 0.15) continue;
    const bd = site.bedDist(x, z, 3);
    if (bd < 0.05) continue;
    if (site.buildingDist(x, z, 3) < 0.3) continue;
    const td = site.treeDist(x, z, 3) - 0.25;
    const seed = hash2(gi, gj, 3);
    // dichtheid: plekken met minder gras (vertrapt, schaduw)
    const patch = patchNoise(x, z, 3.3, 4);
    if (seed < 0.05 + 0.35 * patch * patch) continue;
    const edge = Math.min(pd + 0.1, wd, bd + 0.15, td);
    let len = 1 + 0.25 * patchNoise(x, z, 1.7, 5);
    if (edge < 1.1) len += 1.9 * (1 - edge / 1.1) * (0.6 + 0.4 * hash2(gi, gj, 6));
    // slijtplek vlak langs het pad: korter en ijler
    if (pd < 0.5 && hash2(gi, gj, 7) < 0.55) continue;
    out.push(x, z, seed, len);
  }
  return out;
}
