// Navigatie & delen (naar leuven.site, MIT, Copyright (c) 2026 Living Boston contributors): bestemming kiezen in het
// Verken-menu (Route-knop / Ctrl+Enter, of een wandelroute), de gouden lijn op straat, de route op minimap en grote
// kaart, een Nederlandse aanwijzing onderin, aankomst en doorlopen naar de volgende stop. Te voet loopt de routezoeker
// (lib/walkingRoute.js, A* op het botsraster) in plakjes van 2 ms; in de auto geldt de vogelvlucht + de pijl.
// `?navigatie=0` zet alles uit (A/B). Toets O stopt de route (X = fietsbel).
import * as THREE from 'three';
import { walkingDirections, nextBend } from './lib/walkingRoute.js';
import { createWalkGrid } from './lib/walkGrid.js';
import { routeLine, hasArrived, createTourRun } from './lib/navigation.js';
import { ringBounds } from './lib/playArea.js';

const MAX_POINTS = 90, SPACING = 2, AHEAD = 170, HALF = 0.11; // smal stippellijntje: subtiel, de stad blijft het beeld

export function navigatieEnabled(search) { return new URLSearchParams(search).get('navigatie') !== '0'; }

/**
 * @param {{scene, city, game, footValid(x,z): boolean, surfaceY(x,z): number, getActor(): {x,z,heading,foot:boolean},
 *   setMapTarget(point|null), flash(text, ms), limit?: number}} o
 */
