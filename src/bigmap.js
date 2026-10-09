import { worldToCanvas, zoomAt, panBy, longestSegment, polylineLength } from './lib/mapView.js';

const LABELS = {
  martinitoren: 'Martinitoren', martinikerk: 'Martinikerk', forum: 'Forum', academiegebouw: 'Academiegebouw',
  aakerk: 'Der Aa-kerk', stadhuis: 'Stadhuis', korenbeurs: 'Korenbeurs', nieuwekerk: 'Nieuwe Kerk',
};
const ROAD_COLOUR = { road: '#e8e2d2', pedestrian: '#b9a98a', cycleway: '#c48a8a' };

export function createBigMap(city, game) {
  const canvas = document.createElement('canvas');
  canvas.id = 'bigmap';
  canvas.hidden = true;
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  let open = false, view = { cx: 0, cz: 0, scale: 0.5 }, car = null, target = null, drag = null, dirty = true;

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
  const streets = [];
  for (const r of city.roads) {
    if (!r.name || polylineLength(r.points) <= 60) continue;
    const s = longestSegment(r.points);
    if (s && s.len > 25) streets.push({ name: r.name, ...s });
  }

  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; dirty = true; };
  const path = (pts) => {
    pts.forEach(([x, z], i) => { const [px, py] = worldToCanvas(x, z, view, canvas.width, canvas.height); i ? g.lineTo(px, py) : g.moveTo(px, py); });
  };

  function draw() {
    const W = canvas.width, H = canvas.height, s = view.scale;
    g.fillStyle = '#1d1f22'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2e5a35';
    for (const p of city.green) { g.beginPath(); path(p.polygon); g.fill(); }
    g.fillStyle = '#3a3d42';
    for (const p of city.plazas) { g.beginPath(); path(p.polygon); g.fill(); }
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
    g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const m of marks) {
      const [px, py] = worldToCanvas(m.x, m.z, view, W, H);
      g.fillStyle = '#f0c040'; g.strokeStyle = '#000'; g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.lineWidth = 3; g.strokeStyle = '#000c'; g.fillStyle = '#f0c040';
      g.strokeText(m.label, px + 9, py); g.fillText(m.label, px + 9, py);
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
    g.fillStyle = '#fffc'; g.font = '14px system-ui'; g.textAlign = 'left';
    g.fillText('Scroll: zoom · slepen: verschuiven · K of Esc: sluiten', 20, H - 20);
  }

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    view = zoomAt(view, e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY, canvas.width, canvas.height);
    dirty = true;
  }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    view = panBy(view, e.clientX - drag.x, e.clientY - drag.y);
    drag = { x: e.clientX, y: e.clientY }; dirty = true;
  });
  canvas.addEventListener('pointerup', () => { drag = null; });
  addEventListener('resize', () => { if (open) size(); });

  const api = {
    get isOpen() { return open; },
    open() {
      if (open) return;
      open = true; game.paused = true; canvas.hidden = false;
      size();
      if (car) view = { cx: car.x, cz: car.z, scale: 0.6 };
    },
    close() { if (!open) return; open = false; game.paused = false; canvas.hidden = true; },
    toggle() { open ? api.close() : api.open(); },
    update(carView, missionTarget) {
      car = carView; target = missionTarget || null;
      if (open && dirty) { dirty = false; draw(); }
    },
  };
  return api;
}
