// Alles wat in de stad voor of door een gevelbord kan steken, in het frameformaat van lib/signClear.js:
//  - reliëf van de 3D-gevels (lijsten per verdieping, puilijst, kroonlijst, consoles; lib/facade3d.js);
//  - luifels: spec-luifel/zonnescherm (lib/streetRef.js awningQuads), generieke OSM-luifel (buildingDetails.js),
//    zwarte Herestraat-luifel (streetstyles.js).
// Gebruikt door de plaatsing (signs.js) en door tests/signClear.test.js (geometrische controle over alle borden).
import { buildFacade3d } from './lib/facade3d.js';
import { awningQuads } from './lib/streetRef.js';
import { streetEdge } from './lib/streetEdge.js';
import { createRoadIndex } from './lib/nearestRoad.js';
import { planeFrame, reliefBoxes, frameObstacles, MIN_RELIEF_DEPTH } from './lib/signClear.js';
import { partMatrix, applyMatrix } from './lib/panden.js';
import { detailBuildings, genericAwningPlan, specKitGroups, GENERIC_AWNING } from './buildingDetails.js';
import { streetSides, HERESTRAAT_AWNING } from './streetstyles.js';

/** Reliëfdoosjes per 3D-gevelpand: [{b, pl (g3d.plane), boxes}]. */
export function reliefOfCity(city) {
  const out = [];
  for (const b of city.buildings ?? []) {
    const g3 = b.g3d;
    if (!g3 || !b.sr) continue;
    const pl = g3.plane;
    const r = buildFacade3d({ sr: b.sr, id: String(b.id), style: g3.style, len: pl.len, eave: pl.eave, top: pl.top, L: g3.L, load: g3.load, wallHex: null, blocked: [] });
    const boxes = reliefBoxes(r.relief);
    if (boxes.length) out.push({ b, pl, boxes });
  }
  return out;
}

/** Luifel-obstakels van de hele stad. */
export function awningObstacles(city) {
  const out = [];
  const buildings = detailBuildings(city);
  const roadIndex = createRoadIndex(city.roads ?? []);
  // spec-luifel: elk quad als doos in het frame van de straatgevel
  for (const b of buildings) {
    const l = b.sr?.luifel;
    if (!l) continue;
    const e = b.srEdge ?? streetEdge(b.footprint, roadIndex);
    if (!e) continue;
    const frame = { ux: e.u[0], uz: e.u[1], nx: e.n[0], nz: e.n[1], uOff: e.a[0] * e.u[0] + e.a[1] * e.u[1], zOff: e.a[0] * e.n[0] + e.a[1] * e.n[1] };
    const boxes = [];
    for (const { pos } of awningQuads(e, l)) {
      let u0 = Infinity, u1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < 4; k++) {
        const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
        const u = x * frame.ux + z * frame.uz - frame.uOff, d = x * frame.nx + z * frame.nz - frame.zOff;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, d); z1 = Math.max(z1, d);
      }
      boxes.push({ u0, u1, y0, y1, z0, z1 });
    }
    out.push(...frameObstacles(frame, boxes));
  }
  // generieke OSM-luifel
  for (const { side, width } of genericAwningPlan(city, buildings)) {
    const frame = { ux: side.ux, uz: side.uz, nx: side.nx, nz: side.nz, uOff: 0, zOff: side.x * side.nx + side.z * side.nz };
    const uc = side.x * side.ux + side.z * side.uz;
    const { y, thick, depth } = GENERIC_AWNING;
    out.push(...frameObstacles(frame, [{ u0: uc - width / 2, u1: uc + width / 2, y0: y - thick / 2, y1: y + thick / 2, z0: 0, z1: depth }]));
  }
  // zwarte Herestraat-luifel (panden zonder spec)
  for (const b of city.buildings ?? []) {
    if (b.landmark || b.sr) continue;
    for (const s of streetSides(b.footprint, city.roads, 'Herestraat')) {
      if (s.len - 0.6 < 1) continue;
      const ux = s.nz, uz = -s.nx; // lokale x van streetstyles.frame()
      const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2;
      const frame = { ux, uz, nx: s.nx, nz: s.nz, uOff: 0, zOff: mx * s.nx + mz * s.nz };
      const uc = mx * ux + mz * uz, hw = (s.len - 0.4) / 2;
      const { y, thick, depth } = HERESTRAAT_AWNING;
      out.push(...frameObstacles(frame, [{ u0: uc - hw, u1: uc + hw, y0: y - thick / 2, y1: y + thick / 2, z0: 0, z1: depth }]));
    }
  }
  return out;
}

/**
 * Erkers, balkons, portieken, deuromlijstingen en puibekleding uit de spec (buildingDetails.js specKitGroups) als doosjes
 * (> 10 cm diep) in het frame van hun gevel: [{b, pl (vlak {dx,dz,nx,nz,d,u0}), boxes}]. Zelfde vorm als reliefOfCity.
 */