export function createNavigatie({ scene, city, game, footValid, surfaceY, getActor, setMapTarget, flash, limit = 150000 }) {
  const bounds = city.playArea ? (({ minX, minZ, maxX, maxZ }) => [minX, minZ, maxX, maxZ])(ringBounds(city.playArea)) : [-3000, -3000, 3000, 3000];
  const nav = createWalkGrid({ open: footValid, bounds, step: 1 });
  const directions = walkingDirections(limit);

  // ---- 3D: gouden lijn (lint) + doelpaal ----
  const group = new THREE.Group(); group.visible = false; group.name = 'navigatie';
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(MAX_POINTS * 2 * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const index = [];
  for (let i = 0; i < MAX_POINTS - 1; i++) { const a = i * 2; if (i % 2) index.push(a, a, a, a, a, a); else index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } // om en om een streepje (2 m aan, 2 m uit)
  geo.setIndex(index); geo.setDrawRange(0, 0);
  const lineMat = new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const line = new THREE.Mesh(geo, lineMat); line.frustumCulled = false; line.renderOrder = 4;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 14, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.18, depthWrite: false }));
  pin.frustumCulled = false;
  group.add(line, pin); scene.add(group);

  // ---- DOM: regel onderin ----
  const el = document.createElement('div');
  el.id = 'navigatie'; el.hidden = true; el.setAttribute('role', 'status');
  el.style.cssText = 'position:fixed;left:50%;bottom:76px;transform:translateX(-50%);max-width:92vw;padding:7px 14px;border-radius:8px;background:rgba(20,22,26,.8);color:#fff;font:600 15px system-ui,sans-serif;pointer-events:none;z-index:24;border-left:4px solid #f2c230;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  document.body.append(el);

  let dest = null, walkTarget = null, tour = null, tourName = '', routePath = null, lastRebuild = 0, lastText = '', lastLinePath = null;

  function setDest(d) {
    dest = d; walkTarget = null; routePath = null; lastLinePath = null;
    if (d) { const p = nav.nearest({ x: d.x, z: d.z }); walkTarget = { x: p.x, z: p.z }; pin.position.set(d.x, surfaceY(d.x, d.z) + 7, d.z); }
    group.visible = !!d; el.hidden = !d; geo.setDrawRange(0, 0);
    setMapTarget?.(d ? [d.x, d.z] : null);
  }

  function rebuild(player, d) {
    // Lint van de speler langs de rest van het pad, om de SPACING m hertekend op het maaiveld.
    const pts = [[player.x, player.z]];
    for (let i = d.next; i < d.path.length; i++) pts.push([d.path[i].x, d.path[i].z]);
    const out = [pts[0]];
    let acc = 0, total = 0;
    scan: for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const len = Math.hypot(bx - ax, bz - az);
      let at = 0;
      while (at + (SPACING - acc) <= len) {
        at += SPACING - acc; acc = 0; total += SPACING;
        out.push([ax + ((bx - ax) * at) / len, az + ((bz - az) * at) / len]);
        if (out.length >= MAX_POINTS || total > AHEAD) break scan;
      }
      acc += len - at;
      if (i === pts.length - 1 && out.length < MAX_POINTS) out.push([bx, bz]);
    }
    let n = 0;
    for (let i = 0; i < out.length; i++) {
      const [x, z] = out[i], [px, pz] = out[Math.max(0, i - 1)], [qx, qz] = out[Math.min(out.length - 1, i + 1)];
      let dx = qx - px, dz = qz - pz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const y = surfaceY(x, z) + 0.07;
      pos.set([x + dz * HALF, y, z - dx * HALF, x - dz * HALF, y, z + dx * HALF], n); n += 6;
    }
    geo.attributes.position.needsUpdate = true;
    geo.setDrawRange(0, Math.max(0, (out.length - 1) * 6));
  }

  function arrive() {
    const name = dest.name;
    if (tour) {
      const next = tour.advance();
      if (next) { flash?.(`Aangekomen bij ${name} · volgende halte: ${next.name} (${tour.index + 1}/${tour.count})`, 3200); setDest(next); return; }
      flash?.(`Wandelroute ${tourName} voltooid`, 3500); tour = null;
    } else flash?.(`Aangekomen bij ${name}`, 2800);
    setDest(null);
  }

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyO' || e.repeat || !dest || game.paused || e.ctrlKey || e.metaKey || e.altKey) return;
    api.clear(); flash?.('Route gestopt', 1500);
  });

  const api = {
    group,
    get active() { return !!dest; },
    get target() { return dest ? [dest.x, dest.z] : null; },
    get destination() { return dest; },
    /** Eén bestemming {name, x, z, radius?}. */
    goTo(d) { tour = null; setDest({ ...d }); flash?.(`Route naar ${d.name} · O stopt`, 2600); },
    /** Wandelroute {name, stops: [{name, x, z}]}; begint bij de eerste stop. */
    startTour(t) {
      if (!t?.stops?.length) return;
      tour = createTourRun(t.stops); tourName = t.name; setDest({ ...tour.stop });
      flash?.(`Wandelroute ${t.name} · eerst naar ${tour.stop.name} · O stopt`, 3200);
    },
    clear() { tour = null; setDest(null); },
    /** Het pad (voor minimap/kaart): [[x, z], ...] vanaf de speler, of null. */
    get routePoints() { return routePath; },
    update(now) {
      if (!dest) return;
      const a = getActor();
      if (hasArrived(a, dest, dest.radius ?? 15)) { arrive(); return; }
      const straight = Math.hypot(dest.x - a.x, dest.z - a.z);
      let d, bend;
      if (a.foot) {
        d = directions(nav, { x: a.x, z: a.z }, walkTarget);
        if (d) { bend = nextBend(a, d); if (now - lastRebuild > 120) { lastRebuild = now; rebuild(a, d); } routePath = [[a.x, a.z], ...d.path.slice(d.next).map((p) => [p.x, p.z])]; }
        else { routePath = null; geo.setDrawRange(0, 0); }
      } else { routePath = null; geo.setDrawRange(0, 0); }
      const text = routeLine({ name: dest.name, d, bend, straight, onFoot: a.foot, stopIndex: tour?.index ?? 0, stopCount: tour?.count ?? 1 });
      if (text !== lastText) { lastText = text; el.textContent = text; }
    },
  };
  return api;
}
