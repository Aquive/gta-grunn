import { onewayMapArrows, drawMapArrow } from './lib/onewayArrows.js';
import { worldToCanvas, canvasToWorld, longestSegment, polylineLength } from './lib/mapView.js';
import { getLandmarkInfo } from './lib/landmarkInfo.js';
import { pickLabels } from './lib/wikidata.js';
import { ZOOM_STEP, zoomClamped, panClamped, clampView, centerOn, pinchMetrics, pinchDelta, rectToCanvas } from './lib/mapZoom.js';
import { buildPlaceIndex, searchPlaces, waypointClick } from './lib/mapSearch.js';
import { createRoadIndex, nearestRoadName } from './lib/nearestRoad.js';
import { keycaps } from './hud.js';
import { t } from './strings.js';

const LABELS = {
  martinitoren: 'Martinitoren', martinikerk: 'Martinikerk', forum: 'Forum', academiegebouw: 'Academiegebouw',
  aakerk: 'Der Aa-kerk', stadhuis: 'Stadhuis', korenbeurs: 'Korenbeurs', nieuwekerk: 'Nieuwe Kerk',
};
const FIT_ALL = typeof location !== 'undefined' && new URLSearchParams(location.search).get('kaart') === 'heel';
// kaartkleuren: zelfde familie als de minimap (src/hud.js), naar leuven.site web/src/game/minimap.ts (MIT,
// Copyright (c) 2026 Living Boston contributors): blok #1e2b34, gracht #27728b, straat #697c84, plein #92907e, gras #436653
const COL = {
  bg: '#2a3a42', water: '#27728b', building: '#1e2b34', landmark: '#ffcf73', gold: '#ffdd88', ink: '#102d29', white: '#fffdf6',
  player: '#92ffe5', label: '#ffe5ac',
};
const ROAD_COLOUR = { road: '#8597a0', pedestrian: '#9da89f', cycleway: '#a7867c' };
// BGT-grondklassen (src/lib/bgt.js) in de donkere kaartstijl; ontbrekende klassen niet tekenen
const GROUND_COLOUR = {
  gras: '#436653', plantsoen: '#436653', heesters: '#3b5d4b', bos: '#35553f', bouwland: '#5a5a45', oever: '#436653',
  water: COL.water, halfverhard: '#5f6d6c', spoor: '#454f52', erf: '#3d4c52',
  trottoir: '#7d8a84', voetgangers: '#92907e', parkeren: '#5d6e74', verhard: '#5d6e74', kade: '#92907e', kunstwerk: '#6d7b80',
  rijklinker: '#697c84', asfalt: '#697c84', fietspad: '#86706a', fietsklinker: '#86706a',
};
const LEGEND = [
  ['road', ROAD_COLOUR.road], ['path', ROAD_COLOUR.pedestrian], ['cycle', ROAD_COLOUR.cycleway], ['water', COL.water],
  ['green', '#436653'], ['building', COL.building], ['landmark', COL.landmark, true], ['route', COL.gold], ['you', COL.player, true],
];