export function kitOfCity(city) {
  const out = [], roadIndex = createRoadIndex(city.roads ?? []);
  for (const b of detailBuildings(city)) {
    for (const { edge: e, quads } of specKitGroups(b, roadIndex)) {
      const pl = { dx: e.u[0], dz: e.u[1], nx: e.n[0], nz: e.n[1], d: e.a[0] * e.n[0] + e.a[1] * e.n[1], u0: e.a[0] * e.u[0] + e.a[1] * e.u[1] };
      const seen = new Map();
      for (const { pos } of quads) {
        let u0 = Infinity, u1 = -Infinity, y0 = Infinity, y1 = -Infinity, z1 = -Infinity;
        for (let k = 0; k < 4; k++) {
          const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
          const u = x * pl.dx + z * pl.dz - pl.u0, d = x * pl.nx + z * pl.nz - pl.d;
          u0 = Math.min(u0, u); u1 = Math.max(u1, u); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z1 = Math.max(z1, d);
        }
        if (z1 < MIN_RELIEF_DEPTH) continue;
        const key = [u0, u1, y0, y1, z1].map((v) => Math.round(v * 50)).join(',');
        if (!seen.has(key)) seen.set(key, { u0, u1, y0, y1, z1 });
      }
      if (seen.size) out.push({ b, pl, boxes: [...seen.values()] });
    }
  }
  return out;
}

/** Alle obstakels (reliëf + kit + luifels) in het frameformaat voor signHits. */
export function signObstacles(city, relief = reliefOfCity(city), kit = kitOfCity(city)) {
  const obs = awningObstacles(city);
  for (const { pl, boxes } of [...relief, ...kit]) obs.push(...frameObstacles(planeFrame(pl), boxes));
  return obs;
}

/**
 * Driehoeken van de gebakken panden (GLB + placements) als muurstukken {ax,az,bx,bz,y0,y1} in de wereld: langste
 * plan-rand per driehoek met het hoogtebereik; alleen driehoeken op bordhoogte (2,5–7 m) en, met `near(x, z)`, dichtbij een bord.
 * `groundAt(deel)` = grondhoogte van het deel (standaard deel.y of 0).
 */
export function modelSegments(placements, glbs, { groundAt = () => 0, near = null } = {}) {
  const out = [];
  for (const p of placements) {
    const glb = glbs.get(p.glb);
    if (!glb) continue;
    for (const deel of p.delen) {
      const node = glb.nodes.find((n) => n.name === deel.knoop);
      if (!node) continue;
      const m = partMatrix(deel, Number.isFinite(deel.y) ? deel.y : groundAt(deel));
      if (node.seg) { // index (lib/pandenIndex.js frontSegments): voorkant van het model op bordhoogte, cm in modelassen
        for (const [ax, az, bx, bz, y0, y1] of node.seg) {
          const a = applyMatrix(m, [ax / 100, y0 / 100, az / 100]), b = applyMatrix(m, [bx / 100, y1 / 100, bz / 100]);
          if (near && !near((a[0] + b[0]) / 2, (a[2] + b[2]) / 2)) continue;
          out.push({ ax: a[0], az: a[2], bx: b[0], bz: b[2], y0: a[1], y1: b[1] });
        }
        continue;
      }
      for (const { positions: P, indices: I } of node.prims) {
        for (let t = 0; t + 2 < I.length; t += 3) {
          const v = [0, 1, 2].map((k) => applyMatrix(m, [P[I[t + k] * 3], P[I[t + k] * 3 + 1], P[I[t + k] * 3 + 2]]));
          let a = v[0], b = v[1], best = -1;
          for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) { const d = Math.hypot(v[i][0] - v[j][0], v[i][2] - v[j][2]); if (d > best) { best = d; a = v[i]; b = v[j]; } }
          if (best < 0.05 || Math.max(v[0][1], v[1][1], v[2][1]) < 2.5 || Math.min(v[0][1], v[1][1], v[2][1]) > 7) continue; // buiten de hoogte van borden
          if (near && !near((a[0] + b[0]) / 2, (a[2] + b[2]) / 2)) continue;
          out.push({ ax: a[0], az: a[2], bx: b[0], bz: b[2], y0: Math.min(v[0][1], v[1][1], v[2][1]), y1: Math.max(v[0][1], v[1][1], v[2][1]) });
        }
      }
    }
  }
  return out;
}

/** Voorwaarde "binnen r m van een winkel/horeca-POI" voor modelSegments (rasterhash, niet voor gebakken panden zelf). */
export function nearPois(city, r = 12) {
  const C = 16, cells = new Set();
  for (const p of city.pois ?? []) {
    if (p.pand3d) continue;
    for (let i = Math.floor((p.x - r) / C); i <= Math.floor((p.x + r) / C); i++) for (let j = Math.floor((p.z - r) / C); j <= Math.floor((p.z + r) / C); j++) cells.add(i * 100003 + j);
  }
  return (x, z) => cells.has(Math.floor(x / C) * 100003 + Math.floor(z / C));
}
