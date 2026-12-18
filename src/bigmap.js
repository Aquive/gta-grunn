import { onewayMapArrows, drawMapArrow } from './lib/onewayArrows.js';
import { worldToCanvas, canvasToWorld, longestSegment, polylineLength } from './lib/mapView.js';
import { getLandmarkInfo } from './lib/landmarkInfo.js';
import { pickLabels } from './lib/wikidata.js';
import { ZOOM_STEP, zoomClamped, panClamped, clampView, centerOn, pinchMetrics, pinchDelta, rectToCanvas } from './lib/mapZoom.js';

const LABELS = {
  martinitoren: 'Martinitoren', martinikerk: 'Martinikerk', forum: 'Forum', academiegebouw: 'Academiegebouw',
  aakerk: 'Der Aa-kerk', stadhuis: 'Stadhuis', korenbeurs: 'Korenbeurs', nieuwekerk: 'Nieuwe Kerk',
};
const FIT_ALL = typeof location !== 'undefined' && new URLSearchParams(location.search).get('kaart') === 'heel';
const ROAD_COLOUR = { road: '#e8e2d2', pedestrian: '#b9a98a', cycleway: '#c48a8a' };
// BGT-grondklassen (src/lib/bgt.js) in de donkere kaartstijl; ontbrekende klassen niet tekenen
const GROUND_COLOUR = {
  gras: '#2e5a35', plantsoen: '#2e5a35', heesters: '#28502f', bos: '#244a2b', bouwland: '#4a4433', oever: '#2e5a35',
  water: '#2f6f7a', halfverhard: '#45423b', spoor: '#3b3a3a', erf: '#33363a',
  trottoir: '#3d4045', voetgangers: '#43464b', parkeren: '#3a3d42', verhard: '#3a3d42', kade: '#4a4d52', kunstwerk: '#4a4d52',
  rijklinker: '#55534e', asfalt: '#55534e', fietspad: '#5b3a38', fietsklinker: '#5b3a38',
};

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
  const pointers = new Map(); // pointerId -> {x, y}
  let pinch = null;
  const bar = document.createElement('div');
  bar.id = 'bigmap-controls';
  bar.hidden = true;
  document.body.append(bar);
  const mkBtn = (txt, title, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = txt; b.title = title;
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

  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; view = clampView(view, bounds, canvas.width, canvas.height); dirty = true; };
  const path = (pts) => {
    pts.forEach(([x, z], i) => { const [px, py] = worldToCanvas(x, z, view, canvas.width, canvas.height); i ? g.lineTo(px, py) : g.moveTo(px, py); });
  };

  // Gebied buiten de rijgrens dempen en de grens als brede, subtiele stippellijn tekenen.
  function drawBoundary(W, H) {
    const [x, y, w, h] = rectToCanvas(bounds, view, W, H);
    const ring = city.playArea; // speelgebied-polygoon (binnenstad + Hoendiep + Hoogkerk)
    g.save();
    g.fillStyle = 'rgba(14,16,19,0.55)';
    g.beginPath(); g.rect(0, 0, W, H);
    if (ring) { path(ring); g.closePath(); } else g.rect(x, y, w, h);
    g.fill('evenodd');
    g.strokeStyle = 'rgba(255,236,170,0.55)'; g.lineWidth = 4; g.lineCap = 'butt';
    g.setLineDash([14, 12]);
    if (ring) { g.beginPath(); path(ring); g.closePath(); g.stroke(); } else g.strokeRect(x, y, w, h);
    g.restore();
  }
  const zoomBy = (f, px = canvas.width / 2, py = canvas.height / 2) => { view = zoomClamped(view, f, px, py, canvas.width, canvas.height, bounds); dirty = true; };
  const recentre = () => { if (car) { view = centerOn(car.x, car.z, Math.max(view.scale, 0.6), canvas.width, canvas.height, bounds); dirty = true; } };
  mkBtn('+', 'Inzoomen (+)', () => zoomBy(ZOOM_STEP));
  mkBtn('−', 'Uitzoomen (−)', () => zoomBy(1 / ZOOM_STEP));
  mkBtn('◎', 'Naar mijn positie (0)', recentre);
  mkBtn('✕', 'Sluiten (K)', () => api.close());

  function draw() {
    const W = canvas.width, H = canvas.height, s = view.scale;
    g.fillStyle = '#1d1f22'; g.fillRect(0, 0, W, H);
    if (city.ground?.length) { // BGT: exacte groen-, stoep- en pleinvlakken (gaten via evenodd)
      for (const it of city.ground) {
        const c = GROUND_COLOUR[it.cls];
        if (!c) continue;
        g.fillStyle = c; g.beginPath();
        for (const r of it.rings) { path(r); g.closePath(); }
        g.fill('evenodd');
      }
    } else {
      g.fillStyle = '#2e5a35';
      for (const p of city.green) { g.beginPath(); path(p.polygon); g.fill(); }
      g.fillStyle = '#3a3d42';
      for (const p of city.plazas) { g.beginPath(); path(p.polygon); g.fill(); }
    }
    g.fillStyle = '#2f6f7a'; g.strokeStyle = '#2f6f7a'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const w of city.water) {
      if (w.polygon) { g.beginPath(); path(w.polygon); g.fill(); }
      else if (w.line) { g.lineWidth = Math.max(1, (w.width || 10) * s); g.beginPath(); path(w.line); g.stroke(); }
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
        const [px, py] = worldToCanvas(a.x, a.z, view, W, H);
        if (px < -10 || py < -10 || px > W + 10 || py > H + 10) continue;
        g.save(); g.translate(px, py); g.rotate(Math.atan2(a.dz, a.dx)); drawMapArrow(g, 5); g.restore();
      }
    }
    g.fillStyle = '#6b6f76';
    for (const b of city.buildings) {
      if (b.landmark || !b.footprint) continue;
      if (s < 0.4) break;
      g.beginPath(); path(b.footprint); g.fill();
    }
    // straatnamen
    if (s >= 0.6) {
      g.font = '12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 3; g.strokeStyle = '#000c'; g.fillStyle = '#fff';
      for (const st of streets) {
        if (st.len * s < st.name.length * 7) continue;
        const [px, py] = worldToCanvas(st.x, st.z, view, W, H);
        if (px < -50 || py < -50 || px > W + 50 || py > H + 50) continue;
        g.save(); g.translate(px, py); g.rotate(st.angle);
        g.strokeText(st.name, 0, 0); g.fillText(st.name, 0, 0);
        g.restore();
      }
    }
    if (wdLabels.length) {
      const [x0, z0] = canvasToWorld(0, 0, view, W, H), [x1, z1] = canvasToWorld(W, H, view, W, H);
      g.font = '12px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      for (const m of pickLabels(wdLabels, s, { charPx: 6.2, avoid: marks, avoidCharPx: 8, view: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 } })) {
        const [px, py] = worldToCanvas(m.x, m.z, view, W, H);
        g.fillStyle = '#e8dcae'; g.strokeStyle = '#000'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(px, py, 3, 0, Math.PI * 2); g.fill(); g.stroke();
        g.lineWidth = 3; g.strokeStyle = '#000c'; g.fillStyle = '#e8dcae';
        g.strokeText(m.label, px + 7, py); g.fillText(m.label, px + 7, py);
      }
    }
    g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const m of marks) {
      const [px, py] = worldToCanvas(m.x, m.z, view, W, H);
      g.fillStyle = '#f0c040'; g.strokeStyle = '#000'; g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.lineWidth = 3; g.strokeStyle = '#000c'; g.fillStyle = '#f0c040';
      g.strokeText(m.label, px + 9, py); g.fillText(m.label, px + 9, py);
    }
    drawPois(W, H);
    const rp = route();
    if (rp && rp.length > 1) {
      g.save(); g.strokeStyle = '#f2c230'; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]);
      g.beginPath(); rp.forEach(([x, z], i) => { const [px, py] = worldToCanvas(x, z, view, W, H); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); g.restore();
    }
    if (target) {
      const [px, py] = worldToCanvas(target[0], target[1], view, W, H);
      g.fillStyle = '#f5c400'; g.strokeStyle = '#000'; g.lineWidth = 3;
      g.beginPath(); g.arc(px, py, 9, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#000'; g.font = 'bold 12px system-ui'; g.textAlign = 'center'; g.fillText('M', px, py + 1);
    }
    if (car) {
      const [px, py] = worldToCanvas(car.x, car.z, view, W, H);
      g.save(); g.translate(px, py); g.rotate(car.heading);
      g.fillStyle = '#ff4d4d'; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    drawBoundary(W, H);
    g.fillStyle = 'rgba(14,16,19,0.75)'; g.fillRect(0, H - 44, 780, 44);
    g.fillStyle = '#fffc'; g.font = '14px system-ui'; g.textAlign = 'left';
    g.fillText('Scroll / + − / knijpen: zoom · slepen: verschuiven · 0: naar jou · pictogram: erheen (Shift: gouden route) · K of Esc: sluiten', 20, H - 20);
  }

  // Verken-pictogrammen: gekleurde schijf met teken; ontdekt = gele rand. Naam vanaf zoom 0,45.
  let poiHits = [];
  function drawPois(W, H) {
    poiHits = [];
    const list = pois();
    if (!list.length) return;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of list) {
      const [px, py] = worldToCanvas(p.x, p.z, view, W, H);
      if (px < -20 || py < -20 || px > W + 20 || py > H + 20) continue;
      g.fillStyle = p.color; g.strokeStyle = p.found ? '#f5c400' : '#000'; g.lineWidth = p.found ? 3.5 : 2.5;
      g.beginPath(); g.arc(px, py, 11, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#0b0e12'; g.font = '900 12px system-ui, sans-serif'; g.fillText(p.icon, px, py + 1);
      if (view.scale >= 0.45) {
        g.font = '700 12px system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = '#000c'; g.fillStyle = '#fff';
        g.strokeText(p.name, px, py + 22); g.fillText(p.name, px, py + 22);
      }
      poiHits.push({ id: p.id, px, py });
    }
    g.restore();
  }
  const poiAt = (x, y) => poiHits.find((h) => (h.px - x) ** 2 + (h.py - y) ** 2 <= 16 ** 2);
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || pointers.size > 1) { down = null; return; }
    down = null;
    const hit = onPoi && poiAt(e.clientX, e.clientY);
    if (hit) onPoi(hit.id, e.shiftKey);
  });
  canvas.addEventListener('pointermove', (e) => { if (!pointers.size) canvas.style.cursor = poiAt(e.clientX, e.clientY) ? 'pointer' : ''; });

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
    const W = canvas.width, H = canvas.height;
    if (pointers.size === 2) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const next = pinchOf(), d = pinchDelta(pinch, next);
      view = panClamped(view, d.dx, d.dy, W, H, bounds);
      view = zoomClamped(view, d.factor, next.mx, next.my, W, H, bounds);
      pinch = next;
    } else if (pointers.size === 1) {
      view = panClamped(view, e.clientX - p.x, e.clientY - p.y, W, H, bounds);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    dirty = true;
  });
  const up = (e) => { pointers.delete(e.pointerId); pinch = pointers.size === 2 ? pinchOf() : null; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '+') zoomBy(ZOOM_STEP);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.key === '-') zoomBy(1 / ZOOM_STEP);
    else if (e.code === 'Digit0' || e.code === 'Numpad0') recentre();
  });
  addEventListener('resize', () => { if (open) size(); });

  const api = {
    get isOpen() { return open; },
    open() {
      if (open) return;
      open = true; game.paused = true; canvas.hidden = false; bar.hidden = false;
      size();
      pointers.clear(); pinch = null;
      view = car ? centerOn(car.x, car.z, 0.6, canvas.width, canvas.height, bounds) : clampView(view, bounds, canvas.width, canvas.height);
      if (FIT_ALL) view = clampView({ cx: 0, cz: 0, scale: 0 }, bounds, canvas.width, canvas.height); // ?kaart=heel: hele speelgebied
    },
    close() { if (!open) return; open = false; game.paused = false; canvas.hidden = true; bar.hidden = true; },
    toggle() { open ? api.close() : api.open(); },
    /** Landmark-pictogrammen (Verken-menu): `get()` → [{id, name, x, z, icon, color, found}], `onPick(id)` bij een klik. */
    setPois(get, onPick) { pois = get; onPoi = onPick; dirty = true; },
    setRoute(get) { route = get; dirty = true; },
    update(carView, missionTarget) {
      car = carView; target = missionTarget || null;
      if (open && dirty) { dirty = false; draw(); }
    },
  };
  return api;
}