export function createBigMap(city, game) {
  const canvas = document.createElement('canvas');
  canvas.id = 'bigmap';
  canvas.hidden = true;
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const bounds = city.bounds;
  let open = false, view = { cx: 0, cz: 0, scale: 0.5 }, car = null, target = null, dirty = true;
  let route = () => null; // gouden route (src/navigatie.js)
  let pois = () => [], onPoi = null, down = null; // Verken-landmarks (src/verken.js): pictogram, klik = erheen
  let onWaypoint = null, onTeleport = null, waypoint = null; // klik = waypoint (main.js: navigatie.goTo), dev: Alt+klik = teleport
  const dev = !!import.meta.env?.DEV;
  const pointers = new Map(); // pointerId -> {x, y}
  let pinch = null;
  let dpr = 1;
  const bar = document.createElement('div');
  bar.id = 'bigmap-controls';
  bar.hidden = true;
  document.body.append(bar);
  const mkBtn = (txt, title, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = txt; b.title = title; b.setAttribute('aria-label', title);
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', fn);
    bar.append(b);
  };

  // Landmarks (grootste footprint per id) en straatlabels eenmalig bepalen.
  const marks = [];
  const best = {};
  for (const b of city.buildings) {
    if (!b.landmark || !LABELS[b.landmark] || !b.footprint?.length) continue;
    const xs = b.footprint.map((p) => p[0]), zs = b.footprint.map((p) => p[1]);
    const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs));
    if (!best[b.landmark] || area > best[b.landmark].area) best[b.landmark] = { area, x: (Math.max(...xs) + Math.min(...xs)) / 2, z: (Math.max(...zs) + Math.min(...zs)) / 2 };
  }
  for (const [id, v] of Object.entries(best)) marks.push({ label: LABELS[id], x: v.x, z: v.z });
  for (const l of city.mapLabels ?? []) marks.push({ label: l.label, x: l.x, z: l.z }); // o.a. Hoogkerk (kerk)
  // Wikidata-namen (public/wikidata.json) als aanvulling: handmatige labels gaan voor, dichtheid volgt de zoom (pickLabels)
  const wdLabels = getLandmarkInfo()?.labelCandidates({ manual: marks, manualLandmarkIds: Object.keys(LABELS) }) ?? [];
  const arrows = onewayMapArrows(city.roads);
  const streets = [];
  for (const r of city.roads) {
    if (!r.name || polylineLength(r.points) <= 60) continue;
    const s = longestSegment(r.points);
    if (s && s.len > 25) streets.push({ name: r.name, ...s });
  }
  const roadIndex = createRoadIndex(city.roads);
  // zoekindex: straten (ook korte), landmarks, Wikidata-namen; Verken-plekken komen er bij het openen bij
  const baseIndex = [];
  for (const r of city.roads) if (r.name && r.points?.length) { const s = longestSegment(r.points); if (s) baseIndex.push({ name: r.name, x: s.x, z: s.z, kind: 'street' }); }
  for (const m of marks) baseIndex.push({ name: m.label, x: m.x, z: m.z, kind: 'landmark' });
  for (const m of wdLabels) baseIndex.push({ name: m.label, x: m.x, z: m.z, kind: 'landmark' });
  let index = buildPlaceIndex(baseIndex);

  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    canvas.style.width = `${innerWidth}px`; canvas.style.height = `${innerHeight}px`;
    view = clampView(view, bounds, innerWidth, innerHeight); dirty = true;
  };
  const W = () => innerWidth, H = () => innerHeight; // view werkt in CSS-px; tekenen via setTransform(dpr)
  const path = (pts) => {
    pts.forEach(([x, z], i) => { const [px, py] = worldToCanvas(x, z, view, W(), H()); i ? g.lineTo(px, py) : g.moveTo(px, py); });
  };

  // Gebied buiten de rijgrens dempen en de grens als brede, subtiele stippellijn tekenen.
  function drawBoundary(w, h) {
    const [x, y, bw, bh] = rectToCanvas(bounds, view, w, h);
    const ring = city.playArea; // speelgebied-polygoon (binnenstad + Hoendiep + Hoogkerk)
    g.save();
    g.fillStyle = 'rgba(200,77,66,0.4)';
    g.beginPath(); g.rect(0, 0, w, h);
    if (ring) { path(ring); g.closePath(); } else g.rect(x, y, bw, bh);
    g.fill('evenodd');
    g.strokeStyle = '#ffae92'; g.lineWidth = 3; g.lineCap = 'butt';
    g.setLineDash([14, 12]);
    if (ring) { g.beginPath(); path(ring); g.closePath(); g.stroke(); } else g.strokeRect(x, y, bw, bh);
    g.restore();
  }
  const zoomBy = (f, px = W() / 2, py = H() / 2) => { view = zoomClamped(view, f, px, py, W(), H(), bounds); dirty = true; };
  const panBy = (dx, dy) => { view = panClamped(view, dx, dy, W(), H(), bounds); dirty = true; };
  const recentre = () => { if (car) { view = centerOn(car.x, car.z, Math.max(view.scale, 0.6), W(), H(), bounds); dirty = true; } };
  const focus = (x, z, minScale = 1.2) => { view = centerOn(x, z, Math.max(view.scale, minScale), W(), H(), bounds); dirty = true; };
  mkBtn('+', t('map.zoomIn'), () => zoomBy(ZOOM_STEP));
  mkBtn('−', t('map.zoomOut'), () => zoomBy(1 / ZOOM_STEP));
  mkBtn('◎', t('map.recentre'), recentre);
  mkBtn('✕', t('map.close'), () => api.close());

  // ---------- DOM-laag: zoeken, legenda, toetsen ----------
  const ui = document.createElement('div'); ui.id = 'bigmap-ui'; ui.hidden = true;
  const searchBox = document.createElement('div'); searchBox.className = 'search';
  const flag = document.createElement('div'); flag.className = 'flagbar';
  const input = document.createElement('input'); input.type = 'search'; input.placeholder = t('map.search'); input.setAttribute('aria-label', t('map.search'));
  const results = document.createElement('ul'); results.setAttribute('role', 'listbox');
  searchBox.append(flag, input, results);
  const legend = document.createElement('div'); legend.className = 'legend';
  const lh = document.createElement('h4'); lh.textContent = t('map.legend'); legend.append(lh);
  for (const [k, c, dot] of LEGEND) {
    const i = document.createElement('i'); i.style.background = c; if (dot) i.className = 'dot';
    const s = document.createElement('span'); s.textContent = t(`map.lg.${k}`);
    legend.append(i, s);
  }
  const keys = document.createElement('div'); keys.className = 'keys';
  const keyRow = (k, txt) => { const s = document.createElement('span'); s.append(keycaps(k), document.createTextNode(t(txt))); keys.append(s); };
  keyRow('Klik', 'map.k.waypoint'); keyRow('W A S D', 'map.k.pan'); keyRow('+ / −', 'map.k.zoom'); keyRow('0', 'map.k.me'); keyRow('/', 'map.k.search'); keyRow('K / Esc', 'map.k.close');
  if (dev) keyRow('Alt+klik', 'map.k.teleport');
  ui.append(searchBox, legend, keys);
  document.body.append(ui);
  for (const e of [searchBox, legend, keys]) e.addEventListener('pointerdown', (ev) => ev.stopPropagation());

  let hits = [], sel = 0;
  const renderResults = () => {
    hits = searchPlaces(index, input.value, 8); sel = Math.min(sel, Math.max(0, hits.length - 1));
    results.replaceChildren(...hits.map((p, i) => {
      const li = document.createElement('li'); li.setAttribute('role', 'option'); if (i === sel) li.className = 'sel';
      const n = document.createElement('span'); n.textContent = p.name;
      const k = document.createElement('small'); k.textContent = t(`map.kind.${p.kind}`);
      li.append(n, k);
      li.addEventListener('click', () => choose(p));
      return li;
    }));
  };
  const choose = (p) => { if (!p) return; focus(p.x, p.z); setWaypoint({ x: p.x, z: p.z, name: p.name }); input.value = p.name; hits = []; results.replaceChildren(); input.blur(); };
  input.addEventListener('input', () => { sel = 0; renderResults(); });
  input.addEventListener('keydown', (e) => {
    e.stopPropagation(); // typen gaat niet naar het spel (K, M, T…)
    if (e.code === 'ArrowDown') { e.preventDefault(); sel = Math.min(hits.length - 1, sel + 1); renderResults(); }
    else if (e.code === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); renderResults(); }
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); choose(hits[sel]); }
    else if (e.code === 'Escape') { e.preventDefault(); if (input.value) { input.value = ''; renderResults(); } else input.blur(); }
  });
  input.addEventListener('keyup', (e) => e.stopPropagation());

  function setWaypoint(p) {
    waypoint = p ? { ...p, name: p.name || nearestRoadName(roadIndex, p.x, p.z) || t('map.point') } : null;
    dirty = true;
    onWaypoint?.(waypoint);
  }

  function draw() {
    const w = W(), h = H(), s = view.scale;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = COL.bg; g.fillRect(0, 0, w, h);
    if (city.ground?.length) { // BGT: exacte groen-, stoep- en pleinvlakken (gaten via evenodd)
      for (const it of city.ground) {
        const c = GROUND_COLOUR[it.cls];
        if (!c) continue;
        g.fillStyle = c; g.beginPath();
        for (const r of it.rings) { path(r); g.closePath(); }
        g.fill('evenodd');
      }
    } else {
      g.fillStyle = '#436653';
      for (const p of city.green) { g.beginPath(); path(p.polygon); g.fill(); }
      g.fillStyle = '#92907e';
      for (const p of city.plazas) { g.beginPath(); path(p.polygon); g.fill(); }
    }
    g.fillStyle = COL.water; g.strokeStyle = COL.water; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const wt of city.water) {
      if (wt.polygon) { g.beginPath(); path(wt.polygon); g.fill(); }
      else if (wt.line) { g.lineWidth = Math.max(1, (wt.width || 10) * s); g.beginPath(); path(wt.line); g.stroke(); }
    }
    if (s >= 0.4) {
      g.fillStyle = COL.building;
      for (const b of city.buildings) { if (b.landmark || !b.footprint) continue; g.beginPath(); path(b.footprint); g.fill(); }
      g.fillStyle = '#4a4436';
      for (const b of city.buildings) { if (!b.landmark || !b.footprint) continue; g.beginPath(); path(b.footprint); g.fill(); }
    }
    for (const grp of ['cycleway', 'pedestrian', 'road']) {
      g.strokeStyle = ROAD_COLOUR[grp];
      for (const r of city.roads) {
        if (r.group !== grp) continue;
        g.lineWidth = Math.max(1, r.width * s);
        g.beginPath(); path(r.points); g.stroke();
      }
    }
    if (s >= 0.7) { // eenrichtingspijltjes vanaf een zoomniveau
      g.fillStyle = 'rgba(60,56,48,0.85)';
      for (const a of arrows) {
        const [px, py] = worldToCanvas(a.x, a.z, view, w, h);
        if (px < -10 || py < -10 || px > w + 10 || py > h + 10) continue;
        g.save(); g.translate(px, py); g.rotate(Math.atan2(a.dz, a.dx)); drawMapArrow(g, 5); g.restore();
      }
    }
    // straatnamen
    if (s >= 0.6) {
      g.font = '500 12px "Instrument Sans Variable", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 3; g.strokeStyle = 'rgba(16,45,41,.85)'; g.fillStyle = COL.white;
      for (const st of streets) {
        if (st.len * s < st.name.length * 7) continue;
        const [px, py] = worldToCanvas(st.x, st.z, view, w, h);
        if (px < -50 || py < -50 || px > w + 50 || py > h + 50) continue;
        g.save(); g.translate(px, py); g.rotate(st.angle);
        g.strokeText(st.name, 0, 0); g.fillText(st.name, 0, 0);
        g.restore();
      }
    }
    if (wdLabels.length) {
      const [x0, z0] = canvasToWorld(0, 0, view, w, h), [x1, z1] = canvasToWorld(w, h, view, w, h);
      g.font = '12px "Instrument Sans Variable", system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      for (const m of pickLabels(wdLabels, s, { charPx: 6.2, avoid: marks, avoidCharPx: 8, view: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 } })) {
        const [px, py] = worldToCanvas(m.x, m.z, view, w, h);
        g.fillStyle = COL.label; g.strokeStyle = COL.ink; g.lineWidth = 1.5;
        g.beginPath(); g.arc(px, py, 3, 0, Math.PI * 2); g.fill(); g.stroke();
        g.lineWidth = 3; g.strokeStyle = 'rgba(16,45,41,.85)'; g.fillStyle = COL.label;
        g.strokeText(m.label, px + 7, py); g.fillText(m.label, px + 7, py);
      }
    }
    g.font = '500 15px Newsreader, Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const m of marks) {
      const [px, py] = worldToCanvas(m.x, m.z, view, w, h);
      g.fillStyle = COL.landmark; g.strokeStyle = COL.ink; g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(16,45,41,.9)'; g.fillStyle = COL.white;
      g.strokeText(m.label, px + 9, py); g.fillText(m.label, px + 9, py);
    }
    drawPois(w, h);
    const rp = route();
    if (rp && rp.length > 1) {
      g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]);
      g.beginPath(); rp.forEach(([x, z], i) => { const [px, py] = worldToCanvas(x, z, view, w, h); i ? g.lineTo(px, py) : g.moveTo(px, py); });
      g.strokeStyle = 'rgba(16,45,41,.75)'; g.lineWidth = 8; g.stroke();
      g.strokeStyle = COL.gold; g.lineWidth = 5; g.stroke(); g.restore();
    }
    const pin = waypoint ? [waypoint.x, waypoint.z] : target;
    if (pin) { // missiedoel / waypoint: gouden speld
      const [px, py] = worldToCanvas(pin[0], pin[1], view, w, h);
      g.save(); g.translate(px, py);
      g.fillStyle = 'rgba(255,221,136,.22)'; g.beginPath(); g.arc(0, 0, 18, 0, Math.PI * 2); g.fill();
      g.fillStyle = COL.gold; g.strokeStyle = COL.ink; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-4, -8, -11, -12, -11, -21); g.arc(0, -21, 11, Math.PI, 0); g.bezierCurveTo(11, -12, 4, -8, 0, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = COL.ink; g.beginPath(); g.arc(0, -21, 4, 0, Math.PI * 2); g.fill();
      if (waypoint?.name) {
        g.font = '500 14px Newsreader, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 4; g.strokeStyle = 'rgba(16,45,41,.9)'; g.fillStyle = COL.gold;
        g.strokeText(waypoint.name, 0, -44); g.fillText(waypoint.name, 0, -44);
      }
      g.restore();
    }
    if (car) {
      const [px, py] = worldToCanvas(car.x, car.z, view, w, h);
      g.save(); g.translate(px, py);
      g.fillStyle = 'rgba(244,242,236,.18)'; g.beginPath(); g.arc(0, 0, 20, 0, Math.PI * 2); g.fill();
      g.rotate(car.heading);
      g.fillStyle = COL.player; g.strokeStyle = COL.ink; g.lineWidth = 2.5; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(0, -12); g.lineTo(9, 9); g.lineTo(0, 4.5); g.lineTo(-9, 9); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    drawBoundary(w, h);
  }

  // Verken-pictogrammen: gekleurde schijf met teken; ontdekt = gouden rand. Naam vanaf zoom 0,45.
  let poiHits = [];
  function drawPois(w, h) {
    poiHits = [];
    const list = pois();
    if (!list.length) return;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of list) {
      const [px, py] = worldToCanvas(p.x, p.z, view, w, h);
      if (px < -20 || py < -20 || px > w + 20 || py > h + 20) continue;
      g.fillStyle = p.color; g.strokeStyle = p.found ? COL.gold : COL.ink; g.lineWidth = p.found ? 3.5 : 2.5;
      g.beginPath(); g.arc(px, py, 11, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = COL.ink; g.font = '900 12px "Instrument Sans Variable", system-ui, sans-serif'; g.fillText(p.icon, px, py + 1);
      if (view.scale >= 0.45) {
        g.font = '700 12px "Instrument Sans Variable", system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(16,45,41,.9)'; g.fillStyle = COL.white;
        g.strokeText(p.name, px, py + 22); g.fillText(p.name, px, py + 22);
      }
      poiHits.push({ id: p.id, px, py });
    }
    g.restore();
  }
  const poiAt = (x, y) => poiHits.find((hp) => (hp.px - x) ** 2 + (hp.py - y) ** 2 <= 16 ** 2);
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; if (document.activeElement === input) input.blur(); });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || pointers.size > 1) { down = null; return; }
    down = null;
    const hit = onPoi && poiAt(e.clientX, e.clientY);
    if (hit) { onPoi(hit.id, e.shiftKey); return; }
    const [x, z] = canvasToWorld(e.clientX, e.clientY, view, W(), H());
    if (dev && e.altKey && onTeleport) { onTeleport(x, z); api.close(); return; }
    setWaypoint(waypointClick(waypoint, [x, z], view.scale));
  });
  canvas.addEventListener('pointermove', (e) => { if (!pointers.size) canvas.style.cursor = poiAt(e.clientX, e.clientY) ? 'pointer' : 'crosshair'; });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomBy(Math.pow(ZOOM_STEP, -Math.sign(e.deltaY) * Math.min(3, Math.max(1, Math.abs(e.deltaY) / 100))), e.clientX, e.clientY);
  }, { passive: false });
  const pinchOf = () => { const [a, b] = [...pointers.values()]; return pinchMetrics(a, b); };
  canvas.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture?.(e.pointerId);
    pinch = pointers.size === 2 ? pinchOf() : null;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (pointers.size === 2) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const next = pinchOf(), d = pinchDelta(pinch, next);
      view = panClamped(view, d.dx, d.dy, W(), H(), bounds);
      view = zoomClamped(view, d.factor, next.mx, next.my, W(), H(), bounds);
      pinch = next;
    } else if (pointers.size === 1) {
      view = panClamped(view, e.clientX - p.x, e.clientY - p.y, W(), H(), bounds);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    dirty = true;
  });
  const up = (e) => { pointers.delete(e.pointerId); pinch = pointers.size === 2 ? pinchOf() : null; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  const PAN = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [1, 0], ArrowLeft: [1, 0], KeyD: [-1, 0], ArrowRight: [-1, 0] };
  addEventListener('keydown', (e) => {
    if (!open || document.activeElement === input) return;
    if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '+') zoomBy(ZOOM_STEP);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.key === '-') zoomBy(1 / ZOOM_STEP);
    else if (e.code === 'Digit0' || e.code === 'Numpad0') recentre();
    else if (e.code === 'Slash' || e.key === '/') { e.preventDefault(); input.focus(); input.select(); }
    else if (PAN[e.code]) { const step = (e.shiftKey ? 240 : 90); panBy(PAN[e.code][0] * step, PAN[e.code][1] * step); }
  });
  addEventListener('resize', () => { if (open) size(); });
  // klikken op de minimap (HUD) opent deze kaart; niet als er een ander paneel open is
  document.getElementById('minimap-wrap')?.addEventListener('click', () => {
    if (open || game.paused || document.getElementById('title') || document.getElementById('helpoverlay')?.hidden === false) return;
    api.open();
  });

  const api = {
    get isOpen() { return open; },
    open() {
      if (open) return;
      open = true; game.paused = true; canvas.hidden = false; bar.hidden = false; ui.hidden = false;
      size();
      pointers.clear(); pinch = null;
      view = car ? centerOn(car.x, car.z, 0.6, W(), H(), bounds) : clampView(view, bounds, W(), H());
      if (FIT_ALL) view = clampView({ cx: 0, cz: 0, scale: 0 }, bounds, W(), H()); // ?kaart=heel: hele speelgebied
      const extra = pois().map((p) => ({ name: p.name, x: p.x, z: p.z, kind: 'poi' }));
      if (extra.length) index = buildPlaceIndex([...extra, ...baseIndex]);
      input.value = ''; renderResults();
    },
    close() { if (!open) return; open = false; game.paused = false; canvas.hidden = true; bar.hidden = true; ui.hidden = true; input.blur(); },
    toggle() { open ? api.close() : api.open(); },
    /** Landmark-pictogrammen (Verken-menu): `get()` → [{id, name, x, z, icon, color, found}], `onPick(id)` bij een klik. */
    setPois(get, onPick) { pois = get; onPoi = onPick; dirty = true; },
    setRoute(get) { route = get; dirty = true; },
    /** Klik op de kaart = waypoint {x, z, name} (null = weghalen). */
    onWaypoint(fn) { onWaypoint = fn; },
    /** Alleen dev: Alt+klik = teleporteren naar (x, z). */
    onTeleport(fn) { onTeleport = dev ? fn : null; },
    /** Waypoint van buitenaf wissen (bv. route gestopt met O). */
    clearWaypoint() { if (waypoint) { waypoint = null; dirty = true; } },
    get waypoint() { return waypoint; },
    update(carView, missionTarget) {
      car = carView; target = missionTarget || null;
      if (open && dirty) { dirty = false; draw(); }
    },
  };
  return api;
}
